import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  Brain,
  Code2,
  Download,
  FileSearch,
  Menu,
  Moon,
  PanelLeftOpen,
  Settings,
  Sun,
  TrendingUp,
} from 'lucide-react';
import {
  createConversationApi,
  createMemoryApi,
  createMessageApi,
  createProfileSession,
  createWorkspaceApi,
  deleteConversationApi,
  deleteMemoryApi,
  deleteMessagesApi,
  deleteWorkspaceApi,
  listMessagesApi,
  makeSafeId,
  saveProfileApi,
  toggleMemoryApi,
  updateConversationApi,
  updateMessageApi,
  updateSettingsApi,
  updateWorkspaceApi,
} from './lib/api';
import { streamNovyxChat } from './lib/sse';
import { downloadMarkdownReport, exportConversationTranscript } from './lib/exportReport';
import type {
  ActionProposal,
  AttachmentPayload,
  ChatMode,
  CitationSource,
  ConversationRecord,
  FamilyCharacterId,
  LiveVoiceName,
  MemoryRecord,
  MessageRecord,
  TalkStyle,
  ThemePreference,
  UserAccountRecord,
  WorkspaceRecord,
} from './types/novyx';
import {
  FAMILY_CHARACTERS,
  getFamilyCharacterMeta,
  VOICE_CATALOG,
} from './lib/voices';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen } from './components/AuthScreen';
import { Sidebar } from './components/Sidebar';
import { ChatMessage } from './components/ChatMessage';
import { Composer } from './components/Composer';
import { WorkspaceModal } from './components/WorkspaceModal';
import { SettingsModal, type SettingsTab } from './components/SettingsModal';
import { LanguagePicker } from './components/LanguagePicker';
import { LiveTalkModal } from './components/LiveTalkModal';
import { NovyxMark } from './components/NovyxLogo';
import { HarnexOrb } from './components/HarnexOrb';
import { AmbientParticles } from './components/AmbientParticles';

const PROMPT_STARTERS_BY_STYLE: Record<
  TalkStyle,
  Array<{ icon: typeof Brain; title: string; prompt: string }>
> = {
  serious_study: [
    {
      icon: Brain,
      title: 'Explain a topic with a visual pic',
      prompt: 'Explain how photosynthesis works with a clear visual pic and simple human explanation.',
    },
    {
      icon: TrendingUp,
      title: 'Business strategy & pricing',
      prompt: 'Design a practical go-to-market plan and pricing model for launching a B2B SaaS product.',
    },
    {
      icon: Code2,
      title: 'Write & debug production code',
      prompt: 'Build a clean, rate-limited webhook handler in TypeScript with retry logic and signature verification.',
    },
    {
      icon: FileSearch,
      title: 'Study breakdown & comparisons',
      prompt: 'Compare machine learning vs deep learning with a visual guide and real-world study examples.',
    },
  ],
  daily: [
    {
      icon: Brain,
      title: 'Think through a life decision',
      prompt: 'I am choosing between staying at a stable job or joining an early-stage startup—help me weigh what really matters.',
    },
    {
      icon: FileSearch,
      title: 'Explain everyday science visually',
      prompt: 'Explain how sleep cycles recharge the human brain with a helpful visual picture.',
    },
    {
      icon: TrendingUp,
      title: 'Build better daily habits',
      prompt: 'Help me build a realistic morning routine for focus, energy, and less stress.',
    },
    {
      icon: Code2,
      title: 'Quick help in any language',
      prompt: 'Write a warm, thoughtful message to thank a friend who helped me through a tough week.',
    },
  ],
  funny: [
    {
      icon: Brain,
      title: 'Funny visual guide to Mondays',
      prompt: 'Explain why Monday mornings feel 10x harder than Friday nights, with a hilarious visual pic!',
    },
    {
      icon: TrendingUp,
      title: 'Roast my procrastination habit',
      prompt: 'Give me a witty, friendly roast about checking my phone 50 times instead of finishing my work.',
    },
    {
      icon: FileSearch,
      title: 'Explain black holes like a comedian',
      prompt: 'Explain how a black hole works using funny human analogies and a visual diagram.',
    },
    {
      icon: Code2,
      title: 'Clever captions & comebacks',
      prompt: 'Give me 5 genuinely funny one-liners about surviving a long group meeting that could have been an email.',
    },
  ],
};

function resolveIsDark(pref: ThemePreference): boolean {
  if (pref === 'dark') return true;
  if (pref === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function readInitialCharacter(): FamilyCharacterId {
  try {
    const saved = localStorage.getItem('novyx-live-character') as FamilyCharacterId | null;
    if (saved && (saved === 'none' || FAMILY_CHARACTERS.some((c) => c.id === saved))) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'none';
}

function readInitialVoice(): LiveVoiceName {
  try {
    const saved = localStorage.getItem('novyx-live-voice') as LiveVoiceName | null;
    if (saved && VOICE_CATALOG.some((v) => v.id === saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'Zephyr';
}

function NovyxWorkspace() {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccountRecord | null>(null);

  const [themePref, setThemePref] = useState<ThemePreference>(() => {
    const saved = localStorage.getItem('novyx-theme');
    return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'dark';
  });
  const [isDark, setIsDark] = useState<boolean>(() => resolveIsDark(themePref));

  const [ambientParticlesEnabled, setAmbientParticlesEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('harnex9-particles') !== 'false';
    } catch {
      return true;
    }
  });

  const [sidebarDesktopOpen, setSidebarDesktopOpen] = useState(true);
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);

  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [savedConversationIds, setSavedConversationIds] = useState<string[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [optimisticMessages, setOptimisticMessages] = useState<MessageRecord[]>([]);
  const [streamingMsg, setStreamingMsg] = useState<MessageRecord | null>(null);

  const [workspaces, setWorkspaces] = useState<WorkspaceRecord[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>('all');
  const [memories, setMemories] = useState<MemoryRecord[]>([]);

  const [mode, setMode] = useState<ChatMode>('auto');
  const [talkStyle, setTalkStyle] = useState<TalkStyle>(() => {
    const saved = localStorage.getItem('novyx-talk-style');
    return saved === 'serious_study' || saved === 'daily' || saved === 'funny' ? saved : 'daily';
  });
  const [familyCharacter, setFamilyCharacter] = useState<FamilyCharacterId>(readInitialCharacter);
  const [liveVoice, setLiveVoice] = useState<LiveVoiceName>(readInitialVoice);
  const [webSearch, setWebSearch] = useState(false);
  const [preferredLanguage, setPreferredLanguage] = useState<string>(() => {
    return localStorage.getItem('novyx-language') || 'auto';
  });
  const [autoSpeak, setAutoSpeak] = useState<boolean>(() => {
    return localStorage.getItem('novyx-autospeak') === 'true';
  });
  const [bannerError, setBannerError] = useState<string | null>(null);

  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('general');
  const [languagePickerOpen, setLanguagePickerOpen] = useState(false);
  const [liveTalkOpen, setLiveTalkOpen] = useState(false);

  const authTokenRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const autoSpeakAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeConversationIdRef = useRef<string | null>(null);
  const justCreatedConvIdRef = useRef<string | null>(null);
  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);
  const prevMsgCountRef = useRef<number>(0);

  useEffect(() => {
    authTokenRef.current = authToken;
  }, [authToken]);

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  useEffect(() => {
    if (!userAccount?.uid) {
      setSavedConversationIds([]);
      return;
    }
    try {
      const raw = localStorage.getItem(`harnex9-saved-chats-${userAccount.uid}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSavedConversationIds(parsed.filter((v): v is string => typeof v === 'string'));
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setSavedConversationIds([]);
  }, [userAccount?.uid]);

  const toggleSavedConversation = useCallback(
    (id: string) => {
      setSavedConversationIds((prev) => {
        const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
        if (userAccount?.uid) {
          try {
            localStorage.setItem(`harnex9-saved-chats-${userAccount.uid}`, JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
        }
        return next;
      });
    },
    [userAccount?.uid]
  );

  const toggleAmbientParticles = useCallback(() => {
    setAmbientParticlesEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('harnex9-particles', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const openSettingsAtTab = useCallback((tab: SettingsTab = 'general') => {
    setSettingsTab(tab);
    setSettingsModalOpen(true);
  }, []);

  // Apply dark class on <html>
  useEffect(() => {
    const updateTheme = () => {
      const dark = resolveIsDark(themePref);
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);
      try {
        localStorage.setItem('novyx-theme', themePref);
      } catch {
        // ignore storage restrictions
      }
    };
    updateTheme();
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', updateTheme);
    return () => media.removeEventListener('change', updateTheme);
  }, [themePref]);

  // Load messages when active conversation changes
  useEffect(() => {
    if (!authToken || !userAccount?.profileCompleted || !activeConversationId) {
      setMessages([]);
      return;
    }
    if (justCreatedConvIdRef.current === activeConversationId) {
      justCreatedConvIdRef.current = null;
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const list = await listMessagesApi(authToken, activeConversationId);
        if (!cancelled) {
          setMessages(list);
        }
      } catch (err) {
        if (!cancelled) {
          setBannerError(err instanceof Error ? err.message : 'Unable to load messages.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authToken, userAccount?.profileCompleted, activeConversationId]);

  const displayedMessages = useMemo(() => {
    const merged = [...messages];
    for (const opt of optimisticMessages) {
      if (!merged.some((m) => m.id === opt.id)) {
        merged.push(opt);
      }
    }
    if (!streamingMsg) return merged;
    if (merged.some((m) => m.id === streamingMsg.id)) {
      return merged.map((m) => (m.id === streamingMsg.id ? streamingMsg : m));
    }
    return [...merged, streamingMsg];
  }, [messages, optimisticMessages, streamingMsg]);

  useEffect(() => {
    const countChanged = displayedMessages.length !== prevMsgCountRef.current;
    prevMsgCountRef.current = displayedMessages.length;
    scrollAnchorRef.current?.scrollIntoView({
      behavior: countChanged ? 'smooth' : 'auto',
      block: 'end',
    });
  }, [displayedMessages.length, streamingMsg?.content]);

  const getIdToken = useCallback(async () => authTokenRef.current, []);

  const handleToggleQuickTheme = async () => {
    const next: ThemePreference = isDark ? 'light' : 'dark';
    setThemePref(next);
    const token = authTokenRef.current;
    if (token) {
      try {
        const updated = await updateSettingsApi(token, { themePreference: next });
        setUserAccount(updated);
      } catch {
        setUserAccount((prev) => (prev ? { ...prev, themePreference: next } : prev));
      }
    }
  };

  const stopAutoSpeakAudio = useCallback(() => {
    if (autoSpeakAudioRef.current) {
      autoSpeakAudioRef.current.pause();
      autoSpeakAudioRef.current.currentTime = 0;
      autoSpeakAudioRef.current = null;
    }
  }, []);

  const handleSelectLanguage = async (langId: string) => {
    setPreferredLanguage(langId);
    try {
      localStorage.setItem('novyx-language', langId);
    } catch {
      // ignore storage errors
    }
    const token = authTokenRef.current;
    if (token) {
      try {
        const updated = await updateSettingsApi(token, { preferredLanguage: langId });
        setUserAccount(updated);
      } catch {
        setUserAccount((prev) => (prev ? { ...prev, preferredLanguage: langId } : prev));
      }
    }
  };

  const handleChangeTalkStyle = async (nextStyle: TalkStyle) => {
    setTalkStyle(nextStyle);
    try {
      localStorage.setItem('novyx-talk-style', nextStyle);
    } catch {
      // ignore storage errors
    }
    const token = authTokenRef.current;
    if (token) {
      try {
        const updated = await updateSettingsApi(token, { talkStyle: nextStyle });
        setUserAccount(updated);
      } catch {
        setUserAccount((prev) => (prev ? { ...prev, talkStyle: nextStyle } : prev));
      }
    }
  };

  const handleChangeLiveVoice = useCallback(async (nextVoice: LiveVoiceName) => {
    setLiveVoice(nextVoice);
    try {
      localStorage.setItem('novyx-live-voice', nextVoice);
    } catch {
      // ignore storage errors
    }
    const token = authTokenRef.current;
    if (token) {
      try {
        const updated = await updateSettingsApi(token, { liveVoice: nextVoice });
        setUserAccount(updated);
      } catch {
        setUserAccount((prev) => (prev ? { ...prev, liveVoice: nextVoice } : prev));
      }
    }
  }, []);

  const handleChangeFamilyCharacter = useCallback(
    async (nextCharId: FamilyCharacterId) => {
      setFamilyCharacter(nextCharId);
      try {
        localStorage.setItem('novyx-live-character', nextCharId);
      } catch {
        // ignore storage errors
      }
      const charMeta = getFamilyCharacterMeta(nextCharId);
      const nextVoice = charMeta ? charMeta.defaultVoice : liveVoice;
      if (charMeta) {
        setLiveVoice(charMeta.defaultVoice);
        try {
          localStorage.setItem('novyx-live-voice', charMeta.defaultVoice);
        } catch {
          // ignore storage errors
        }
      }
      const token = authTokenRef.current;
      if (token) {
        try {
          const updated = await updateSettingsApi(token, {
            familyCharacter: nextCharId,
            ...(charMeta ? { liveVoice: charMeta.defaultVoice } : {}),
          });
          setUserAccount(updated);
        } catch {
          setUserAccount((prev) =>
            prev
              ? {
                  ...prev,
                  familyCharacter: nextCharId,
                  liveVoice: nextVoice,
                }
              : prev
          );
        }
      }
    },
    [liveVoice]
  );

  const handleToggleAutoSpeak = async () => {
    const next = !autoSpeak;
    setAutoSpeak(next);
    if (!next) {
      stopAutoSpeakAudio();
    }
    try {
      localStorage.setItem('novyx-autospeak', String(next));
    } catch {
      // ignore storage errors
    }
    const token = authTokenRef.current;
    if (token) {
      try {
        const updated = await updateSettingsApi(token, { autoSpeak: next });
        setUserAccount(updated);
      } catch {
        setUserAccount((prev) => (prev ? { ...prev, autoSpeak: next } : prev));
      }
    }
  };

  const speakResponseText = useCallback(
    async (text: string, token: string, lang: string) => {
      try {
        stopAutoSpeakAudio();
        const resp = await fetch('/api/audio/tts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ text, language: lang }),
        });
        if (!resp.ok) return;
        const data = (await resp.json()) as { audioBase64?: string; mimeType?: string };
        if (!data.audioBase64) return;
        const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
        autoSpeakAudioRef.current = audio;
        audio.onended = () => {
          if (autoSpeakAudioRef.current === audio) {
            autoSpeakAudioRef.current = null;
          }
        };
        await audio.play();
      } catch {
        // ignore browser autoplay restrictions or transient audio errors
      }
    },
    [stopAutoSpeakAudio]
  );

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  const activeWorkspace = useMemo(() => {
    const targetWsId =
      activeConversation?.workspaceId ||
      (activeWorkspaceId !== 'all' ? activeWorkspaceId : 'general');
    return workspaces.find((w) => w.id === targetWsId) || null;
  }, [activeConversation, activeWorkspaceId, workspaces]);

  const runAssistantStream = async (params: {
    conversationId: string;
    userPrompt: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
    attachments: AttachmentPayload[];
    existingAssistantMessageId?: string;
    totalMessageCountBefore: number;
    isNewConversationTitle?: string;
    pendingWritesPromise?: Promise<void>;
  }) => {
    const token = authTokenRef.current;
    if (!token || !userAccount) return;
    const uid = userAccount.uid;

    const assistantId = params.existingAssistantMessageId || makeSafeId('msg');
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let accumulatedText = '';
    let collectedCitations: CitationSource[] = [];
    let finalModelUsed = '';
    let finalWorkersUsed: string[] = [];
    let finalTokens = 0;
    let proposal: ActionProposal | undefined;

    setStreamingMsg({
      id: assistantId,
      ownerId: uid,
      conversationId: params.conversationId,
      role: 'assistant',
      content: '',
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
      isStreaming: true,
    });

    const activeMemoryStrings =
      userAccount.memoryEnabled !== false
        ? memories.filter((m) => m.enabled).map((m) => `[${m.category}] ${m.content}`)
        : [];

    stopAutoSpeakAudio();

    try {
      await streamNovyxChat({
        idToken: token,
        message: params.userPrompt,
        history: params.history,
        mode,
        talkStyle,
        familyCharacter,
        webSearch,
        language: preferredLanguage,
        memories: activeMemoryStrings,
        workspaceContext: activeWorkspace?.systemContext || undefined,
        attachments: params.attachments,
        signal: controller.signal,
        onRouting: (trace) => {
          setStreamingMsg((prev) =>
            prev
              ? {
                  ...prev,
                  routingTrace: {
                    ...trace,
                    workers: trace.workers.map((w) => ({ ...w, status: 'running' })),
                  },
                }
              : prev
          );
        },
        onWorkerStatus: (update) => {
          setStreamingMsg((prev) => {
            if (!prev?.routingTrace) return prev;
            return {
              ...prev,
              routingTrace: {
                ...prev.routingTrace,
                workers: prev.routingTrace.workers.map((w) =>
                  w.workerId === update.workerId
                    ? { ...w, status: update.status, durationMs: update.durationMs }
                    : w
                ),
              },
            };
          });
        },
        onDelta: (delta) => {
          accumulatedText += delta;
          setStreamingMsg((prev) =>
            prev ? { ...prev, content: accumulatedText } : prev
          );
        },
        onCitations: (sources) => {
          collectedCitations = sources;
          setStreamingMsg((prev) =>
            prev ? { ...prev, citations: sources } : prev
          );
        },
        onActionProposal: (act) => {
          proposal = { ...act, status: 'pending' };
          setStreamingMsg((prev) =>
            prev ? { ...prev, actionProposal: proposal } : prev
          );
        },
        onUsage: (usage) => {
          finalModelUsed = usage.modelUsed;
          finalWorkersUsed = usage.workersUsed;
          finalTokens = usage.totalTokens;
        },
        onError: (err) => {
          setStreamingMsg((prev) =>
            prev
              ? {
                  ...prev,
                  isStreaming: false,
                  errorMessage: err.message,
                }
              : prev
          );
        },
        onDone: () => {},
      });
    } catch (err) {
      if (!controller.signal.aborted) {
        setBannerError(err instanceof Error ? err.message : 'Streaming connection failed.');
      }
    } finally {
      abortControllerRef.current = null;
    }

    if (params.pendingWritesPromise) {
      await params.pendingWritesPromise;
    }

    if (accumulatedText.trim().length > 0) {
      let savedMessage: MessageRecord;
      if (params.existingAssistantMessageId) {
        savedMessage = await updateMessageApi(token, params.conversationId, assistantId, {
          content: accumulatedText,
          modelUsed: finalModelUsed || undefined,
          workersUsed: finalWorkersUsed,
          citations: collectedCitations,
        });
        setMessages((prev) =>
          prev.some((m) => m.id === assistantId)
            ? prev.map((m) => (m.id === assistantId ? savedMessage : m))
            : [...prev, savedMessage]
        );
      } else {
        savedMessage = await createMessageApi(token, {
          conversationId: params.conversationId,
          id: assistantId,
          role: 'assistant',
          content: accumulatedText,
          modelUsed: finalModelUsed || undefined,
          workersUsed: finalWorkersUsed,
          citations: collectedCitations,
        });
        setMessages((prev) =>
          prev.some((m) => m.id === assistantId) ? prev : [...prev, savedMessage]
        );
      }

      const updatedConv = await updateConversationApi(token, params.conversationId, {
        ...(params.isNewConversationTitle ? { title: params.isNewConversationTitle } : {}),
        lastMessagePreview: accumulatedText.replace(/\s+/g, ' ').slice(0, 140),
        messageCount: params.existingAssistantMessageId
          ? params.totalMessageCountBefore
          : params.totalMessageCountBefore + 1,
      });
      setConversations((prev) => [
        updatedConv,
        ...prev.filter((c) => c.id !== updatedConv.id),
      ]);

      if (finalTokens > 0) {
        setUserAccount((prev) =>
          prev
            ? {
                ...prev,
                totalRequests: prev.totalRequests + 1,
                totalTokens: prev.totalTokens + finalTokens,
              }
            : prev
        );
      }

      if (autoSpeak && !controller.signal.aborted) {
        void speakResponseText(accumulatedText, token, preferredLanguage);
      }

      if (proposal) {
        setStreamingMsg((prev) =>
          prev ? { ...prev, isStreaming: false, actionProposal: proposal } : null
        );
      } else {
        setStreamingMsg(null);
      }
    } else {
      setStreamingMsg((prev) => (prev ? { ...prev, isStreaming: false } : null));
    }
    setOptimisticMessages([]);
  };

  const isProfileComplete = Boolean(
    authToken &&
      userAccount?.profileCompleted &&
      userAccount.displayName.trim().length >= 2 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(userAccount.email || '')
  );

  const handleSignOut = useCallback(() => {
    abortControllerRef.current?.abort();
    stopAutoSpeakAudio();
    authTokenRef.current = null;
    activeConversationIdRef.current = null;
    justCreatedConvIdRef.current = null;
    setAuthToken(null);
    setUserAccount(null);
    setAuthError(null);
    setBannerError(null);
    setConversations([]);
    setSavedConversationIds([]);
    setMessages([]);
    setOptimisticMessages([]);
    setStreamingMsg(null);
    setWorkspaces([]);
    setMemories([]);
    setActiveConversationId(null);
    setActiveWorkspaceId('all');
    setSettingsModalOpen(false);
    setWorkspaceModalOpen(false);
    setLiveTalkOpen(false);
  }, [stopAutoSpeakAudio]);

  const handleSendMessage = async (text: string, attachments: AttachmentPayload[]) => {
    const token = authTokenRef.current;
    if (!token || !userAccount || !isProfileComplete) return;
    setBannerError(null);
    const uid = userAccount.uid;

    let convId = activeConversationId;
    const isNewConv = !convId;
    const derivedTitle = text.replace(/\s+/g, ' ').trim().slice(0, 64) || 'New Conversation';

    if (!convId) {
      convId = makeSafeId('conv');
      justCreatedConvIdRef.current = convId;
      setActiveConversationId(convId);
    }

    const userMsgId = makeSafeId('msg');
    const attachmentsMeta = attachments.map((a) => ({
      name: a.name,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
      ...(a.thumbnailDataUrl ? { thumbnailDataUrl: a.thumbnailDataUrl } : {}),
    }));

    const currentHistory = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const nowMs = Date.now();
    setOptimisticMessages([
      {
        id: userMsgId,
        ownerId: uid,
        conversationId: convId,
        role: 'user',
        content: text,
        attachmentsMeta,
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      },
    ]);

    const finalConvId = convId;
    const wsId = activeWorkspaceId !== 'all' ? activeWorkspaceId : 'general';
    const pendingWritesPromise = (async () => {
      if (isNewConv) {
        const createdConv = await createConversationApi(token, {
          id: finalConvId,
          title: derivedTitle,
          mode,
          workspaceId: wsId,
        });
        setConversations((prev) => [
          createdConv,
          ...prev.filter((c) => c.id !== createdConv.id),
        ]);
      }
      const [createdUserMsg, updatedConv] = await Promise.all([
        createMessageApi(token, {
          conversationId: finalConvId,
          id: userMsgId,
          role: 'user',
          content: text,
          attachmentsMeta,
        }),
        updateConversationApi(token, finalConvId, {
          lastMessagePreview: text.slice(0, 140),
          messageCount: messages.length + 1,
        }),
      ]);
      setMessages((prev) =>
        prev.some((m) => m.id === createdUserMsg.id) ? prev : [...prev, createdUserMsg]
      );
      setConversations((prev) => [
        updatedConv,
        ...prev.filter((c) => c.id !== updatedConv.id),
      ]);
    })();

    await runAssistantStream({
      conversationId: finalConvId,
      userPrompt: text,
      history: currentHistory,
      attachments,
      totalMessageCountBefore: messages.length + 1,
      isNewConversationTitle: isNewConv ? derivedTitle : undefined,
      pendingWritesPromise,
    });
  };

  const handleEditUserMessage = async (messageId: string, newContent: string) => {
    const token = authTokenRef.current;
    if (!token || !isProfileComplete || !activeConversationId) return;
    const idx = messages.findIndex((m) => m.id === messageId);
    if (idx === -1) return;

    const updatedMsg = await updateMessageApi(token, activeConversationId, messageId, {
      content: newContent,
      edited: true,
    });

    const trailingIds = messages.slice(idx + 1).map((m) => m.id);
    if (trailingIds.length > 0) {
      await deleteMessagesApi(token, activeConversationId, trailingIds);
    }

    setMessages((prev) =>
      prev.slice(0, idx + 1).map((m) => (m.id === messageId ? updatedMsg : m))
    );

    const priorHistory = messages.slice(0, idx).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    await runAssistantStream({
      conversationId: activeConversationId,
      userPrompt: newContent,
      history: priorHistory,
      attachments: [],
      totalMessageCountBefore: idx + 1,
    });
  };

  const handleRegenerateResponse = async (assistantMessageId: string) => {
    if (!authTokenRef.current || !isProfileComplete || !activeConversationId) return;
    const idx = messages.findIndex((m) => m.id === assistantMessageId);
    if (idx <= 0) {
      const lastUserIdx = [...messages].reverse().findIndex((m) => m.role === 'user');
      if (lastUserIdx === -1) return;
      const actualIdx = messages.length - 1 - lastUserIdx;
      const userMsg = messages[actualIdx];
      await runAssistantStream({
        conversationId: activeConversationId,
        userPrompt: userMsg.content,
        history: messages.slice(0, actualIdx).map((m) => ({ role: m.role, content: m.content })),
        attachments: [],
        totalMessageCountBefore: messages.length,
      });
      return;
    }

    let userIdx = idx - 1;
    while (userIdx >= 0 && messages[userIdx].role !== 'user') {
      userIdx -= 1;
    }
    if (userIdx < 0) return;

    const userMsg = messages[userIdx];
    const priorHistory = messages.slice(0, userIdx).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    await runAssistantStream({
      conversationId: activeConversationId,
      userPrompt: userMsg.content,
      history: priorHistory,
      attachments: [],
      existingAssistantMessageId: assistantMessageId,
      totalMessageCountBefore: messages.length,
    });
  };

  const handleApproveAction = async (messageId: string, proposal: ActionProposal) => {
    const token = authTokenRef.current;
    if (!token) return;
    if (proposal.type === 'save_memory') {
      const createdMem = await createMemoryApi(token, {
        content: proposal.payloadText,
        category: 'fact',
      });
      setMemories((prev) => [createdMem, ...prev]);
    } else if (proposal.type === 'export_report') {
      const targetMsg = displayedMessages.find((m) => m.id === messageId);
      downloadMarkdownReport({
        title: proposal.title || 'HARNEX 9 AI Report',
        content: targetMsg?.content || proposal.payloadText,
        citations: targetMsg?.citations,
        workersUsed: targetMsg?.workersUsed,
      });
    }

    setStreamingMsg((prev) =>
      prev && prev.id === messageId && prev.actionProposal
        ? { ...prev, actionProposal: { ...prev.actionProposal, status: 'approved' } }
        : prev
    );
  };

  const handleDismissAction = (messageId: string) => {
    setStreamingMsg((prev) =>
      prev && prev.id === messageId && prev.actionProposal
        ? { ...prev, actionProposal: { ...prev.actionProposal, status: 'dismissed' } }
        : prev
    );
  };

  const handleVoiceTurnComplete = useCallback(
    async (userText: string, assistantText: string) => {
      const token = authTokenRef.current;
      if (!token || !isProfileComplete) return;
      const cleanUser = userText.trim();
      const cleanAssistant = assistantText.trim();
      if (!cleanUser && !cleanAssistant) return;

      let convId = activeConversationIdRef.current;
      let addedCount = 0;

      if (!convId) {
        convId = makeSafeId('conv');
        activeConversationIdRef.current = convId;
        justCreatedConvIdRef.current = convId;
        setActiveConversationId(convId);
        const derivedTitle =
          (cleanUser || cleanAssistant).replace(/\s+/g, ' ').trim().slice(0, 64) ||
          'Voice Conversation';
        const wsId = activeWorkspaceId !== 'all' ? activeWorkspaceId : 'general';
        const createdConv = await createConversationApi(token, {
          id: convId,
          title: derivedTitle,
          mode,
          workspaceId: wsId,
        });
        setConversations((prev) => [
          createdConv,
          ...prev.filter((c) => c.id !== createdConv.id),
        ]);
      }

      if (cleanUser) {
        addedCount += 1;
        const createdUser = await createMessageApi(token, {
          conversationId: convId,
          id: makeSafeId('msg'),
          role: 'user',
          content: cleanUser,
        });
        setMessages((prev) => [...prev, createdUser]);
      }

      if (cleanAssistant) {
        addedCount += 1;
        const createdAsst = await createMessageApi(token, {
          conversationId: convId,
          id: makeSafeId('msg'),
          role: 'assistant',
          content: cleanAssistant,
          modelUsed: 'gemini-4-live (voice)',
        });
        setMessages((prev) => [...prev, createdAsst]);
      }

      const updatedConv = await updateConversationApi(token, convId, {
        lastMessagePreview: (cleanAssistant || cleanUser).replace(/\s+/g, ' ').slice(0, 140),
        messageCount: messages.length + addedCount,
      });
      setConversations((prev) => [
        updatedConv,
        ...prev.filter((c) => c.id !== updatedConv.id),
      ]);
    },
    [isProfileComplete, activeWorkspaceId, mode, messages.length]
  );

  if (!authToken || !userAccount || !isProfileComplete) {
    return (
      <>
        <AuthScreen
          isDark={isDark}
          onToggleTheme={() => void handleToggleQuickTheme()}
          preferredLanguage={preferredLanguage}
          onOpenLanguagePicker={() => setLanguagePickerOpen(true)}
          onSubmitProfile={async ({ displayName, email, profileBio }) => {
            setAuthError(null);
            const session = await createProfileSession({
              displayName,
              email,
              profileBio,
              preferredLanguage,
            });
            authTokenRef.current = session.token;
            setAuthToken(session.token);
            setUserAccount(session.account);
            setWorkspaces(session.workspaces);
            setMemories(session.memories);
            setConversations(session.conversations);
            setThemePref(session.account.themePreference);
            setMode(session.account.defaultMode);
            setTalkStyle(session.account.talkStyle);
            setFamilyCharacter(session.account.familyCharacter);
            setLiveVoice(session.account.liveVoice);
            setWebSearch(session.account.webSearchDefault);
            setPreferredLanguage(session.account.preferredLanguage);
            setAutoSpeak(session.account.autoSpeak);
          }}
          error={authError}
        />
        <LanguagePicker
          isOpen={languagePickerOpen}
          selectedLanguage={preferredLanguage}
          onSelect={(langId) => void handleSelectLanguage(langId)}
          onClose={() => setLanguagePickerOpen(false)}
        />
      </>
    );
  }

  const isStreamingNow = Boolean(streamingMsg?.isStreaming);
  const latestAssistantId = [...displayedMessages]
    .reverse()
    .find((m) => m.role === 'assistant')?.id;
  const firstName = (userAccount?.displayName || 'there').split(' ')[0];
  const activeCharMeta = getFamilyCharacterMeta(familyCharacter);
  const companionLabel = activeCharMeta ? `${activeCharMeta.emoji} ${activeCharMeta.label}` : undefined;
  const canExportChat = Boolean(activeConversation && displayedMessages.length > 0);

  return (
    <div
      data-neon-mood={talkStyle}
      className="flex h-[100dvh] overflow-hidden bg-[#F4F6FB] dark:bg-[#050505] text-[#0F172A] dark:text-[#F4F7FB] adaptive-ambient-bg"
    >
      <Sidebar
        isOpen={sidebarDesktopOpen || sidebarMobileOpen}
        onCloseMobile={() => setSidebarMobileOpen(false)}
        onCollapseDesktop={() => setSidebarDesktopOpen(false)}
        conversations={conversations}
        activeConversationId={activeConversationId}
        savedConversationIds={savedConversationIds}
        onToggleSaveConversation={toggleSavedConversation}
        onSelectConversation={(id) => {
          setStreamingMsg(null);
          setOptimisticMessages([]);
          setActiveConversationId(id);
        }}
        onNewChat={() => {
          abortControllerRef.current?.abort();
          setStreamingMsg(null);
          setOptimisticMessages([]);
          setActiveConversationId(null);
        }}
        onExplore={() => {
          abortControllerRef.current?.abort();
          setStreamingMsg(null);
          setOptimisticMessages([]);
          setActiveConversationId(null);
        }}
        onRenameConversation={async (id, title) => {
          const token = authTokenRef.current;
          if (!token) return;
          const updated = await updateConversationApi(token, id, { title });
          setConversations((prev) => prev.map((c) => (c.id === id ? updated : c)));
        }}
        onDeleteConversation={async (id) => {
          const token = authTokenRef.current;
          if (!token) return;
          await deleteConversationApi(token, id);
          setConversations((prev) => prev.filter((c) => c.id !== id));
          setSavedConversationIds((prev) => prev.filter((sid) => sid !== id));
          if (activeConversationId === id) {
            setActiveConversationId(null);
            setMessages([]);
            setStreamingMsg(null);
            setOptimisticMessages([]);
          }
        }}
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspaceId}
        onSelectWorkspace={setActiveWorkspaceId}
        onOpenWorkspaceModal={() => setWorkspaceModalOpen(true)}
        onOpenSettings={(tab = 'general') => openSettingsAtTab(tab)}
        onOpenLiveTalk={() => {
          stopAutoSpeakAudio();
          setLiveTalkOpen(true);
        }}
        talkStyle={talkStyle}
        onChangeTalkStyle={(style) => void handleChangeTalkStyle(style)}
        familyCharacter={familyCharacter}
        userAccount={userAccount}
        userEmail={userAccount.email}
      />

      {/* Main Viewport */}
      <div className="relative flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <AmbientParticles enabled={ambientParticlesEnabled} />

        {/* Clean Futuristic Header */}
        <header className="relative z-10 flex items-center justify-between gap-2 px-3 sm:px-5 h-14 bg-white/80 dark:bg-[#000000]/80 backdrop-blur-xl border-b border-slate-200 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer shrink-0 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>

            {!sidebarDesktopOpen && (
              <button
                type="button"
                onClick={() => setSidebarDesktopOpen(true)}
                title="Expand sidebar"
                aria-label="Expand sidebar"
                className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer shrink-0 transition-colors"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}

            <div className="min-w-0 flex items-center gap-2">
              {!sidebarDesktopOpen && <NovyxMark className="hidden lg:block w-5 h-5 shrink-0" />}
              <span className="text-[15px] sm:text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB] truncate">
                {activeConversation ? activeConversation.title : 'HARNEX 9 AI'}
              </span>
              {activeCharMeta && (
                <span className="hidden sm:inline text-xs font-medium text-cyan-600 dark:text-cyan-400 truncate whitespace-nowrap">
                  · {activeCharMeta.emoji} {activeCharMeta.label}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                stopAutoSpeakAudio();
                setLiveTalkOpen(true);
              }}
              title="Talk live with HARNEX 9 AI"
              aria-label="Talk live with HARNEX 9 AI"
              className="inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[36px] sm:px-3.5 rounded-xl text-xs font-semibold gloss-button text-white transition-all cursor-pointer whitespace-nowrap"
            >
              <AudioLines className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Talk Live</span>
            </button>

            {canExportChat && activeConversation && (
              <button
                type="button"
                onClick={() =>
                  exportConversationTranscript(activeConversation.title, displayedMessages)
                }
                title="Export chat transcript"
                aria-label="Export chat transcript"
                className="hidden md:inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl text-xs font-semibold bg-white dark:bg-[#08090D] border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB] hover:border-cyan-500/50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>Export</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleToggleQuickTheme()}
              title={isDark ? 'Switch to light mode' : 'Switch to pure black dark mode'}
              aria-label="Toggle color theme"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-xl bg-white dark:bg-[#08090D] border border-slate-200 dark:border-white/12 text-slate-600 dark:text-cyan-400 hover:border-cyan-500/50 transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => openSettingsAtTab('general')}
              title="Settings"
              aria-label="Open Settings"
              className="inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[36px] sm:px-3.5 rounded-xl text-xs font-semibold bg-white dark:bg-[#08090D] border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB] hover:border-cyan-500/50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </header>

        {/* Error Notice Banner */}
        {bannerError && (
          <div className="relative z-10 px-4 sm:px-6 py-2 bg-rose-500/12 border-b border-rose-500/30 text-xs text-rose-700 dark:text-rose-200 flex items-center justify-between gap-4 shrink-0">
            <span>{bannerError}</span>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              className="underline underline-offset-2 cursor-pointer shrink-0 min-h-[32px] px-2"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Chat Stream / Minimal Futuristic 2035 Home */}
        <main className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden">
          {displayedMessages.length === 0 ? (
            <div className="min-h-full flex flex-col items-center justify-center px-4 sm:px-6 py-6 sm:py-10">
              <div className="w-full max-w-[820px] flex flex-col items-center text-center space-y-6 sm:space-y-8">
                {/* Centered HARNEX 9 AI Identity + Animated Orb */}
                <div className="flex flex-col items-center space-y-4">
                  <div className="inline-flex items-center gap-2">
                    <NovyxMark className="w-6 h-6" />
                    <span className="text-xs font-semibold uppercase tracking-[0.26em] text-cyan-600 dark:text-cyan-400">
                      HARNEX 9 AI
                    </span>
                  </div>

                  <HarnexOrb size="lg" />

                  <div className="space-y-1.5">
                    <h1 className="text-3xl sm:text-[42px] font-semibold tracking-tight leading-tight text-balance">
                      <span className="gemini-gradient-text">Hello, {firstName}</span>
                    </h1>
                    <p className="text-base sm:text-xl font-medium text-slate-600 dark:text-slate-300">
                      How can I help your day today?
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {activeCharMeta
                        ? `Speaking with ${activeCharMeta.emoji} ${activeCharMeta.label}`
                        : 'Futuristic intelligence · Warm, friendly, and family-safe'}
                    </p>
                  </div>
                </div>

                {/* Clean Suggested Prompt Cards */}
                <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-left">
                  {PROMPT_STARTERS_BY_STYLE[talkStyle].map((starter) => {
                    const Icon = starter.icon;
                    return (
                      <button
                        key={starter.title}
                        type="button"
                        onClick={() => void handleSendMessage(starter.prompt, [])}
                        className="group p-4 rounded-2xl bg-white/85 dark:bg-[#08090D]/90 border border-slate-200 dark:border-white/10 hover:border-cyan-500/55 hover:shadow-[0_0_24px_-8px_rgba(34,211,238,0.45)] transition-all flex flex-col justify-between gap-4 min-h-[120px] sm:min-h-[136px] cursor-pointer"
                      >
                        <p className="text-[13px] font-medium text-[#0F172A] dark:text-[#F4F7FB] leading-snug line-clamp-3">
                          {starter.title}
                        </p>
                        <div className="flex justify-end">
                          <span className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#000000] border border-slate-200 dark:border-white/12 inline-flex items-center justify-center text-cyan-600 dark:text-cyan-400 group-hover:scale-105 group-hover:border-cyan-500/50 transition-all">
                            <Icon className="w-4 h-4" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-[860px] mx-auto px-3.5 sm:px-5 py-5 sm:py-7 space-y-6 sm:space-y-8">
              {displayedMessages.map((msg) => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  language={preferredLanguage}
                  companionLabel={companionLabel}
                  isLatestAssistant={msg.id === latestAssistantId}
                  isStreamingGlobal={isStreamingNow}
                  idTokenGetter={getIdToken}
                  onEditUserMessage={handleEditUserMessage}
                  onRegenerateResponse={handleRegenerateResponse}
                  onApproveAction={handleApproveAction}
                  onDismissAction={handleDismissAction}
                />
              ))}
              <div ref={scrollAnchorRef} className="h-2" />
            </div>
          )}
        </main>

        {/* Bottom Composer */}
        <div className="relative z-10">
          <Composer
            mode={mode}
            onChangeMode={setMode}
            talkStyle={talkStyle}
            onChangeTalkStyle={(style) => void handleChangeTalkStyle(style)}
            webSearch={webSearch}
            onToggleWebSearch={() => setWebSearch((prev) => !prev)}
            language={preferredLanguage}
            onOpenLanguagePicker={() => setLanguagePickerOpen(true)}
            autoSpeak={autoSpeak}
            onToggleAutoSpeak={() => void handleToggleAutoSpeak()}
            onOpenSettings={() => openSettingsAtTab('general')}
            onOpenLiveTalk={() => {
              stopAutoSpeakAudio();
              setLiveTalkOpen(true);
            }}
            isStreaming={isStreamingNow}
            onStopStreaming={() => abortControllerRef.current?.abort()}
            onSendMessage={handleSendMessage}
            idTokenGetter={getIdToken}
            onErrorNotice={setBannerError}
          />
        </div>
      </div>

      {/* Modals */}
      <WorkspaceModal
        isOpen={workspaceModalOpen}
        onClose={() => setWorkspaceModalOpen(false)}
        workspaces={workspaces}
        onCreateWorkspace={async (data) => {
          const token = authTokenRef.current;
          if (!token) return;
          const created = await createWorkspaceApi(token, data);
          setWorkspaces((prev) => [created, ...prev]);
          setActiveWorkspaceId(created.id);
        }}
        onUpdateWorkspace={async (id, data) => {
          const token = authTokenRef.current;
          if (!token) return;
          const updated = await updateWorkspaceApi(token, id, data);
          setWorkspaces((prev) => prev.map((w) => (w.id === id ? updated : w)));
        }}
        onDeleteWorkspace={async (id) => {
          const token = authTokenRef.current;
          if (!token) return;
          await deleteWorkspaceApi(token, id);
          setWorkspaces((prev) => prev.filter((w) => w.id !== id));
          if (activeWorkspaceId === id) setActiveWorkspaceId('all');
        }}
      />

      <SettingsModal
        isOpen={settingsModalOpen}
        initialTab={settingsTab}
        onClose={() => setSettingsModalOpen(false)}
        userAccount={userAccount}
        userEmail={userAccount.email}
        memories={memories}
        idTokenGetter={getIdToken}
        familyCharacter={familyCharacter}
        onChangeFamilyCharacter={(id) => void handleChangeFamilyCharacter(id)}
        liveVoice={liveVoice}
        onChangeLiveVoice={(voice) => void handleChangeLiveVoice(voice)}
        talkStyle={talkStyle}
        onChangeTalkStyle={(style) => void handleChangeTalkStyle(style)}
        onOpenLanguagePicker={() => setLanguagePickerOpen(true)}
        onOpenLiveTalk={() => {
          stopAutoSpeakAudio();
          setLiveTalkOpen(true);
        }}
        mode={mode}
        onChangeMode={setMode}
        webSearch={webSearch}
        onToggleWebSearch={() => setWebSearch((prev) => !prev)}
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspaceId}
        onSelectWorkspace={setActiveWorkspaceId}
        onOpenWorkspaceModal={() => setWorkspaceModalOpen(true)}
        hasActiveConversation={Boolean(activeConversation && displayedMessages.length > 0)}
        onExportConversation={() => {
          if (activeConversation && displayedMessages.length > 0) {
            exportConversationTranscript(activeConversation.title, displayedMessages);
          }
        }}
        ambientParticlesEnabled={ambientParticlesEnabled}
        onToggleAmbientParticles={toggleAmbientParticles}
        onSaveProfile={async ({ displayName, email, profileBio }) => {
          const token = authTokenRef.current;
          if (!token) return;
          const res = await saveProfileApi(token, { displayName, email, profileBio });
          authTokenRef.current = res.token;
          setAuthToken(res.token);
          setUserAccount(res.account);
        }}
        onUpdateSettings={async (updates) => {
          const token = authTokenRef.current;
          if (!token) return;
          const updated = await updateSettingsApi(token, updates);
          setUserAccount(updated);
          if (updates.themePreference) setThemePref(updates.themePreference);
          if (updates.defaultMode) setMode(updates.defaultMode);
          if (updates.webSearchDefault !== undefined) setWebSearch(updates.webSearchDefault);
          if (updates.preferredLanguage !== undefined) setPreferredLanguage(updates.preferredLanguage);
          if (updates.talkStyle !== undefined) setTalkStyle(updates.talkStyle);
          if (updates.familyCharacter !== undefined) setFamilyCharacter(updates.familyCharacter);
          if (updates.liveVoice !== undefined) setLiveVoice(updates.liveVoice);
          if (updates.autoSpeak !== undefined) {
            setAutoSpeak(updates.autoSpeak);
            if (!updates.autoSpeak) stopAutoSpeakAudio();
          }
        }}
        onCreateMemory={async (content, category) => {
          const token = authTokenRef.current;
          if (!token) return;
          const created = await createMemoryApi(token, { content, category });
          setMemories((prev) => [created, ...prev]);
        }}
        onToggleMemory={async (id, enabled) => {
          const token = authTokenRef.current;
          if (!token) return;
          const updated = await toggleMemoryApi(token, id, enabled);
          setMemories((prev) => prev.map((m) => (m.id === id ? updated : m)));
        }}
        onDeleteMemory={async (id) => {
          const token = authTokenRef.current;
          if (!token) return;
          await deleteMemoryApi(token, id);
          setMemories((prev) => prev.filter((m) => m.id !== id));
        }}
        onSignOut={async () => {
          handleSignOut();
        }}
      />

      <LiveTalkModal
        isOpen={liveTalkOpen}
        onClose={() => setLiveTalkOpen(false)}
        language={preferredLanguage}
        onOpenLanguagePicker={() => setLanguagePickerOpen(true)}
        talkStyle={talkStyle}
        onChangeTalkStyle={(style) => void handleChangeTalkStyle(style)}
        familyCharacter={familyCharacter}
        onChangeFamilyCharacter={(id) => void handleChangeFamilyCharacter(id)}
        voiceName={liveVoice}
        onChangeVoiceName={(voice) => void handleChangeLiveVoice(voice)}
        userName={userAccount.displayName}
        idTokenGetter={getIdToken}
        memories={
          userAccount?.memoryEnabled !== false
            ? memories.filter((m) => m.enabled).map((m) => `[${m.category}] ${m.content}`)
            : []
        }
        workspaceContext={activeWorkspace?.systemContext || undefined}
        history={messages.map((m) => ({ role: m.role, content: m.content }))}
        onVoiceTurnComplete={handleVoiceTurnComplete}
      />

      <LanguagePicker
        isOpen={languagePickerOpen}
        selectedLanguage={preferredLanguage}
        onSelect={(langId) => void handleSelectLanguage(langId)}
        onClose={() => setLanguagePickerOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NovyxWorkspace />
    </ErrorBoundary>
  );
}
