# Kaventra Technologies — ID Card Maker

> The easiest way to design, pay for, and issue professional ID cards for schools, staff, and organizations in Nigeria.

![Status](https://img.shields.io/badge/status-live-success)
![Node Version](https://img.shields.io/badge/node-20.x-blue)
![License](https://img.shields.io/badge/license-MIT-green)

Kaventra Technologies is a full-stack SaaS platform that allows organizations to bulk-import members, design professional front-and-back ID cards, collect payments securely via Paystack, and generate print-ready PDFs with cryptographic QR verification.

---

## 🚀 Live Demo

- **Frontend:** [codesmartngidcardmaker-frontend.vercel.app](https://codesmartngidcardmaker-frontend.vercel.app/)
- **Backend API:** [codesmartng-backend.onrender.com](https://codesmartng-backend.onrender.com/)
- **Health Check:** [/health](https://codesmartng-backend.onrender.com/health)

---

## ✨ Features

- **🔐 Secure Authentication** — JWT access tokens with HTTP-only refresh token rotation.
- **🏢 Multi-Tenant Architecture** — Organizations can invite staff with role-based access (ADMIN / STAFF).
- **👥 Member Management** — Bulk import members via CSV, upload photos, and store NIN/TIN for verification.
- **🎨 Card Designer** — Live preview with 3 templates (Classic, Modern, Minimal) and Front/Back toggle.
- **💳 Instant Payments** — Seamless Paystack integration with webhook confirmation and automatic refunds.
- **📄 2-Page PDF Generation** — Print-ready CR80-sized PDFs (front + back) generated on-demand.
- **📱 QR Verification** — Every card has a unique QR code that opens a public verification page.
- **📧 Automated Emails** — Password reset and "Card Ready" notifications via Resend.
- **☁️ Cloud Storage** — Uploads via Cloudinary / AWS S3 (with local fallback for dev).

---

## 🛠️ Tech Stack

### Frontend
- **React 18** + **Vite** — Fast, modern build tooling.
- **Tailwind CSS** — Utility-first styling with custom design system.
- **React Router v6** — Client-side routing with protected/public routes.
- **Axios** — With custom interceptors for token refresh queuing.
- **Lucide Icons** — For crisp, consistent iconography.

### Backend
- **Node.js 20** + **Express** — REST API server.
- **Prisma ORM** — Type-safe database access.
- **PostgreSQL (Neon)** — Serverless Postgres with connection pooling.
- **Zod** — Runtime validation for request bodies and environment variables.
- **PDF-Lib** — For generating CR80-size ID card PDFs programmatically.
- **QRCode** — For embedding verification links into card designs.

### Infrastructure
- **Vercel** — Frontend hosting.
- **Render** — Backend hosting.
- **Neon** — Database hosting.
- **Cloudinary / AWS S3** — Object storage for member photos and PDFs.
- **Resend** — Transactional emails.
- **Paystack** — Payment processing.

---

## 📁 Project Structure
