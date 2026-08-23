import React, { useState, useEffect } from 'react';
import { Mic, UploadCloud, Send, Sparkles, RefreshCw, Flame, User as UserIcon, ShieldCheck, AlertCircle } from 'lucide-react';
import AudioRecorder from '../components/AudioRecorder';
import AudioUploader from '../components/AudioUploader';
import TweetCard from '../components/TweetCard';
import TimeWindowBanner from '../components/TimeWindowBanner';
import OtpModal from '../components/OtpModal';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../utils/api';
import confetti from 'canvas-confetti';

export default function HomePage({ onOpenAuth, recordModalTrigger, onResetRecordTrigger }) {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [composerMode, setComposerMode] = useState('record'); // 'record' | 'upload'
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');
  const [audioData, setAudioData] = useState(null); // { file, duration, size, url }
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState('');
  const [successToast, setSuccessToast] = useState('');

  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'trending' | 'mine'
  const [tweets, setTweets] = useState([]);
  const [isLoadingFeed, setIsLoadingFeed] = useState(true);

  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);

  useEffect(() => {
    fetchFeed();
  }, [activeFilter, user]);

  useEffect(() => {
    if (recordModalTrigger) {
      setComposerMode('record');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (onResetRecordTrigger) onResetRecordTrigger();
    }
  }, [recordModalTrigger]);

  const fetchFeed = async () => {
    setIsLoadingFeed(true);
    try {
      const res = await api.get(`/tweets?filter=${activeFilter}`);
      if (res.data.success) {
        setTweets(res.data.tweets);
      }
    } catch (err) {
      console.error('Fetch feed error:', err);
    } finally {
      setIsLoadingFeed(false);
    }
  };

  const handleInitiatePublish = (e) => {
    e.preventDefault();
    setPublishError('');

    if (!user) {
      onOpenAuth('login');
      return;
    }

    if (!audioData || !audioData.file) {
      setPublishError('Please record or upload an audio clip before publishing.');
      return;
    }

    setIsOtpModalOpen(true);
  };

  const handleOtpVerified = async (otpResult) => {
    setIsPublishing(true);
    setPublishError('');

    try {
      const formData = new FormData();
      formData.append('audio', audioData.file);
      formData.append('content', content);
      formData.append('category', category);
      formData.append('otpToken', otpResult.otpToken);

      const res = await api.post('/tweets', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.success) {
        confetti({
          particleCount: 80,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#6366f1', '#ec4899', '#38bdf8', '#10b981'],
        });

        setSuccessToast(t('publishedSuccess'));
        setContent('');
        setAudioData(null);
        setTimeout(() => setSuccessToast(''), 4000);

        if (res.data.tweet) {
          setTweets((prev) => [res.data.tweet, ...prev]);
        } else {
          fetchFeed();
        }
      }
    } catch (err) {
      console.error('Publish error:', err);
      const msg = err.response?.data?.message || 'Failed to publish audio tweet. Please try again.';
      setPublishError(msg);
    } finally {
      setIsPublishing(false);
    }
  };

  const categories = ['General', 'Daily Log', 'Tech & AI', 'Music & Jam', 'Storytelling', 'Podcasts', 'News & Ideas'];

  const getCategoryButtonClass = (cat) => {
    const isSelected = category === cat;
    if (!isSelected) return 'bg-slate-100/90 text-slate-600 hover:bg-slate-200';
    switch (cat) {
      case 'Tech & AI': return 'bg-sky-500 text-white shadow-xs';
      case 'Music & Jam': return 'bg-pink-500 text-white shadow-xs';
      case 'Daily Log': return 'bg-emerald-500 text-white shadow-xs';
      case 'Storytelling': return 'bg-amber-500 text-white shadow-xs';
      case 'Podcasts': return 'bg-purple-500 text-white shadow-xs';
      default: return 'bg-indigo-600 text-white shadow-xs';
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 pb-24">
      
      {/* Time Window Banner */}
      <TimeWindowBanner />

      {/* Success Notification Banner */}
      {successToast && (
        <div className="p-4 rounded-3xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-bold flex items-center justify-between shadow-xs animate-in fade-in zoom-in-95">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-600" />
            <span>{successToast}</span>
          </div>
          <button onClick={() => setSuccessToast('')} className="text-xs text-emerald-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Audio Tweet Composer Card */}
      <section className="rounded-3xl bg-white/95 border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold shadow-xs">
              🎙️
            </div>
            <h2 className="text-sm font-black text-slate-900 tracking-wide">
              {t('postAudioTweet')}
            </h2>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => { setComposerMode('record'); setAudioData(null); }}
              className={`px-3 py-1 rounded-lg flex items-center gap-1.5 transition-all ${
                composerMode === 'record'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Mic className="w-3.5 h-3.5 text-pink-500" />
              <span>Record</span>
            </button>
            <button
              type="button"
              onClick={() => { setComposerMode('upload'); setAudioData(null); }}
              className={`px-3 py-1 rounded-lg flex items-center gap-1.5 transition-all ${
                composerMode === 'upload'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <UploadCloud className="w-3.5 h-3.5 text-sky-500" />
              <span>Upload</span>
            </button>
          </div>
        </div>

        {/* Textarea */}
        <div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={t('tweetCaptionPlaceholder')}
            rows={2}
            className="w-full bg-transparent text-sm font-medium text-slate-900 placeholder-slate-400 border-0 focus:ring-0 focus:outline-none resize-none"
          />
        </div>

        {/* Audio Input */}
        <div>
          {composerMode === 'record' ? (
            <AudioRecorder
              onRecordingComplete={(res) => setAudioData(res)}
              onDiscard={() => setAudioData(null)}
            />
          ) : (
            <AudioUploader
              onFileSelected={(res) => setAudioData(res)}
              onDiscard={() => setAudioData(null)}
            />
          )}
        </div>

        {/* Category Selector with Pastel Chips */}
        <div className="flex items-center gap-2 overflow-x-auto py-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
            Category:
          </span>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded-xl text-[11px] font-bold shrink-0 transition-all ${getCategoryButtonClass(cat)}`}
            >
              {cat}
            </button>
          ))}
        </div>

        {publishError && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
            <span>{publishError}</span>
          </div>
        )}

        {/* Footer & Submit Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="text-[11px] text-slate-500 font-semibold flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
            <span>{t('otpRequiredNotice')}</span>
          </div>

          <button
            type="button"
            onClick={handleInitiatePublish}
            disabled={!audioData || isPublishing}
            className="py-2.5 px-6 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 hover:from-indigo-500 hover:to-pink-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-xs shadow-md shadow-indigo-500/25 flex items-center justify-center gap-2 transition-all transform hover:scale-[1.02]"
          >
            {isPublishing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{t('publishing')}</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>{t('postAudioTweet')}</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Feed Filters */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all ${
              activeFilter === 'all'
                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/20'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
            }`}
          >
            Recent Voices
          </button>
          <button
            onClick={() => setActiveFilter('trending')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeFilter === 'trending'
                ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md shadow-pink-500/20'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>Trending</span>
          </button>
          {user && (
            <button
              onClick={() => setActiveFilter('mine')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                activeFilter === 'mine'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/20'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
              }`}
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>My Voice</span>
            </button>
          )}
        </div>

        <button
          onClick={fetchFeed}
          disabled={isLoadingFeed}
          className="p-2 rounded-xl bg-white text-slate-500 hover:text-indigo-600 border border-slate-200 transition-colors"
          title="Refresh Feed"
        >
          <RefreshCw className={`w-4 h-4 ${isLoadingFeed ? 'animate-spin text-indigo-600' : ''}`} />
        </button>
      </div>

      {/* Feed List */}
      <div className="space-y-4">
        {isLoadingFeed ? (
          <div className="py-16 text-center space-y-3">
            <RefreshCw className="w-8 h-8 mx-auto text-indigo-600 animate-spin" />
            <div className="text-xs text-slate-500 font-semibold">{t('loading')}</div>
          </div>
        ) : tweets.length === 0 ? (
          <div className="py-16 text-center rounded-3xl bg-white border border-slate-200 p-8 space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto text-xl">
              🎙️
            </div>
            <h3 className="text-sm font-bold text-slate-800">{t('noTweetsFound')}</h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Record a 30-second voice note above to start the conversation!
            </p>
          </div>
        ) : (
          tweets.map((tweet) => (
            <TweetCard
              key={tweet.id}
              tweet={tweet}
              onOpenAuth={onOpenAuth}
              onTweetDeleted={(deletedId) => setTweets((prev) => prev.filter((t) => t.id !== deletedId))}
            />
          ))
        )}
      </div>

      <OtpModal
        isOpen={isOtpModalOpen}
        onClose={() => setIsOtpModalOpen(false)}
        action="upload_audio"
        payload={{}}
        userEmail={user?.email}
        onSuccess={handleOtpVerified}
      />

    </div>
  );
}
