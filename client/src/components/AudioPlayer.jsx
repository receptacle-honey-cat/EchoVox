import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Download } from 'lucide-react';

export default function AudioPlayer({ audioUrl, duration = 0, waveformData = [] }) {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(duration || 0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  const peaks = (waveformData && waveformData.length > 0)
    ? waveformData
    : [0.3, 0.5, 0.8, 0.4, 0.7, 0.9, 0.6, 0.3, 0.8, 0.5, 0.9, 0.7, 0.4, 0.6, 0.8, 0.3, 0.7, 0.9, 0.5, 0.4, 0.8, 0.6, 0.3, 0.9, 0.7, 0.5, 0.8, 0.6, 0.4, 0.7, 0.5, 0.3, 0.8, 0.6, 0.9, 0.4, 0.7, 0.5, 0.3, 0.8, 0.6, 0.4, 0.9, 0.7, 0.5, 0.3, 0.8, 0.6];

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration)) {
        setTotalDuration(audio.duration);
      }
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, []);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().then(() => setIsPlaying(true)).catch((e) => console.log('Audio play error:', e));
    }
  };

  const handleSeek = (index) => {
    const audio = audioRef.current;
    if (!audio || !totalDuration) return;

    const seekRatio = index / peaks.length;
    const targetTime = seekRatio * totalDuration;
    audio.currentTime = targetTime;
    setCurrentTime(targetTime);
  };

  const togglePlaybackRate = () => {
    const rates = [0.75, 1, 1.25, 1.5, 2];
    const nextIdx = (rates.indexOf(playbackRate) + 1) % rates.length;
    const nextRate = rates[nextIdx];
    setPlaybackRate(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  };

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isMuted) {
      audio.muted = false;
      setIsMuted(false);
    } else {
      audio.muted = true;
      setIsMuted(true);
    }
  };

  const formatTime = (secs) => {
    if (!secs || isNaN(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const progressRatio = totalDuration > 0 ? currentTime / totalDuration : 0;
  const activePeakIndex = Math.floor(progressRatio * peaks.length);

  return (
    <div className="w-full rounded-2xl bg-gradient-to-r from-slate-50 via-indigo-50/30 to-purple-50/20 border border-indigo-100/90 p-3.5 sm:p-4 shadow-xs">
      <audio ref={audioRef} src={audioUrl} preload="metadata" />

      <div className="flex items-center gap-3 sm:gap-4">
        <button
          onClick={togglePlay}
          className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-md transition-all transform hover:scale-105 ${
            isPlaying
              ? 'bg-gradient-to-tr from-pink-500 via-purple-600 to-indigo-600 text-white shadow-purple-500/30'
              : 'bg-white hover:bg-slate-50 text-indigo-600 border border-indigo-100 shadow-indigo-500/10'
          }`}
        >
          {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
        </button>

        <div className="flex-1 space-y-2 min-w-0">
          <div className="h-10 flex items-center gap-[2.5px] cursor-pointer group py-1" title="Click anywhere to seek">
            {peaks.map((peak, idx) => {
              const isPast = idx <= activePeakIndex;
              const heightPct = Math.max(18, Math.min(100, Math.round(peak * 100)));

              return (
                <div
                  key={idx}
                  onClick={() => handleSeek(idx)}
                  className="flex-1 h-full flex items-center justify-center"
                >
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full max-w-[4px] rounded-full transition-all duration-75 ${
                      isPast
                        ? 'bg-gradient-to-t from-indigo-600 via-purple-500 to-pink-500 shadow-[0_0_4px_rgba(99,102,241,0.4)]'
                        : 'bg-slate-200 group-hover:bg-slate-300'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono">
            <div className="flex items-center gap-1.5 font-bold text-indigo-700">
              <span>{formatTime(currentTime)}</span>
              <span className="text-slate-400">/</span>
              <span className="text-slate-500 font-semibold">{formatTime(totalDuration)}</span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={togglePlaybackRate}
                className="px-2 py-0.5 rounded-md bg-white hover:bg-slate-50 text-indigo-700 font-bold text-[10px] border border-indigo-100 shadow-xs transition-colors"
                title="Playback Speed"
              >
                {playbackRate}x
              </button>

              <button
                onClick={toggleMute}
                className="text-slate-500 hover:text-slate-900 transition-colors p-1"
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-500" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>

              <a
                href={audioUrl}
                download
                target="_blank"
                rel="noreferrer"
                className="text-slate-500 hover:text-indigo-600 transition-colors p-1"
                title="Download Audio"
              >
                <Download className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
