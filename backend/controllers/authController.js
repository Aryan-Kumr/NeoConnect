/**
 * authController.js — HTTP layer over the auth service.
 *
 * Each handler is a thin shell: parse the request (already validated by
 * the validate middleware), call the service, set cookies/headers, return
 * JSON. No business logic lives here.
 */

const authService = require("../services/authService");
const { asyncHandler } = require("../middleware/errorHandler");

const COOKIE_NAME = "neo_token";

const login = asyncHandler(async (req, res) => {
  const { token, user } = await authService.login(req.body);

  // Ship the JWT as an httpOnly cookie. The frontend can't read it, which
  // means it's immune to JS-context exfiltration via XSS. We still include
  // the token in the JSON body so existing clients that read from the
  // body keep working during the migration period.
  res.cookie(COOKIE_NAME, token, authService.buildCookieOptions());

  res.json({ token, user });
});

const me = asyncHandler(async (req, res) => {
  // req.user is set by the authenticate middleware
  res.json({ user: req.user });
});

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json(result);
});

const logout = asyncHandler(async (req, res) => {
  res.clearCookie(COOKIE_NAME, { path: "/" });
  res.json({ ok: true });
});

module.exports = { login, me, register, logout };
