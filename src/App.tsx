import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { onSnapshot } from 'firebase/firestore';
import {
  AudioLines,
  Brain,
  Code2,
  FileSearch,
  Loader2,
  Menu,
  PanelLeftOpen,
  Settings,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import {
  auth,
  buildConversationsQuery,
  buildMemoriesQuery,
  buildMessagesQuery,
  buildWorkspacesQuery,
  createConversationDoc,
  createMemoryDoc,
  createMessageDoc,
  createWorkspaceDoc,
  deleteConversationCascade,
  deleteMemoryDoc,
  deleteMessagesAfter,
  deleteWorkspaceDoc,
  ensureUserDocuments,
  handleFirestoreError,
  incrementUserUsage,
  logoutUser,
  makeSafeId,
  mapMessageDoc,
  OperationType,
  signInWithGoogle,
  timestampToMs,
  toggleMemoryDoc,
  updateAssistantMessageDoc,
  updateConversationDoc,
  updateUserAccountSettings,
  updateUserMessageDoc,
  updateWorkspaceDoc,
} from './lib/firebase';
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
  MemoryCategory,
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
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccountRecord | null>(null);

  const [themePref, setThemePref] = useState<ThemePreference>(() => {
    const saved = localStorage.getItem('novyx-theme');
    return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
  });
  const [isDark, setIsDark] = useState<boolean>(() => resolveIsDark(themePref));

  const [sidebarDesktopOpen, setSidebarDesktopOpen] = useState(true);
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);

  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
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
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('talk');
  const [languagePickerOpen, setLanguagePickerOpen] = useState(false);
  const [liveTalkOpen, setLiveTalkOpen] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const autoSpeakAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeConversationIdRef = useRef<string | null>(null);
  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);
  const prevMsgCountRef = useRef<number>(0);

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  const openSettingsAtTab = useCallback((tab: SettingsTab = 'talk') => {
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

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const account = await ensureUserDocuments(user);
          setUserAccount(account);
          setThemePref(account.themePreference);
          setMode(account.defaultMode);
          setTalkStyle(account.talkStyle);
          setFamilyCharacter(account.familyCharacter);
          setLiveVoice(account.liveVoice);
          setWebSearch(account.webSearchDefault);
          setPreferredLanguage(account.preferredLanguage);
          setAutoSpeak(account.autoSpeak);
          setAuthError(null);
        } catch (err) {
          setAuthError(err instanceof Error ? err.message : 'Unable to load user account.');
        }
      } else {
        setUserAccount(null);
        setConversations([]);
        setMessages([]);
        setOptimisticMessages([]);
        setWorkspaces([]);
        setMemories([]);
        setActiveConversationId(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Firestore listeners (only attached when authenticated)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;

    const unsubConvs = onSnapshot(
      buildConversationsQuery(uid),
      (snap) => {
        const list: ConversationRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId ?? uid),
            workspaceId: String(data.workspaceId ?? 'general'),
            title: String(data.title ?? 'New Conversation'),
            mode: (data.mode === 'fast' || data.mode === 'reasoning' ? data.mode : 'auto') as ChatMode,
            lastMessagePreview: String(data.lastMessagePreview ?? ''),
            messageCount: typeof data.messageCount === 'number' ? data.messageCount : 0,
            createdAtMs: timestampToMs(data.createdAt),
            updatedAtMs: timestampToMs(data.updatedAt),
          };
        });
        setConversations(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/conversations`)
    );

    const unsubWorkspaces = onSnapshot(
      buildWorkspacesQuery(uid),
      (snap) => {
        const list: WorkspaceRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId ?? uid),
            name: String(data.name ?? 'Workspace'),
            description: String(data.description ?? ''),
            systemContext: String(data.systemContext ?? ''),
            createdAtMs: timestampToMs(data.createdAt),
            updatedAtMs: timestampToMs(data.updatedAt),
          };
        });
        setWorkspaces(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/workspaces`)
    );

    const unsubMemories = onSnapshot(
      buildMemoriesQuery(uid),
      (snap) => {
        const list: MemoryRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId ?? uid),
            content: String(data.content ?? ''),
            category: (['preference', 'project', 'fact', 'style'].includes(String(data.category))
              ? data.category
              : 'fact') as MemoryCategory,
            enabled: data.enabled !== false,
            createdAtMs: timestampToMs(data.createdAt),
            updatedAtMs: timestampToMs(data.updatedAt),
          };
        });
        setMemories(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/memories`)
    );

    return () => {
      unsubConvs();
      unsubWorkspaces();
      unsubMemories();
    };
  }, [authReady, firebaseUser]);

  // Active conversation messages listener
  useEffect(() => {
    if (!authReady || !firebaseUser || !activeConversationId) {
      setMessages([]);
      return;
    }
    const uid = firebaseUser.uid;
    const unsub = onSnapshot(
      buildMessagesQuery(uid, activeConversationId),
      (snap) => {
        const list = snap.docs.map((d) => mapMessageDoc(d.id, d.data() as Record<string, unknown>));
        setMessages(list);
      },
      (err) =>
        handleFirestoreError(
          err,
          OperationType.LIST,
          `users/${uid}/conversations/${activeConversationId}/messages`
        )
    );
    return () => unsub();
  }, [authReady, firebaseUser, activeConversationId]);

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

  const getIdToken = useCallback(async () => {
    if (!firebaseUser) return null;
    return firebaseUser.getIdToken();
  }, [firebaseUser]);

  const handleToggleQuickTheme = async () => {
    const next: ThemePreference = isDark ? 'light' : 'dark';
    setThemePref(next);
    if (firebaseUser) {
      await updateUserAccountSettings(firebaseUser.uid, { themePreference: next });
      setUserAccount((prev) => (prev ? { ...prev, themePreference: next } : prev));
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
    if (firebaseUser) {
      await updateUserAccountSettings(firebaseUser.uid, { preferredLanguage: langId });
      setUserAccount((prev) => (prev ? { ...prev, preferredLanguage: langId } : prev));
    }
  };

  const handleChangeTalkStyle = async (nextStyle: TalkStyle) => {
    setTalkStyle(nextStyle);
    try {
      localStorage.setItem('novyx-talk-style', nextStyle);
    } catch {
      // ignore storage errors
    }
    if (firebaseUser) {
      await updateUserAccountSettings(firebaseUser.uid, { talkStyle: nextStyle });
      setUserAccount((prev) => (prev ? { ...prev, talkStyle: nextStyle } : prev));
    }
  };

  const handleChangeLiveVoice = useCallback(
    async (nextVoice: LiveVoiceName) => {
      setLiveVoice(nextVoice);
      try {
        localStorage.setItem('novyx-live-voice', nextVoice);
      } catch {
        // ignore storage errors
      }
      if (firebaseUser) {
        await updateUserAccountSettings(firebaseUser.uid, { liveVoice: nextVoice });
        setUserAccount((prev) => (prev ? { ...prev, liveVoice: nextVoice } : prev));
      }
    },
    [firebaseUser]
  );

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
      if (firebaseUser) {
        await updateUserAccountSettings(firebaseUser.uid, {
          familyCharacter: nextCharId,
          ...(charMeta ? { liveVoice: charMeta.defaultVoice } : {}),
        });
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
    },
    [firebaseUser, liveVoice]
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
    if (firebaseUser) {
      await updateUserAccountSettings(firebaseUser.uid, { autoSpeak: next });
      setUserAccount((prev) => (prev ? { ...prev, autoSpeak: next } : prev));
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
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const tokenPromise = firebaseUser.getIdToken();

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
      userAccount?.memoryEnabled !== false
        ? memories.filter((m) => m.enabled).map((m) => `[${m.category}] ${m.content}`)
        : [];

    const token = await tokenPromise;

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
      if (params.existingAssistantMessageId) {
        await updateAssistantMessageDoc(uid, params.conversationId, assistantId, {
          content: accumulatedText,
          modelUsed: finalModelUsed || undefined,
          workersUsed: finalWorkersUsed,
          citations: collectedCitations,
        });
      } else {
        await createMessageDoc({
          uid,
          conversationId: params.conversationId,
          id: assistantId,
          role: 'assistant',
          content: accumulatedText,
          modelUsed: finalModelUsed || undefined,
          workersUsed: finalWorkersUsed,
          citations: collectedCitations,
        });
      }

      await updateConversationDoc(uid, params.conversationId, {
        ...(params.isNewConversationTitle ? { title: params.isNewConversationTitle } : {}),
        lastMessagePreview: accumulatedText.replace(/\s+/g, ' ').slice(0, 140),
        messageCount: params.existingAssistantMessageId
          ? params.totalMessageCountBefore
          : params.totalMessageCountBefore + 1,
      });

      if (finalTokens > 0) {
        void incrementUserUsage(uid, finalTokens);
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

  const handleSendMessage = async (text: string, attachments: AttachmentPayload[]) => {
    if (!firebaseUser) return;
    setBannerError(null);
    const uid = firebaseUser.uid;

    let convId = activeConversationId;
    const isNewConv = !convId;
    const derivedTitle = text.replace(/\s+/g, ' ').trim().slice(0, 64) || 'New Conversation';

    if (!convId) {
      convId = makeSafeId('conv');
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
        await createConversationDoc({
          uid,
          id: finalConvId,
          title: derivedTitle,
          mode,
          workspaceId: wsId,
        });
      }
      await Promise.all([
        createMessageDoc({
          uid,
          conversationId: finalConvId,
          id: userMsgId,
          role: 'user',
          content: text,
          attachmentsMeta,
        }),
        updateConversationDoc(uid, finalConvId, {
          lastMessagePreview: text.slice(0, 140),
          messageCount: messages.length + 1,
        }),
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
    if (!firebaseUser || !activeConversationId) return;
    const uid = firebaseUser.uid;
    const idx = messages.findIndex((m) => m.id === messageId);
    if (idx === -1) return;

    await updateUserMessageDoc(uid, activeConversationId, messageId, newContent);

    const trailingIds = messages.slice(idx + 1).map((m) => m.id);
    if (trailingIds.length > 0) {
      await deleteMessagesAfter(uid, activeConversationId, trailingIds);
    }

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
    if (!firebaseUser || !activeConversationId) return;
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
    if (!firebaseUser) return;
    if (proposal.type === 'save_memory') {
      await createMemoryDoc({
        uid: firebaseUser.uid,
        content: proposal.payloadText,
        category: 'fact',
      });
    } else if (proposal.type === 'export_report') {
      const targetMsg = displayedMessages.find((m) => m.id === messageId);
      downloadMarkdownReport({
        title: proposal.title || 'NOVYX AI Report',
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
      if (!firebaseUser) return;
      const cleanUser = userText.trim();
      const cleanAssistant = assistantText.trim();
      if (!cleanUser && !cleanAssistant) return;

      const uid = firebaseUser.uid;
      let convId = activeConversationIdRef.current;
      let addedCount = 0;

      if (!convId) {
        convId = makeSafeId('conv');
        activeConversationIdRef.current = convId;
        setActiveConversationId(convId);
        const derivedTitle =
          (cleanUser || cleanAssistant).replace(/\s+/g, ' ').trim().slice(0, 64) ||
          'Voice Conversation';
        const wsId = activeWorkspaceId !== 'all' ? activeWorkspaceId : 'general';
        await createConversationDoc({
          uid,
          id: convId,
          title: derivedTitle,
          mode,
          workspaceId: wsId,
        });
      }

      if (cleanUser) {
        addedCount += 1;
        await createMessageDoc({
          uid,
          conversationId: convId,
          id: makeSafeId('msg'),
          role: 'user',
          content: cleanUser,
        });
      }

      if (cleanAssistant) {
        addedCount += 1;
        await createMessageDoc({
          uid,
          conversationId: convId,
          id: makeSafeId('msg'),
          role: 'assistant',
          content: cleanAssistant,
          modelUsed: 'gemini-4-live (voice)',
        });
      }

      await updateConversationDoc(uid, convId, {
        lastMessagePreview: (cleanAssistant || cleanUser).replace(/\s+/g, ' ').slice(0, 140),
        messageCount: messages.length + addedCount,
      });
    },
    [firebaseUser, activeWorkspaceId, mode, messages.length]
  );

  if (!authReady) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1114]">
        <Loader2 className="w-6 h-6 animate-spin text-[#0F766E] dark:text-[#2DD4BF]" />
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <AuthScreen
        isDark={isDark}
        onToggleTheme={() => void handleToggleQuickTheme()}
        onSignIn={async () => {
          try {
            setAuthError(null);
            await signInWithGoogle();
          } catch (err) {
            setAuthError(err instanceof Error ? err.message : 'Google sign-in was cancelled.');
          }
        }}
        error={authError}
      />
    );
  }

  const isStreamingNow = Boolean(streamingMsg?.isStreaming);
  const latestAssistantId = [...displayedMessages]
    .reverse()
    .find((m) => m.role === 'assistant')?.id;
  const firstName = (userAccount?.displayName || 'there').split(' ')[0];
  const activeCharMeta = getFamilyCharacterMeta(familyCharacter);
  const companionLabel = activeCharMeta ? `${activeCharMeta.emoji} ${activeCharMeta.label}` : undefined;

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[#F8FAFC] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]">
      <Sidebar
        isOpen={sidebarDesktopOpen || sidebarMobileOpen}
        onCloseMobile={() => setSidebarMobileOpen(false)}
        onCollapseDesktop={() => setSidebarDesktopOpen(false)}
        conversations={conversations}
        activeConversationId={activeConversationId}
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
        onRenameConversation={async (id, title) => {
          await updateConversationDoc(firebaseUser.uid, id, { title });
        }}
        onDeleteConversation={async (id) => {
          await deleteConversationCascade(firebaseUser.uid, id);
          if (activeConversationId === id) {
            setActiveConversationId(null);
            setStreamingMsg(null);
            setOptimisticMessages([]);
          }
        }}
        activeWorkspaceId={activeWorkspaceId}
        onOpenSettings={(tab = 'talk') => openSettingsAtTab(tab)}
        familyCharacter={familyCharacter}
        userAccount={userAccount}
        userEmail={firebaseUser.email || ''}
      />

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Serene Minimal 3-Zone Header */}
        <header className="flex items-center justify-between gap-2 px-3 sm:px-5 h-14 bg-[#F8FAFC]/95 dark:bg-[#0B1114]/95 border-b border-[#E2E8F0] dark:border-[#253238] backdrop-blur-xs shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#131B1F] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            {!sidebarDesktopOpen && (
              <button
                type="button"
                onClick={() => setSidebarDesktopOpen(true)}
                title="Expand sidebar"
                aria-label="Expand sidebar"
                className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#131B1F] cursor-pointer shrink-0"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}

            <div className="min-w-0 flex items-center gap-2">
              {!sidebarDesktopOpen && <NovyxMark className="hidden lg:block w-5 h-5 shrink-0" />}
              <span className="text-[15px] sm:text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                {activeConversation ? activeConversation.title : 'NOVYX AI'}
              </span>
              {activeCharMeta && (
                <span className="hidden sm:inline text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] truncate whitespace-nowrap">
                  · {activeCharMeta.emoji} {activeCharMeta.label}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                stopAutoSpeakAudio();
                setLiveTalkOpen(true);
              }}
              title="Talk live with NOVYX AI"
              aria-label="Talk live with NOVYX AI"
              className="inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[38px] sm:px-3.5 rounded-xl text-xs font-semibold bg-[#0F766E] hover:bg-[#115E59] text-white dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#042F2E] transition-colors cursor-pointer whitespace-nowrap"
            >
              <AudioLines className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Talk Live</span>
            </button>

            <button
              type="button"
              onClick={() => openSettingsAtTab('talk')}
              title="All Characters, Tools, Plans & Settings"
              aria-label="Open Settings"
              className="inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[38px] sm:px-3.5 rounded-xl text-xs font-semibold bg-white dark:bg-[#131B1F] border border-[#E2E8F0] dark:border-[#253238] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0F766E] dark:hover:border-[#2DD4BF] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </header>

        {/* Error Notice Banner */}
        {bannerError && (
          <div className="px-4 sm:px-6 py-2 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-4 shrink-0">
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

        {/* Chat Stream / Serene Sanctuary Welcome Canvas */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          {displayedMessages.length === 0 ? (
            <div className="min-h-full flex flex-col items-center justify-center px-4 sm:px-6 py-6 sm:py-10">
              <div className="w-full max-w-[820px] space-y-6 sm:space-y-8">
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5 mb-2">
                    <NovyxMark className="w-8 h-8 sm:w-9 sm:h-9" />
                  </div>
                  <h1 className="text-3xl sm:text-[44px] font-semibold tracking-tight leading-tight text-balance">
                    <span className="gemini-gradient-text">Hello, {firstName}</span>
                  </h1>
                  <p className="text-xl sm:text-[28px] font-medium tracking-tight text-[#64748B] dark:text-[#94A3B8] leading-snug">
                    How can we help your day today?
                  </p>
                </div>

                {/* Clean Active Companion Card */}
                <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-12 h-12 rounded-2xl bg-[#F1F5F9] dark:bg-[#1A2429] border border-[#E2E8F0] dark:border-[#253238] flex items-center justify-center text-2xl shrink-0">
                      {activeCharMeta ? activeCharMeta.emoji : '🤖'}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
                        Talking With
                      </div>
                      <div className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {activeCharMeta
                          ? `${activeCharMeta.label} (${activeCharMeta.relationTag})`
                          : 'NOVYX AI · Unified Mind'}
                      </div>
                      <p className="text-xs text-[#475569] dark:text-[#CBD5E1] truncate">
                        {activeCharMeta
                          ? activeCharMeta.tagline
                          : '95% wise & caring · 5% friendly wit · All world languages'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openSettingsAtTab('talk')}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] dark:bg-[#1A2429] dark:hover:bg-[#222E34] border border-[#E2E8F0] dark:border-[#253238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
                      <span>All Characters &amp; Settings</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        stopAutoSpeakAudio();
                        setLiveTalkOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#042F2E] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <AudioLines className="w-3.5 h-3.5" />
                      <span>Start Live Voice</span>
                    </button>
                  </div>
                </div>

                {/* Prompt Starter Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {PROMPT_STARTERS_BY_STYLE[talkStyle].map((starter) => {
                    const Icon = starter.icon;
                    return (
                      <button
                        key={starter.title}
                        type="button"
                        onClick={() => void handleSendMessage(starter.prompt, [])}
                        className="group text-left p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] hover:border-[#0F766E]/60 dark:hover:border-[#2DD4BF]/60 transition-colors flex flex-col justify-between gap-4 min-h-[120px] sm:min-h-[140px] cursor-pointer"
                      >
                        <p className="text-[13px] font-medium text-[#0F172A] dark:text-[#F1F5F9] leading-snug line-clamp-3">
                          {starter.title}
                        </p>
                        <div className="flex justify-end">
                          <span className="w-9 h-9 rounded-xl bg-[#F8FAFC] dark:bg-[#1A2429] border border-[#E2E8F0] dark:border-[#253238] inline-flex items-center justify-center text-[#0F766E] dark:text-[#2DD4BF]">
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
            <div className="w-full max-w-[820px] mx-auto px-3.5 sm:px-5 py-5 sm:py-7 space-y-6 sm:space-y-8">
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
        <Composer
          language={preferredLanguage}
          onOpenSettings={() => openSettingsAtTab('talk')}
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

      {/* Modals */}
      <WorkspaceModal
        isOpen={workspaceModalOpen}
        onClose={() => setWorkspaceModalOpen(false)}
        workspaces={workspaces}
        onCreateWorkspace={async (data) => {
          const created = await createWorkspaceDoc({ uid: firebaseUser.uid, ...data });
          setActiveWorkspaceId(created.id);
        }}
        onUpdateWorkspace={async (id, data) => {
          await updateWorkspaceDoc(firebaseUser.uid, id, data);
        }}
        onDeleteWorkspace={async (id) => {
          await deleteWorkspaceDoc(firebaseUser.uid, id);
          if (activeWorkspaceId === id) setActiveWorkspaceId('all');
        }}
      />

      <SettingsModal
        isOpen={settingsModalOpen}
        initialTab={settingsTab}
        onClose={() => setSettingsModalOpen(false)}
        userAccount={userAccount}
        userEmail={firebaseUser.email || ''}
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
        onUpdateSettings={async (updates) => {
          await updateUserAccountSettings(firebaseUser.uid, updates);
          setUserAccount((prev) => (prev ? { ...prev, ...updates } : prev));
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
          await createMemoryDoc({ uid: firebaseUser.uid, content, category });
        }}
        onToggleMemory={async (id, enabled) => {
          await toggleMemoryDoc(firebaseUser.uid, id, enabled);
        }}
        onDeleteMemory={async (id) => {
          await deleteMemoryDoc(firebaseUser.uid, id);
        }}
        onSignOut={async () => {
          setSettingsModalOpen(false);
          await logoutUser();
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
