const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const { checkAudioUploadTimeWindow } = require('../utils/timeCheck');
const { inspectAudioFile } = require('../utils/audioCheck');

/**
 * Create a new Audio Tweet
 */
async function createTweet(req, res) {
  let uploadedFilePath = null;
  try {
    const user = req.user;
    const { content, category, tags, otpToken, bypassTime } = req.body;

    // 1. Enforce IST Time Restriction (2:00 PM - 7:00 PM IST)
    const timeStatus = checkAudioUploadTimeWindow(bypassTime || req.headers['x-demo-bypass']);
    if (!timeStatus.isAllowed) {
      // Clean up uploaded file if any
      if (req.file) {
        fs.unlink(req.file.path, () => {});
      }
      return res.status(403).json({
        success: false,
        errorType: 'TIME_RESTRICTION_ERROR',
        message: 'Audio uploads are strictly restricted to 2:00 PM – 7:00 PM IST.',
        timeStatus,
      });
    }

    // 2. Enforce Email OTP Verification
    if (!otpToken) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(403).json({
        success: false,
        errorType: 'OTP_REQUIRED',
        message: 'Security Verification Required: Please verify the OTP sent to your registered email before posting.',
      });
    }

    // Check if OTP token is verified
    const otpRecord = await db.getAsync(
      'SELECT * FROM otps WHERE id = ? AND email = ? AND action = "upload_audio" AND verified = 1',
      [otpToken, user.email]
    );

    if (!otpRecord) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(403).json({
        success: false,
        errorType: 'INVALID_OTP_TOKEN',
        message: 'Invalid or unverified OTP token. Please request and verify an OTP from your email inbox.',
      });
    }

    // 3. Verify Audio File Existence
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Audio file is required to create an Audio Tweet.',
      });
    }

    uploadedFilePath = req.file.path;

    // 4. Validate Audio Constraints (<= 100MB, <= 5 min duration)
    let audioInspection;
    try {
      audioInspection = await inspectAudioFile(uploadedFilePath, req.file.originalname);
    } catch (validationErr) {
      if (fs.existsSync(uploadedFilePath)) {
        fs.unlink(uploadedFilePath, () => {});
      }
      return res.status(400).json({
        success: false,
        errorType: 'AUDIO_LIMIT_EXCEEDED',
        message: validationErr.message,
      });
    }

    const tweetId = uuidv4();
    const audioUrl = `/uploads/${req.file.filename}`;

    await db.runAsync(
      `INSERT INTO tweets (id, user_id, content, audio_url, audio_filename, duration, file_size, waveform_data, category, tags)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tweetId,
        user.id,
        (content || '').trim(),
        audioUrl,
        req.file.filename,
        audioInspection.duration,
        audioInspection.fileSize,
        audioInspection.waveformData,
        category || 'General',
        tags || '',
      ]
    );

    // Consume the OTP token so it cannot be reused
    await db.runAsync('DELETE FROM otps WHERE id = ?', [otpRecord.id]);

    const createdTweet = await getTweetById(tweetId, user.id);

    return res.status(201).json({
      success: true,
      message: '🎙️ Your Audio Tweet has been published successfully!',
      tweet: createdTweet,
    });
  } catch (error) {
    if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
      fs.unlink(uploadedFilePath, () => {});
    }
    console.error('❌ Create tweet error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to publish audio tweet: ' + error.message,
    });
  }
}

async function getTweetById(tweetId, currentUserId = null) {
  const sql = `
    SELECT 
      t.*,
      u.username,
      u.name as user_name,
      u.avatar as user_avatar,
      u.bio as user_bio,
      (SELECT COUNT(*) FROM likes WHERE tweet_id = t.id) as likes_count,
      (SELECT COUNT(*) FROM comments WHERE tweet_id = t.id) as comments_count,
      (SELECT COUNT(*) FROM retweets WHERE tweet_id = t.id) as retweets_count,
      ${currentUserId ? `(SELECT COUNT(*) FROM likes WHERE tweet_id = t.id AND user_id = ?) > 0 as is_liked,` : '0 as is_liked,'}
      ${currentUserId ? `(SELECT COUNT(*) FROM retweets WHERE tweet_id = t.id AND user_id = ?) > 0 as is_retweeted` : '0 as is_retweeted'}
    FROM tweets t
    JOIN users u ON t.user_id = u.id
    WHERE t.id = ?
  `;

  const params = currentUserId ? [currentUserId, currentUserId, tweetId] : [tweetId];
  const row = await db.getAsync(sql, params);

  if (row && row.waveform_data) {
    try {
      row.waveform_data = JSON.parse(row.waveform_data);
    } catch (e) {
      row.waveform_data = [];
    }
  }

  return row;
}

/**
 * Fetch timeline / audio feed
 */
async function getTweets(req, res) {
  try {
    const currentUserId = req.user ? req.user.id : null;
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '20', 10);
    const offset = (page - 1) * limit;
    const filter = req.query.filter || 'all'; // 'all', 'trending', 'mine', 'user'
    const targetUserId = req.query.userId;
    const search = req.query.search;

    let whereConditions = [];
    let queryParams = [];

    if (currentUserId) {
      queryParams.push(currentUserId, currentUserId);
    }

    if (filter === 'mine' && currentUserId) {
      whereConditions.push('t.user_id = ?');
      queryParams.push(currentUserId);
    } else if (filter === 'user' && targetUserId) {
      whereConditions.push('t.user_id = ?');
      queryParams.push(targetUserId);
    }

    if (search) {
      whereConditions.push('(t.content LIKE ? OR t.tags LIKE ? OR u.name LIKE ? OR u.username LIKE ?)');
      const s = `%${search}%`;
      queryParams.push(s, s, s, s);
    }

    const whereClause = whereConditions.length ? `WHERE ${whereConditions.join(' AND ')}` : '';
    const orderBy = filter === 'trending' ? 'ORDER BY likes_count DESC, t.created_at DESC' : 'ORDER BY t.created_at DESC';

    const sql = `
      SELECT 
        t.*,
        u.username,
        u.name as user_name,
        u.avatar as user_avatar,
        u.bio as user_bio,
        (SELECT COUNT(*) FROM likes WHERE tweet_id = t.id) as likes_count,
        (SELECT COUNT(*) FROM comments WHERE tweet_id = t.id) as comments_count,
        (SELECT COUNT(*) FROM retweets WHERE tweet_id = t.id) as retweets_count
        ${currentUserId ? `,(SELECT COUNT(*) FROM likes WHERE tweet_id = t.id AND user_id = ?) > 0 as is_liked` : ',0 as is_liked'}
        ${currentUserId ? `,(SELECT COUNT(*) FROM retweets WHERE tweet_id = t.id AND user_id = ?) > 0 as is_retweeted` : ',0 as is_retweeted'}
      FROM tweets t
      JOIN users u ON t.user_id = u.id
      ${whereClause}
      ${orderBy}
      LIMIT ? OFFSET ?
    `;

    queryParams.push(limit, offset);
    const rows = await db.allAsync(sql, queryParams);

    const formatted = rows.map((r) => {
      let wf = [];
      try {
        wf = r.waveform_data ? JSON.parse(r.waveform_data) : [];
      } catch (e) {
        wf = [];
      }
      return {
        ...r,
        waveform_data: wf,
        is_liked: Boolean(r.is_liked),
        is_retweeted: Boolean(r.is_retweeted),
      };
    });

    const totalCountRow = await db.getAsync(`SELECT COUNT(*) as count FROM tweets t ${whereClause}`, queryParams.slice(currentUserId ? 2 : 0, queryParams.length - 2));

    return res.json({
      success: true,
      tweets: formatted,
      pagination: {
        page,
        limit,
        total: totalCountRow ? totalCountRow.count : 0,
        hasMore: formatted.length === limit,
      },
    });
  } catch (error) {
    console.error('❌ Get tweets error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * Like or Unlike a Tweet
 */
async function toggleLike(req, res) {
  try {
    const tweetId = req.params.id;
    const userId = req.user.id;

    const existing = await db.getAsync('SELECT * FROM likes WHERE tweet_id = ? AND user_id = ?', [tweetId, userId]);

    if (existing) {
      await db.runAsync('DELETE FROM likes WHERE tweet_id = ? AND user_id = ?', [tweetId, userId]);
      const count = await db.getAsync('SELECT COUNT(*) as count FROM likes WHERE tweet_id = ?', [tweetId]);
      return res.json({ success: true, is_liked: false, likes_count: count.count });
    } else {
      await db.runAsync('INSERT INTO likes (id, tweet_id, user_id) VALUES (?, ?, ?)', [uuidv4(), tweetId, userId]);
      const count = await db.getAsync('SELECT COUNT(*) as count FROM likes WHERE tweet_id = ?', [tweetId]);
      return res.json({ success: true, is_liked: true, likes_count: count.count });
    }
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * Retweet or un-retweet
 */
async function toggleRetweet(req, res) {
  try {
    const tweetId = req.params.id;
    const userId = req.user.id;

    const existing = await db.getAsync('SELECT * FROM retweets WHERE tweet_id = ? AND user_id = ?', [tweetId, userId]);

    if (existing) {
      await db.runAsync('DELETE FROM retweets WHERE tweet_id = ? AND user_id = ?', [tweetId, userId]);
      const count = await db.getAsync('SELECT COUNT(*) as count FROM retweets WHERE tweet_id = ?', [tweetId]);
      return res.json({ success: true, is_retweeted: false, retweets_count: count.count });
    } else {
      await db.runAsync('INSERT INTO retweets (id, tweet_id, user_id) VALUES (?, ?, ?)', [uuidv4(), tweetId, userId]);
      const count = await db.getAsync('SELECT COUNT(*) as count FROM retweets WHERE tweet_id = ?', [tweetId]);
      return res.json({ success: true, is_retweeted: true, retweets_count: count.count });
    }
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * Post comment
 */
async function addComment(req, res) {
  try {
    const tweetId = req.params.id;
    const userId = req.user.id;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Comment content cannot be empty.' });
    }

    const commentId = uuidv4();
    await db.runAsync(
      'INSERT INTO comments (id, tweet_id, user_id, content) VALUES (?, ?, ?, ?)',
      [commentId, tweetId, userId, content.trim()]
    );

    const newComment = await db.getAsync(
      `SELECT c.*, u.username, u.name as user_name, u.avatar as user_avatar
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.id = ?`,
      [commentId]
    );

    const count = await db.getAsync('SELECT COUNT(*) as count FROM comments WHERE tweet_id = ?', [tweetId]);

    return res.status(201).json({
      success: true,
      comment: newComment,
      comments_count: count.count,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * Get comments for a tweet
 */
async function getComments(req, res) {
  try {
    const tweetId = req.params.id;
    const comments = await db.allAsync(
      `SELECT c.*, u.username, u.name as user_name, u.avatar as user_avatar
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.tweet_id = ?
       ORDER BY c.created_at ASC`,
      [tweetId]
    );

    return res.json({ success: true, comments });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

/**
 * Delete Tweet (Only author)
 */
async function deleteTweet(req, res) {
  try {
    const tweetId = req.params.id;
    const userId = req.user.id;

    const tweet = await db.getAsync('SELECT * FROM tweets WHERE id = ?', [tweetId]);
    if (!tweet) {
      return res.status(404).json({ success: false, message: 'Tweet not found' });
    }

    if (tweet.user_id !== userId) {
      return res.status(403).json({ success: false, message: 'Unauthorized to delete this tweet' });
    }

    // Delete file
    if (tweet.audio_filename) {
      const filePath = path.resolve(__dirname, '../../uploads', tweet.audio_filename);
      if (fs.existsSync(filePath)) {
        fs.unlink(filePath, () => {});
      }
    }

    await db.runAsync('DELETE FROM tweets WHERE id = ?', [tweetId]);
    return res.json({ success: true, message: 'Tweet deleted successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  createTweet,
  getTweets,
  toggleLike,
  toggleRetweet,
  addComment,
  getComments,
  deleteTweet,
};
