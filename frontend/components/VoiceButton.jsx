'use client';

import { Mic, Sparkles, Square } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { api } from '@/lib/api';

const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'];

const STATUS = {
  idle: '',
  listening: 'Listening...',
  processing: 'Turning speech into text...',
  ready: 'Voice added',
  unsupported: 'Voice input is not supported in this browser.'
};

const getSpeechRecognition = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

const getSupportedMimeType = () => {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }

  return MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) || '';
};

const extensionFromMimeType = (mimeType) => {
  if (mimeType.includes('mp4')) return 'm4a';
  if (mimeType.includes('ogg')) return 'ogg';
  if (mimeType.includes('webm')) return 'webm';

  return 'wav';
};

const normalizeTranscript = (value) => value.replace(/\s+/g, ' ').trim();

export function VoiceButton({
  onText,
  disabled,
  compact = false,
  showStatus = true,
  variant = 'default',
  onListeningChange,
  onStatusChange,
  onError
}) {
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState('');
  const recorderRef = useRef(null);
  const recognitionRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const mimeTypeRef = useRef('');

  const active = recording || processing;
  const recognitionClass = useMemo(() => getSpeechRecognition(), []);
  const hero = variant === 'hero';

  useEffect(() => {
    onListeningChange?.(recording);
  }, [onListeningChange, recording]);

  useEffect(() => {
    onStatusChange?.(status);
  }, [onStatusChange, status]);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const resetRecorder = () => {
    recorderRef.current = null;
    chunksRef.current = [];
    mimeTypeRef.current = '';
    stopStream();
  };

  const stopRecognition = () => {
    if (recognitionRef.current) {
      recognitionRef.current.onresult = null;
      recognitionRef.current.onerror = null;
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
  };

  useEffect(() => () => {
    stopRecognition();
    resetRecorder();
  }, []);

  const setErrorStatus = (message) => {
    setStatus(message);
    onError?.(message);
  };

  const applyTranscript = async (value) => {
    const text = normalizeTranscript(value || '');

    if (!text) {
      setErrorStatus("Couldn't hear that, try again.");
      return;
    }

    await onText(text);
    setStatus(STATUS.ready);
  };

  const transcribeRecordedAudio = async () => {
    setProcessing(true);
    setStatus(STATUS.processing);

    try {
      const mimeType = mimeTypeRef.current || 'audio/webm';
      const blob = new Blob(chunksRef.current, { type: mimeType });
      const filename = `voice.${extensionFromMimeType(mimeType)}`;
      const payload = await api.transcribeVoice(blob, filename);
      await applyTranscript(payload.text);
    } catch (error) {
      setErrorStatus(error.message || "Couldn't hear that, try again.");
    } finally {
      setProcessing(false);
      resetRecorder();
    }
  };

  const startBrowserRecognition = () => {
    if (!recognitionClass) {
      return false;
    }

    const recognition = new recognitionClass();
    let transcript = '';

    recognition.lang = 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript || '')
        .join(' ');

      const finalResult = Array.from(event.results).find((result) => result.isFinal);
      setStatus(finalResult ? STATUS.processing : STATUS.listening);
    };

    recognition.onerror = (event) => {
      const message =
        event.error === 'not-allowed'
          ? 'Microphone permission was denied.'
          : event.error === 'no-speech'
            ? "Couldn't hear that, try again."
            : 'Voice recognition failed. Try again.';

      setRecording(false);
      setProcessing(false);
      setErrorStatus(message);
      stopRecognition();
    };

    recognition.onend = async () => {
      setRecording(false);
      recognitionRef.current = null;

      if (!transcript.trim()) {
        setErrorStatus("Couldn't hear that, try again.");
        return;
      }

      setProcessing(true);
      setStatus(STATUS.processing);

      try {
        await applyTranscript(transcript);
      } catch (error) {
        setErrorStatus(error.message || 'Voice recognition failed.');
      } finally {
        setProcessing(false);
      }
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setRecording(true);
      setStatus(STATUS.listening);
      return true;
    } catch (_error) {
      recognitionRef.current = null;
      setRecording(false);
      setStatus('');
      return false;
    }
  };

  const startRecordedAudio = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorStatus(STATUS.unsupported);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = getSupportedMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      streamRef.current = stream;
      recorderRef.current = recorder;
      chunksRef.current = [];
      mimeTypeRef.current = recorder.mimeType || mimeType || 'audio/webm';

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        setRecording(false);
        setProcessing(false);
        setErrorStatus('Microphone recording failed.');
        resetRecorder();
      };

      recorder.onstop = async () => {
        setRecording(false);

        if (!chunksRef.current.length) {
          setErrorStatus("Couldn't hear that, try again.");
          resetRecorder();
          return;
        }

        await transcribeRecordedAudio();
      };

      recorder.start(250);
      setRecording(true);
      setStatus(STATUS.listening);
    } catch (error) {
      const message = error?.name === 'NotAllowedError' ? 'Microphone permission was denied.' : 'Unable to access the microphone.';
      setErrorStatus(message);
      resetRecorder();
    }
  };

  const start = async () => {
    if (disabled || active) {
      return;
    }

    setStatus('');

    if (startBrowserRecognition()) {
      return;
    }

    await startRecordedAudio();
  };

  const stop = () => {
    if (recognitionRef.current) {
      stopRecognition();
      setRecording(false);
      return;
    }

    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
      setStatus(STATUS.processing);
    }
  };

  const label = recording ? 'Stop recording' : processing ? 'Processing voice' : 'Voice input';
  const iconSize = hero ? 34 : 18;
  const buttonClassName = hero
    ? `group relative isolate flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border text-paper transition duration-200 disabled:opacity-60 sm:h-32 sm:w-32 ${
        active
          ? 'border-white/30 bg-white/[0.12] shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_0_40px_rgba(201,215,192,0.18)]'
          : 'border-white/[0.16] bg-white/[0.06] hover:bg-white/[0.1]'
      }`
    : `group relative isolate flex items-center justify-center gap-2 overflow-hidden rounded-[8px] border font-semibold text-paper transition duration-200 disabled:opacity-60 ${
        compact ? 'h-12 w-12 shrink-0 p-0' : 'w-full px-4 py-3'
      } ${
        active
          ? 'border-white/25 bg-white/[0.12] shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_0_28px_rgba(228,135,255,0.16)]'
          : 'border-white/[0.15] bg-white/[0.08] hover:bg-white/[0.12]'
      }`;

  return (
    <div className={compact ? 'relative' : hero ? 'relative flex flex-col items-center' : ''}>
      <button
        type="button"
        disabled={disabled || processing}
        onClick={recording ? stop : start}
        className={buttonClassName}
        aria-label={label}
        aria-pressed={recording}
      >
        {hero ? (
          <>
            <span
              aria-hidden="true"
              className={`voice-pulse-ring absolute inset-[-14px] rounded-full border border-white/15 ${active ? 'opacity-100' : 'opacity-0'}`}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-[-1px] rounded-full transition-opacity duration-300 ${
                active ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <span className="voice-glow-gradient absolute inset-0 rounded-full" />
              <span className="absolute inset-[1px] rounded-full bg-[rgba(18,18,17,0.8)] backdrop-blur-xl" />
            </span>
            <span
              aria-hidden="true"
              className="absolute inset-[10px] rounded-full border border-white/10 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.2),rgba(255,255,255,0.03)_58%,transparent_100%)]"
            />
          </>
        ) : null}
        {hero ? null : (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-[-1px] rounded-[8px] transition-opacity duration-300 ${
              active ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <span className="voice-glow-gradient absolute inset-0 rounded-[8px]" />
            <span className="absolute inset-[1px] rounded-[7px] bg-[rgba(18,18,17,0.76)] backdrop-blur-xl" />
          </span>
        )}
        <span className={`relative z-10 flex items-center justify-center gap-2 ${hero ? 'flex-col' : ''}`}>
          {recording ? <Square size={iconSize} /> : processing ? <Sparkles size={iconSize} /> : <Mic size={iconSize} />}
          {compact || hero ? null : label}
        </span>
      </button>
      {showStatus && status ? (
        <p className={`mt-2 text-xs font-semibold text-mist ${compact ? 'absolute left-0 top-full z-10 min-w-[12rem]' : ''}`}>{status}</p>
      ) : null}
    </div>
  );
}
