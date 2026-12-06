import axios from 'axios';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../config/logger.js';

// 👇 Guard: fail fast if the key is missing
if (!env.PAYSTACK_SECRET_KEY) {
  throw new Error('PAYSTACK_SECRET_KEY is not set. Cannot initialize Paystack.');
}

const client = axios.create({
  baseURL: 'https://api.paystack.co',
  timeout: 20_000, // Increased to 20s — Paystack sometimes takes 8-10s during peak
  headers: {
    Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
    'Content-Type': 'application/json',
  },
});

/* ---------- helper: retry on network errors ---------- */
const withRetry = async (fn, retries = 1) => {
  try {
    return await fn();
  } catch (err) {
    const isNetworkError = !err.response; // No response = network timeout/DNS
    if (isNetworkError && retries > 0) {
      logger.warn({ attempt: retries }, 'Paystack request failed, retrying...');
      await new Promise((r) => setTimeout(r, 1000)); // Wait 1s before retry
      return withRetry(fn, retries - 1);
    }
    throw err;
  }
};

/* ---------- initialize ---------- */
const initialize = async ({ email, amount, reference, callback_url, metadata }) => {
  try {
    const { data } = await withRetry(() =>
      client.post('/transaction/initialize', {
        email,
        amount, // kobo
        reference,
        callback_url,
        metadata,
        channels: ['card', 'bank', 'ussd', 'bank_transfer'],
      })
    );

    if (!data.status) {
      throw new ApiError(502, data.message || 'Paystack initialize failed');
    }
    return data.data;
  } catch (err) {
    const message =
      err.response?.data?.message || err.message || 'Paystack initialization failed';
    logger.error({ err, reference, amount }, 'Paystack initialize error');
    throw new ApiError(502, message);
  }
};

/* ---------- verify ---------- */
const verify = async (reference) => {
  try {
    const { data } = await withRetry(() =>
      client.get(`/transaction/verify/${encodeURIComponent(reference)}`)
    );
    if (!data.status) {
      throw new ApiError(502, data.message || 'Paystack verify failed');
    }
    return data.data; // { status, amount, currency, reference, paid_at, ... }
  } catch (err) {
    const message = err.response?.data?.message || err.message || 'Paystack verify failed';
    logger.error({ err, reference }, 'Paystack verify error');
    throw new ApiError(502, message);
  }
};

/* ---------- refund (admin action) ---------- */
const refund = async ({ reference, amount }) => {
  const { data } = await client.post('/refund', {
    transaction: reference,
    ...(amount && { amount }),
  });
  if (!data.status) throw new ApiError(502, data.message || 'Refund failed');
  return data.data;
};

export const paystackService = { initialize, verify, refund };
