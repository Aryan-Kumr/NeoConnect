const mongoose = require("mongoose");

const minutesSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    date: { type: Date, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    file: {
      filename: String,
      originalName: String,
      size: Number,
      path: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("MeetingMinutes", minutesSchema);
