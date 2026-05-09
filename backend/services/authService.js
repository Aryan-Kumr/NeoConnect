/**
 * authService.js — Auth business logic, decoupled from HTTP.
 *
 * Controllers stay thin: they parse the request, call the service, and
 * shape the response. The service handles password verification, token
 * generation, and the "should this user be allowed in" decision.
 *
 * Exporting plain functions (no class) keeps testing trivial — you can
 * mock `User` with a stub and assert the service's behaviour in isolation.
 */

const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { AppError } = require("../middleware/errorHandler");

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

function signToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

function publicUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
  };
}

/**
 * Authenticate a user by email + password.
 * Throws AppError(401) on any failure — never reveals whether the email
 * existed (avoids account-enumeration).
 */
async function login({ email, password }) {
  const user = await User.findOne({ email, isActive: true }).select("+password");

  // Always run bcrypt.compare even when the user is not found, to avoid the
  // timing-difference between "user exists" and "user does not exist" that
  // can be used for account enumeration. We compare against a dummy hash.
  const ok = user
    ? await user.comparePassword(password)
    : await User.prototype.comparePassword.call(
        { password: "$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidi" },
        password
      );

  if (!user || !ok) {
    throw new AppError(401, "Invalid email or password");
  }

  user.lastLogin = new Date();
  await user.save();

  return {
    token: signToken(user._id),
    user: publicUser(user),
  };
}

/**
 * Create a new user. Caller is expected to enforce that this is admin-only
 * at the route layer.
 */
async function register({ name, email, password, role, department }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError(409, "Email already registered");
  }

  const user = await User.create({ name, email, password, role, department });
  return { user: publicUser(user) };
}

/**
 * Build the cookie options used to ship the JWT to the browser.
 * httpOnly + sameSite + secure-in-production = standard production hardening.
 */
function buildCookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "lax" : "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  };
}

module.exports = { login, register, signToken, publicUser, buildCookieOptions };
