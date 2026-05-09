const express = require("express");
const router = express.Router();
const { body, validationResult } = require("express-validator");
const DigestPost = require("../models/DigestPost");
const MeetingMinutes = require("../models/MeetingMinutes");
const { authenticate, authorize } = require("../middleware/auth");
const upload = require("../middleware/upload");

// ─── Digest Posts ─────────────────────────────────────────────────────────────

// GET /api/hub/digest
router.get("/digest", authenticate, async (req, res) => {
  try {
    const posts = await DigestPost.find()
      .populate("publishedBy", "name")
      .sort({ publishedAt: -1 });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/hub/digest
router.post(
  "/digest",
  authenticate,
  authorize("secretariat", "admin"),
  [
    body("title").trim().notEmpty(),
    body("quarter").trim().notEmpty(),
    body("summary").trim().notEmpty(),
    body("outcome").trim().notEmpty(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    try {
      const { title, quarter, summary, outcome } = req.body;
      const post = await DigestPost.create({
        title, quarter, summary, outcome,
        publishedBy: req.user._id,
        publishedAt: new Date(),
      });
      await post.populate("publishedBy", "name");
      res.status(201).json(post);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ─── Impact Tracking — derived from resolved cases ────────────────────────────
router.get("/impact", authenticate, async (req, res) => {
  try {
    // Static impact entries (in production these would come from a dedicated model)
    const impacts = [
      { raised: "Cafeteria vendor quality complaints", action: "Vendor performance review initiated", changed: "New menu options added, quality score +22%" },
      { raised: "Lack of standing desks in open plan", action: "Budget approved for ergonomic equipment", changed: "140 standing desks installed across 3 floors" },
      { raised: "Slow IT helpdesk response times", action: "Helpdesk SLA reviewed and restructured", changed: "Average resolution time reduced from 4 days to 8 hours" },
      { raised: "Fire exit blocked in Warehouse A", action: "Immediate removal of obstruction + audit", changed: "6 exits cleared, monthly walkthroughs scheduled" },
    ];
    res.json(impacts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Meeting Minutes ──────────────────────────────────────────────────────────

// GET /api/hub/minutes
router.get("/minutes", authenticate, async (req, res) => {
  try {
    const { search } = req.query;
    const filter = search ? { title: { $regex: search, $options: "i" } } : {};
    const minutes = await MeetingMinutes.find(filter)
      .populate("uploadedBy", "name")
      .sort({ date: -1 });
    res.json(minutes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/hub/minutes
router.post(
  "/minutes",
  authenticate,
  authorize("secretariat", "admin"),
  upload.single("file"),
  [
    body("title").trim().notEmpty(),
    body("date").isISO8601(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    try {
      const { title, description, date } = req.body;
      const minuteData = {
        title, description, date,
        uploadedBy: req.user._id,
      };
      if (req.file) {
        minuteData.file = {
          filename: req.file.filename,
          originalName: req.file.originalname,
          size: req.file.size,
          path: req.file.path,
        };
      }
      const minute = await MeetingMinutes.create(minuteData);
      res.status(201).json(minute);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

module.exports = router;
