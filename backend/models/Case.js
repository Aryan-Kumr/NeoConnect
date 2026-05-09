const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema({
  action: {
    type: String,
    enum: [
      "submitted",
      "assigned",
      "note",
      "status_changed",
      "resolved",
      "escalated",
      "auto_escalated",
      "closed",
      "ai_classified",
      "ai_flagged_urgent",
    ],
    required: true,
  },
  message: { type: String, required: true },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  performedAt: { type: Date, default: Date.now },
});

// ─── AI classification subdocument ──────────────────────────────────────────
// Populated asynchronously after a case is submitted, by the agentic
// classifier in utils/aiClassifier.js. Always optional — the application
// works fine when AI is disabled or unreachable.
const aiClassificationSchema = new mongoose.Schema(
  {
    suggestedCategory: { type: String, default: null },
    categoryReason: { type: String, default: null },
    suggestedSeverity: { type: String, default: null },
    severityReason: { type: String, default: null },
    suggestedDepartment: { type: String, default: null },
    departmentReason: { type: String, default: null },
    summary: { type: String, default: null },
    urgent: { type: Boolean, default: false },
    urgentReason: { type: String, default: null },
    modelUsed: { type: String, default: null },
    classifiedAt: { type: Date, default: null },
  },
  { _id: false }
);

const caseSchema = new mongoose.Schema(
  {
    trackingId: { type: String, unique: true, required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, maxlength: 5000 },
    category: {
      type: String,
      enum: ["Safety", "Policy", "Facilities", "HR", "Other"],
      required: true,
    },
    department: { type: String, required: true },
    location: { type: String, required: true, trim: true },
    severity: {
      type: String,
      enum: ["Low", "Medium", "High"],
      required: true,
    },
    status: {
      type: String,
      enum: ["New", "Assigned", "In Progress", "Pending", "Resolved", "Escalated"],
      default: "New",
    },
    anonymous: { type: Boolean, default: false },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null, // null for anonymous
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    assignedAt: { type: Date, default: null },
    resolvedAt: { type: Date, default: null },
    escalated: { type: Boolean, default: false },
    escalatedAt: { type: Date, default: null },
    attachment: {
      filename: String,
      originalName: String,
      mimetype: String,
      size: Number,
      path: String,
    },
    activity: [activitySchema],

    // AI-derived metadata (filled in async after submission)
    aiClassification: { type: aiClassificationSchema, default: null },
  },
  { timestamps: true }
);

// Indexes for analytics queries
caseSchema.index({ status: 1 });
caseSchema.index({ department: 1 });
caseSchema.index({ category: 1 });
caseSchema.index({ assignedTo: 1 });
caseSchema.index({ createdAt: -1 });
caseSchema.index({ "aiClassification.urgent": 1 });

module.exports = mongoose.model("Case", caseSchema);
