import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';
import { env } from '../config/env.js';
import crypto from 'crypto';
import { prisma } from '../config/database.js';
import bcrypt from 'bcryptjs'; 
import { sendEmail } from '../utils/email.js'; // 👈 UNCOMMENTED THIS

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

  if (!user) {
    return res.json({ message: 'If an account with that email exists, a reset link has been sent.' });
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetPasswordToken: resetTokenHash,
      resetPasswordExpires: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  const resetUrl = `${env.CLIENT_URL}/reset-password/${resetToken}`;
  
  // 👇 THIS IS NOW UNCOMMENTED AND ACTIVE
  await sendEmail({
    to: user.email,
    subject: 'Reset your Kaventra password',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Reset your password</h2>
        <p>You requested a password reset for your Kaventra Technologies account.</p>
        <p>Click the button below to set a new password. This link expires in 1 hour.</p>
        <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background-color: #4f46e5; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 16px 0;">
          Reset Password
        </a>
        <p style="color: #64748b; font-size: 14px;">If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  // Still log it to the console (helpful for debugging)
  console.log('\n--- PASSWORD RESET LINK ---');
  console.log(resetUrl);
  console.log('---------------------------\n');

  res.json({ message: 'If an account with that email exists, a reset link has been sent.' });
});

/* ---------- POST /auth/reset-password ---------- */
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  const resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const user = await prisma.user.findFirst({
    where: {
      resetPasswordToken: resetTokenHash,
      resetPasswordExpires: { gt: new Date() },
    },
  });

  if (!user) {
    return res.status(400).json({ message: 'Password reset token is invalid or has expired.' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: hashedPassword,
      resetPasswordToken: null,
      resetPasswordExpires: null,
    },
  });

  res.json({ message: 'Password reset successfully. You can now log in.' });
});
