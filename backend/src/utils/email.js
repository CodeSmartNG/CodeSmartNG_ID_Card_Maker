import { Resend } from 'resend';
import { env } from '../config/env.js';

// Initialize Resend only if the key exists
const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

export const sendEmail = async ({ to, subject, html }) => {
  if (!resend) {
    console.warn('⚠️ RESEND_API_KEY is missing. Email not sent.');
    return;
  }

  try {
    const data = await resend.emails.send({
      // Note: On the free tier, you MUST use onboarding@resend.dev as the sender
      from: 'Kaventra <onboarding@resend.dev>',
      to,
      subject,
      html,
    });
    console.log('✅ Email sent successfully:', data);
    return data;
  } catch (error) {
    console.error('❌ Failed to send email:', error);
    throw error;
  }
};
