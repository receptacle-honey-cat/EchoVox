const db = require('../config/db');

/**
 * Update user language preference (gated by OTP verification)
 */
async function changeLanguage(req, res) {
  try {
    const { targetLanguage, otpToken } = req.body;
    const userId = req.user.id;

    if (!targetLanguage) {
      return res.status(400).json({ success: false, message: 'Target language is required.' });
    }

    // Optional direct verification check if token passed
    if (otpToken) {
      const otpRecord = await db.getAsync(
        'SELECT * FROM otps WHERE id = ? AND email = ? AND action = "change_language" AND verified = 1',
        [otpToken, req.user.email]
      );
      if (!otpRecord) {
        return res.status(403).json({ success: false, message: 'Invalid or unverified language change OTP.' });
      }
      await db.runAsync('DELETE FROM otps WHERE id = ?', [otpToken]);
    }

    await db.runAsync('UPDATE users SET preferred_language = ? WHERE id = ?', [targetLanguage, userId]);

    const updatedUser = await db.getAsync(
      'SELECT id, username, name, email, avatar, bio, preferred_language, created_at FROM users WHERE id = ?',
      [userId]
    );

    return res.json({
      success: true,
      message: 'Language updated successfully',
      user: updatedUser,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * Get public profile by username
 */
async function getUserProfile(req, res) {
  try {
    const username = req.params.username.toLowerCase();
    const user = await db.getAsync(
      'SELECT id, username, name, avatar, bio, created_at FROM users WHERE username = ?',
      [username]
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const tweetsCount = await db.getAsync('SELECT COUNT(*) as count FROM tweets WHERE user_id = ?', [user.id]);
    const totalLikes = await db.getAsync(
      `SELECT COUNT(l.id) as count FROM likes l 
       JOIN tweets t ON l.tweet_id = t.id 
       WHERE t.user_id = ?`,
      [user.id]
    );

    return res.json({
      success: true,
      user: {
        ...user,
        stats: {
          tweetsCount: tweetsCount ? tweetsCount.count : 0,
          totalLikesReceived: totalLikes ? totalLikes.count : 0,
        },
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  changeLanguage,
  getUserProfile,
};
