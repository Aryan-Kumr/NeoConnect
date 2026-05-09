const cron = require("node-cron");
const Case = require("../models/Case");

/**
 * Calculates working days between two dates (Mon–Fri, no holidays).
 */
function workingDaysBetween(start, end) {
  let count = 0;
  const cur = new Date(start);
  while (cur <= end) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) count++;
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

/**
 * Runs every day at 08:00 to check for cases that have breached the 7-working-day SLA.
 * - If a case is Assigned or In Progress and the assigned date is > 7 working days ago
 *   with no case manager response, it is escalated.
 */
const escalationJob = cron.schedule(
  "0 8 * * 1-5", // 08:00 Mon–Fri
  async () => {
    console.log("⏰ Running escalation check…");
    try {
      const now = new Date();

      const candidates = await Case.find({
        status: { $in: ["Assigned", "In Progress", "Pending"] },
        escalated: { $ne: true },
        assignedAt: { $exists: true, $ne: null },
      });

      let escalatedCount = 0;

      for (const c of candidates) {
        const wdays = workingDaysBetween(c.assignedAt, now);
        if (wdays >= 7) {
          c.status = "Escalated";
          c.escalated = true;
          c.escalatedAt = now;
          c.activity.push({
            action: "auto_escalated",
            message: `Auto-escalated after ${wdays} working days without response.`,
            performedBy: null,
            performedAt: now,
          });
          await c.save();
          escalatedCount++;
          console.log(`  ⚠ Escalated: ${c.trackingId} (${wdays} working days)`);
        }
      }

      console.log(
        `✅ Escalation check complete — ${escalatedCount} case(s) escalated.`
      );
    } catch (err) {
      console.error("❌ Escalation job error:", err.message);
    }
  },
  { scheduled: false } // started manually in server.js
);

module.exports = escalationJob;
