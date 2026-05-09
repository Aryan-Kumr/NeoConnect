/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  /api/ai — On-demand AI endpoints
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  - POST /api/ai/classify
 *      Used from the submit form to pre-fill category/severity/department
 *      while the user is composing the complaint. Auth required.
 *
 *  - POST /api/ai/summarize/:id
 *      Generates a 3–4 bullet summary of an existing case for case managers
 *      who need to skim a long thread fast. Auth + role-gated.
 *
 *  - POST /api/ai/suggest-response/:id
 *      Drafts a response a case manager can edit and send back to the
 *      submitter. Auth + role-gated.
 *
 *  - GET  /api/ai/status
 *      Lets the frontend know whether AI features are available.
 * ─────────────────────────────────────────────────────────────────────────────
 */

const express = require("express");
const router = express.Router();
const { body, validationResult } = require("express-validator");
const { authenticate, authorize } = require("../middleware/auth");
const Case = require("../models/Case");
const {
  classifyComplaint,
  summarizeCase,
  suggestResponse,
  isAIEnabled,
} = require("../utils/aiClassifier");

// ─── GET /api/ai/status ──────────────────────────────────────────────────────
// Public-ish: any authenticated user can ask whether AI is available so the
// frontend can show or hide the "AI Suggest" buttons.
router.get("/status", authenticate, (req, res) => {
  res.json({ enabled: isAIEnabled() });
});

// ─── POST /api/ai/classify ───────────────────────────────────────────────────
// Called from the submit form. The user pastes a draft and the agent suggests
// category, severity, and department. Returns null fields if AI is disabled.
router.post(
  "/classify",
  authenticate,
  [
    body("title").trim().notEmpty().isLength({ max: 200 }),
    body("description").trim().notEmpty().isLength({ max: 5000 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (!isAIEnabled()) {
      return res.status(503).json({ error: "AI features are not configured" });
    }

    try {
      const ai = await classifyComplaint({
        title: req.body.title,
        description: req.body.description,
      });
      if (!ai) {
        return res.status(502).json({ error: "AI classification failed" });
      }
      res.json(ai);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ─── POST /api/ai/summarize/:id ──────────────────────────────────────────────
// Case managers, secretariat, and admins can ask the AI for a short brief on
// a long-running case. Staff cannot (privacy / scope).
router.post(
  "/summarize/:id",
  authenticate,
  authorize("casemanager", "secretariat", "admin"),
  async (req, res) => {
    if (!isAIEnabled()) {
      return res.status(503).json({ error: "AI features are not configured" });
    }

    try {
      const c = await Case.findById(req.params.id)
        .populate("activity.performedBy", "name");
      if (!c) return res.status(404).json({ error: "Case not found" });

      if (req.user.role === "casemanager" && c.assignedTo?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ error: "Access denied" });
      }

      const summary = await summarizeCase({
        title: c.title,
        description: c.description,
        activity: c.activity,
      });

      if (!summary) return res.status(502).json({ error: "AI summarisation failed" });
      res.json({ summary });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ─── POST /api/ai/suggest-response/:id ───────────────────────────────────────
// Drafts a reply the case manager can edit and post as a note.
router.post(
  "/suggest-response/:id",
  authenticate,
  authorize("casemanager", "secretariat", "admin"),
  async (req, res) => {
    if (!isAIEnabled()) {
      return res.status(503).json({ error: "AI features are not configured" });
    }

    try {
      const c = await Case.findById(req.params.id);
      if (!c) return res.status(404).json({ error: "Case not found" });

      if (req.user.role === "casemanager" && c.assignedTo?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ error: "Access denied" });
      }

      const draft = await suggestResponse({
        title: c.title,
        description: c.description,
        category: c.category,
        severity: c.severity,
        status: c.status,
      });

      if (!draft) return res.status(502).json({ error: "AI draft failed" });
      res.json({ draft });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

module.exports = router;
