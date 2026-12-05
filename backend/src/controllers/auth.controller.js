import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';
import { env } from '../config/env.js';
import crypto from 'crypto';
import { prisma } from '../config/database.js';
// import { sendEmail } from '../utils/email.js'; // Uncomment when you have email setup

const REFRESH_COOKIE = 'refreshToken';

const refreshCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: env.NODE_ENV === 'production' ? 'strict' : 'lax',
  path: '/api/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

/* ---------- POST /auth/register ---------- */
export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.register(req.body);

  res
    .cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions)
    .status(201)
    .json({ user, accessToken });
});

/* ---------- POST /auth/login ---------- */
export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.login(req.body);

  res
    .cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions)
    .status(200)
    .json({ user, accessToken });
});

/* ---------- POST /auth/refresh ---------- */
export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE] || req.body?.refreshToken;
  const { user, accessToken, refreshToken } = await authService.refresh(token);

  res
    .cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions)
    .status(200)
    .json({ user, accessToken });
});

/* ---------- POST /auth/logout ---------- */
export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE] || req.body?.refreshToken;
  await authService.logout(token);
  res.clearCookie(REFRESH_COOKIE, { ...refreshCookieOptions, maxAge: 0 }).status(204).send();
});

/* ---------- POST /auth/logout-all ---------- */
export const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAll(req.user.id);
  res.clearCookie(REFRESH_COOKIE, { ...refreshCookieOptions, maxAge: 0 }).status(204).send();
});

/* ---------- GET /auth/me ---------- */
export const me = asyncHandler(async (req, res) => {
  const user = await authService.me(req.user.id);
  res.json({ user });
});

/* ---------- POST /auth/forgot-password ---------- */
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });

  // SECURITY: Always return a 200 success message, even if the email is not found.
  // This prevents attackers from figuring out which emails are registered.
  if (!user) {
    return res.json({ message: 'If an account with that email exists, a reset link has been sent.' });
  }

  // 1. Generate a secure random token
  const resetToken = crypto.randomBytes(32).toString('hex');
  // 2. Hash the token before saving to DB (in case DB is compromised)
  const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

  // 3. Save to user
  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetPasswordToken: resetTokenHash,
      resetPasswordExpires: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
    },
  });

  // 4. Send the email
  const resetUrl = `${env.CLIENT_URL}/reset-password/${resetToken}`;
  
  // If you have an email service set up, uncomment this:
  // await sendEmail({
  //   to: user.email,
  //   subject: 'Reset your Kaventra password',
  //   html: `<p>Click <a href="${resetUrl}">here</a> to reset your password. This link expires in 1 hour.</p>`,
  // });

  // For development: log it to the console so you can test it!
  console.log('\n--- PASSWORD RESET LINK ---');
  console.log(resetUrl);
  console.log('---------------------------\n');

  res.json({ message: 'If an account with that email exists, a reset link has been sent.' });
});

/* ---------- POST /auth/reset-password ---------- */
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  // 1. Hash the token the user provided to compare with the DB
  const resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');

  // 2. Find a user with this token AND check if it hasn't expired
  const user = await prisma.user.findFirst({
    where: {
      resetPasswordToken: resetTokenHash,
      resetPasswordExpires: { gt: new Date() }, // 'gt' means 'greater than' (i.e., not expired)
    },
  });

  if (!user) {
    return res.status(400).json({ message: 'Password reset token is invalid or has expired.' });
  }

  // 3. Hash the new password (assuming you have a bcrypt helper)
  const bcrypt = await import('bcryptjs'); // or use your existing hash utility
  const hashedPassword = await bcrypt.hash(password, 10);

  // 4. Update the user's password and clear the reset token
  await prisma.user.update({
    where: { id: user.id },
    data: {
      password: hashedPassword,
      resetPasswordToken: null,
      resetPasswordExpires: null,
    },
  });

  res.json({ message: 'Password reset successfully. You can now log in.' });
});
