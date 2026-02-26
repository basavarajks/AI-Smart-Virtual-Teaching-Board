// ── Gesture Engine ────────────────────────────────────────────────────────────
// Uses MediaPipe Hands to detect 21 landmarks and classify gestures

export const GESTURES = {
  DRAW: 'DRAW',               // Index finger up
  CURSOR: 'CURSOR',           // Index + Middle up
  ERASE: 'ERASE',             // Fist
  CLEAR: 'CLEAR',             // Open palm
  SELECT: 'SELECT',           // Two fingers (index + middle, separated)
  PINCH: 'PINCH',             // Thumb + Index close
  THREE_FINGERS: 'THREE_FINGERS',  // Index + Middle + Ring
  NONE: 'NONE',
};

// Finger tip landmark indices from MediaPipe
const TIPS = { THUMB: 4, INDEX: 8, MIDDLE: 12, RING: 16, PINKY: 20 };
const PIPS = { THUMB: 3, INDEX: 6, MIDDLE: 10, RING: 14, PINKY: 18 };
const MCP = { INDEX: 5, MIDDLE: 9, RING: 13, PINKY: 17 };

// Check if finger is extended (tip above pip)
const isUp = (lm, tip, pip) => lm[tip].y < lm[pip].y;

// Distance between two landmarks
const dist = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);

export const classifyGesture = (landmarks) => {
  if (!landmarks || landmarks.length < 21) return GESTURES.NONE;

  const lm = landmarks;

  const thumbUp = isUp(lm, TIPS.THUMB, PIPS.THUMB);
  const indexUp = isUp(lm, TIPS.INDEX, PIPS.INDEX);
  const middleUp = isUp(lm, TIPS.MIDDLE, PIPS.MIDDLE);
  const ringUp = isUp(lm, TIPS.RING, PIPS.RING);
  const pinkyUp = isUp(lm, TIPS.PINKY, PIPS.PINKY);

  const pinchDist = dist(lm[TIPS.THUMB], lm[TIPS.INDEX]);
  const isPinching = pinchDist < 0.06;

  // Open palm - all fingers up
  if (thumbUp && indexUp && middleUp && ringUp && pinkyUp) return GESTURES.CLEAR;

  // Fist - all fingers down
  if (!indexUp && !middleUp && !ringUp && !pinkyUp) return GESTURES.ERASE;

  // Pinch - thumb and index close together
  if (isPinching && !middleUp && !ringUp) return GESTURES.PINCH;

  // Three fingers - Index + Middle + Ring
  if (indexUp && middleUp && ringUp && !pinkyUp) return GESTURES.THREE_FINGERS;

  // Index + Middle up = cursor (no draw)
  if (indexUp && middleUp && !ringUp && !pinkyUp) return GESTURES.CURSOR;

  // Index only = draw
  if (indexUp && !middleUp && !ringUp && !pinkyUp) return GESTURES.DRAW;

  return GESTURES.NONE;
};

// Get index finger tip position (normalized 0-1)
export const getIndexTipPosition = (landmarks) => {
  if (!landmarks || landmarks.length < 9) return null;
  return { x: landmarks[8].x, y: landmarks[8].y };
};

// Get midpoint between thumb and index (for pinch point)
export const getPinchPoint = (landmarks) => {
  if (!landmarks) return null;
  return {
    x: (landmarks[4].x + landmarks[8].x) / 2,
    y: (landmarks[4].y + landmarks[8].y) / 2,
  };
};

// Get distance between thumb and index (for pinch scale)
export const getPinchDistance = (landmarks) => {
  if (!landmarks) return 0;
  return dist(landmarks[4], landmarks[8]);
};

// Initialize MediaPipe Hands
export const initMediaPipe = (videoElement, onResults) => {
  const hands = new window.Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
  });

  hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7,
  });

  hands.onResults(onResults);

  const camera = new window.Camera(videoElement, {
    onFrame: async () => {
      await hands.send({ image: videoElement });
    },
    width: 1280,
    height: 720,
  });

  camera.start();
  return { hands, camera };
};

// Map normalized position to canvas coordinates
export const normalizeToCanvas = (pos, canvasWidth, canvasHeight, flipX = true) => {
  if (!pos) return null;
  return {
    x: flipX ? (1 - pos.x) * canvasWidth : pos.x * canvasWidth,
    y: pos.y * canvasHeight,
  };
};
