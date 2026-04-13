'use client';

import { Mic, Square } from 'lucide-react';
import { useRef, useState } from 'react';

import { api } from '@/lib/api';

export function VoiceButton({ onText, disabled, compact = false }) {
  const [recording, setRecording] = useState(false);
  const [status, setStatus] = useState('');
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  const start = async () => {
    setStatus('');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    recorderRef.current = recorder;
    chunksRef.current = [];

    recorder.ondataavailable = (event) => {
      chunksRef.current.push(event.data);
    };

    recorder.onstop = async () => {
      stream.getTracks().forEach((track) => track.stop());
      setStatus('Listening...');

      try {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const payload = await api.transcribeVoice(blob);
        onText(payload.text);
        setStatus(payload.text ? 'Voice added' : 'Voice ready after API key setup');
      } catch (error) {
        setStatus(error.message);
      }
    };

    recorder.start();
    setRecording(true);
  };

  const stop = () => {
    recorderRef.current?.stop();
    setRecording(false);
  };

  return (
    <div>
      <button
        type="button"
        disabled={disabled}
        onClick={recording ? stop : start}
        className={`flex items-center justify-center gap-2 rounded-[8px] border border-white/[0.15] bg-white/[0.08] font-semibold text-paper transition hover:bg-white/[0.12] disabled:opacity-60 ${
          compact ? 'h-12 w-12 shrink-0 p-0' : 'w-full px-4 py-3'
        }`}
        aria-label={recording ? 'Stop recording' : 'Voice input'}
      >
        {recording ? <Square size={18} /> : <Mic size={18} />}
        {compact ? null : recording ? 'Stop recording' : 'Voice input'}
      </button>
      {status && !compact ? <p className="mt-2 text-xs font-semibold text-mist">{status}</p> : null}
    </div>
  );
}
