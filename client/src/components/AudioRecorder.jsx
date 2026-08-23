import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Pause, Play, RotateCcw, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function AudioRecorder({ onRecordingComplete, onDiscard }) {
  const { t } = useLanguage();
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [micPermissionError, setMicPermissionError] = useState('');

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const canvasRef = useRef(null);
  const animationFrameRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);

  const MAX_DURATION_SEC = 300; // 5 Minutes strict constraint

  useEffect(() => {
    return () => {
      cleanupAudio();
    };
  }, []);

  const cleanupAudio = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
    }
  };

  const startRecording = async () => {
    setMicPermissionError('');
    chunksRef.current = [];
    setAudioBlob(null);
    setAudioUrl(null);
    setDurationSec(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);

        const audioFile = new File([blob], `voice_tweet_${Date.now()}.webm`, {
          type: mimeType,
          lastModified: Date.now(),
        });

        onRecordingComplete({
          file: audioFile,
          blob,
          url,
          duration: durationSec,
          size: blob.size,
        });
      };

      recorder.start(250);
      setIsRecording(true);
      setIsPaused(false);

      drawLiveWaveform();

      timerRef.current = setInterval(() => {
        setDurationSec((prev) => {
          if (prev + 1 >= MAX_DURATION_SEC) {
            stopRecording();
            return MAX_DURATION_SEC;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      console.error('Microphone access error:', err);
      setMicPermissionError('Microphone access denied. Please allow microphone permissions in your browser.');
    }
  };

  const drawLiveWaveform = () => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;

    const ctx = canvas.getContext('2d');
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      animationFrameRef.current = requestAnimationFrame(render);
      analyser.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / bufferLength) * 2;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * canvas.height * 0.85;

        const gradient = ctx.createLinearGradient(0, canvas.height, 0, 0);
        gradient.addColorStop(0, '#6366f1');
        gradient.addColorStop(0.5, '#a855f7');
        gradient.addColorStop(1, '#ec4899');

        ctx.fillStyle = gradient;
        ctx.fillRect(x, canvas.height - barHeight, barWidth - 2, barHeight);

        x += barWidth;
      }
    };

    render();
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const resumeRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      timerRef.current = setInterval(() => {
        setDurationSec((prev) => {
          if (prev + 1 >= MAX_DURATION_SEC) {
            stopRecording();
            return MAX_DURATION_SEC;
          }
          return prev + 1;
        });
      }, 1000);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setIsPaused(false);
    cleanupAudio();
  };

  const handleDiscard = () => {
    stopRecording();
    setAudioBlob(null);
    setAudioUrl(null);
    setDurationSec(0);
    if (onDiscard) onDiscard();
  };

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const isNearLimit = durationSec >= 270;

  return (
    <div className="w-full rounded-3xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-black text-indigo-700">
          <Mic className="w-4 h-4 text-pink-500 animate-pulse" />
          <span>Studio Voice Recorder</span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-semibold">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
          <span>Max: 05:00 min</span>
        </div>
      </div>

      {micPermissionError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{micPermissionError}</span>
        </div>
      )}

      <div className="h-28 rounded-2xl bg-gradient-to-b from-indigo-50/50 via-purple-50/30 to-slate-50 border border-indigo-100 flex flex-col items-center justify-center relative overflow-hidden p-3">
        {isRecording ? (
          <>
            <canvas ref={canvasRef} width={360} height={80} className="w-full h-16" />
            <div className="flex items-center gap-2 mt-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
              <span className={`font-mono text-lg font-black ${isNearLimit ? 'text-rose-600 animate-pulse' : 'text-slate-900'}`}>
                {formatTimer(durationSec)}
              </span>
              <span className="text-[11px] text-slate-400 font-semibold">/ 05:00</span>
            </div>
          </>
        ) : audioUrl ? (
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center gap-2 text-emerald-700 text-sm font-bold">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>Voice Recording Ready ({formatTimer(durationSec)})</span>
            </div>
            <audio src={audioUrl} controls className="h-8 max-w-xs mx-auto" />
          </div>
        ) : (
          <div className="text-center text-slate-500 text-xs space-y-1">
            <Mic className="w-8 h-8 mx-auto text-indigo-400" />
            <div className="font-bold text-slate-700">Click "Start Recording" to speak your voice tweet</div>
            <div className="text-[10px] text-slate-400">Crisp voice capture with real-time waveform visualizer</div>
          </div>
        )}

        {isNearLimit && isRecording && (
          <div className="absolute top-2 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold border border-rose-200">
            ⚠️ 5-minute maximum limit approaching!
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-3">
        {!isRecording && !audioUrl && (
          <button
            type="button"
            onClick={startRecording}
            className="py-2.5 px-6 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 hover:from-indigo-500 hover:to-pink-400 text-white font-extrabold text-xs shadow-md shadow-indigo-500/20 flex items-center gap-2 transition-all transform hover:scale-105"
          >
            <Mic className="w-4 h-4" />
            <span>{t('startRecording')}</span>
          </button>
        )}

        {isRecording && (
          <>
            {isPaused ? (
              <button
                type="button"
                onClick={resumeRecording}
                className="py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 border border-slate-200"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{t('resumeRecording')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={pauseRecording}
                className="py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 border border-slate-200"
              >
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>{t('pauseRecording')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={stopRecording}
              className="py-2 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md shadow-rose-600/30 flex items-center gap-1.5"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>{t('stopRecording')}</span>
            </button>
          </>
        )}

        {audioUrl && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDiscard}
              className="py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-rose-600 text-xs font-bold flex items-center gap-1.5 border border-slate-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('discardAudio')}</span>
            </button>
          </div>
        )}
      </div>

    </div>
  );
}
