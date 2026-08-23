import React, { useState, useRef } from 'react';
import { UploadCloud, FileAudio, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function AudioUploader({ onFileSelected, onDiscard }) {
  const { t } = useLanguage();
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [fileDuration, setFileDuration] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef(null);

  const MAX_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB Limit
  const MAX_DURATION_SEC = 300; // 5 Minutes (300 seconds)

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndProcessFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndProcessFile(e.target.files[0]);
    }
  };

  const validateAndProcessFile = (file) => {
    setErrorMsg('');

    if (file.size > MAX_SIZE_BYTES) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
      setErrorMsg(`File size (${sizeMB} MB) exceeds the strict 100 MB limit. Please choose a smaller audio file.`);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const audioTest = new Audio();
    audioTest.src = objectUrl;

    audioTest.onloadedmetadata = () => {
      const duration = audioTest.duration;
      if (duration > MAX_DURATION_SEC) {
        URL.revokeObjectURL(objectUrl);
        setErrorMsg(`Audio duration (${Math.round(duration)}s) exceeds the strict 5-minute limit (300s). Please upload an audio file under 5 minutes.`);
        return;
      }

      setSelectedFile(file);
      setPreviewUrl(objectUrl);
      setFileDuration(duration);

      onFileSelected({
        file,
        url: objectUrl,
        duration: duration,
        size: file.size,
      });
    };

    audioTest.onerror = () => {
      setSelectedFile(file);
      setPreviewUrl(objectUrl);
      setFileDuration(0);
      onFileSelected({
        file,
        url: objectUrl,
        duration: 0,
        size: file.size,
      });
    };
  };

  const handleDiscard = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setFileDuration(0);
    setErrorMsg('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (onDiscard) onDiscard();
  };

  return (
    <div className="w-full space-y-3">
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5 animate-in fade-in">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
          <span className="font-semibold">{errorMsg}</span>
        </div>
      )}

      {!selectedFile ? (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`w-full rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition-all ${
            dragActive
              ? 'border-indigo-500 bg-indigo-50/80 scale-[0.99]'
              : 'border-indigo-200 bg-gradient-to-b from-indigo-50/30 to-purple-50/20 hover:border-indigo-400 hover:bg-indigo-50/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.webm,.ogg,.aac,.flac"
            onChange={handleFileInputChange}
            className="hidden"
          />

          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center mx-auto mb-3 shadow-md shadow-indigo-500/20">
            <UploadCloud className="w-6 h-6" />
          </div>

          <div className="text-xs font-bold text-slate-800 mb-1">
            {t('dropAudioFile')}
          </div>
          <div className="text-[11px] text-slate-500 font-medium max-w-xs mx-auto">
            Strict limits: Maximum <strong className="text-indigo-600">5 minutes</strong> duration & <strong className="text-purple-600">100 MB</strong> size
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <FileAudio className="w-5 h-5" />
              </div>
              <div className="min-w-0 text-left">
                <div className="text-xs font-bold text-slate-900 truncate max-w-xs">{selectedFile.name}</div>
                <div className="text-[11px] text-slate-500 flex items-center gap-2 font-medium">
                  <span>{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                  {fileDuration > 0 && (
                    <>
                      <span>•</span>
                      <span>{Math.floor(fileDuration / 60)}:{Math.floor(fileDuration % 60).toString().padStart(2, '0')}</span>
                    </>
                  )}
                  <span className="text-emerald-600 font-bold flex items-center gap-0.5">
                    <CheckCircle2 className="w-3 h-3" /> Valid
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDiscard}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              title="Remove File"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {previewUrl && (
            <audio src={previewUrl} controls className="w-full h-8" />
          )}
        </div>
      )}
    </div>
  );
}
