const express = require('express');
const router = express.Router();

const { authenticateToken, optionalToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

const authController = require('../controllers/authController');
const otpController = require('../controllers/otpController');
const tweetController = require('../controllers/tweetController');
const userController = require('../controllers/userController');
const { checkAudioUploadTimeWindow } = require('../utils/timeCheck');

// --- Health & System Status ---
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

router.get('/system/time-status', (req, res) => {
  const bypass = req.query.bypass || req.headers['x-demo-bypass'];
  const status = checkAudioUploadTimeWindow(bypass);
  res.json({ success: true, ...status });
});

// --- Auth Routes ---
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.get('/auth/me', authenticateToken, authController.getMe);
router.put('/auth/profile', authenticateToken, authController.updateProfile);

// --- OTP Routes (Email Gated) ---
router.post('/otp/request', authenticateToken, otpController.requestOtp);
router.post('/otp/verify', authenticateToken, otpController.verifyOtp);

// --- Tweet Routes (Audio Tweets) ---
router.post('/tweets', authenticateToken, upload.single('audio'), tweetController.createTweet);
router.get('/tweets', optionalToken, tweetController.getTweets);
router.post('/tweets/:id/like', authenticateToken, tweetController.toggleLike);
router.post('/tweets/:id/retweet', authenticateToken, tweetController.toggleRetweet);
router.post('/tweets/:id/comment', authenticateToken, tweetController.addComment);
router.get('/tweets/:id/comments', tweetController.getComments);
router.delete('/tweets/:id', authenticateToken, tweetController.deleteTweet);

// --- User Profile & Language Routes ---
router.post('/user/language', authenticateToken, userController.changeLanguage);
router.get('/user/:username', userController.getUserProfile);

module.exports = router;
