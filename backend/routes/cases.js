const express = require("express");
const router = express.Router();
const { body, validationResult, query } = require("express-validator");
const Case = require("../models/Case");
const User = require("../models/User");
const { authenticate, authorize } = require("../middleware/auth");
const upload = require("../middleware/upload");
const { generateTrackingId } = require("../utils/trackingId");
const { classifyComplaint } = require("../utils/aiClassifier");

// ─── GET /api/cases — list cases (role-filtered) ──────────────────────────────
router.get("/", authenticate, async (req, res) => {
  try {
    const { status, category, department, severity, search, page = 1, limit = 50 } = req.query;

    let filter = {};

    // Role-based filtering
    if (req.user.role === "casemanager") {
      filter.assignedTo = req.user._id;
    }
    // staff can only see their own non-anonymous cases
    if (req.user.role === "staff") {
      filter.submittedBy = req.user._id;
    }

    if (status) filter.status = status;
    if (category) filter.category = category;
    if (department) filter.department = department;
    if (severity) filter.severity = severity;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { trackingId: { $regex: search, $options: "i" } },
        { department: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Case.countDocuments(filter);

    const cases = await Case.find(filter)
      .populate("submittedBy", "name email department")
      .populate("assignedTo", "name email")
      .populate("activity.performedBy", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Mask anonymous submissions
    const sanitized = cases.map((c) => {
      const obj = c.toObject();
      if (obj.anonymous && req.user.role !== "admin") {
        obj.submittedBy = null;
      }
      return obj;
    });

    res.json({ cases: sanitized, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/cases/:id ───────────────────────────────────────────────────────
router.get("/:id", authenticate, async (req, res) => {
  try {
    const c = await Case.findById(req.params.id)
      .populate("submittedBy", "name email department")
      .populate("assignedTo", "name email")
      .populate("activity.performedBy", "name");

    if (!c) return res.status(404).json({ error: "Case not found" });

    // Staff can only view their own cases
    if (req.user.role === "staff" && c.submittedBy?._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Case managers can only view assigned cases
    if (req.user.role === "casemanager" && c.assignedTo?._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Access denied" });
    }

    const obj = c.toObject();
    if (obj.anonymous && req.user.role !== "admin") obj.submittedBy = null;

    res.json(obj);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/cases — submit new case ────────────────────────────────────────
router.post(
  "/",
  authenticate,
  upload.single("attachment"),
  [
    body("title").trim().notEmpty().isLength({ max: 200 }),
    body("description").trim().notEmpty().isLength({ max: 5000 }),
    body("category").isIn(["Safety", "Policy", "Facilities", "HR", "Other"]),
    body("department").trim().notEmpty(),
    body("location").trim().notEmpty(),
    body("severity").isIn(["Low", "Medium", "High"]),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { title, description, category, department, location, severity, anonymous } = req.body;
      const trackingId = await generateTrackingId();
      const isAnon = anonymous === "true" || anonymous === true;

      const caseData = {
        trackingId,
        title,
        description,
        category,
        department,
        location,
        severity,
        anonymous: isAnon,
        submittedBy: isAnon ? null : req.user._id,
        activity: [{
          action: "submitted",
          message: "Case submitted",
          performedBy: isAnon ? null : req.user._id,
          performedAt: new Date(),
        }],
      };

      if (req.file) {
        caseData.attachment = {
          filename: req.file.filename,
          originalName: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size,
          path: req.file.path,
        };
      }

      const newCase = await Case.create(caseData);

      // Respond immediately — the agent runs in the background so the user
      // doesn't wait on an LLM round-trip.
      res.status(201).json(newCase);

      // ─── Fire-and-forget agentic classification ─────────────────────────
      // Do NOT await this; it runs after the response is sent. Failures are
      // logged but do not affect the API contract.
      classifyComplaint({ title, description })
        .then(async (ai) => {
          if (!ai) return;
          try {
            const update = { aiClassification: ai };
            const activityEntries = [
              {
                action: "ai_classified",
                message: `AI classified as ${ai.suggestedCategory || "?"} / ${ai.suggestedSeverity || "?"} → ${ai.suggestedDepartment || "?"}`,
                performedBy: null,
                performedAt: new Date(),
              },
            ];
            if (ai.urgent) {
              activityEntries.push({
                action: "ai_flagged_urgent",
                message: `Urgent flag raised by AI: ${ai.urgentReason}`,
                performedBy: null,
                performedAt: new Date(),
              });
            }
            await Case.findByIdAndUpdate(
              newCase._id,
              {
                $set: update,
                $push: { activity: { $each: activityEntries } },
              },
              { new: false }
            );
          } catch (e) {
            console.error("[AI] Failed to persist classification:", e.message);
          }
        })
        .catch((e) => console.error("[AI] Background classify error:", e.message));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ─── PATCH /api/cases/:id/assign — secretariat assigns case manager ───────────
router.patch(
  "/:id/assign",
  authenticate,
  authorize("secretariat", "admin"),
  [body("assignedTo").notEmpty()],
  async (req, res) => {
    try {
      const { assignedTo } = req.body;
      const manager = await User.findOne({ _id: assignedTo, role: "casemanager", isActive: true });
      if (!manager) return res.status(400).json({ error: "Invalid case manager" });

      const c = await Case.findById(req.params.id);
      if (!c) return res.status(404).json({ error: "Case not found" });

      c.assignedTo = manager._id;
      c.assignedAt = new Date();
      c.status = "Assigned";
      c.activity.push({
        action: "assigned",
        message: `Assigned to ${manager.name}`,
        performedBy: req.user._id,
        performedAt: new Date(),
      });

      await c.save();
      await c.populate("assignedTo", "name email");
      res.json(c);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ─── PATCH /api/cases/:id/status — update status + add note ──────────────────
router.patch(
  "/:id/status",
  authenticate,
  authorize("casemanager", "secretariat", "admin"),
  [
    body("status").isIn(["New", "Assigned", "In Progress", "Pending", "Resolved", "Escalated"]),
  ],
  async (req, res) => {
    try {
      const { status, note } = req.body;
      const c = await Case.findById(req.params.id);
      if (!c) return res.status(404).json({ error: "Case not found" });

      // Case manager can only update their own cases
      if (req.user.role === "casemanager" && c.assignedTo?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ error: "Access denied" });
      }

      const oldStatus = c.status;
      c.status = status;

      if (status === "Resolved") c.resolvedAt = new Date();

      c.activity.push({
        action: "status_changed",
        message: note || `Status changed from ${oldStatus} to ${status}`,
        performedBy: req.user._id,
        performedAt: new Date(),
      });

      await c.save();
      res.json(c);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ─── POST /api/cases/:id/note — add a note ───────────────────────────────────
router.post(
  "/:id/note",
  authenticate,
  authorize("casemanager", "secretariat", "admin"),
  [body("message").trim().notEmpty()],
  async (req, res) => {
    try {
      const { message } = req.body;
      const c = await Case.findById(req.params.id);
      if (!c) return res.status(404).json({ error: "Case not found" });

      if (req.user.role === "casemanager" && c.assignedTo?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ error: "Access denied" });
      }

      c.activity.push({
        action: "note",
        message,
        performedBy: req.user._id,
        performedAt: new Date(),
      });

      await c.save();
      await c.populate("activity.performedBy", "name");
      res.json(c);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ─── GET /api/cases/track/:trackingId — public tracking (no auth) ────────────
router.get("/track/:trackingId", async (req, res) => {
  try {
    const c = await Case.findOne({ trackingId: req.params.trackingId })
      .select("trackingId title category department status severity createdAt assignedAt resolvedAt escalatedAt");

    if (!c) return res.status(404).json({ error: "Case not found" });
    res.json(c);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
