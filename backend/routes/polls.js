const express = require("express");
const router = express.Router();
const { body, validationResult } = require("express-validator");
const Poll = require("../models/Poll");
const { authenticate, authorize } = require("../middleware/auth");

// GET /api/polls — all polls
router.get("/", authenticate, async (req, res) => {
  try {
    const polls = await Poll.find()
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });

    // Return vote counts without exposing who voted (for non-admins)
    const sanitized = polls.map((p) => {
      const obj = p.toObject();
      const userVotedOption = obj.options.findIndex((o) =>
        o.votes.some((v) => v.toString() === req.user._id.toString())
      );
      obj.options = obj.options.map((o) => ({
        _id: o._id,
        text: o.text,
        voteCount: o.votes.length,
      }));
      obj.userVotedOption = userVotedOption;
      obj.totalVotes = obj.options.reduce((s, o) => s + o.voteCount, 0);
      return obj;
    });

    res.json(sanitized);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/polls — create poll (secretariat/admin)
router.post(
  "/",
  authenticate,
  authorize("secretariat", "admin"),
  [
    body("question").trim().notEmpty().isLength({ max: 500 }),
    body("options").isArray({ min: 2 }).withMessage("At least 2 options required"),
    body("options.*.text").trim().notEmpty(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { question, options } = req.body;
      const poll = await Poll.create({
        question,
        options: options.map((o) => ({ text: o.text, votes: [] })),
        createdBy: req.user._id,
      });
      res.status(201).json(poll);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// POST /api/polls/:id/vote — cast a vote
router.post("/:id/vote", authenticate, async (req, res) => {
  try {
    const { optionIndex } = req.body;
    const poll = await Poll.findById(req.params.id);

    if (!poll) return res.status(404).json({ error: "Poll not found" });
    if (!poll.isActive) return res.status(400).json({ error: "Poll is closed" });

    // Check if already voted
    const alreadyVoted = poll.options.some((o) =>
      o.votes.some((v) => v.toString() === req.user._id.toString())
    );
    if (alreadyVoted) return res.status(400).json({ error: "You have already voted" });

    if (optionIndex < 0 || optionIndex >= poll.options.length) {
      return res.status(400).json({ error: "Invalid option" });
    }

    poll.options[optionIndex].votes.push(req.user._id);
    await poll.save();

    res.json({ message: "Vote cast successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/polls/:id/close — close a poll
router.patch("/:id/close", authenticate, authorize("secretariat", "admin"), async (req, res) => {
  try {
    const poll = await Poll.findByIdAndUpdate(
      req.params.id,
      { isActive: false, closedAt: new Date() },
      { new: true }
    );
    if (!poll) return res.status(404).json({ error: "Poll not found" });
    res.json(poll);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
