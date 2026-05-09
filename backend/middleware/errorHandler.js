/**
 * errorHandler.js — Centralised async error handling.
 *
 * Two pieces:
 *
 *   1. asyncHandler(fn): wraps an async controller so that any thrown error
 *      (including AppError instances) propagates to the Express error handler
 *      instead of crashing or hanging.
 *
 *   2. errorHandler: the actual Express error-handling middleware. Maps
 *      AppError → its statusCode + message; any other error → 500 with a
 *      generic message (and the stack only in development).
 *
 *   3. AppError: small typed error class controllers throw to short-circuit
 *      a request with a specific HTTP code. Keeps controller code clean —
 *      no `return res.status(...).json(...)` boilerplate.
 *
 * Usage:
 *   throw new AppError(401, "Invalid email or password");
 *
 * In a route:
 *   router.post("/login", asyncHandler(authController.login));
 */

class AppError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

const errorHandler = (err, req, res, next) => {
  // Operational, expected errors thrown by controllers
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      ...(err.details && { details: err.details }),
    });
  }

  // Mongoose duplicate-key
  if (err.code === 11000) {
    return res.status(409).json({ error: "Resource already exists" });
  }

  // Mongoose validation
  if (err.name === "ValidationError") {
    return res.status(400).json({ error: err.message });
  }

  // JWT
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({ error: "Invalid token" });
  }
  if (err.name === "TokenExpiredError") {
    return res.status(401).json({ error: "Token expired" });
  }

  // Unexpected — log it, hide internals from the client in production
  console.error("[unhandled]", err);
  res.status(err.statusCode || 500).json({
    error: process.env.NODE_ENV === "development" ? err.message : "Internal server error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

module.exports = { AppError, asyncHandler, errorHandler };
