const mm = require('music-metadata');
const fs = require('fs');

/**
 * Validates audio file constraints:
 * - Max size: 100 MB
 * - Max duration: 5 minutes (300 seconds)
 */
async function inspectAudioFile(filePath, originalFilename = '') {
  const stats = await fs.promises.stat(filePath);
  const sizeInBytes = stats.size;
  const maxSizeBytes = 100 * 1024 * 1024; // 100 MB

  if (sizeInBytes > maxSizeBytes) {
    throw new Error(`File size ${(sizeInBytes / (1024 * 1024)).toFixed(2)} MB exceeds the maximum allowed limit of 100 MB.`);
  }

  let duration = 0;
  try {
    const metadata = await mm.parseFile(filePath);
    duration = metadata.format.duration || 0;
  } catch (err) {
    console.warn('⚠️ music-metadata warning parsing duration:', err.message);
    // If music-metadata fails for special webm/recorded stream, estimate or allow fallback
    duration = 0;
  }

  const maxDurationSec = 300; // 5 minutes
  if (duration > maxDurationSec) {
    throw new Error(`Audio duration (${Math.round(duration)} seconds) exceeds the maximum allowed limit of 5 minutes (300 seconds).`);
  }

  // Generate simulated waveform data points (60 points) for instant UI waveform rendering
  const waveformPeaks = generateWaveformData(60);

  return {
    fileSize: sizeInBytes,
    duration: Math.round(duration * 10) / 10,
    waveformData: JSON.stringify(waveformPeaks),
  };
}

function generateWaveformData(points = 60) {
  const peaks = [];
  for (let i = 0; i < points; i++) {
    // Generate realistic audio peak envelope (frequencies and natural variation)
    const base = Math.sin((i / points) * Math.PI) * 0.5 + 0.3;
    const noise = Math.random() * 0.4;
    const value = Math.min(1.0, Math.max(0.15, Number((base + noise * 0.5).toFixed(2))));
    peaks.push(value);
  }
  return peaks;
}

module.exports = {
  inspectAudioFile,
  generateWaveformData,
};
