// ── Recording Engine ──────────────────────────────────────────────────────────
// Records canvas + audio using MediaRecorder API (free, built into browser)

let mediaRecorder = null;
let recordedChunks = [];

export const startRecording = async (canvasElement, onStart, onStop) => {
  try {
    // Capture canvas stream at 30fps
    const canvasStream = canvasElement.captureStream(30);

    // Capture microphone audio
    const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    const audioTracks = audioStream.getAudioTracks();

    // Combine canvas video + microphone audio
    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...audioTracks,
    ]);

    recordedChunks = [];

    // Use webm format (most compatible)
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : 'video/webm';

    mediaRecorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: 2500000, // 2.5 Mbps
    });

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) recordedChunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: mimeType });
      onStop?.(blob);
      // Stop all tracks
      combinedStream.getTracks().forEach((t) => t.stop());
    };

    mediaRecorder.start(1000); // Collect data every 1 second
    onStart?.();
    console.log('⏺️ Recording started');
    return mediaRecorder;
  } catch (err) {
    console.error('Recording error:', err);
    throw new Error(`Could not start recording: ${err.message}`);
  }
};

export const stopRecording = () => {
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
    console.log('⏹️ Recording stopped');
  }
};

export const downloadRecording = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `lecture_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.webm`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const getRecordingDuration = (startTime) => {
  const elapsed = Date.now() - startTime;
  const seconds = Math.floor(elapsed / 1000);
  const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
};
