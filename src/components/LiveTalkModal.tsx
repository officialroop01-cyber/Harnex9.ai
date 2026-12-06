import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Captions,
  Mic,
  MicOff,
  PhoneOff,
  RefreshCw,
  SlidersHorizontal,
  Volume2,
  X,
} from 'lucide-react';
import { getLanguageDisplay } from '../lib/languages';
import type { FamilyCharacterId, LiveVoiceName, TalkStyle } from '../types/novyx';
import { TALK_SECTIONS } from '../lib/talkSections';
import { getFamilyCharacterMeta, getVoiceMeta } from '../lib/voices';
import { RobotFace } from './RobotFace';
import { TalkCharacterControls } from './TalkCharacterControls';

export type { LiveVoiceName };

interface TranscriptEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface LiveTalkModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: string;
  onOpenLanguagePicker: () => void;
  talkStyle: TalkStyle;
  onChangeTalkStyle: (style: TalkStyle) => void;
  familyCharacter: FamilyCharacterId;
  onChangeFamilyCharacter: (id: FamilyCharacterId) => void;
  voiceName: LiveVoiceName;
  onChangeVoiceName: (voice: LiveVoiceName) => void;
  userName?: string;
  idTokenGetter: () => Promise<string | null>;
  memories: string[];
  workspaceContext?: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  onVoiceTurnComplete: (userText: string, assistantText: string) => Promise<void>;
}

function downsampleBuffer(
  buffer: Float32Array,
  inputSampleRate: number,
  targetSampleRate: number
): Float32Array {
  if (inputSampleRate === targetSampleRate) {
    return buffer;
  }
  const ratio = inputSampleRate / targetSampleRate;
  const newLength = Math.max(1, Math.round(buffer.length / ratio));
  const result = new Float32Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = buffer[idx] ?? 0;
    const s1 = buffer[Math.min(idx + 1, buffer.length - 1)] ?? s0;
    result[i] = s0 + (s1 - s0) * frac;
  }
  return result;
}

function float32ToPcm16Base64(float32: Float32Array): string {
  const bytes = new Uint8Array(float32.length * 2);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const float32 = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

export function LiveTalkModal({
  isOpen,
  onClose,
  language,
  onOpenLanguagePicker,
  talkStyle,
  onChangeTalkStyle,
  familyCharacter,
  onChangeFamilyCharacter,
  voiceName,
  onChangeVoiceName,
  userName,
  idTokenGetter,
  memories,
  workspaceContext,
  history,
  onVoiceTurnComplete,
}: LiveTalkModalProps) {
  const [status, setStatus] = useState<'connecting' | 'ready' | 'error'>('connecting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [settingsDrawerOpen, setSettingsDrawerOpen] = useState(false);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [liveUserLine, setLiveUserLine] = useState('');
  const [liveAiLine, setLiveAiLine] = useState('');
  const [reconnectTick, setReconnectTick] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const isMutedRef = useRef(false);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const micLevelRef = useRef(0);
  const aiLevelRef = useRef(0);
  const aiSpeakingRef = useRef(false);

  const pendingUserRef = useRef('');
  const pendingAiRef = useRef('');
  const captionsEndRef = useRef<HTMLDivElement | null>(null);
  const onVoiceTurnCompleteRef = useRef(onVoiceTurnComplete);

  useEffect(() => {
    onVoiceTurnCompleteRef.current = onVoiceTurnComplete;
  }, [onVoiceTurnComplete]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    captionsEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [transcripts.length, liveUserLine, liveAiLine]);

  const stopAllPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    aiLevelRef.current = 0;
    aiSpeakingRef.current = false;
    setIsAiSpeaking(false);
  }, []);

  const flushPendingTurn = useCallback(() => {
    const u = pendingUserRef.current.trim();
    const a = pendingAiRef.current.trim();
    pendingUserRef.current = '';
    pendingAiRef.current = '';
    setLiveUserLine('');
    setLiveAiLine('');

    if (u || a) {
      const additions: TranscriptEntry[] = [];
      if (u) additions.push({ id: `u_${Date.now()}`, role: 'user', text: u });
      if (a) additions.push({ id: `a_${Date.now() + 1}`, role: 'assistant', text: a });
      setTranscripts((prev) => [...prev, ...additions].slice(-30));
      void onVoiceTurnCompleteRef.current(u, a);
    }
  }, []);

  // Push live language updates seamlessly without reconnecting
  useEffect(() => {
    if (!isOpen) return;
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN && status === 'ready') {
      ws.send(JSON.stringify({ type: 'update_language', language }));
    }
  }, [language, isOpen, status]);

  // Push live talk section updates seamlessly without reconnecting
  useEffect(() => {
    if (!isOpen) return;
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN && status === 'ready') {
      ws.send(JSON.stringify({ type: 'update_talk_style', talkStyle }));
    }
  }, [talkStyle, isOpen, status]);

  // Push live family character updates seamlessly when voice doesn't reconnect
  useEffect(() => {
    if (!isOpen) return;
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN && status === 'ready') {
      ws.send(JSON.stringify({ type: 'update_character', familyCharacter }));
    }
  }, [familyCharacter, isOpen, status]);

  // Real-time output audio RMS sampler for RobotFace lip-sync
  useEffect(() => {
    if (!isOpen) return;
    let rafId = 0;
    const buffer = new Uint8Array(256);

    const sampleAudioLevel = () => {
      const analyser = outputAnalyserRef.current;
      if (analyser && aiSpeakingRef.current) {
        analyser.getByteTimeDomainData(buffer);
        let sumSq = 0;
        for (let i = 0; i < buffer.length; i++) {
          const norm = (buffer[i] - 128) / 128;
          sumSq += norm * norm;
        }
        aiLevelRef.current = Math.sqrt(sumSq / buffer.length);
      } else {
        aiLevelRef.current = aiLevelRef.current * 0.75;
      }
      rafId = requestAnimationFrame(sampleAudioLevel);
    };

    rafId = requestAnimationFrame(sampleAudioLevel);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen]);

  // Main WebSocket + Audio connection lifecycle
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const teardown = () => {
      flushPendingTurn();
      stopAllPlayback();

      if (processorRef.current) {
        try {
          processorRef.current.disconnect();
        } catch {
          // ignore
        }
        processorRef.current.onaudioprocess = null;
        processorRef.current = null;
      }

      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }

      if (inputAudioCtxRef.current) {
        void inputAudioCtxRef.current.close().catch(() => {});
        inputAudioCtxRef.current = null;
      }

      if (outputAudioCtxRef.current) {
        void outputAudioCtxRef.current.close().catch(() => {});
        outputAudioCtxRef.current = null;
      }
      outputAnalyserRef.current = null;

      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
      micLevelRef.current = 0;
      aiLevelRef.current = 0;
    };

    const startSession = async () => {
      setStatus('connecting');
      setErrorMsg(null);
      pendingUserRef.current = '';
      pendingAiRef.current = '';
      setLiveUserLine('');
      setLiveAiLine('');

      try {
        const token = await idTokenGetter();
        if (!token) {
          throw new Error('Please enter your Profile Name and Email to use Live Voice Talk.');
        }

        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Microphone access is not supported in this browser.');
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        mediaStreamRef.current = stream;

        const inputAudioCtx = new AudioContext({ sampleRate: 16000 });
        const outputAudioCtx = new AudioContext({ sampleRate: 24000 });
        const analyser = outputAudioCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.connect(outputAudioCtx.destination);
        inputAudioCtxRef.current = inputAudioCtx;
        outputAudioCtxRef.current = outputAudioCtx;
        outputAnalyserRef.current = analyser;

        if (inputAudioCtx.state === 'suspended') {
          await inputAudioCtx.resume();
        }
        if (outputAudioCtx.state === 'suspended') {
          await outputAudioCtx.resume();
        }

        const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${wsProto}//${window.location.host}/api/live`);
        wsRef.current = ws;

        ws.onopen = () => {
          if (cancelled) {
            ws.close();
            return;
          }
          ws.send(
            JSON.stringify({
              type: 'init',
              idToken: token,
              language,
              talkStyle,
              voiceName,
              familyCharacter,
              memories,
              workspaceContext,
              history: history.slice(-8),
            })
          );
        };

        ws.onmessage = (event) => {
          if (cancelled) return;
          let msg: Record<string, unknown>;
          try {
            msg = JSON.parse(String(event.data)) as Record<string, unknown>;
          } catch {
            return;
          }

          switch (msg.type) {
            case 'ready': {
              setStatus('ready');
              const source = inputAudioCtx.createMediaStreamSource(stream);
              const processor = inputAudioCtx.createScriptProcessor(4096, 1, 1);
              processorRef.current = processor;

              processor.onaudioprocess = (ev) => {
                if (cancelled || ws.readyState !== WebSocket.OPEN) return;
                const channel = ev.inputBuffer.getChannelData(0);

                let sum = 0;
                for (let i = 0; i < channel.length; i += 4) {
                  sum += channel[i] * channel[i];
                }
                const rms = Math.sqrt(sum / (channel.length / 4));
                micLevelRef.current = isMutedRef.current ? 0 : rms;

                if (isMutedRef.current) return;

                const pcm16k = downsampleBuffer(channel, inputAudioCtx.sampleRate, 16000);
                const base64 = float32ToPcm16Base64(pcm16k);
                ws.send(JSON.stringify({ type: 'audio', data: base64 }));
              };

              source.connect(processor);
              processor.connect(inputAudioCtx.destination);
              break;
            }

            case 'audio': {
              if (typeof msg.data !== 'string' || !outputAudioCtxRef.current) return;
              const ctx = outputAudioCtxRef.current;
              const samples = base64Pcm16ToFloat32(msg.data);
              if (samples.length === 0) return;

              const audioBuffer = ctx.createBuffer(1, samples.length, 24000);
              audioBuffer.copyToChannel(new Float32Array(samples), 0);

              const src = ctx.createBufferSource();
              src.buffer = audioBuffer;
              if (outputAnalyserRef.current) {
                src.connect(outputAnalyserRef.current);
              } else {
                src.connect(ctx.destination);
              }

              const startAt = Math.max(ctx.currentTime, nextStartTimeRef.current);
              nextStartTimeRef.current = startAt + audioBuffer.duration;
              activeSourcesRef.current.add(src);
              aiSpeakingRef.current = true;
              setIsAiSpeaking(true);

              src.onended = () => {
                activeSourcesRef.current.delete(src);
                if (activeSourcesRef.current.size === 0) {
                  aiSpeakingRef.current = false;
                  aiLevelRef.current = 0;
                  setIsAiSpeaking(false);
                }
              };
              src.start(startAt);
              break;
            }

            case 'interrupted': {
              stopAllPlayback();
              break;
            }

            case 'input_transcript': {
              if (typeof msg.text === 'string' && msg.text.trim()) {
                pendingUserRef.current = `${pendingUserRef.current} ${msg.text}`.trim();
                setLiveUserLine(pendingUserRef.current);
              }
              break;
            }

            case 'output_transcript': {
              if (typeof msg.text === 'string' && msg.text.trim()) {
                pendingAiRef.current = `${pendingAiRef.current} ${msg.text}`.trim();
                setLiveAiLine(pendingAiRef.current);
              }
              break;
            }

            case 'turn_complete': {
              flushPendingTurn();
              break;
            }

            case 'error': {
              const text =
                typeof msg.message === 'string'
                  ? msg.message
                  : 'Live voice session encountered an error.';
              setErrorMsg(text);
              setStatus('error');
              break;
            }
          }
        };

        ws.onerror = () => {
          if (!cancelled) {
            setErrorMsg('Voice connection dropped. Tap Retry to reconnect.');
            setStatus('error');
          }
        };

        ws.onclose = () => {
          if (!cancelled) {
            flushPendingTurn();
          }
        };
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Unable to start live voice conversation.'
          );
          setStatus('error');
        }
      }
    };

    void startSession();

    return () => {
      cancelled = true;
      teardown();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, voiceName, reconnectTick]);

  if (!isOpen) return null;

  const langDisplay = getLanguageDisplay(language);
  const voiceMeta = getVoiceMeta(voiceName);
  const activeCharacter = getFamilyCharacterMeta(familyCharacter);
  const activeSection = TALK_SECTIONS.find((s) => s.id === talkStyle) ?? TALK_SECTIONS[1];

  const companionDisplayName = activeCharacter ? activeCharacter.label : 'Harnex9 AI';
  const speakerName = userName?.trim() || 'Friend';
  const speakerFirstName = speakerName.split(/\s+/)[0] || speakerName;
  const statusWord =
    status === 'ready' ? 'Connected' : status === 'error' ? 'Paused' : 'Connecting';

  const handleEndCall = () => {
    setSettingsDrawerOpen(false);
    flushPendingTurn();
    stopAllPlayback();
    onClose();
  };

  return (
    <div
      data-neon-mood={talkStyle}
      className="fixed inset-0 z-40 flex flex-col h-[100dvh] bg-[#F5F4F0] dark:bg-[#0A0B0E] adaptive-ambient-bg text-[#121417] dark:text-[#F3F2EE] overflow-hidden"
    >
      {/* Clean Single-Row Top Bar */}
      <header className="flex items-center justify-between gap-3 px-4 sm:px-6 h-16 shrink-0 border-b border-stone-300/70 dark:border-white/10 glass-surface">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-full shrink-0 ${
              status === 'ready'
                ? 'bg-emerald-500 animate-pulse'
                : status === 'error'
                  ? 'bg-rose-500'
                  : 'bg-[#B5924C] animate-pulse'
            }`}
          />
          <span className="text-sm sm:text-base font-semibold tracking-tight whitespace-nowrap">
            Harnex9 AI Live
          </span>
          <span className="text-xs text-[#575D69] dark:text-[#9CA3AF] truncate">
            · {companionDisplayName} · {speakerFirstName} · {statusWord}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSettingsDrawerOpen(true)}
            className="inline-flex items-center gap-2 min-h-[44px] px-3.5 sm:px-4 rounded-xl glass-panel border border-[#B5924C]/40 dark:border-[#D4B679]/30 text-[#7A5D28] dark:text-[#D4B679] hover:border-[#8C6D32]/65 dark:hover:border-[#D4B679]/60 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span>Characters &amp; Settings</span>
          </button>

          <button
            type="button"
            onClick={handleEndCall}
            aria-label="Close live voice"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-[#575D69] dark:text-[#9CA3AF] hover:bg-stone-900/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Center Stage: Articulated Upper-Body Talking Avatar + Family Character + Live Captions */}
      <div className="flex-1 flex flex-col items-center justify-between px-4 sm:px-6 py-3 sm:py-5 overflow-hidden">
        <div className="flex-1 flex flex-col items-center justify-center w-full max-w-[600px] min-h-0">
          <RobotFace
            voiceName={voiceName}
            characterId={familyCharacter}
            status={status}
            isAiSpeaking={isAiSpeaking}
            isMuted={isMuted}
            aiLevelRef={aiLevelRef}
            micLevelRef={micLevelRef}
          />

          {/* Live Status Subtitle */}
          <div className="mt-1.5 text-center space-y-1">
            <p className="text-lg sm:text-xl font-semibold text-[#121417] dark:text-[#F3F2EE]">
              {status === 'connecting'
                ? `Connecting ${companionDisplayName}...`
                : status === 'error'
                  ? 'Voice paused'
                  : isAiSpeaking
                    ? `${companionDisplayName} is speaking`
                    : isMuted
                      ? 'Microphone muted'
                      : `${companionDisplayName} is listening`}
            </p>
            <p className="text-xs sm:text-sm text-[#575D69] dark:text-[#9CA3AF]">
              {status === 'ready'
                ? `${activeSection.emoji} ${activeSection.shortLabel} · ${langDisplay.name} · Talking with ${speakerName}`
                : errorMsg || `Talking with ${speakerName} · ${voiceMeta.tone}`}
            </p>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setSettingsDrawerOpen(true)}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl glass-panel border border-stone-300/80 dark:border-white/12 hover:border-[#8C6D32]/50 dark:hover:border-[#D4B679]/45 text-xs font-semibold text-[#121417] dark:text-[#F3F2EE] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>{activeCharacter ? activeCharacter.emoji : '🤖'}</span>
              <span>Change Character / Talk Section</span>
            </button>

            {status === 'error' && (
              <button
                type="button"
                onClick={() => setReconnectTick((t) => t + 1)}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl gloss-button text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry Voice Connection</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Rolling Captions */}
        {showCaptions && (transcripts.length > 0 || liveUserLine || liveAiLine) && (
          <div className="w-full max-w-[680px] max-h-[22dvh] overflow-y-auto rounded-2xl glass-panel border border-stone-300/80 dark:border-white/12 px-4 py-3 space-y-2 text-sm">
            {transcripts.slice(-6).map((entry) => (
              <div
                key={entry.id}
                className={
                  entry.role === 'user'
                    ? 'text-[#575D69] dark:text-[#9CA3AF]'
                    : 'text-[#121417] dark:text-[#F3F2EE] font-medium'
                }
              >
                <span className="text-xs font-semibold mr-2 text-[#8C6D32] dark:text-[#D4B679]">
                  {entry.role === 'user' ? speakerName : companionDisplayName}:
                </span>
                <span>{entry.text}</span>
              </div>
            ))}
            {liveUserLine && (
              <div className="text-[#575D69] dark:text-[#9CA3AF]">
                <span className="text-xs font-semibold mr-2 text-[#8C6D32] dark:text-[#D4B679]">
                  {speakerName}:
                </span>
                <span>{liveUserLine}</span>
              </div>
            )}
            {liveAiLine && (
              <div className="text-[#121417] dark:text-[#F3F2EE] font-medium">
                <span className="text-xs font-semibold mr-2 text-[#8C6D32] dark:text-[#D4B679]">
                  {companionDisplayName}:
                </span>
                <span>{liveAiLine}</span>
              </div>
            )}
            <div ref={captionsEndRef} />
          </div>
        )}
      </div>

      {/* Bottom Call Control Dock */}
      <footer className="px-4 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] shrink-0">
        <div className="flex items-center justify-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={() => setShowCaptions((prev) => !prev)}
            title={showCaptions ? 'Hide live captions' : 'Show live captions'}
            aria-label={showCaptions ? 'Hide live captions' : 'Show live captions'}
            className={`inline-flex items-center justify-center w-13 h-13 rounded-2xl border transition-all cursor-pointer ${
              showCaptions
                ? 'bg-[#B5924C]/12 border-[#B5924C]/45 text-[#7A5D28] dark:bg-[#D4B679]/14 dark:border-[#D4B679]/40 dark:text-[#D4B679] neon-active-card'
                : 'glass-panel border-stone-300/80 dark:border-white/12 text-[#575D69] dark:text-[#9CA3AF] hover:border-[#8C6D32]/45 dark:hover:border-[#D4B679]/40'
            }`}
          >
            <Captions className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (isAiSpeaking && isMuted) {
                stopAllPlayback();
              }
              setIsMuted((prev) => !prev);
            }}
            title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl border transition-all cursor-pointer ${
              isMuted
                ? 'gloss-button border-transparent text-white'
                : 'glass-panel border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] hover:border-[#8C6D32]/50 dark:hover:border-[#D4B679]/45'
            }`}
          >
            {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </button>

          {isAiSpeaking && (
            <button
              type="button"
              onClick={stopAllPlayback}
              title="Stop speaking"
              aria-label="Stop speaking"
              className="inline-flex items-center justify-center w-13 h-13 rounded-2xl glass-panel border border-stone-300/80 dark:border-white/12 text-[#8C6D32] dark:text-[#D4B679] hover:border-[#8C6D32]/50 dark:hover:border-[#D4B679]/45 transition-all cursor-pointer"
            >
              <Volume2 className="w-5 h-5" />
            </button>
          )}

          <button
            type="button"
            onClick={handleEndCall}
            title="End live conversation"
            aria-label="End live conversation"
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-600 to-rose-700 hover:brightness-110 text-white shadow-[0_8px_24px_-6px_rgba(225,29,72,0.4)] transition-all cursor-pointer"
          >
            <PhoneOff className="w-6 h-6" />
          </button>
        </div>
      </footer>

      {/* All-in-One Talk & Character Settings Overlay Sheet */}
      {settingsDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/65 backdrop-blur-md">
          <div className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl border border-stone-300/80 dark:border-white/12 glass-panel overflow-hidden max-h-[88dvh] flex flex-col pb-[env(safe-area-inset-bottom)]">
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-stone-300/70 dark:border-white/10 glass-surface shrink-0">
              <div>
                <h3 className="text-base font-semibold text-[#121417] dark:text-[#F3F2EE]">
                  All Characters &amp; Talk Settings
                </h3>
                <p className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
                  Switch family member, avatar voice, talk section, or language anytime
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsDrawerOpen(false)}
                aria-label="Done"
                className="inline-flex items-center justify-center min-w-[44px] min-h-[40px] px-4 rounded-xl gloss-button text-white text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <TalkCharacterControls
                familyCharacter={familyCharacter}
                onSelectCharacter={onChangeFamilyCharacter}
                voiceName={voiceName}
                onSelectVoice={onChangeVoiceName}
                talkStyle={talkStyle}
                onChangeTalkStyle={onChangeTalkStyle}
                language={language}
                onOpenLanguagePicker={onOpenLanguagePicker}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
