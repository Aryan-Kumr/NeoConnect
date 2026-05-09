/**
 * /api/auth — Authentication routes.
 * Routes are intentionally thin — they wire validation → middleware →
 * controller. All real logic is in controllers/services.
 */

const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const validate = require("../middleware/validate");
const { authenticate, authorize } = require("./../middleware/auth");
const { loginSchema, registerSchema } = require("../validators/authSchema");

router.post("/login", validate(loginSchema), authController.login);
router.get("/me", authenticate, authController.me);
router.post("/logout", authController.logout);
router.post(
  "/register",
  authenticate,
  authorize("admin"),
  validate(registerSchema),
  authController.register
);

module.exports = router;
