// ── Voice Command Engine ──────────────────────────────────────────────────────
// Uses Web Speech API (built into Chrome/Edge - FREE, no API key needed)

const COMMANDS = [
  { phrases: ['clear screen', 'clear board', 'clear all', 'erase board'], action: 'CLEAR' },
  { phrases: ['save lecture', 'save board', 'save class', 'save'], action: 'SAVE' },
  { phrases: ['change to red', 'red color', 'use red', 'switch red'], action: 'COLOR_RED' },
  { phrases: ['change to blue', 'blue color', 'use blue', 'switch blue'], action: 'COLOR_BLUE' },
  { phrases: ['change to green', 'green color', 'use green', 'switch green'], action: 'COLOR_GREEN' },
  { phrases: ['change to white', 'white color', 'use white', 'switch white'], action: 'COLOR_WHITE' },
  { phrases: ['change to yellow', 'yellow color', 'use yellow'], action: 'COLOR_YELLOW' },
  { phrases: ['start recording', 'begin recording', 'record'], action: 'RECORD_START' },
  { phrases: ['stop recording', 'end recording', 'stop record'], action: 'RECORD_STOP' },
  { phrases: ['undo', 'go back'], action: 'UNDO' },
  { phrases: ['redo', 'go forward'], action: 'REDO' },
  { phrases: ['take screenshot', 'screenshot', 'capture'], action: 'SCREENSHOT' },
  { phrases: ['export pdf', 'save pdf', 'download pdf'], action: 'EXPORT_PDF' },
  { phrases: ['eraser mode', 'use eraser', 'erase mode'], action: 'ERASER' },
  { phrases: ['draw mode', 'pen mode', 'drawing mode'], action: 'DRAW_MODE' },
  { phrases: ['increase size', 'bigger pen', 'pen up'], action: 'SIZE_UP' },
  { phrases: ['decrease size', 'smaller pen', 'pen down'], action: 'SIZE_DOWN' },
  { phrases: ['end class', 'stop class', 'end lecture'], action: 'END_CLASS' },
  { phrases: ['show grid', 'hide grid', 'toggle grid'], action: 'TOGGLE_GRID' },
  { phrases: ['dark mode', 'light mode', 'toggle theme'], action: 'TOGGLE_THEME' },
];

const matchCommand = (transcript) => {
  const lower = transcript.toLowerCase().trim();
  for (const cmd of COMMANDS) {
    for (const phrase of cmd.phrases) {
      if (lower.includes(phrase)) return cmd.action;
    }
  }
  return null;
};

export const startVoiceRecognition = (onCommand, onListening, onError) => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    onError?.('Voice recognition not supported. Please use Google Chrome or Microsoft Edge.');
    return null;
  }

  const recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = false;
  recognition.lang = 'en-US';
  recognition.maxAlternatives = 3;

  recognition.onstart = () => {
    console.log('🎤 Voice recognition started');
    onListening?.(true);
  };

  recognition.onresult = (event) => {
    const results = event.results;
    for (let i = event.resultIndex; i < results.length; i++) {
      if (results[i].isFinal) {
        const transcript = results[i][0].transcript;
        console.log('Voice heard:', transcript);
        const action = matchCommand(transcript);
        if (action) {
          console.log('Command matched:', action);
          onCommand(action, transcript);
        }
      }
    }
  };

  recognition.onerror = (event) => {
    console.error('Voice error:', event.error);
    if (event.error !== 'no-speech') {
      onError?.(`Voice error: ${event.error}`);
    }
  };

  recognition.onend = () => {
    onListening?.(false);
    // Auto-restart to keep listening
    try { recognition.start(); } catch (e) {}
  };

  recognition.start();
  return recognition;
};

export const stopVoiceRecognition = (recognition) => {
  if (recognition) {
    recognition.onend = null; // Prevent auto-restart
    recognition.stop();
  }
};

export const COMMAND_LIST = COMMANDS.map((c) => ({
  phrase: c.phrases[0],
  action: c.action,
}));
