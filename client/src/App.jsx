import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import LanguageChangeModal from './components/LanguageChangeModal';
import AuthModal from './components/AuthModal';
import HomePage from './pages/HomePage';
import ExplorePage from './pages/ExplorePage';
import ProfilePage from './pages/ProfilePage';
import { Home, Compass, User, Mic } from 'lucide-react';

function AppContent() {
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'explore' | 'profile'
  const [authModal, setAuthModal] = useState({ isOpen: false, mode: 'login' });
  const [recordTrigger, setRecordTrigger] = useState(false);
  const { user } = useAuth();
  const { t } = useLanguage();

  const handleOpenAuth = (mode = 'login') => {
    setAuthModal({ isOpen: true, mode });
  };

  const handleOpenRecord = () => {
    if (!user) {
      handleOpenAuth('login');
      return;
    }
    setActiveTab('home');
    setRecordTrigger(true);
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-800 flex flex-col selection:bg-indigo-500 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        onOpenAuth={handleOpenAuth}
        onOpenRecord={handleOpenRecord}
      />

      {/* Main Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 flex gap-8">
        
        {/* Desktop Sidebar */}
        <div className="hidden md:block">
          <Sidebar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onOpenRecord={handleOpenRecord}
          />
        </div>

        {/* Content Area */}
        <main className="flex-1 py-4 md:py-6">
          {activeTab === 'home' && (
            <HomePage
              onOpenAuth={handleOpenAuth}
              recordModalTrigger={recordTrigger}
              onResetRecordTrigger={() => setRecordTrigger(false)}
            />
          )}

          {activeTab === 'explore' && (
            <ExplorePage onOpenAuth={handleOpenAuth} />
          )}

          {activeTab === 'profile' && (
            <ProfilePage onOpenAuth={handleOpenAuth} />
          )}
        </main>

      </div>

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200 px-6 py-2.5 flex items-center justify-around shadow-lg">
        <button
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center gap-1 ${activeTab === 'home' ? 'text-indigo-600 font-bold' : 'text-slate-500 font-medium'}`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px]">{t('home')}</span>
        </button>

        <button
          onClick={handleOpenRecord}
          className="w-12 h-12 -mt-5 rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 text-white flex items-center justify-center shadow-lg shadow-purple-500/30"
        >
          <Mic className="w-6 h-6" />
        </button>

        <button
          onClick={() => setActiveTab('explore')}
          className={`flex flex-col items-center gap-1 ${activeTab === 'explore' ? 'text-indigo-600 font-bold' : 'text-slate-500 font-medium'}`}
        >
          <Compass className="w-5 h-5" />
          <span className="text-[10px]">{t('explore')}</span>
        </button>

        <button
          onClick={() => {
            if (!user) handleOpenAuth('login');
            else setActiveTab('profile');
          }}
          className={`flex flex-col items-center gap-1 ${activeTab === 'profile' ? 'text-sky-400' : 'text-slate-400'}`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] font-semibold">{t('profile')}</span>
        </button>
      </div>

      {/* Global Modals */}
      <AuthModal
        isOpen={authModal.isOpen}
        initialMode={authModal.mode}
        onClose={() => setAuthModal({ isOpen: false, mode: 'login' })}
      />

      <LanguageChangeModal />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <AppContent />
      </LanguageProvider>
    </AuthProvider>
  );
}
