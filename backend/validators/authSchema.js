/**
 * Auth validation schemas.
 *
 * We use Zod instead of express-validator because it gives us:
 *  - Strongly-typed parsed values (we don't have to re-read req.body)
 *  - Clean error structure that's easy to map to HTTP responses
 *  - The same schemas can later be shared with the frontend if we publish
 *    a small types package.
 */

const { z } = require("zod");

const loginSchema = z.object({
  email: z
    .string({ required_error: "Email is required" })
    .trim()
    .toLowerCase()
    .email("Enter a valid email address"),
  password: z
    .string({ required_error: "Password is required" })
    .min(1, "Password is required"),
});

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
  role: z.enum(["staff", "secretariat", "casemanager", "admin"]),
  department: z.string().trim().min(1, "Department is required"),
});

module.exports = { loginSchema, registerSchema };
