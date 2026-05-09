// mongo-init.js — runs once when the MongoDB container is first created.
//
// Important: do NOT seed application users here. Seeding through this file
// requires you to hand-write bcrypt hashes, which is error-prone — a wrong
// hash silently breaks login (returns 401 from /api/auth/login).
//
// Instead, application users are seeded by `backend/utils/seed.js`, which
// generates real bcrypt hashes via the same library the login route uses.
// On startup the backend checks whether the users collection is empty and,
// if so, runs the seed automatically. See backend/utils/autoSeed.js.

db = db.getSiblingDB("neoconnect");

print("✅ NeoConnect database created. Backend will seed users on first start.");
