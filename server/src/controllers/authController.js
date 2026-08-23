const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const { JWT_SECRET } = require('../middleware/auth');

// Generate avatars with pleasant styles
function getRandomAvatar(seed) {
  const styles = ['bottts', 'identicon', 'lorelei', 'notionists', 'micah', 'personas'];
  const style = styles[Math.floor(Math.random() * styles.length)];
  return `https://api.dicebear.com/7.x/${style}/svg?seed=${encodeURIComponent(seed || 'user')}`;
}

async function register(req, res) {
  try {
    const { username, name, email, password, bio, avatar } = req.body;

    if (!username || !name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username, Name, Email, and Password are required.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');

    if (cleanUsername.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Username must be at least 3 characters and contain only letters, numbers, and underscores.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters.',
      });
    }

    // Check existing email or username
    const existingUser = await db.getAsync(
      'SELECT id, username, email FROM users WHERE email = ? OR username = ?',
      [cleanEmail, cleanUsername]
    );

    if (existingUser) {
      if (existingUser.email === cleanEmail) {
        return res.status(409).json({
          success: false,
          message: 'An account with this email address already exists. Please login.',
        });
      }
      return res.status(409).json({
        success: false,
        message: 'Username is already taken. Please choose another one.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = uuidv4();
    const userAvatar = avatar || getRandomAvatar(cleanUsername);

    await db.runAsync(
      `INSERT INTO users (id, username, name, email, password, avatar, bio, preferred_language)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, cleanUsername, name.trim(), cleanEmail, hashedPassword, userAvatar, bio || 'Sound voice on EchoVox 🎙️', 'en']
    );

    const token = jwt.sign({ id: userId, email: cleanEmail }, JWT_SECRET, { expiresIn: '7d' });

    const newUser = await db.getAsync(
      'SELECT id, username, name, email, avatar, bio, preferred_language, created_at FROM users WHERE id = ?',
      [userId]
    );

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully!',
      token,
      user: newUser,
    });
  } catch (error) {
    console.error('❌ Register error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create account. Please try again.',
      error: error.message,
    });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = await db.getAsync(
      'SELECT * FROM users WHERE email = ? OR username = ?',
      [cleanEmail, cleanEmail]
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'No account found with this email. Please sign up.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid password. Please check your credentials.',
      });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    const safeUser = {
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      bio: user.bio,
      preferred_language: user.preferred_language || 'en',
      created_at: user.created_at,
    };

    return res.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      user: safeUser,
    });
  } catch (error) {
    console.error('❌ Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Login failed. Please try again.',
      error: error.message,
    });
  }
}

async function getMe(req, res) {
  try {
    const user = await db.getAsync(
      'SELECT id, username, name, email, avatar, bio, preferred_language, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Count tweets and likes
    const tweetsCount = await db.getAsync('SELECT COUNT(*) as count FROM tweets WHERE user_id = ?', [user.id]);
    const likesGiven = await db.getAsync('SELECT COUNT(*) as count FROM likes WHERE user_id = ?', [user.id]);

    return res.json({
      success: true,
      user: {
        ...user,
        stats: {
          tweetsCount: tweetsCount ? tweetsCount.count : 0,
          likesGiven: likesGiven ? likesGiven.count : 0,
        },
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function updateProfile(req, res) {
  try {
    const { name, bio, avatar } = req.body;
    const userId = req.user.id;

    await db.runAsync(
      'UPDATE users SET name = COALESCE(?, name), bio = COALESCE(?, bio), avatar = COALESCE(?, avatar) WHERE id = ?',
      [name, bio, avatar, userId]
    );

    const updated = await db.getAsync(
      'SELECT id, username, name, email, avatar, bio, preferred_language, created_at FROM users WHERE id = ?',
      [userId]
    );

    return res.json({
      success: true,
      message: 'Profile updated successfully',
      user: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
};
