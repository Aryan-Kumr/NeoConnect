/**
 * validate.js — Zod-driven request validation middleware.
 *
 * Usage:
 *   router.post("/login", validate(loginSchema), authController.login);
 *
 * On failure responds with 400 and a `details` object keyed by field name,
 * which the frontend can render inline next to each input.
 */

function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = {};
      for (const issue of result.error.issues) {
        const key = issue.path.join(".") || "_";
        if (!details[key]) details[key] = issue.message;
      }
      return res.status(400).json({
        error: "Validation failed",
        details,
      });
    }
    // Replace req.body with the parsed (trimmed/coerced) values.
    req.body = result.data;
    next();
  };
}

module.exports = validate;
