const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { AppError } = require("./errorHandler");

const COOKIE_NAME = "neo_token";

/**
 * Extract the JWT from either the httpOnly cookie (preferred) or the
 * Authorization header (legacy / API-client friendly).
 */
function extractToken(req) {
  if (req.cookies && req.cookies[COOKIE_NAME]) {
    return req.cookies[COOKIE_NAME];
  }
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) {
    return header.slice(7);
  }
  return null;
}

/**
 * Verifies JWT and attaches req.user. Throws AppError so the central error
 * handler shapes the response.
 */
async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError(401, "Authentication required");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");
    if (!user || !user.isActive) {
      throw new AppError(401, "User not found or inactive");
    }

    req.user = user;
    next();
  } catch (err) {
    // jwt errors are handled centrally; AppError too.
    next(err);
  }
}

/**
 * Role gate — usage: authorize("admin", "secretariat")
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError(401, "Not authenticated"));
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(403, `Access denied. Required role(s): ${roles.join(", ")}`)
      );
    }
    next();
  };
}

module.exports = { authenticate, authorize };
