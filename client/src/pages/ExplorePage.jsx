import React, { useState, useEffect } from 'react';
import { Search, Compass, Flame, Sparkles, Filter, RefreshCw } from 'lucide-react';
import TweetCard from '../components/TweetCard';
import { useLanguage } from '../context/LanguageContext';
import api from '../utils/api';

export default function ExplorePage({ onOpenAuth }) {
  const { t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTag, setSelectedTag] = useState('All');
  const [tweets, setTweets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const tags = ['All', 'Tech & AI', 'Music & Jam', 'Daily Log', 'Storytelling', 'Podcasts', 'News & Ideas'];

  useEffect(() => {
    fetchExploreTweets();
  }, [selectedTag]);

  const fetchExploreTweets = async (searchQuery = searchTerm) => {
    setIsLoading(true);
    try {
      let url = '/tweets?';
      if (searchQuery) url += `search=${encodeURIComponent(searchQuery)}&`;
      if (selectedTag && selectedTag !== 'All') url += `search=${encodeURIComponent(selectedTag)}&`;

      const res = await api.get(url);
      if (res.data.success) {
        setTweets(res.data.tweets);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchExploreTweets(searchTerm);
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 pb-24">
      
      {/* Search Header */}
      <div className="space-y-3">
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full pl-11 pr-4 py-3.5 rounded-3xl bg-white border border-slate-200 text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 shadow-xs"
          />
        </form>

        {/* Category Tags */}
        <div className="flex items-center gap-2 overflow-x-auto py-1">
          {tags.map((tag) => (
            <button
              key={tag}
              onClick={() => setSelectedTag(tag)}
              className={`px-3.5 py-1.5 rounded-2xl text-xs font-bold shrink-0 transition-all ${
                selectedTag === tag
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/20'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between px-1">
        <h2 className="text-sm font-black text-slate-800 flex items-center gap-2">
          <Compass className="w-4 h-4 text-indigo-600" />
          <span>{selectedTag === 'All' ? 'Trending Audio Discoveries' : `Category: ${selectedTag}`}</span>
        </h2>
        <span className="text-xs text-indigo-600 font-mono font-bold">{tweets.length} audio tweets</span>
      </div>

      {/* Tweets Grid */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="py-16 text-center space-y-3">
            <RefreshCw className="w-8 h-8 mx-auto text-indigo-600 animate-spin" />
            <div className="text-xs text-slate-500 font-medium">{t('loading')}</div>
          </div>
        ) : tweets.length === 0 ? (
          <div className="py-16 text-center rounded-3xl bg-white border border-slate-200 p-8 space-y-3 shadow-xs">
            <div className="text-3xl">🔍</div>
            <h3 className="text-sm font-bold text-slate-800">No audio tweets matched your search</h3>
            <p className="text-xs text-slate-500">Try searching for other keywords or select another category</p>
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
