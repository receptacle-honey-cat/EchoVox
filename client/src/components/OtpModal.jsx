import React, { useState, useEffect, useRef } from 'react';
import { Mail, ShieldCheck, AlertCircle, RefreshCw, X, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import api from '../utils/api';

export default function OtpModal({ isOpen, onClose, action, payload, onSuccess, userEmail }) {
  const { t } = useLanguage();
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [maskedEmail, setMaskedEmail] = useState('');
  const [resendCountdown, setResendCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const inputRefs = useRef([]);

  useEffect(() => {
    if (isOpen) {
      setOtpDigits(['', '', '', '', '', '']);
      setError('');
      setSuccessMsg('');
      requestInitialOtp();
    }
  }, [isOpen]);

  useEffect(() => {
    let timer = null;
    if (resendCountdown > 0 && !canResend) {
      timer = setInterval(() => {
        setResendCountdown((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendCountdown, canResend]);

  const requestInitialOtp = async () => {
    setIsSending(true);
    setError('');
    try {
      const res = await api.post('/otp/request', { action, payload });
      if (res.data.success) {
        setMaskedEmail(res.data.maskedEmail);
        setResendCountdown(60);
        setCanResend(false);
        setTimeout(() => {
          if (inputRefs.current[0]) inputRefs.current[0].focus();
        }, 100);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to dispatch OTP to your email inbox.');
    } finally {
      setIsSending(false);
    }
  };

  const handleDigitChange = (index, value) => {
    if (value.length > 1) {
      const pasted = value.replace(/[^0-9]/g, '').slice(0, 6);
      const newDigits = [...otpDigits];
      for (let i = 0; i < pasted.length; i++) {
        newDigits[i] = pasted[i];
      }
      setOtpDigits(newDigits);
      const nextIndex = Math.min(pasted.length, 5);
      if (inputRefs.current[nextIndex]) inputRefs.current[nextIndex].focus();
      return;
    }

    const clean = value.replace(/[^0-9]/g, '');
    const newDigits = [...otpDigits];
    newDigits[index] = clean;
    setOtpDigits(newDigits);

    if (clean && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const fullOtp = otpDigits.join('');

  const handleVerify = async (e) => {
    if (e) e.preventDefault();
    if (fullOtp.length !== 6) {
      setError('Please enter the complete 6-digit OTP.');
      return;
    }

    setIsVerifying(true);
    setError('');
    try {
      const res = await api.post('/otp/verify', {
        action,
        otp: fullOtp,
        payload,
      });

      if (res.data.success) {
        setSuccessMsg(res.data.message || 'OTP verified successfully!');
        setTimeout(() => {
          onSuccess(res.data);
          onClose();
        }, 600);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired OTP code. Please check your inbox.');
    } finally {
      setIsVerifying(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in">
      <div className="relative w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200 animate-in zoom-in-95">
        
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 mx-auto flex items-center justify-center shadow-md shadow-purple-500/20 text-white">
            <Mail className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-black text-slate-900">
            {action === 'upload_audio' ? 'Authorize Audio Tweet Upload' : 'Verify Language Change'}
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            {t('otpSentTo')}{' '}
            <span className="font-bold text-indigo-600">{maskedEmail || userEmail || 'your Gmail inbox'}</span>
          </p>
          <p className="text-[11px] text-amber-700 font-semibold bg-amber-50 py-1 px-3 rounded-full border border-amber-200/80 inline-block">
            📩 {t('checkInboxPrompt')}
          </p>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-6 space-y-5">
          <div className="flex justify-center gap-2 sm:gap-3">
            {otpDigits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => (inputRefs.current[index] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                disabled={isVerifying}
                className="w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-black font-mono rounded-2xl bg-slate-50 border border-slate-300 text-slate-900 focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none shadow-xs transition-all"
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={isVerifying || fullOtp.length !== 6}
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 hover:from-indigo-500 hover:to-pink-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-xs shadow-md shadow-indigo-500/25 flex items-center justify-center gap-2 transition-all"
          >
            {isVerifying ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Verifying Code...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>{action === 'upload_audio' ? t('verifyAndPost') : t('verifyAndSwitchLang')}</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-slate-500 flex items-center justify-center gap-2 font-medium">
          <span>Didn't receive email?</span>
          {canResend ? (
            <button
              onClick={requestInitialOtp}
              disabled={isSending}
              className="text-indigo-600 hover:underline font-bold flex items-center gap-1"
            >
              {isSending ? <RefreshCw className="w-3 h-3 animate-spin" /> : null}
              {t('resendOtp')}
            </button>
          ) : (
            <span className="text-slate-400 font-mono">
              {t('resendIn')} {resendCountdown}{t('seconds')}
            </span>
          )}
        </div>

      </div>
    </div>
  );
}
