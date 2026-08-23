import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations, SUPPORTED_LANGUAGES } from '../i18n/translations';
import { useAuth } from './AuthContext';
import api from '../utils/api';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const { user, updateUserLanguage } = useAuth();
  
  const [currentLang, setCurrentLang] = useState(() => {
    const saved = localStorage.getItem('echovox_lang');
    return saved || 'en';
  });

  // Sync with user's preferred language when logged in
  useEffect(() => {
    if (user && user.preferred_language && user.preferred_language !== currentLang) {
      setCurrentLang(user.preferred_language);
      localStorage.setItem('echovox_lang', user.preferred_language);
    }
  }, [user]);

  // Modal State for Language Change OTP Verification
  const [isLangModalOpen, setIsLangModalOpen] = useState(false);
  const [pendingLang, setPendingLang] = useState(null);

  const t = (key) => {
    const dict = translations[currentLang] || translations.en;
    return dict[key] || translations.en[key] || key;
  };

  const requestLanguageChange = (targetLangCode) => {
    if (targetLangCode === currentLang) return;
    const target = SUPPORTED_LANGUAGES.find((l) => l.code === targetLangCode);
    setPendingLang(target);
    setIsLangModalOpen(true);
  };

  const completeLanguageChange = async (targetLangCode, otpToken) => {
    try {
      const res = await api.post('/user/language', {
        targetLanguage: targetLangCode,
        otpToken,
      });
      if (res.data.success) {
        setCurrentLang(targetLangCode);
        localStorage.setItem('echovox_lang', targetLangCode);
        updateUserLanguage(targetLangCode);
        setIsLangModalOpen(false);
        setPendingLang(null);
        return { success: true };
      }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || err.message };
    }
  };

  const closeLangModal = () => {
    setIsLangModalOpen(false);
    setPendingLang(null);
  };

  return (
    <LanguageContext.Provider value={{
      currentLang,
      setCurrentLang,
      t,
      supportedLanguages: SUPPORTED_LANGUAGES,
      requestLanguageChange,
      completeLanguageChange,
      isLangModalOpen,
      pendingLang,
      closeLangModal,
    }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
