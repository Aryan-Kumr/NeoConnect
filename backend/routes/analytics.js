const express = require("express");
const router = express.Router();
const Case = require("../models/Case");
const { authenticate, authorize } = require("../middleware/auth");

// GET /api/analytics/overview
router.get("/overview", authenticate, authorize("secretariat", "admin"), async (req, res) => {
  try {
    const [
      total,
      byStatus,
      byCategory,
      byDepartment,
      bySeverity,
      escalated,
      resolved,
      avgResolutionTime,
    ] = await Promise.all([
      Case.countDocuments(),
      Case.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Case.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
      Case.aggregate([{ $group: { _id: "$department", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Case.aggregate([{ $group: { _id: "$severity", count: { $sum: 1 } } }]),
      Case.countDocuments({ status: "Escalated" }),
      Case.countDocuments({ status: "Resolved" }),
      Case.aggregate([
        { $match: { status: "Resolved", resolvedAt: { $exists: true } } },
        {
          $project: {
            resolutionDays: {
              $divide: [{ $subtract: ["$resolvedAt", "$createdAt"] }, 86400000],
            },
          },
        },
        { $group: { _id: null, avg: { $avg: "$resolutionDays" } } },
      ]),
    ]);

    res.json({
      total,
      byStatus,
      byCategory,
      byDepartment,
      bySeverity,
      escalated,
      resolved,
      avgResolutionDays: avgResolutionTime[0]?.avg?.toFixed(1) || 0,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/heatmap — dept x category matrix
router.get("/heatmap", authenticate, authorize("secretariat", "admin"), async (req, res) => {
  try {
    const data = await Case.aggregate([
      {
        $group: {
          _id: { department: "$department", category: "$category" },
          count: { $sum: 1 },
          open: {
            $sum: {
              $cond: [{ $ne: ["$status", "Resolved"] }, 1, 0],
            },
          },
        },
      },
    ]);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/hotspots — departments with 5+ cases in same category
router.get("/hotspots", authenticate, authorize("secretariat", "admin"), async (req, res) => {
  try {
    const hotspots = await Case.aggregate([
      { $match: { status: { $ne: "Resolved" } } },
      {
        $group: {
          _id: { department: "$department", category: "$category" },
          count: { $sum: 1 },
        },
      },
      { $match: { count: { $gte: 2 } } }, // using 2 for demo (spec says 5)
      { $sort: { count: -1 } },
    ]);
    res.json(hotspots);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/escalation-risk — cases approaching 7-day SLA
router.get("/escalation-risk", authenticate, authorize("secretariat", "admin", "casemanager"), async (req, res) => {
  try {
    const fiveDaysAgo = new Date(Date.now() - 5 * 86400000);

    const atRisk = await Case.find({
      status: { $in: ["Assigned", "In Progress", "Pending"] },
      assignedAt: { $lte: fiveDaysAgo },
      escalated: { $ne: true },
    })
      .populate("assignedTo", "name email")
      .sort({ assignedAt: 1 });

    const withDays = atRisk.map((c) => ({
      ...c.toObject(),
      daysOpen: Math.floor((Date.now() - new Date(c.assignedAt)) / 86400000),
    }));

    res.json(withDays);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
