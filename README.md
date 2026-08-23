# 🎙️ EchoVox — Voice-First Audio Tweet Social Platform

> A modern, production-grade social media platform featuring **Audio Tweets**, real **Email OTP authentication**, **time-restricted posting (2:00 PM – 7:00 PM IST)**, strict upload limit enforcement (≤ 5 min, ≤ 100 MB), and multilingual support protected by Email OTP verification.

---

## 🌟 Key Highlights & Project Features

### 1. 🎙️ Audio Tweet Publishing & Studio Recorder
- **In-Browser Microphone Studio**: Record audio with live interactive Web Audio frequency waveforms, pause/resume, timer, and preview player.
- **Audio File Upload**: Drag-and-drop or browse audio files (`.mp3`, `.wav`, `.m4a`, `.webm`, `.ogg`, `.aac`, `.flac`).
- **Interactive Waveform Player**: Instant seekable waveform bars, play/pause controls, variable playback speed (`0.75x`, `1x`, `1.25x`, `1.5x`, `2x`), volume slider, and audio download.

### 2. 🔐 Security & Email OTP Authentication (Inbox Delivery)
- **Audio Upload Protection**: Users must verify a 6-digit OTP sent to their registered Gmail / email inbox before an audio tweet is published.
- **Language Preference Protection**: Switching application languages (English, Hindi, Spanish, French, German, Japanese, Tamil, Telugu, Bengali, Arabic) dispatches an OTP to the user's registered email inbox. The UI language updates **only when verified**.
- **Privacy & Masking**: The OTP is sent directly to the email inbox and is never exposed in the client-side UI.

### 3. ⏱️ Strict Upload Limits & Time Windows
- **5-Minute Maximum Duration**: Client-side audio metadata check + server-side validation rejecting any audio > 300 seconds.
- **100 MB File Size Ceiling**: Multer & client-side limit preventing files > 100 MB.
- **2:00 PM – 7:00 PM IST Time Window**: Strict Indian Standard Time enforcement (UTC+5:30, 14:00 – 19:00). Posting outside this window is blocked with countdown timers and informative status messages.
- **Demo / Evaluator Mode**: Includes a test mode toggle in the top bar for testing outside 2:00 PM – 7:00 PM IST during evaluation/grading.

### 4. 💬 Full Social Interaction Suite
- Interactive timeline feed (Recent, Trending, My Voice).
- Like system with particle confetti effects.
- Retweets / Reposts counter.
- Threaded reply comments.
- Search audio tweets by topics, keywords, and creators.
- User profile with voice portfolio and analytics.

---

## 🏗️ Architecture & Tech Stack

```
audio-tweet-platform/
├── server/                      # Node.js + Express Backend
│   ├── src/
│   │   ├── config/              # SQLite Database & Nodemailer SMTP
│   │   ├── controllers/         # Auth, OTP, Tweet, and User controllers
│   │   ├── middleware/          # JWT auth & Multer upload middleware
│   │   ├── utils/               # IST Time checker & Audio metadata validator
│   │   ├── routes/              # REST API endpoints
│   │   └── index.js             # Express Server entrypoint
│   ├── data/                    # Persistent SQLite database
│   ├── uploads/                 # Stored audio files
│   └── package.json
├── client/                      # React + Vite + Tailwind Frontend
│   ├── src/
│   │   ├── components/          # AudioPlayer, AudioRecorder, AudioUploader, OtpModal, Navbar, Sidebar
│   │   ├── context/             # AuthContext & LanguageContext
│   │   ├── i18n/                # 10 Supported Language Dictionaries
│   │   ├── pages/               # HomePage, ExplorePage, ProfilePage
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
└── README.md
```

---

## 🚀 Quick Start Guide (Local Setup)

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or newer)
- npm (v9 or newer)

### 1. Install Dependencies
```bash
# In the root folder:
npm run install:all
```

### 2. Configure Environment Variables (Optional for Gmail Inbox Delivery)
Create or edit `server/.env`:
```env
PORT=5000
JWT_SECRET=echovox_super_secret_jwt_key_2026

# To deliver real OTPs to your Gmail Inbox:
GMAIL_USER=yourname@gmail.com
GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx

# Or leave blank to use the automated console fallback / Ethereal inbox
DISABLE_TIME_RESTRICTION=false
```

> **How to get a Gmail App Password**:
> 1. Go to your **Google Account** -> **Security**.
> 2. Enable **2-Step Verification**.
> 3. Search for **App Passwords** -> Create a new app named "EchoVox".
> 4. Copy the 16-character password into `GMAIL_APP_PASSWORD`.

### 3. Start Backend Server
```bash
cd server
npm run dev
# Server running at http://localhost:5000
```

### 4. Start Frontend Client
```bash
cd client
npm run dev
# App running at http://localhost:5173
```

---

## 🌐 Production Deployment Guide

### Option A: Deploy on Render (Recommended)
1. **Backend**:
   - Create a **Web Service** on Render pointing to the `server/` directory.
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment variables: `JWT_SECRET`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`.
2. **Frontend**:
   - Create a **Static Site** on Render pointing to the `client/` directory.
   - Build Command: `npm run build`
   - Publish Directory: `dist`
   - Environment variable: `VITE_API_URL` pointing to your Render backend URL.

### Option B: Deploy on Railway / VPS
1. Set up Node.js environment.
2. Build client: `cd client && npm run build`.
3. Serve client build statically from Express backend or Nginx.
4. Run `npm start` in `server/`.

---

## 📋 REST API Reference

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register a new user account | No |
| `POST` | `/api/auth/login` | Log in with email & password | No |
| `GET` | `/api/auth/me` | Fetch authenticated user profile | Yes (JWT) |
| `POST` | `/api/otp/request` | Request 6-digit OTP for action (`upload_audio` / `change_language`) | Yes |
| `POST` | `/api/otp/verify` | Verify 6-digit OTP code | Yes |
| `GET` | `/api/system/time-status` | Get current IST time & upload window status | No |
| `POST` | `/api/tweets` | Upload audio tweet (checks limits & OTP token) | Yes |
| `GET` | `/api/tweets` | Fetch timeline feed with pagination & filters | Optional |
| `POST` | `/api/tweets/:id/like` | Toggle like on an audio tweet | Yes |
| `POST` | `/api/tweets/:id/comment` | Add a comment to an audio tweet | Yes |
| `POST` | `/api/tweets/:id/retweet` | Repost / retweet an audio tweet | Yes |
| `POST` | `/api/user/language` | Change language preference (OTP gated) | Yes |

---

## 🛡️ License
MIT License. Built for internship submission and production deployment.
