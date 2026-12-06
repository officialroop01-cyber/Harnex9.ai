import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  AudioLines,
  Camera,
  FileText,
  Globe,
  Image as ImageIcon,
  Languages,
  Loader2,
  Mic,
  Paperclip,
  Plus,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AttachmentPayload, ChatMode, TalkStyle } from '../types/novyx';
import { getLanguageDisplay } from '../lib/languages';
import { parseFileToAttachment } from '../lib/imageTools';
import { CameraModal } from './CameraModal';

interface ComposerProps {
  mode: ChatMode;
  onChangeMode: (mode: ChatMode) => void;
  talkStyle: TalkStyle;
  onChangeTalkStyle: (style: TalkStyle) => void;
  webSearch: boolean;
  onToggleWebSearch: () => void;
  language: string;
  onOpenLanguagePicker: () => void;
  autoSpeak: boolean;
  onToggleAutoSpeak: () => void;
  onOpenSettings: () => void;
  onOpenLiveTalk: () => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
  onSendMessage: (text: string, attachments: AttachmentPayload[]) => Promise<void>;
  idTokenGetter: () => Promise<string | null>;
  onErrorNotice: (msg: string) => void;
}

export function Composer({
  mode,
  onChangeMode,
  webSearch,
  onToggleWebSearch,
  language,
  onOpenLanguagePicker,
  autoSpeak,
  onToggleAutoSpeak,
  onOpenSettings,
  onOpenLiveTalk,
  isStreaming,
  onStopStreaming,
  onSendMessage,
  idTokenGetter,
  onErrorNotice,
}: ComposerProps) {
  const langDisplay = getLanguageDisplay(language);
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<AttachmentPayload[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const attachMenuRef = useRef<HTMLDivElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!attachMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (attachMenuRef.current && !attachMenuRef.current.contains(e.target as Node)) {
        setAttachMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAttachMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [attachMenuOpen]);

  const adjustHeight = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const remainingSlots = Math.max(0, 5 - attachments.length);
    if (remainingSlots === 0) {
      onErrorNotice('Maximum of 5 attachments per message.');
      return;
    }

    const files = Array.from(fileList).slice(0, remainingSlots);
    const parsed: AttachmentPayload[] = [];
    for (const file of files) {
      try {
        const item = await parseFileToAttachment(file);
        parsed.push(item);
      } catch (err) {
        onErrorNotice(err instanceof Error ? err.message : 'Unable to attach file.');
      }
    }
    if (parsed.length > 0) {
      setAttachments((prev) => [...prev, ...parsed]);
    }
  };

  const handleSubmit = async () => {
    if (isStreaming) return;
    const trimmed = text.trim();
    if (!trimmed && attachments.length === 0) return;

    const currentAttachments = [...attachments];
    setText('');
    setAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    await onSendMessage(
      trimmed || 'Look at the attached photo/file and explain or help me with it.',
      currentAttachments
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imageFiles: File[] = [];
    for (const item of Array.from(items)) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) imageFiles.push(file);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      const dt = new DataTransfer();
      imageFiles.forEach((f) => dt.items.add(f));
      void handleFilesSelected(dt.files);
    }
  };

  const handleVoiceToggle = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      onErrorNotice('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 500) return;

        setIsTranscribing(true);
        try {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Audio read failed'));
            reader.readAsDataURL(blob);
          });
          const audioBase64 = dataUrl.split(',')[1] || '';
          const token = await idTokenGetter();
          if (!token) return;

          const resp = await fetch('/api/audio/transcribe', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              audioBase64,
              mimeType: recorder.mimeType || 'audio/webm',
              language,
            }),
          });
          const data = (await resp.json()) as { transcript?: string; error?: string };
          if (!resp.ok) {
            onErrorNotice(data.error || 'Voice transcription failed.');
            return;
          }
          if (data.transcript) {
            setText((prev) => (prev ? `${prev} ${data.transcript}` : data.transcript!));
            setTimeout(adjustHeight, 10);
          }
        } catch {
          onErrorNotice('Could not transcribe recorded audio.');
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      onErrorNotice('Microphone access was denied.');
    }
  };

  return (
    <div className="w-full max-w-[840px] mx-auto px-3 sm:px-4 pt-1.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] shrink-0 relative z-20">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleFilesSelected(e.dataTransfer.files);
        }}
        className={`rounded-3xl transition-all duration-300 glass-panel border glow-input-frame ${
          isDragging
            ? 'border-cyan-400 ring-2 ring-cyan-400/30 neon-active-card'
            : 'border-slate-200 dark:border-white/12'
        }`}
      >
        {/* Attached Photo & File Previews */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 px-4 pt-3.5">
            {attachments.map((att) =>
              att.previewUrl ? (
                <div
                  key={att.id}
                  className="relative group w-16 h-16 rounded-2xl overflow-hidden border border-slate-200 dark:border-white/12 pure-black-surface shrink-0"
                >
                  <img
                    src={att.previewUrl}
                    alt={att.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                    }
                    aria-label={`Remove ${att.name}`}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/85 text-white flex items-center justify-center hover:bg-black cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div
                  key={att.id}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/12 pure-black-surface px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-[#F4F7FB]"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400 shrink-0" />
                  <span className="truncate max-w-[140px]">{att.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                    }
                    aria-label={`Remove ${att.name}`}
                    className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )
            )}
          </div>
        )}

        {/* Textarea */}
        <div className="px-4 sm:px-5 pt-4 pb-1.5">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              adjustHeight();
            }}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            rows={1}
            placeholder={
              isRecording
                ? 'Listening... tap mic to finish'
                : 'Message HARNEX 9 AI, attach a photo or file, or speak...'
            }
            className="w-full resize-none bg-transparent text-[15px] sm:text-base leading-relaxed text-[#0F172A] dark:text-[#F4F7FB] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none max-h-[180px]"
          />
        </div>

        {/* Clean Futuristic Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 sm:px-3.5 pb-2.5 pt-1">
          <div className="flex flex-wrap items-center gap-1 min-w-0">
            <input
              ref={galleryInputRef}
              type="file"
              multiple
              accept="image/*"
              onChange={(e) => {
                void handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,.txt,.md,.csv,.json,.ts,.tsx,.js,.py"
              onChange={(e) => {
                void handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />

            {/* + Attachment Menu */}
            <div ref={attachMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setAttachMenuOpen((prev) => !prev)}
                title="Add attachment, photo, or camera"
                aria-label="Add attachment, photo, or camera"
                aria-expanded={attachMenuOpen}
                className={`inline-flex items-center justify-center min-w-[42px] min-h-[42px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl transition-all cursor-pointer shrink-0 ${
                  attachMenuOpen
                    ? 'bg-cyan-500/15 text-blue-600 dark:text-cyan-400 border border-cyan-400/40'
                    : 'text-slate-500 dark:text-slate-400 hover:text-cyan-500 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                }`}
              >
                <Plus
                  className={`w-4 h-4 transition-transform duration-200 ${attachMenuOpen ? 'rotate-45' : ''}`}
                />
              </button>

              {attachMenuOpen && (
                <div className="absolute bottom-full left-0 mb-2 w-56 rounded-2xl glass-panel border border-slate-200 dark:border-white/12 p-1.5 z-30 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAttachMenuOpen(false);
                      setCameraModalOpen(true);
                    }}
                    className="w-full flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-left text-xs font-medium text-[#0F172A] dark:text-[#F4F7FB] hover:bg-slate-100 dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                  >
                    <span className="w-8 h-8 rounded-xl bg-cyan-500/15 text-blue-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                      <Camera className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="font-semibold">Camera</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Take a photo &amp; ask
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAttachMenuOpen(false);
                      galleryInputRef.current?.click();
                    }}
                    className="w-full flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-left text-xs font-medium text-[#0F172A] dark:text-[#F4F7FB] hover:bg-slate-100 dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                  >
                    <span className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <ImageIcon className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="font-semibold">Photo Gallery</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Pick photos or screenshots
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAttachMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-left text-xs font-medium text-[#0F172A] dark:text-[#F4F7FB] hover:bg-slate-100 dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                  >
                    <span className="w-8 h-8 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                      <Paperclip className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="font-semibold">Files &amp; Docs</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        PDF, code, CSV, text
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* Direct Attachment Paperclip Shortcut */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach files or images"
              aria-label="Attach files or images"
              className="inline-flex items-center justify-center min-w-[42px] min-h-[42px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl text-slate-500 dark:text-slate-400 hover:text-cyan-500 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            {/* Web Search Toggle */}
            <button
              type="button"
              onClick={onToggleWebSearch}
              title={webSearch ? 'Web Search enabled' : 'Enable live Web Search'}
              aria-pressed={webSearch}
              className={`inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                webSearch
                  ? 'bg-cyan-500/15 text-blue-700 dark:text-cyan-300 border border-cyan-400/40'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Search</span>
            </button>

            {/* Language Selector */}
            <button
              type="button"
              onClick={onOpenLanguagePicker}
              title={`Language: ${langDisplay.name}`}
              aria-label={`Select language (${langDisplay.name})`}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-xl text-xs font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Languages className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400 shrink-0" />
              <span className="hidden md:inline max-w-[90px] truncate">{langDisplay.name}</span>
            </button>

            {/* Fast / Auto / Deep Mode Selector */}
            <div className="inline-flex items-center p-0.5 rounded-xl pure-black-surface border border-slate-200 dark:border-white/10 shrink-0">
              {(['fast', 'auto', 'reasoning'] as ChatMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeMode(m)}
                  className={`min-h-[30px] px-2 sm:px-2.5 rounded-lg text-[11px] font-semibold capitalize transition-all cursor-pointer whitespace-nowrap ${
                    mode === m
                      ? 'gloss-button text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {m === 'reasoning' ? 'Deep' : m}
                </button>
              ))}
            </div>

            {/* Auto-Speak Toggle */}
            <button
              type="button"
              onClick={onToggleAutoSpeak}
              title={autoSpeak ? 'Auto-Speak replies enabled' : 'Auto-Speak replies off'}
              aria-pressed={autoSpeak}
              aria-label="Toggle auto-speak replies"
              className={`inline-flex items-center justify-center min-w-[36px] min-h-[36px] px-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                autoSpeak
                  ? 'bg-purple-500/15 text-purple-600 dark:text-purple-300'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              title="All Settings, Companions & Controls"
              aria-label="Open Settings"
              className="hidden sm:inline-flex items-center justify-center min-w-[36px] min-h-[36px] px-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 ml-auto">
            <button
              type="button"
              onClick={() => void handleVoiceToggle()}
              disabled={isTranscribing}
              title={isRecording ? 'Stop recording' : `Voice input (${langDisplay.name})`}
              aria-label={isRecording ? 'Stop recording' : 'Voice input'}
              className={`inline-flex items-center justify-center min-w-[42px] min-h-[42px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl transition-all cursor-pointer shrink-0 ${
                isRecording
                  ? 'bg-rose-500/20 text-rose-500 border border-rose-500/40'
                  : 'text-slate-500 dark:text-slate-400 hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              {isTranscribing ? (
                <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>

            {isStreaming ? (
              <button
                type="button"
                onClick={onStopStreaming}
                title="Stop generating"
                aria-label="Stop generating"
                className="inline-flex items-center justify-center min-w-[42px] min-h-[42px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl bg-[#0F172A] dark:bg-white text-white dark:text-black hover:opacity-90 transition-opacity cursor-pointer shrink-0"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : text.trim() || attachments.length > 0 ? (
              <button
                type="button"
                onClick={() => void handleSubmit()}
                title="Send message"
                aria-label="Send message"
                className="inline-flex items-center justify-center min-w-[42px] min-h-[42px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl gloss-button text-white transition-all active:scale-95 cursor-pointer shrink-0"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenLiveTalk}
                title="Talk live with HARNEX 9 AI"
                aria-label="Talk live with HARNEX 9 AI"
                className="inline-flex items-center justify-center gap-1.5 min-w-[42px] min-h-[42px] sm:min-w-0 sm:min-h-[38px] sm:px-3.5 rounded-xl gloss-button text-white text-xs font-semibold transition-all active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <AudioLines className="w-4 h-4" />
                <span className="hidden sm:inline">Talk Live</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <CameraModal
        isOpen={cameraModalOpen}
        onClose={() => setCameraModalOpen(false)}
        onAttachPhoto={(photo) => {
          if (attachments.length >= 5) {
            onErrorNotice('Maximum of 5 attachments per message.');
            return;
          }
          setAttachments((prev) => [...prev, photo]);
          setTimeout(() => textareaRef.current?.focus(), 60);
        }}
        onAskWithPhoto={(photo, question) => {
          if (isStreaming) return;
          const all = [...attachments, photo].slice(0, 5);
          setAttachments([]);
          setText('');
          if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
          }
          void onSendMessage(question, all);
        }}
        onOpenGallery={() => galleryInputRef.current?.click()}
      />
    </div>
  );
}
