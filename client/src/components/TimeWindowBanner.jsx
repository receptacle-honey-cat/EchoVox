import React, { useState, useEffect } from 'react';
import { Clock, ShieldCheck, Zap, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import api from '../utils/api';

export default function TimeWindowBanner() {
  const { t } = useLanguage();
  const [timeStatus, setTimeStatus] = useState(null);
  const [demoBypass, setDemoBypass] = useState(() => localStorage.getItem('echovox_demo_bypass') === 'true');

  useEffect(() => {
    fetchTime();
    const interval = setInterval(fetchTime, 10000);
    return () => clearInterval(interval);
  }, [demoBypass]);

  const fetchTime = async () => {
    try {
      const res = await api.get(`/system/time-status${demoBypass ? '?bypass=true' : ''}`);
      if (res.data.success) {
        setTimeStatus(res.data);
      }
    } catch (e) {}
  };

  const toggleBypass = () => {
    const next = !demoBypass;
    setDemoBypass(next);
    localStorage.setItem('echovox_demo_bypass', next.toString());
  };

  if (!timeStatus) return null;

  return (
    <div className={`p-4 rounded-3xl border transition-all mb-6 shadow-xs ${
      timeStatus.isWithinWindow
        ? 'bg-gradient-to-r from-emerald-50 via-teal-50/60 to-sky-50 border-emerald-200 text-emerald-950'
        : 'bg-gradient-to-r from-amber-50 via-orange-50/60 to-rose-50 border-amber-200 text-amber-950'
    }`}>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        
        <div className="flex items-start gap-3">
          <div className={`p-2.5 rounded-2xl shrink-0 shadow-xs ${
            timeStatus.isWithinWindow ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-white'
          }`}>
            {timeStatus.isWithinWindow ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-sm">
                {timeStatus.isWithinWindow ? t('windowStatusOpen') : t('windowStatusClosed')}
              </span>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-white/90 text-indigo-700 border border-slate-200 shadow-xs">
                IST: {timeStatus.currentIST}
              </span>
              {demoBypass && (
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-purple-600 text-white shadow-xs">
                  ⚡ Test Mode Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-1 font-medium">
              {timeStatus.message}
            </p>
          </div>
        </div>

        {/* Right: Quick Demo Toggle */}
        <button
          onClick={toggleBypass}
          className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs ${
            demoBypass
              ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-purple-500/20'
              : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-amber-500" />
          <span>{demoBypass ? 'Disable Test Mode' : 'Enable Test Mode'}</span>
        </button>

      </div>
    </div>
  );
}
