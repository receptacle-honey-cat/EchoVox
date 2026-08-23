import React from 'react';
import { Home, Compass, Mic, User, ShieldAlert } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ activeTab, setActiveTab, onOpenRecord }) {
  const { t } = useLanguage();
  const { user } = useAuth();

  const navItems = [
    { id: 'home', label: t('home'), icon: Home },
    { id: 'explore', label: t('explore'), icon: Compass },
    { id: 'profile', label: t('profile'), icon: User, requiresAuth: true },
  ];

  return (
    <aside className="w-full md:w-64 shrink-0 flex flex-col justify-between py-4 md:py-6">
      <div className="space-y-4">
        
        {/* Navigation links */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 text-white shadow-md shadow-indigo-500/20'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Primary Action Button: Record / Post Audio */}
        <div className="pt-2">
          <button
            onClick={onOpenRecord}
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 hover:from-indigo-500 hover:to-pink-400 text-white font-black text-sm shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 group transition-all transform hover:-translate-y-0.5"
          >
            <Mic className="w-5 h-5 group-hover:scale-110 transition-transform" />
            <span>{t('recordVoice')}</span>
          </button>
        </div>

        {/* Platform Constraints Card with Pastel Multi-Colors */}
        <div className="p-4 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 via-purple-50/40 to-pink-50/40 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-black text-indigo-900">
            <ShieldAlert className="w-4 h-4 text-indigo-600" />
            <span>{t('audioUploadRules')}</span>
          </div>
          <ul className="text-[11px] text-slate-600 space-y-2 font-semibold">
            <li className="flex items-start gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500 mt-1 shrink-0" />
              <span>{t('ruleMaxDuration')}</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-500 mt-1 shrink-0" />
              <span>{t('ruleMaxSize')}</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-2 h-2 rounded-full bg-pink-500 mt-1 shrink-0" />
              <span>{t('ruleTimeWindow')}</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 mt-1 shrink-0" />
              <span>Email OTP required on upload & language change</span>
            </li>
          </ul>
        </div>

      </div>

      {/* Footer Info */}
      <div className="pt-4 text-center md:text-left text-[11px] text-slate-400 space-y-1">
        <div className="font-semibold text-slate-500">EchoVox Audio Social Platform</div>
        <div>Engineered with 💜 for Voice Creators</div>
      </div>
    </aside>
  );
}
