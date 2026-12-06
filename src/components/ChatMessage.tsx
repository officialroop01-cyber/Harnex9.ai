import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import type { ActionProposal, MessageRecord } from '../types/novyx';
import { MarkdownRenderer } from './MarkdownRenderer';
import { NovyxMark } from './NovyxLogo';
import { downloadMarkdownReport } from '../lib/exportReport';

interface ChatMessageProps {
  message: MessageRecord;
  language: string;
  companionLabel?: string;
  isLatestAssistant: boolean;
  isStreamingGlobal: boolean;
  idTokenGetter: () => Promise<string | null>;
  onEditUserMessage: (messageId: string, newContent: string) => Promise<void>;
  onRegenerateResponse: (assistantMessageId: string) => Promise<void>;
  onApproveAction: (messageId: string, proposal: ActionProposal) => Promise<void>;
  onDismissAction: (messageId: string) => void;
}

export function ChatMessage({
  message,
  language,
  companionLabel,
  isLatestAssistant,
  isStreamingGlobal,
  idTokenGetter,
  onEditUserMessage,
  onRegenerateResponse,
  onApproveAction,
  onDismissAction,
}: ChatMessageProps) {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draftContent, setDraftContent] = useState(message.content);
  const [ttsState, setTtsState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [audioRef, setAudioRef] = useState<HTMLAudioElement | null>(null);
  const [zoomedPhotoUrl, setZoomedPhotoUrl] = useState<string | null>(null);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftContent.trim();
    if (!trimmed) return;
    setIsEditing(false);
    await onEditUserMessage(message.id, trimmed);
  };

  const handleToggleTts = async () => {
    if (ttsState === 'playing' && audioRef) {
      audioRef.pause();
      audioRef.currentTime = 0;
      setAudioRef(null);
      setTtsState('idle');
      return;
    }
    if (ttsState === 'loading' || !message.content.trim()) return;

    setTtsState('loading');
    try {
      const token = await idTokenGetter();
      if (!token) {
        setTtsState('idle');
        return;
      }
      const resp = await fetch('/api/audio/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text: message.content, language }),
      });
      if (!resp.ok) {
        setTtsState('idle');
        return;
      }
      const data = (await resp.json()) as { audioBase64?: string; mimeType?: string };
      if (!data.audioBase64) {
        setTtsState('idle');
        return;
      }
      const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
      audio.onended = () => {
        setTtsState('idle');
        setAudioRef(null);
      };
      audio.onerror = () => {
        setTtsState('idle');
        setAudioRef(null);
      };
      setAudioRef(audio);
      setTtsState('playing');
      await audio.play();
    } catch {
      setTtsState('idle');
    }
  };

  if (message.role === 'user') {
    return (
      <div className="flex justify-end group hx-msg-enter">
        <div className="max-w-[90%] sm:max-w-[76%] space-y-2">
          {message.attachmentsMeta && message.attachmentsMeta.length > 0 && (
            <div className="flex flex-wrap justify-end gap-2">
              {message.attachmentsMeta.map((att, idx) =>
                att.thumbnailDataUrl ? (
                  <button
                    key={`${att.name}-${idx}`}
                    type="button"
                    onClick={() => setZoomedPhotoUrl(att.thumbnailDataUrl || null)}
                    title={att.name}
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border border-slate-200 dark:border-white/12 pure-black-surface hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    <img
                      src={att.thumbnailDataUrl}
                      alt={att.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ) : (
                  <div
                    key={`${att.name}-${idx}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/12 pure-black-surface text-xs text-[#0F172A] dark:text-[#F4F7FB]"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400 shrink-0" />
                    <span className="truncate max-w-[180px]">{att.name}</span>
                  </div>
                )
              )}
            </div>
          )}

          {zoomedPhotoUrl && (
            <div
              onClick={() => setZoomedPhotoUrl(null)}
              className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
            >
              <button
                type="button"
                onClick={() => setZoomedPhotoUrl(null)}
                aria-label="Close photo preview"
                className="absolute top-4 right-4 min-w-[44px] min-h-[44px] rounded-full bg-white/10 text-white border border-white/15 flex items-center justify-center hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={zoomedPhotoUrl}
                alt="Photo preview"
                onClick={(e) => e.stopPropagation()}
                className="max-w-full max-h-[85dvh] rounded-2xl object-contain"
              />
            </div>
          )}

          {isEditing ? (
            <form
              onSubmit={handleSaveEdit}
              className="rounded-3xl border border-cyan-400/50 glass-panel p-3.5 space-y-3 w-full sm:min-w-[400px]"
            >
              <textarea
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                rows={3}
                className="w-full resize-y bg-transparent text-[15px] text-[#0F172A] dark:text-[#F4F7FB] focus:outline-none"
                autoFocus
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDraftContent(message.content);
                    setIsEditing(false);
                  }}
                  className="min-h-[40px] px-4 text-xs font-medium rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isStreamingGlobal}
                  className="min-h-[40px] px-4 text-xs font-medium rounded-xl gloss-button text-white transition-all disabled:opacity-50 cursor-pointer"
                >
                  Update
                </button>
              </div>
            </form>
          ) : (
            <div className="relative">
              <div className="rounded-[22px] rounded-tr-md bg-gradient-to-br from-blue-600/12 via-cyan-500/8 to-purple-600/12 dark:from-[#0C1220] dark:via-[#080B14] dark:to-[#110C1D] border border-blue-500/25 dark:border-cyan-400/25 px-4 py-3 text-[15px] leading-relaxed text-[#0F172A] dark:text-[#F4F7FB] whitespace-pre-wrap break-words shadow-[0_8px_24px_-14px_rgba(34,211,238,0.28)]">
                {message.content}
              </div>
              <div className="flex items-center justify-end gap-2 mt-1 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                {message.edited && (
                  <span className="text-[11px] text-slate-400">Edited</span>
                )}
                {!isStreamingGlobal && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftContent(message.content);
                      setIsEditing(true);
                    }}
                    title="Edit message"
                    aria-label="Edit message"
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-400 min-h-[36px] px-2 rounded-lg cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const workersList =
    message.routingTrace?.workers && message.routingTrace.workers.length > 0
      ? message.routingTrace.workers
      : null;

  return (
    <div className="flex items-start gap-3 sm:gap-4 group hx-msg-enter">
      <div className="mt-0.5 shrink-0 w-8 h-8 rounded-full pure-black-surface border border-cyan-400/30 flex items-center justify-center shadow-[0_0_16px_-6px_rgba(34,211,238,0.5)]">
        <NovyxMark className="w-5 h-5" spinning={Boolean(message.isStreaming)} />
      </div>

      <div className="flex-1 min-w-0 space-y-2.5">
        {/* Clean unboxed header */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
            {companionLabel || 'HARNEX 9 AI'}
          </span>
          {(message.modelUsed || message.routingTrace) && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[11px] tabular-nums text-blue-600 dark:text-cyan-400">
                {message.modelUsed ||
                  (message.routingTrace?.complexity === 'reasoning'
                    ? 'Deep Thinking'
                    : 'Fast')}
              </span>
            </>
          )}
          {message.workersUsed && message.workersUsed.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{message.workersUsed.join(', ')}</span>
            </>
          )}
        </div>

        {/* Live Multi-Agent Orchestration Progress */}
        {workersList && message.isStreaming && (
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 glass-panel p-3 space-y-2">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {message.routingTrace?.rationale || 'Coordinating specialized helpers'}
              {message.routingTrace?.parallel ? ' · Parallel' : ''}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {workersList.map((w) => (
                <div
                  key={w.workerId}
                  className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-xl pure-black-surface border border-slate-200 dark:border-white/[0.08]"
                >
                  <span className="font-medium text-[#0F172A] dark:text-[#F4F7FB] truncate">
                    {w.name}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums shrink-0 text-slate-500 dark:text-slate-400">
                    {w.status === 'running' && (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin text-cyan-400" />
                        <span>Active</span>
                      </>
                    )}
                    {w.status === 'completed' && (
                      <>
                        <Check className="w-3 h-3 text-emerald-500 dark:text-emerald-400" />
                        <span>{w.durationMs ? `${(w.durationMs / 1000).toFixed(1)}s` : 'Done'}</span>
                      </>
                    )}
                    {w.status === 'failed' && (
                      <span className="text-rose-500 dark:text-rose-400">Fallback</span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error state */}
        {message.errorMessage && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-rose-300/80 dark:border-rose-500/35 bg-rose-50/85 dark:bg-rose-950/35 backdrop-blur-md p-3.5 text-sm text-rose-800 dark:text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <div className="flex-1 min-w-0 space-y-2">
              <p>{message.errorMessage}</p>
              {!isStreamingGlobal && (
                <button
                  type="button"
                  onClick={() => void onRegenerateResponse(message.id)}
                  className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-medium text-rose-700 dark:text-rose-300 underline underline-offset-2 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Main Content / AI Thinking Animation */}
        {message.content ? (
          <div className="rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 glass-panel border border-slate-200/80 dark:border-white/[0.08]">
            <MarkdownRenderer content={message.content} />
          </div>
        ) : message.isStreaming && !message.errorMessage ? (
          <div className="inline-flex items-center gap-3 px-4 py-3 rounded-2xl glass-panel border border-cyan-400/25">
            <div className="flex items-center gap-1 h-4" aria-hidden="true">
              <span className="w-1 h-4 rounded-full bg-cyan-400 hx-thinking-bar" style={{ animationDelay: '0ms' }} />
              <span className="w-1 h-4 rounded-full bg-blue-500 hx-thinking-bar" style={{ animationDelay: '160ms' }} />
              <span className="w-1 h-4 rounded-full bg-purple-500 hx-thinking-bar" style={{ animationDelay: '320ms' }} />
            </div>
            <span className="text-xs font-medium text-slate-600 dark:text-cyan-300">
              HARNEX 9 AI is thinking...
            </span>
          </div>
        ) : null}

        {/* Web Citations */}
        {message.citations && message.citations.length > 0 && (
          <div className="pt-2 border-t border-slate-200 dark:border-white/[0.08] space-y-1.5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Sources ({message.citations.length})
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {message.citations.map((src, idx) => (
                <a
                  key={`${src.uri}-${idx}`}
                  href={src.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-cyan-400 hover:underline max-w-[240px] py-1"
                >
                  <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    [{idx + 1}]
                  </span>
                  <span className="truncate">{src.title}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Action Approval Gate */}
        {message.actionProposal && message.actionProposal.status !== 'dismissed' && (
          <div className="rounded-2xl border border-cyan-500/25 glass-panel p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-cyan-400 mt-0.5 shrink-0" />
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                    {message.actionProposal.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {message.actionProposal.description || message.actionProposal.payloadText}
                  </div>
                </div>
              </div>
              {message.actionProposal.status !== 'approved' && (
                <button
                  type="button"
                  onClick={() => onDismissAction(message.id)}
                  aria-label="Dismiss proposed action"
                  className="text-slate-400 hover:text-white p-1.5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {message.actionProposal.status === 'approved' ? (
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Check className="w-3.5 h-3.5" />
                <span>Approved and saved</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void onApproveAction(message.id, message.actionProposal!)}
                  className="min-h-[40px] px-4 text-xs font-medium rounded-xl gloss-button text-white transition-all cursor-pointer whitespace-nowrap"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => onDismissAction(message.id)}
                  className="min-h-[40px] px-4 text-xs font-medium rounded-xl pure-black-surface border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB] hover:border-white/25 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>
        )}

        {/* Action Toolbar */}
        {!message.isStreaming && message.content && (
          <div className="flex flex-wrap items-center gap-1 pt-0.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[34px] px-3 sm:px-2.5 rounded-xl text-xs text-slate-500 dark:text-slate-400 hover:text-cyan-500 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>

            {!isStreamingGlobal && isLatestAssistant && (
              <button
                type="button"
                onClick={() => void onRegenerateResponse(message.id)}
                className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[34px] px-3 sm:px-2.5 rounded-xl text-xs text-slate-500 dark:text-slate-400 hover:text-cyan-500 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Regenerate</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleToggleTts()}
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[34px] px-3 sm:px-2.5 rounded-xl text-xs text-slate-500 dark:text-slate-400 hover:text-cyan-500 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer whitespace-nowrap"
            >
              {ttsState === 'loading' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                  <span>Audio...</span>
                </>
              ) : ttsState === 'playing' ? (
                <>
                  <Square className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Listen</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                downloadMarkdownReport({
                  title: 'HARNEX 9 AI Report',
                  content: message.content,
                  citations: message.citations,
                  workersUsed: message.workersUsed,
                })
              }
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[34px] px-3 sm:px-2.5 rounded-xl text-xs text-slate-500 dark:text-slate-400 hover:text-cyan-500 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
