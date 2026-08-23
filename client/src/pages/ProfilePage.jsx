import React, { useState, useEffect } from 'react';
import { User, Mic, Heart, Edit3, ShieldCheck, CheckCircle2, RefreshCw } from 'lucide-react';
import TweetCard from '../components/TweetCard';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../utils/api';

export default function ProfilePage({ onOpenAuth }) {
  const { user, updateProfile } = useAuth();
  const { t } = useLanguage();

  const [tweets, setTweets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');

  useEffect(() => {
    if (user) {
      setEditName(user.name);
      setEditBio(user.bio || '');
      fetchUserTweets();
    }
  }, [user]);

  const fetchUserTweets = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/tweets?filter=mine');
      if (res.data.success) {
        setTweets(res.data.tweets);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({ name: editName, bio: editBio });
      setIsEditing(false);
    } catch (e) {
      alert('Failed to update profile');
    }
  };

  if (!user) {
    return (
      <div className="py-20 text-center space-y-4 max-w-md mx-auto">
        <User className="w-12 h-12 mx-auto text-slate-400" />
        <h2 className="text-lg font-bold text-slate-800">Please sign in to view your profile</h2>
        <button
          onClick={() => onOpenAuth('login')}
          className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-xs shadow-md shadow-indigo-500/20"
        >
          {t('login')}
        </button>
      </div>
    );
  }

  const totalLikesReceived = tweets.reduce((acc, t) => acc + (t.likes_count || 0), 0);

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 pb-24">
      
      {/* Profile Header Banner with Multi-Color Light Styling */}
      <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xs relative overflow-hidden space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={user.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.username}`}
              alt={user.name}
              className="w-20 h-20 rounded-3xl bg-indigo-50 ring-4 ring-indigo-500/20 object-cover shadow-sm"
            />
            <div>
              <h1 className="text-xl font-black text-slate-900">{user.name}</h1>
              <p className="text-xs text-indigo-600 font-mono font-bold">@{user.username}</p>
              <p className="text-xs text-slate-600 mt-2 max-w-sm font-medium">{user.bio || 'Voice Creator on EchoVox 🎙️'}</p>
              <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-400 font-medium">
                <span>📧 {user.email}</span>
                <span>•</span>
                <span className="text-emerald-600 font-bold flex items-center gap-0.5">
                  <ShieldCheck className="w-3 h-3" /> OTP Protected
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => setIsEditing(!isEditing)}
            className="self-start sm:self-center px-4 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-200 flex items-center gap-2 transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
            <span>Edit Profile</span>
          </button>
        </div>

        {/* Edit Profile Form */}
        {isEditing && (
          <form onSubmit={handleSaveProfile} className="pt-4 border-t border-slate-100 space-y-3 animate-in fade-in">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700">Display Name</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700">Bio</label>
              <textarea
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                rows={2}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-xs"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}

        {/* Multi-Color Stats Grid */}
        <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100">
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-50/80 to-purple-50/40 border border-indigo-100 text-center">
            <div className="text-xl font-black text-indigo-900 flex items-center justify-center gap-1.5">
              <Mic className="w-4 h-4 text-indigo-600" />
              <span>{tweets.length}</span>
            </div>
            <div className="text-[11px] text-indigo-700 font-bold mt-0.5">{t('totalVoicePosts')}</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-pink-50/80 to-rose-50/40 border border-pink-100 text-center">
            <div className="text-xl font-black text-rose-900 flex items-center justify-center gap-1.5">
              <Heart className="w-4 h-4 text-rose-500 fill-current" />
              <span>{totalLikesReceived}</span>
            </div>
            <div className="text-[11px] text-rose-700 font-bold mt-0.5">{t('totalLikes')}</div>
          </div>
        </div>
      </div>

      {/* User Voice Tweets Timeline */}
      <div className="space-y-4">
        <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 px-1">
          <Mic className="w-4 h-4 text-pink-500" />
          <span>My Voice Portfolio</span>
        </h2>

        {isLoading ? (
          <div className="py-16 text-center">
            <RefreshCw className="w-8 h-8 mx-auto text-indigo-600 animate-spin" />
          </div>
        ) : tweets.length === 0 ? (
          <div className="py-12 text-center rounded-3xl bg-white border border-slate-200 p-6 space-y-2 shadow-xs">
            <h3 className="text-sm font-bold text-slate-800">No voice tweets published yet</h3>
            <p className="text-xs text-slate-500">Record or upload your first voice tweet on the Home feed!</p>
          </div>
        ) : (
          tweets.map((tweet) => (
            <TweetCard
              key={tweet.id}
              tweet={tweet}
              onOpenAuth={onOpenAuth}
              onTweetDeleted={(id) => setTweets((prev) => prev.filter((t) => t.id !== id))}
            />
          ))
        )}
      </div>

    </div>
  );
}
