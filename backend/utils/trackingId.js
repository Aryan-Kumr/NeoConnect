const Case = require("../models/Case");

/**
 * Generates a unique tracking ID in the format NEO-YYYY-NNN
 */
async function generateTrackingId() {
  const year = new Date().getFullYear();
  const prefix = `NEO-${year}-`;

  // Find the highest sequence number for this year
  const last = await Case.findOne(
    { trackingId: { $regex: `^${prefix}` } },
    { trackingId: 1 },
    { sort: { createdAt: -1 } }
  );

  let seq = 1;
  if (last) {
    const parts = last.trackingId.split("-");
    seq = parseInt(parts[2], 10) + 1;
  }

  return `${prefix}${String(seq).padStart(3, "0")}`;
}

module.exports = { generateTrackingId };
