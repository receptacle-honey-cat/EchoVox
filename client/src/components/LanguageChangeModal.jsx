import React from 'react';
import { Globe, ShieldCheck, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import OtpModal from './OtpModal';

export default function LanguageChangeModal() {
  const { isLangModalOpen, pendingLang, closeLangModal, completeLanguageChange, t } = useLanguage();
  const { user } = useAuth();

  if (!isLangModalOpen || !pendingLang) return null;

  return (
    <OtpModal
      isOpen={isLangModalOpen}
      onClose={closeLangModal}
      action="change_language"
      payload={{ targetLanguage: pendingLang.code, languageName: pendingLang.name }}
      userEmail={user?.email}
      onSuccess={(data) => {
        completeLanguageChange(pendingLang.code, data.otpToken);
      }}
    />
  );
}
