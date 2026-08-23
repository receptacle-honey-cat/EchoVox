import React, { useState } from 'react';
import { Heart, MessageCircle, Repeat2, Share2, Trash2, Mic } from 'lucide-react';
import AudioPlayer from './AudioPlayer';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../utils/api';
import confetti from 'canvas-confetti';

export default function TweetCard({ tweet, onTweetDeleted, onOpenAuth }) {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [isLiked, setIsLiked] = useState(tweet.is_liked || false);
  const [likesCount, setLikesCount] = useState(tweet.likes_count || 0);
  const [isRetweeted, setIsRetweeted] = useState(tweet.is_retweeted || false);
  const [retweetsCount, setRetweetsCount] = useState(tweet.retweets_count || 0);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentsCount, setCommentsCount] = useState(tweet.comments_count || 0);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleLike = async () => {
    if (!user) {
      onOpenAuth('login');
      return;
    }

    try {
      const nextLiked = !isLiked;
      setIsLiked(nextLiked);
      setLikesCount((prev) => (nextLiked ? prev + 1 : Math.max(0, prev - 1)));

      if (nextLiked) {
        confetti({
          particleCount: 30,
          spread: 60,
          origin: { y: 0.8 },
          colors: ['#f43f5e', '#ec4899', '#8b5cf6', '#38bdf8'],
        });
      }

      await api.post(`/tweets/${tweet.id}/like`);
    } catch (e) {
      setIsLiked(!isLiked);
    }
  };

  const handleRetweet = async () => {
    if (!user) {
      onOpenAuth('login');
      return;
    }

    try {
      const nextRetweet = !isRetweeted;
      setIsRetweeted(nextRetweet);
      setRetweetsCount((prev) => (nextRetweet ? prev + 1 : Math.max(0, prev - 1)));
      await api.post(`/tweets/${tweet.id}/retweet`);
    } catch (e) {
      setIsRetweeted(!isRetweeted);
    }
  };

  const toggleComments = async () => {
    const next = !showComments;
    setShowComments(next);
    if (next && comments.length === 0) {
      try {
        const res = await api.get(`/tweets/${tweet.id}/comments`);
        if (res.data.success) {
          setComments(res.data.comments);
        }
      } catch (e) {}
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth('login');
      return;
    }
    if (!newComment.trim()) return;

    setIsSubmittingComment(true);
    try {
      const res = await api.post(`/tweets/${tweet.id}/comment`, { content: newComment });
      if (res.data.success) {
        setComments((prev) => [...prev, res.data.comment]);
        setCommentsCount((prev) => prev + 1);
        setNewComment('');
      }
    } catch (e) {}
    finally {
      setIsSubmittingComment(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this voice tweet?')) return;
    setIsDeleting(true);
    try {
      const res = await api.delete(`/tweets/${tweet.id}`);
      if (res.data.success && onTweetDeleted) {
        onTweetDeleted(tweet.id);
      }
    } catch (e) {
      setIsDeleting(false);
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.origin + `/tweet/${tweet.id}`);
      alert('Link to voice tweet copied to clipboard!');
    }
  };

  const formatDate = (dateStr) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return 'Recently';
    }
  };

  const getCategoryColor = (cat) => {
    switch (cat) {
      case 'Tech & AI': return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'Music & Jam': return 'bg-pink-50 text-pink-700 border-pink-200';
      case 'Daily Log': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Storytelling': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Podcasts': return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'News & Ideas': return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <article className="w-full rounded-3xl bg-white/95 border border-slate-200/90 p-4 sm:p-5 space-y-4 hover:shadow-md transition-all shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src={tweet.user_avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${tweet.username}`}
            alt={tweet.user_name}
            className="w-11 h-11 rounded-2xl bg-indigo-50 ring-2 ring-indigo-500/20 object-cover shadow-xs"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm text-slate-900 hover:text-indigo-600 cursor-pointer">
                {tweet.user_name}
              </span>
              <span className="text-xs text-indigo-600 font-medium">@{tweet.username}</span>
              <span className="text-[10px] text-slate-300">•</span>
              <span className="text-[11px] text-slate-400 font-medium">{formatDate(tweet.created_at)}</span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-indigo-50 to-purple-50 text-indigo-700 border border-indigo-200/80 flex items-center gap-1">
                <Mic className="w-2.5 h-2.5 text-pink-500" /> Audio Tweet
              </span>
              {tweet.category && (
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getCategoryColor(tweet.category)}`}>
                  {tweet.category}
                </span>
              )}
            </div>
          </div>
        </div>

        {user && user.id === tweet.user_id && (
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            title="Delete Tweet"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {tweet.content && (
        <p className="text-sm text-slate-800 leading-relaxed font-medium break-words">
          {tweet.content}
        </p>
      )}

      <AudioPlayer
        audioUrl={tweet.audio_url}
        duration={tweet.duration}
        waveformData={tweet.waveform_data}
      />

      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
        <button
          onClick={toggleComments}
          className="flex items-center gap-2 hover:text-indigo-600 hover:bg-indigo-50/60 px-2.5 py-1.5 rounded-xl transition-colors group"
        >
          <MessageCircle className="w-4 h-4 text-indigo-500" />
          <span className="font-bold">{commentsCount}</span>
        </button>

        <button
          onClick={handleRetweet}
          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl transition-colors group ${
            isRetweeted ? 'text-emerald-600 bg-emerald-50' : 'hover:text-emerald-600 hover:bg-emerald-50/60'
          }`}
        >
          <Repeat2 className="w-4 h-4" />
          <span className="font-bold">{retweetsCount}</span>
        </button>

        <button
          onClick={handleLike}
          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl transition-colors group ${
            isLiked ? 'text-rose-600 bg-rose-50' : 'hover:text-rose-600 hover:bg-rose-50/60'
          }`}
        >
          <Heart className={`w-4 h-4 ${isLiked ? 'fill-current text-rose-500' : ''}`} />
          <span className="font-bold">{likesCount}</span>
        </button>

        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 hover:text-purple-600 hover:bg-purple-50/60 p-2 rounded-xl transition-colors group"
          title={t('share')}
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {showComments && (
        <div className="pt-3 border-t border-slate-100 space-y-3 animate-in fade-in">
          <form onSubmit={handlePostComment} className="flex gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={t('addCommentPlaceholder')}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
            />
            <button
              type="submit"
              disabled={isSubmittingComment || !newComment.trim()}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 text-white font-bold text-xs shadow-xs transition-all"
            >
              {t('postReply')}
            </button>
          </form>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {comments.map((c) => (
              <div key={c.id} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <img
                  src={c.user_avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${c.username}`}
                  alt={c.user_name}
                  className="w-7 h-7 rounded-full bg-indigo-50 ring-1 ring-indigo-500/20 object-cover"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-xs text-slate-900">{c.user_name}</span>
                    <span className="text-[10px] text-indigo-600 font-medium">@{c.username}</span>
                  </div>
                  <p className="text-xs text-slate-700 mt-0.5 break-words font-medium">{c.content}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
