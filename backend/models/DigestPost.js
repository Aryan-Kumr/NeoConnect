const mongoose = require("mongoose");

const digestPostSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    quarter: { type: String, required: true }, // e.g. "Q4 2024"
    summary: { type: String, required: true },
    outcome: { type: String, required: true },
    publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("DigestPost", digestPostSchema);
