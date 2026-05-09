require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectDB = require("./db");
const User = require("../models/User");
const Case = require("../models/Case");
const Poll = require("../models/Poll");
const DigestPost = require("../models/DigestPost");

async function seed() {
  // Only connect if not already connected (e.g., when called from autoSeed
  // the backend has already established the connection).
  if (mongoose.connection.readyState === 0) {
    await connectDB();
  }
  console.log("🌱 Seeding database…");

  // Clear existing
  await Promise.all([
    User.deleteMany({}),
    Case.deleteMany({}),
    Poll.deleteMany({}),
    DigestPost.deleteMany({}),
  ]);

  const hash = await bcrypt.hash("Password123!", 10);

  // ─── Users ─────────────────────────────────────────────────────────────────
  const [admin, secretariat, cm1, cm2, staff] = await User.insertMany([
    { name: "IT Admin", email: "admin@neoconnect.com", password: hash, role: "admin", department: "IT" },
    { name: "Priya R.", email: "secretariat@neoconnect.com", password: hash, role: "secretariat", department: "Management" },
    { name: "Sarah K.", email: "sarah@neoconnect.com", password: hash, role: "casemanager", department: "HR" },
    { name: "Marcus T.", email: "marcus@neoconnect.com", password: hash, role: "casemanager", department: "Operations" },
    { name: "John Staff", email: "staff@neoconnect.com", password: hash, role: "staff", department: "Engineering" },
  ]);

  console.log("✅ Users seeded");

  // ─── Cases ─────────────────────────────────────────────────────────────────
  const now = new Date();
  const daysAgo = (d) => new Date(now - d * 86400000);

  await Case.insertMany([
    {
      trackingId: "NEO-2025-001",
      title: "Broken HVAC in Building C",
      description: "The air conditioning in the engineering wing has been broken for 3 weeks.",
      category: "Facilities", department: "Engineering", location: "Building C, Floor 2",
      severity: "High", status: "Escalated", anonymous: false, submittedBy: staff._id,
      assignedTo: cm1._id, assignedAt: daysAgo(12), escalated: true, escalatedAt: daysAgo(1),
      activity: [
        { action: "submitted", message: "Case submitted", performedBy: staff._id, performedAt: daysAgo(12) },
        { action: "assigned", message: "Assigned to Sarah K.", performedBy: secretariat._id, performedAt: daysAgo(12) },
        { action: "auto_escalated", message: "Auto-escalated after 7 working days without response.", performedBy: null, performedAt: daysAgo(1) },
      ],
      createdAt: daysAgo(12),
    },
    {
      trackingId: "NEO-2025-002",
      title: "Unpaid overtime policy unclear",
      description: "The policy on overtime compensation is not clearly communicated to the sales team.",
      category: "HR", department: "Sales", location: "HQ",
      severity: "Medium", status: "In Progress", anonymous: false, submittedBy: staff._id,
      assignedTo: cm2._id, assignedAt: daysAgo(8),
      activity: [
        { action: "submitted", message: "Case submitted", performedBy: staff._id, performedAt: daysAgo(8) },
        { action: "assigned", message: "Assigned to Marcus T.", performedBy: secretariat._id, performedAt: daysAgo(8) },
        { action: "note", message: "Reviewing policy documentation", performedBy: cm2._id, performedAt: daysAgo(5) },
      ],
      createdAt: daysAgo(8),
    },
    {
      trackingId: "NEO-2025-003",
      title: "Fire exit blocked in warehouse",
      description: "Fire exit on the north side of Warehouse A has been blocked by pallets.",
      category: "Safety", department: "Operations", location: "Warehouse A",
      severity: "High", status: "Resolved", anonymous: true, submittedBy: null,
      assignedTo: cm1._id, assignedAt: daysAgo(10), resolvedAt: daysAgo(7),
      activity: [
        { action: "submitted", message: "Anonymous case submitted", performedBy: null, performedAt: daysAgo(10) },
        { action: "assigned", message: "Assigned to Sarah K.", performedBy: secretariat._id, performedAt: daysAgo(10) },
        { action: "resolved", message: "Pallets removed, safety audit scheduled", performedBy: cm1._id, performedAt: daysAgo(7) },
      ],
      createdAt: daysAgo(10),
    },
    {
      trackingId: "NEO-2025-004",
      title: "Remote work policy revision needed",
      description: "The current remote work policy is outdated and doesn't account for hybrid workers.",
      category: "Policy", department: "Marketing", location: "All",
      severity: "Low", status: "New", anonymous: false, submittedBy: staff._id,
      createdAt: daysAgo(5),
      activity: [{ action: "submitted", message: "Case submitted", performedBy: staff._id, performedAt: daysAgo(5) }],
    },
    {
      trackingId: "NEO-2025-005",
      title: "Cafeteria food quality declined",
      description: "Since the vendor change in December, food quality has significantly declined.",
      category: "Facilities", department: "All", location: "Main Campus",
      severity: "Low", status: "New", anonymous: false, submittedBy: staff._id,
      createdAt: daysAgo(2),
      activity: [{ action: "submitted", message: "Case submitted", performedBy: staff._id, performedAt: daysAgo(2) }],
    },
    {
      trackingId: "NEO-2025-006",
      title: "Lack of mental health support",
      description: "The company's EAP program is not well advertised. More proactive support needed.",
      category: "HR", department: "Engineering", location: "All",
      severity: "High", status: "Assigned", anonymous: true, submittedBy: null,
      assignedTo: cm2._id, assignedAt: daysAgo(4),
      activity: [
        { action: "submitted", message: "Anonymous case submitted", performedBy: null, performedAt: daysAgo(4) },
        { action: "assigned", message: "Assigned to Marcus T.", performedBy: secretariat._id, performedAt: daysAgo(4) },
      ],
      createdAt: daysAgo(4),
    },
    {
      trackingId: "NEO-2025-007",
      title: "Safety training overdue for Q1",
      description: "Q1 mandatory safety training certifications have lapsed for 40% of operations staff.",
      category: "Safety", department: "Operations", location: "All Sites",
      severity: "Medium", status: "In Progress", anonymous: false, submittedBy: staff._id,
      assignedTo: cm1._id, assignedAt: daysAgo(6),
      activity: [
        { action: "submitted", message: "Case submitted", performedBy: staff._id, performedAt: daysAgo(6) },
        { action: "note", message: "Training schedule being coordinated", performedBy: cm1._id, performedAt: daysAgo(3) },
      ],
      createdAt: daysAgo(6),
    },
  ]);

  console.log("✅ Cases seeded");

  // ─── Polls ─────────────────────────────────────────────────────────────────
  await Poll.insertMany([
    {
      question: "How satisfied are you with the current hybrid work policy?",
      createdBy: secretariat._id,
      isActive: true,
      options: [
        { text: "Very Satisfied", votes: [] },
        { text: "Satisfied", votes: [] },
        { text: "Neutral", votes: [] },
        { text: "Dissatisfied", votes: [] },
      ],
    },
    {
      question: "Which benefit would you prioritize for the 2025 package?",
      createdBy: secretariat._id,
      isActive: true,
      options: [
        { text: "Additional Leave Days", votes: [] },
        { text: "Better Healthcare Coverage", votes: [] },
        { text: "Flexible Hours", votes: [] },
        { text: "Gym Membership", votes: [] },
      ],
    },
  ]);

  console.log("✅ Polls seeded");

  // ─── Digest Posts ──────────────────────────────────────────────────────────
  await DigestPost.insertMany([
    {
      title: "Fire Safety Overhaul — Warehouse A",
      quarter: "Q4 2024",
      summary: "After multiple reports flagged fire safety concerns in Warehouse A, management commissioned a full safety audit. All exits are now clearly marked, emergency lighting installed, and monthly walkthroughs scheduled.",
      outcome: "6 fire exits cleared, new signage installed, monthly audit schedule created",
      publishedBy: secretariat._id,
      publishedAt: new Date("2024-12-01"),
    },
    {
      title: "Flexible Hours Policy Introduced",
      quarter: "Q3 2024",
      summary: "Staff feedback consistently indicated rigid 9–5 hours were reducing morale and productivity. The People team reviewed 47 submissions across 8 departments and launched a new core hours policy.",
      outcome: "Core hours: 10am–3pm. 87% staff satisfaction increase in follow-up survey",
      publishedBy: secretariat._id,
      publishedAt: new Date("2024-09-01"),
    },
    {
      title: "Mental Wellness EAP Relaunch",
      quarter: "Q2 2024",
      summary: "Analysis of anonymous feedback revealed low awareness of mental health resources. HR relaunched the Employee Assistance Program with dedicated intranet pages and manager training.",
      outcome: "EAP engagement up 340% in 3 months post-relaunch",
      publishedBy: secretariat._id,
      publishedAt: new Date("2024-06-01"),
    },
  ]);

  console.log("✅ Digest posts seeded");

  console.log("\n🎉 Seeding complete!\n");
  console.log("Default credentials (all use Password123!):");
  console.log("  admin@neoconnect.com       — Admin");
  console.log("  secretariat@neoconnect.com — Secretariat");
  console.log("  sarah@neoconnect.com       — Case Manager");
  console.log("  staff@neoconnect.com       — Staff\n");
}

/**
 * Programmatic entry point for autoSeed — uses the existing mongoose
 * connection and does NOT exit the process.
 */
async function seedFirstRun() {
  await seed();
}

// CLI entry point — only runs when this file is invoked directly (npm run seed)
if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { seedFirstRun };
