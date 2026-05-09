const express = require("express");
const router = express.Router();
const { body, validationResult } = require("express-validator");
const User = require("../models/User");
const { authenticate, authorize } = require("../middleware/auth");

// GET /api/users — admin only
router.get("/", authenticate, authorize("admin", "secretariat"), async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/users/casemanagers — for assignment dropdown
router.get("/casemanagers", authenticate, authorize("secretariat", "admin"), async (req, res) => {
  try {
    const managers = await User.find({ role: "casemanager", isActive: true }).select("name email department");
    res.json(managers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/users/:id — admin edit user
router.patch(
  "/:id",
  authenticate,
  authorize("admin"),
  [
    body("name").optional().trim().notEmpty(),
    body("role").optional().isIn(["staff", "secretariat", "casemanager", "admin"]),
    body("department").optional().trim().notEmpty(),
    body("isActive").optional().isBoolean(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const allowed = ["name", "role", "department", "isActive"];
      const updates = Object.fromEntries(
        Object.entries(req.body).filter(([k]) => allowed.includes(k))
      );

      const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true });
      if (!user) return res.status(404).json({ error: "User not found" });
      res.json(user);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// DELETE /api/users/:id — soft delete (deactivate)
router.delete("/:id", authenticate, authorize("admin"), async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ error: "Cannot deactivate yourself" });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ message: "User deactivated", user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
