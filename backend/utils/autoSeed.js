/**
 * autoSeed.js — Idempotent seed runner.
 *
 * Called once at backend startup. If the User collection is empty, it runs
 * the seed script. If users already exist, it's a no-op. Safe to call on
 * every boot.
 *
 * Why this exists: the previous mongo-init.js seeded users with a hand-typed
 * bcrypt hash that didn't actually correspond to any password — every login
 * silently returned 401. Seeding from inside the Node.js process means we use
 * the same bcryptjs library as the login route, so hashes are always valid.
 */

const User = require("../models/User");

async function autoSeedIfEmpty() {
  try {
    const count = await User.estimatedDocumentCount();
    if (count > 0) {
      console.log(`👤 Users collection has ${count} record(s) — skipping auto-seed.`);
      return;
    }
    console.log("🌱 Users collection empty — running first-time seed…");

    // Defer require so the seed script only runs when needed.
    // The seed module exits the process at the end when run as a CLI; here
    // we want to import its function instead.
    const { seedFirstRun } = require("./seed");
    await seedFirstRun();
    console.log("✅ Auto-seed complete. Demo credentials are documented in README.md.");
  } catch (err) {
    console.error("⚠️  Auto-seed failed (non-fatal):", err.message);
  }
}

module.exports = { autoSeedIfEmpty };
