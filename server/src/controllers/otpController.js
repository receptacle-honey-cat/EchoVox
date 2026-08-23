const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const { sendOtpEmail } = require('../config/mail');

function maskEmail(email) {
  if (!email || !email.includes('@')) return email;
  const [localPart, domain] = email.split('@');
  if (localPart.length <= 2) {
    return `${localPart[0]}***@${domain}`;
  }
  const visibleStart = localPart.slice(0, 2);
  const visibleEnd = localPart.slice(-1);
  return `${visibleStart}****${visibleEnd}@${domain}`;
}

/**
 * Dispatch 6-digit OTP to user's registered email
 */
async function requestOtp(req, res) {
  try {
    const { action, payload } = req.body;
    const user = req.user;

    if (!action || !['upload_audio', 'change_language'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid action. Must be "upload_audio" or "change_language".',
      });
    }

    if (!user || !user.email) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. No registered email found.',
      });
    }

    // Generate random 6-digit code
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpId = uuidv4();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes from now

    // Invalidate previous unverified OTPs for this email and action
    await db.runAsync(
      'DELETE FROM otps WHERE email = ? AND action = ? AND verified = 0',
      [user.email, action]
    );

    // Save new OTP
    await db.runAsync(
      `INSERT INTO otps (id, email, otp, action, payload, expires_at, verified)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [otpId, user.email, otp, action, JSON.stringify(payload || {}), expiresAt]
    );

    // Dispatch email
    await sendOtpEmail(user.email, otp, action, payload || {});

    const masked = maskEmail(user.email);

    return res.json({
      success: true,
      message: `A 6-digit verification OTP has been sent to your registered inbox: ${masked}`,
      action,
      maskedEmail: masked,
      expiresInMinutes: 10,
    });
  } catch (error) {
    console.error('❌ Request OTP error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to dispatch OTP email. Please try again.',
      error: error.message,
    });
  }
}

/**
 * Verify submitted OTP from email inbox
 */
async function verifyOtp(req, res) {
  try {
    const { action, otp, payload } = req.body;
    const user = req.user;

    if (!action || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Action and OTP code are required.',
      });
    }

    const cleanOtp = otp.toString().trim();

    // Query most recent unverified OTP for this user
    const record = await db.getAsync(
      'SELECT * FROM otps WHERE email = ? AND action = ? AND verified = 0 ORDER BY created_at DESC LIMIT 1',
      [user.email, action]
    );

    if (!record) {
      return res.status(400).json({
        success: false,
        message: 'No active OTP found. Please request a new verification code.',
      });
    }

    // Check expiration
    if (Date.now() > record.expires_at) {
      return res.status(400).json({
        success: false,
        message: 'The OTP code has expired (10 minutes limit). Please request a new one.',
      });
    }

    // Check OTP match
    if (record.otp !== cleanOtp) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP code. Please check your registered email inbox and try again.',
      });
    }

    // Mark as verified
    await db.runAsync('UPDATE otps SET verified = 1 WHERE id = ?', [record.id]);

    // Handle Language Change Action
    if (action === 'change_language') {
      const targetLang = (payload && payload.targetLanguage) || 'en';
      await db.runAsync(
        'UPDATE users SET preferred_language = ? WHERE id = ?',
        [targetLang, user.id]
      );

      const updatedUser = await db.getAsync(
        'SELECT id, username, name, email, avatar, bio, preferred_language, created_at FROM users WHERE id = ?',
        [user.id]
      );

      return res.json({
        success: true,
        verified: true,
        action: 'change_language',
        targetLanguage: targetLang,
        message: 'OTP verified successfully! Platform language updated.',
        user: updatedUser,
      });
    }

    // Handle Audio Tweet Upload Action
    if (action === 'upload_audio') {
      return res.json({
        success: true,
        verified: true,
        action: 'upload_audio',
        otpToken: record.id,
        message: 'OTP verified successfully! You are now authorized to post your audio tweet.',
      });
    }

    return res.json({
      success: true,
      verified: true,
      message: 'OTP verified successfully.',
    });
  } catch (error) {
    console.error('❌ Verify OTP error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to verify OTP. Please try again.',
      error: error.message,
    });
  }
}

module.exports = {
  requestOtp,
  verifyOtp,
  maskEmail,
};
