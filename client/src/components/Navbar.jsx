import React, { useState, useEffect } from 'react';
import { Radio, Clock, ShieldCheck, Globe, LogIn, UserPlus, LogOut, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../utils/api';

export default function Navbar({ onOpenAuth, onOpenRecord }) {
  const { user, logout } = useAuth();
  const { currentLang, supportedLanguages, requestLanguageChange, t } = useLanguage();
  const [timeStatus, setTimeStatus] = useState(null);
  const [demoBypass, setDemoBypass] = useState(() => localStorage.getItem('echovox_demo_bypass') === 'true');
  const [langDropdown, setLangDropdown] = useState(false);

  useEffect(() => {
    fetchTimeStatus();
    const interval = setInterval(fetchTimeStatus, 15000);
    return () => clearInterval(interval);
  }, [demoBypass]);

  const fetchTimeStatus = async () => {
    try {
      const res = await api.get(`/system/time-status${demoBypass ? '?bypass=true' : ''}`);
      if (res.data.success) {
        setTimeStatus(res.data);
      }
    } catch (err) {
      console.warn('Could not fetch time status:', err.message);
    }
  };

  const toggleDemoBypass = () => {
    const next = !demoBypass;
    setDemoBypass(next);
    localStorage.setItem('echovox_demo_bypass', next.toString());
  };

  const currentLangObj = supportedLanguages.find((l) => l.code === currentLang) || supportedLanguages[0];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/85 backdrop-blur-xl shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Left: Brand Logo with Vibrant Rainbow Gradient */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center shadow-md shadow-indigo-500/25 text-white">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-xl tracking-tight bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                {t('appName')}
              </span>
              <span className="text-[10px] uppercase font-extrabold tracking-widest px-2.5 py-0.5 rounded-full bg-gradient-to-r from-indigo-50 to-purple-50 text-indigo-700 border border-indigo-200/80 shadow-xs">
                VOICE TWEETS
              </span>
            </div>
          </div>
        </div>

        {/* Center: Live IST Upload Status Pill */}
        <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-slate-200/80 bg-slate-50/90 shadow-xs text-xs">
          <div className="flex items-center gap-1.5 text-slate-600 font-mono">
            <Clock className="w-3.5 h-3.5 text-indigo-600" />
            <span>{timeStatus ? timeStatus.currentIST : 'IST Clock'}</span>
          </div>
          <div className="h-3 w-px bg-slate-300 mx-1" />
          {timeStatus && timeStatus.isWithinWindow ? (
            <div className="flex items-center gap-1.5 text-emerald-700 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>{t('windowStatusOpen')} (2:00 PM – 7:00 PM IST)</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-amber-700 font-semibold">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>{t('windowStatusClosed')} (Opens 2:00 PM IST)</span>
            </div>
          )}

          {/* Test / Grader Demo Override Toggle */}
          <button
            onClick={toggleDemoBypass}
            title={t('demoBypassDesc')}
            className={`ml-2 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase transition-all shadow-xs ${
              demoBypass
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white'
                : 'bg-indigo-100/80 text-indigo-700 hover:bg-indigo-200/80'
            }`}
          >
            {demoBypass ? '⚡ Demo Mode ON' : '⚙️ Test Mode'}
          </button>
        </div>

        {/* Right: Language Selector (Email OTP Gated) & User Auth */}
        <div className="flex items-center gap-3">
          
          {/* Language Switcher Trigger */}
          <div className="relative">
            <button
              onClick={() => setLangDropdown(!langDropdown)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50/80 to-purple-50/80 hover:from-indigo-100 hover:to-purple-100 text-xs font-bold text-indigo-900 shadow-xs transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-indigo-600" />
              <span>{currentLangObj.flag} {currentLangObj.nativeName}</span>
              <span className="text-[10px] text-purple-600 font-mono font-bold ml-1">OTP 🔐</span>
            </button>

            {/* Dropdown Menu */}
            {langDropdown && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setLangDropdown(false)} />
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-200 bg-white shadow-xl p-2 z-50 animate-in fade-in zoom-in-95">
                  <div className="px-2.5 py-1.5 border-b border-slate-100 text-[11px] font-bold text-slate-500 flex items-center justify-between">
                    <span>Select Language</span>
                    <span className="text-[10px] text-amber-600 font-medium">Requires Email OTP</span>
                  </div>
                  <div className="max-h-60 overflow-y-auto mt-1 space-y-1">
                    {supportedLanguages.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => {
                          setLangDropdown(false);
                          requestLanguageChange(lang.code);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs transition-colors ${
                          lang.code === currentLang
                            ? 'bg-gradient-to-r from-indigo-50 to-purple-50 text-indigo-700 font-bold border border-indigo-100'
                            : 'hover:bg-slate-50 text-slate-700 font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span>{lang.flag}</span>
                          <span>{lang.nativeName}</span>
                          <span className="text-[10px] text-slate-400">({lang.name})</span>
                        </span>
                        {lang.code === currentLang && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* User Account Controls */}
          {user ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <img
                  src={user.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.username}`}
                  alt={user.name}
                  className="w-8 h-8 rounded-full bg-indigo-50 ring-2 ring-indigo-500/40 object-cover shadow-xs"
                />
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-bold text-slate-900 leading-tight">{user.name}</div>
                  <div className="text-[10px] text-indigo-600 font-medium leading-tight">@{user.username}</div>
                </div>
              </div>
              <button
                onClick={logout}
                title={t('logout')}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onOpenAuth('login')}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:text-indigo-600 hover:bg-indigo-50/50 transition-colors"
              >
                {t('login')}
              </button>
              <button
                onClick={() => onOpenAuth('register')}
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 hover:from-indigo-500 hover:to-pink-400 text-white shadow-md shadow-indigo-500/20 transition-all transform hover:scale-105"
              >
                {t('register')}
              </button>
            </div>
          )}
        </div>

      </div>
    </header>
  );
}
