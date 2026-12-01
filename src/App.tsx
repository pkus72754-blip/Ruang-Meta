import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ClassroomCanvas } from './components/ClassroomCanvas';
import { CoverScreen } from './components/CoverScreen';
import { ClassroomHUD } from './components/hud/ClassroomHUD';
import { XpToast } from './components/hud/XpToast';
import { EcosystemModal } from './components/modals/EcosystemModal';
import { ImportPackageModal } from './components/modals/ImportPackageModal';
import { MaterialBoardModal } from './components/modals/MaterialBoardModal';
import { QuickMenuModal } from './components/modals/QuickMenuModal';
import { QuizKioskModal } from './components/modals/QuizKioskModal';
import { RoomHubModal } from './components/modals/RoomHubModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { SmartboardModal } from './components/modals/SmartboardModal';
import { TeacherDashboardModal } from './components/modals/TeacherDashboardModal';
import { TeacherPinModal } from './components/modals/TeacherPinModal';
import {
  AVATAR_PRESETS,
  CLASSROOM_ZONES,
  DEFAULT_CLASSROOM_NAME,
  DEFAULT_MATERIALS,
  DEFAULT_QUIZ_QUESTIONS,
  DEFAULT_STUDENT_TOKEN,
  SCHOOL_ROOMS,
  TEACHER_DEFAULT_PIN,
  WORLD_WIDTH,
  materialToLearningModule,
  materialToVideoLesson,
  packageToMaterials,
} from './data/defaultContent';
import { GamepadButtonEvent, useGamepad } from './hooks/useGamepad';
import {
  deleteMaterialFromDb,
  deleteQuizQuestionFromDb,
  deleteStudentScoreFromDb,
  initFirebaseService,
  removePresenceFromDb,
  replaceAllClassDataInDb,
  saveSettingsToDb,
  saveStudentScoreToDb,
  seedStarterDataIfNeeded,
  sendEcosystemMessageToDb,
  subscribeEcosystemMessages,
  subscribeMaterials,
  subscribePresence,
  subscribeQuizQuestions,
  subscribeSettings,
  subscribeStudentScores,
  upsertMaterialToDb,
  upsertPresenceToDb,
  upsertQuizQuestionToDb,
} from './services/firebase';
import {
  ClassMaterialItem,
  ClassPackagePayload,
  DatabaseConfigSource,
  DatabaseMode,
  EcosystemMessage,
  LearningRoomId,
  MaterialRoomTarget,
  ParticipantPresence,
  QuizHistoryEntry,
  QuizQuestion,
  RoomHotspot,
  RoomId,
  ThemeMode,
  UserProfile,
  XpToastItem,
  ZoneId,
} from './types/classroom';
import { soundFX } from './utils/sound';

type ScreenState = 'cover' | 'classroom';
type OpenModal =
  | ZoneId
  | 'room-hub'
  | 'ecosystem'
  | 'quick'
  | 'settings'
  | 'import'
  | 'teacher-pin'
  | 'teacher-dashboard'
  | null;

const STORAGE_KEYS = {
  materials: 'kbm_materials_v5',
  questions: 'kbm_quiz_questions_v2',
  classroomName: 'kbm_classroom_name_v2',
  teacherPin: 'kbm_teacher_pin_v2',
  studentToken: 'kbm_student_token_v1',
  watchedVideos: 'kbm_watched_videos_v3',
  completedModules: 'kbm_completed_modules_v2',
  claimedBonuses: 'kbm_campus_bonuses_v1',
  quizHistory: 'kbm_quiz_history_v3',
  studentXp: 'kbm_student_xp_v3',
  analogSensitivity: 'kbm_analog_sensitivity_v4',
  muted: 'kbm_muted_v4',
  theme: 'kbm_theme_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed === null || parsed === undefined) return fallback;
    if (Array.isArray(fallback)) {
      return (Array.isArray(parsed) ? parsed : fallback) as T;
    }
    if (typeof fallback === 'string') {
      if (typeof parsed === 'string') return parsed as T;
      if (typeof parsed === 'number' || typeof parsed === 'boolean') {
        return String(parsed) as T;
      }
      return fallback;
    }
    if (typeof fallback === 'number') {
      return (typeof parsed === 'number' && Number.isFinite(parsed) ? parsed : fallback) as T;
    }
    if (typeof fallback === 'boolean') {
      return (typeof parsed === 'boolean' ? parsed : fallback) as T;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = loadFromStorage<string>(STORAGE_KEYS.theme, 'dark');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [screen, setScreen] = useState<ScreenState>('cover');
  const [coverImportOpen, setCoverImportOpen] = useState(false);

  const [profile, setProfile] = useState<UserProfile>({
    name: 'Andi Pratama',
    className: 'XI IPA 1',
    role: 'siswa',
    avatarId: AVATAR_PRESETS[0].id,
  });

  // Database connection state (Firestore + Graceful Fallback)
  const [dbMode, setDbMode] = useState<DatabaseMode>('offline');
  const [dbSource, setDbSource] = useState<DatabaseConfigSource>('none');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [dbEpoch, setDbEpoch] = useState(0);

  const [classroomName, setClassroomName] = useState<string>(() => {
    const saved = loadFromStorage(STORAGE_KEYS.classroomName, DEFAULT_CLASSROOM_NAME);
    return String(saved || DEFAULT_CLASSROOM_NAME);
  });
  const [teacherPin, setTeacherPin] = useState<string>(() => {
    const saved = String(
      loadFromStorage<string>(STORAGE_KEYS.teacherPin, TEACHER_DEFAULT_PIN) ||
        TEACHER_DEFAULT_PIN
    ).trim();
    return saved === '1234' || !saved ? TEACHER_DEFAULT_PIN : saved;
  });
  const [studentToken, setStudentToken] = useState<string>(() => {
    const saved = String(
      loadFromStorage<string>(STORAGE_KEYS.studentToken, DEFAULT_STUDENT_TOKEN) ||
        DEFAULT_STUDENT_TOKEN
    );
    return (saved.trim() || DEFAULT_STUDENT_TOKEN).toUpperCase();
  });

  // Unique per-tab session participant ID for shared Ruang Meta ecosystem
  const [participantId] = useState<string>(() => {
    try {
      const existing = sessionStorage.getItem('kbm_participant_id_v1');
      if (existing) return existing;
      const created = `usr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem('kbm_participant_id_v1', created);
      return created;
    } catch {
      return `usr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    }
  });
  const [rawParticipants, setRawParticipants] = useState<ParticipantPresence[]>([]);
  const [ecosystemMessages, setEcosystemMessages] = useState<EcosystemMessage[]>([]);
  const [presenceTick, setPresenceTick] = useState(() => Date.now());
  const localMotionRef = useRef<{
    x: number;
    y: number;
    facingX: number;
    facingY: number;
    isMoving: boolean;
    roomId: RoomId;
  }>({
    x: 490,
    y: 575,
    facingX: 0,
    facingY: -1,
    isMoving: false,
    roomId: 'kelas',
  });
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const knownPeerIdsRef = useRef<Set<string>>(new Set());

  const [activeZoneId, setActiveZoneId] = useState<ZoneId | null>(null);
  const [activeHotspot, setActiveHotspot] = useState<RoomHotspot | null>(null);
  const [activeLearningRoom, setActiveLearningRoom] = useState<Exclude<
    LearningRoomId,
    'kelas'
  > | null>(null);
  const [teacherRoomTarget, setTeacherRoomTarget] =
    useState<MaterialRoomTarget | null>(null);
  const [openModal, setOpenModal] = useState<OpenModal>(null);
  const [teleportTarget, setTeleportTarget] = useState<{
    x: number;
    y: number;
    seq: number;
  } | null>(null);

  const [muted, setMuted] = useState<boolean>(() => {
    const initial = loadFromStorage(STORAGE_KEYS.muted, false);
    soundFX.muted = initial;
    return initial;
  });
  const [analogSensitivity, setAnalogSensitivity] = useState<number>(() =>
    loadFromStorage(STORAGE_KEYS.analogSensitivity, 1.0)
  );
  const [showTouchControls, setShowTouchControls] = useState(() => {
    if (typeof window === 'undefined') return false;
    return navigator.maxTouchPoints > 0 && window.innerWidth < 1100;
  });

  const [materials, setMaterials] = useState<ClassMaterialItem[]>(() =>
    loadFromStorage<ClassMaterialItem[]>(STORAGE_KEYS.materials, DEFAULT_MATERIALS).filter(
      (m): m is ClassMaterialItem => Boolean(m && typeof m === 'object' && m.id && m.title)
    )
  );
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>(() =>
    loadFromStorage<QuizQuestion[]>(STORAGE_KEYS.questions, DEFAULT_QUIZ_QUESTIONS).filter(
      (q): q is QuizQuestion =>
        Boolean(q && typeof q === 'object' && q.id && q.question && Array.isArray(q.options))
    )
  );

  // Derived Smartboard videos & Papan Materi items
  const videoLessons = useMemo(
    () =>
      materials
        .filter((m) => m && m.contentType === 'video')
        .map(materialToVideoLesson),
    [materials]
  );

  const learningModules = useMemo(
    () =>
      materials
        .filter((m) => m && m.contentType !== 'video')
        .map(materialToLearningModule),
    [materials]
  );

  // Gamification & Progress State
  const [studentXp, setStudentXp] = useState<number>(() =>
    loadFromStorage(STORAGE_KEYS.studentXp, 0)
  );
  const [watchedVideoIds, setWatchedVideoIds] = useState<string[]>(() =>
    loadFromStorage<string[]>(STORAGE_KEYS.watchedVideos, []).filter(
      (id): id is string => typeof id === 'string'
    )
  );
  const [completedModuleIds, setCompletedModuleIds] = useState<string[]>(() =>
    loadFromStorage<string[]>(STORAGE_KEYS.completedModules, []).filter(
      (id): id is string => typeof id === 'string'
    )
  );
  const [claimedBonusIds, setClaimedBonusIds] = useState<string[]>(() =>
    loadFromStorage<string[]>(STORAGE_KEYS.claimedBonuses, []).filter(
      (id): id is string => typeof id === 'string'
    )
  );
  const [quizHistory, setQuizHistory] = useState<QuizHistoryEntry[]>(() =>
    loadFromStorage<QuizHistoryEntry[]>(STORAGE_KEYS.quizHistory, []).filter(
      (h): h is QuizHistoryEntry => Boolean(h && typeof h === 'object' && h.id)
    )
  );
  const [xpToasts, setXpToasts] = useState<XpToastItem[]>([]);

  const [lastGamepadEvent, setLastGamepadEvent] = useState<{
    btn: GamepadButtonEvent;
    seq: number;
  } | null>(null);
  const gamepadSeqRef = useRef(0);
  const touchAxisRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const modalBackInterceptorRef = useRef<(() => boolean) | null>(null);

  const pushToast = useCallback((toast: Omit<XpToastItem, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setXpToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setXpToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Initialize Firebase & Attach Real-Time onSnapshot Listeners
  useEffect(() => {
    let cancelled = false;
    const unsubs: Array<() => void> = [];

    async function connectAndSubscribe() {
      const res = await initFirebaseService();
      if (cancelled) return;

      setDbMode(res.mode);
      setDbSource(res.source);
      setActiveProjectId(res.config?.projectId ?? null);

      if (res.mode !== 'online') {
        return;
      }

      // Seed starter content on brand-new Firestore database
      try {
        await seedStarterDataIfNeeded(
          {
            classroomName: DEFAULT_CLASSROOM_NAME,
            teacherPin: TEACHER_DEFAULT_PIN,
            studentToken: DEFAULT_STUDENT_TOKEN,
            seeded: true,
            updatedAt: Date.now(),
          },
          DEFAULT_MATERIALS,
          DEFAULT_QUIZ_QUESTIONS
        );
      } catch {
        // Fallback to localStorage if seed fails
        if (!cancelled) {
          setDbMode('offline');
        }
        return;
      }

      if (cancelled) return;

      const handleSnapshotError = () => {
        if (!cancelled) {
          setDbMode('offline');
        }
      };

      const uSettings = subscribeSettings((settingsDoc) => {
        if (settingsDoc && !cancelled) {
          const safeClassroomName = String(settingsDoc.classroomName || '').trim();
          if (safeClassroomName) setClassroomName(safeClassroomName);
          const rawToken = String(settingsDoc.studentToken || '')
            .trim()
            .toUpperCase();
          const activeTokenValue = rawToken || DEFAULT_STUDENT_TOKEN;
          setStudentToken(activeTokenValue);

          const rawPin = String(settingsDoc.teacherPin || '').trim();
          const needsPinMigration = rawPin === '1234';
          const needsTokenMigration = !rawToken;
          if (rawPin) {
            setTeacherPin(needsPinMigration ? TEACHER_DEFAULT_PIN : rawPin);
          }
          if (needsPinMigration || needsTokenMigration) {
            void saveSettingsToDb({
              classroomName: safeClassroomName || DEFAULT_CLASSROOM_NAME,
              teacherPin: needsPinMigration
                ? TEACHER_DEFAULT_PIN
                : rawPin || TEACHER_DEFAULT_PIN,
              studentToken: activeTokenValue,
              seeded: true,
              updatedAt: Date.now(),
            });
          }
        }
      }, handleSnapshotError);
      if (uSettings) unsubs.push(uSettings);

      const uMaterials = subscribeMaterials((items) => {
        if (!cancelled && items.length > 0) {
          setMaterials(items);
        } else if (!cancelled && items.length === 0) {
          setMaterials([]);
        }
      }, handleSnapshotError);
      if (uMaterials) unsubs.push(uMaterials);

      const uQuiz = subscribeQuizQuestions((items) => {
        if (!cancelled) {
          setQuizQuestions(items);
        }
      }, handleSnapshotError);
      if (uQuiz) unsubs.push(uQuiz);

      const uScores = subscribeStudentScores((items) => {
        if (!cancelled) {
          setQuizHistory(items);
        }
      }, handleSnapshotError);
      if (uScores) unsubs.push(uScores);
    }

    connectAndSubscribe();

    return () => {
      cancelled = true;
      unsubs.forEach((unsub) => unsub());
    };
  }, [dbEpoch]);

  const handleReconnectDatabase = useCallback(async () => {
    setDbEpoch((e) => e + 1);
  }, []);

  // Sync theme class with document.documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
    } catch {
      // Ignore storage quota errors
    }
  }, [theme]);

  // Persist fallback classroom, settings & progression data to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.materials, JSON.stringify(materials));
      localStorage.setItem(STORAGE_KEYS.questions, JSON.stringify(quizQuestions));
      localStorage.setItem(STORAGE_KEYS.classroomName, JSON.stringify(classroomName));
      localStorage.setItem(STORAGE_KEYS.teacherPin, JSON.stringify(teacherPin));
      localStorage.setItem(STORAGE_KEYS.studentToken, JSON.stringify(studentToken));
      localStorage.setItem(STORAGE_KEYS.studentXp, JSON.stringify(studentXp));
      localStorage.setItem(
        STORAGE_KEYS.analogSensitivity,
        JSON.stringify(analogSensitivity)
      );
      localStorage.setItem(STORAGE_KEYS.muted, JSON.stringify(muted));
      localStorage.setItem(
        STORAGE_KEYS.watchedVideos,
        JSON.stringify(watchedVideoIds)
      );
      localStorage.setItem(
        STORAGE_KEYS.completedModules,
        JSON.stringify(completedModuleIds)
      );
      localStorage.setItem(
        STORAGE_KEYS.claimedBonuses,
        JSON.stringify(claimedBonusIds)
      );
      localStorage.setItem(STORAGE_KEYS.quizHistory, JSON.stringify(quizHistory));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    materials,
    quizQuestions,
    classroomName,
    teacherPin,
    studentToken,
    studentXp,
    analogSensitivity,
    muted,
    watchedVideoIds,
    completedModuleIds,
    claimedBonusIds,
    quizHistory,
  ]);

  const awardXp = useCallback(
    (amount: number, title: string, subtitle?: string) => {
      if (amount <= 0) return;
      setStudentXp((prevXp) => {
        const oldLevel = Math.floor(prevXp / 100) + 1;
        const nextXp = prevXp + amount;
        const newLevel = Math.floor(nextXp / 100) + 1;

        pushToast({
          xpAmount: amount,
          title,
          subtitle,
          variant: 'xp',
        });

        if (newLevel > oldLevel) {
          window.setTimeout(() => {
            soundFX.playLevelUp();
            pushToast({
              title: `Naik ke Level ${newLevel}!`,
              subtitle: `Terus belajar untuk tingkatkan levelmu, ${profile.name}.`,
              variant: 'levelup',
            });
          }, 350);
        }
        return nextXp;
      });
    },
    [profile.name, pushToast]
  );

  // --- Shared Ruang Meta Ecosystem Sync (Firestore Real-Time + BroadcastChannel Fallback) ---
  const activeTokenGroup = useMemo(
    () => (studentToken || DEFAULT_STUDENT_TOKEN).trim().toUpperCase() || DEFAULT_STUDENT_TOKEN,
    [studentToken]
  );

  const buildSelfPresence = useCallback((): ParticipantPresence => {
    const m = localMotionRef.current;
    return {
      id: participantId,
      name: profile.name,
      className: profile.className,
      role: profile.role,
      avatarId: profile.avatarId,
      roomId: m.roomId,
      x: m.x,
      y: m.y,
      facingX: m.facingX,
      facingY: m.facingY,
      isMoving: m.isMoving,
      xp: studentXp,
      tokenGroup: activeTokenGroup,
      lastActiveAt: Date.now(),
    };
  }, [activeTokenGroup, participantId, profile.avatarId, profile.className, profile.name, profile.role, studentXp]);

  const publishPresence = useCallback(
    (override?: Partial<ParticipantPresence>) => {
      if (screen !== 'classroom') return;
      const payload: ParticipantPresence = {
        ...buildSelfPresence(),
        ...override,
        lastActiveAt: Date.now(),
      };
      if (dbMode === 'online') {
        void upsertPresenceToDb(payload);
      } else {
        try {
          const storageKey = `kbm_local_presence_${activeTokenGroup}`;
          const existing = loadFromStorage<Record<string, ParticipantPresence>>(storageKey, {});
          existing[participantId] = payload;
          localStorage.setItem(storageKey, JSON.stringify(existing));
          setRawParticipants(Object.values(existing));
          broadcastRef.current?.postMessage({ type: 'presence', payload });
        } catch {
          // Ignore storage quota errors
        }
      }
    },
    [activeTokenGroup, buildSelfPresence, dbMode, participantId, screen]
  );

  useEffect(() => {
    if (screen !== 'classroom') {
      setRawParticipants([]);
      knownPeerIdsRef.current.clear();
      return;
    }

    const timer = window.setInterval(() => {
      setPresenceTick(Date.now());
    }, 5000);

    if (dbMode === 'online') {
      const unsubPresence = subscribePresence(activeTokenGroup, (list) => {
        const now = Date.now();
        list.forEach((peer) => {
          if (
            peer.id !== participantId &&
            now - peer.lastActiveAt < 45000 &&
            !knownPeerIdsRef.current.has(peer.id)
          ) {
            knownPeerIdsRef.current.add(peer.id);
            pushToast({
              title: `${peer.name} bergabung di Ruang Meta`,
              subtitle: `Kelas ${peer.className} · Ekosistem ${activeTokenGroup}`,
              variant: 'sync',
            });
          }
        });
        setRawParticipants(list);
      });

      const unsubChat = subscribeEcosystemMessages(activeTokenGroup, (msgs) => {
        setEcosystemMessages(msgs);
      });

      publishPresence();
      const heartbeat = window.setInterval(() => {
        publishPresence();
      }, 12000);

      const onUnload = () => {
        void removePresenceFromDb(participantId);
      };
      window.addEventListener('beforeunload', onUnload);

      return () => {
        window.clearInterval(timer);
        window.clearInterval(heartbeat);
        window.removeEventListener('beforeunload', onUnload);
        unsubPresence?.();
        unsubChat?.();
        void removePresenceFromDb(participantId);
      };
    }

    // Offline / cross-tab BroadcastChannel ecosystem fallback
    const channelName = `ruang_meta_ecosystem_${activeTokenGroup}`;
    const presenceStorageKey = `kbm_local_presence_${activeTokenGroup}`;
    const chatStorageKey = `kbm_local_chat_${activeTokenGroup}`;
    const channel =
      typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(channelName) : null;
    broadcastRef.current = channel;

    const loadLocalEcosystem = () => {
      const map = loadFromStorage<Record<string, ParticipantPresence>>(presenceStorageKey, {});
      const now = Date.now();
      const pruned: Record<string, ParticipantPresence> = {};
      Object.values(map).forEach((p) => {
        if (now - p.lastActiveAt < 45000) pruned[p.id] = p;
      });
      setRawParticipants(Object.values(pruned));
      setEcosystemMessages(loadFromStorage<EcosystemMessage[]>(chatStorageKey, []).slice(-50));
    };

    loadLocalEcosystem();
    publishPresence();

    if (channel) {
      channel.onmessage = (ev) => {
        const data = ev.data as
          | { type: 'presence'; payload: ParticipantPresence }
          | { type: 'leave'; id: string }
          | { type: 'chat'; payload: EcosystemMessage };
        if (data?.type === 'presence') {
          if (
            data.payload.id !== participantId &&
            !knownPeerIdsRef.current.has(data.payload.id)
          ) {
            knownPeerIdsRef.current.add(data.payload.id);
            pushToast({
              title: `${data.payload.name} bergabung di Ruang Meta`,
              subtitle: `Kelas ${data.payload.className}`,
              variant: 'sync',
            });
          }
          setRawParticipants((prev) => {
            const next = prev.filter((p) => p.id !== data.payload.id);
            next.push(data.payload);
            return next;
          });
        } else if (data?.type === 'leave') {
          setRawParticipants((prev) => prev.filter((p) => p.id !== data.id));
        } else if (data?.type === 'chat') {
          setEcosystemMessages((prev) => {
            if (prev.some((m) => m.id === data.payload.id)) return prev;
            return [...prev, data.payload].slice(-50);
          });
        }
      };
    }

    const heartbeat = window.setInterval(() => {
      publishPresence();
    }, 10000);

    const onUnload = () => {
      try {
        const map = loadFromStorage<Record<string, ParticipantPresence>>(presenceStorageKey, {});
        delete map[participantId];
        localStorage.setItem(presenceStorageKey, JSON.stringify(map));
        channel?.postMessage({ type: 'leave', id: participantId });
      } catch {
        // ignore
      }
    };
    window.addEventListener('beforeunload', onUnload);

    return () => {
      window.clearInterval(timer);
      window.clearInterval(heartbeat);
      window.removeEventListener('beforeunload', onUnload);
      onUnload();
      channel?.close();
      broadcastRef.current = null;
    };
  }, [activeTokenGroup, dbMode, participantId, publishPresence, pushToast, screen]);

  const activeParticipants = useMemo(() => {
    const map = new Map<string, ParticipantPresence>();
    for (const p of rawParticipants) {
      if (presenceTick - p.lastActiveAt < 45000) {
        map.set(p.id, p);
      }
    }
    if (screen === 'classroom') {
      map.set(participantId, buildSelfPresence());
    }
    return Array.from(map.values());
  }, [buildSelfPresence, participantId, presenceTick, rawParticipants, screen]);

  const remoteParticipants = useMemo(
    () => activeParticipants.filter((p) => p.id !== participantId),
    [activeParticipants, participantId]
  );

  const handleLocalMotion = useCallback(
    (motion: {
      x: number;
      y: number;
      facingX: number;
      facingY: number;
      isMoving: boolean;
      roomId: RoomId;
    }) => {
      localMotionRef.current = motion;
      publishPresence(motion);
    },
    [publishPresence]
  );

  const handleSendEcosystemMessage = useCallback(
    async (text: string) => {
      const msg: EcosystemMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        senderId: participantId,
        senderName: profile.name,
        senderRole: profile.role,
        className: profile.className,
        text: text.trim().slice(0, 350),
        tokenGroup: activeTokenGroup,
        roomId: localMotionRef.current.roomId,
        timestamp: Date.now(),
      };
      if (dbMode === 'online') {
        await sendEcosystemMessageToDb(msg);
      } else {
        const chatStorageKey = `kbm_local_chat_${activeTokenGroup}`;
        setEcosystemMessages((prev) => {
          const next = [...prev, msg].slice(-50);
          try {
            localStorage.setItem(chatStorageKey, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
        broadcastRef.current?.postMessage({ type: 'chat', payload: msg });
      }
    },
    [activeTokenGroup, dbMode, participantId, profile.className, profile.name, profile.role]
  );

  const handleOpenZone = useCallback((zoneId: ZoneId) => {
    soundFX.playInteract();
    setOpenModal(zoneId);
  }, []);

  const handleTriggerHotspot = useCallback(
    (hotspot: RoomHotspot) => {
      if (hotspot.exitToCover) {
        soundFX.playClose();
        void removePresenceFromDb(participantId);
        setOpenModal(null);
        setActiveZoneId(null);
        setActiveHotspot(null);
        setScreen('cover');
        return;
      }
      if (hotspot.targetLearningRoom) {
        soundFX.playInteract();
        setActiveLearningRoom(hotspot.targetLearningRoom);
        setOpenModal('room-hub');
        return;
      }
      if (hotspot.targetZone) {
        soundFX.playInteract();
        setOpenModal(hotspot.targetZone);
        return;
      }
      if (hotspot.bonusXpId) {
        if (claimedBonusIds.includes(hotspot.bonusXpId)) {
          soundFX.playInteract();
          pushToast({
            title: hotspot.bonusTitle || hotspot.title,
            subtitle: 'Lokasi ini sudah dikunjungi sebelumnya.',
            variant: 'sync',
          });
        } else {
          soundFX.playCorrect();
          setClaimedBonusIds((prev) => [...prev, hotspot.bonusXpId!]);
          awardXp(
            hotspot.bonusXpAmount || 15,
            hotspot.bonusTitle || hotspot.title,
            hotspot.bonusSubtitle
          );
        }
      }
    },
    [awardXp, claimedBonusIds, pushToast]
  );

  const handleCloseModal = useCallback(() => {
    if (modalBackInterceptorRef.current && modalBackInterceptorRef.current()) {
      soundFX.playClose();
      return;
    }
    soundFX.playClose();
    setOpenModal(null);
    setTeacherRoomTarget(null);
  }, []);

  const handleOpenTeacherMode = useCallback(() => {
    soundFX.playInteract();
    setTeacherRoomTarget(null);
    if (profile.role === 'guru') {
      setOpenModal('teacher-dashboard');
    } else {
      setOpenModal('teacher-pin');
    }
  }, [profile.role]);

  const handleGamepadButton = useCallback(
    (btn: GamepadButtonEvent) => {
      if (screen === 'cover') {
        if (coverImportOpen) {
          if (btn === 'B') {
            soundFX.playClose();
            setCoverImportOpen(false);
          }
          return;
        }
        gamepadSeqRef.current += 1;
        setLastGamepadEvent({ btn, seq: gamepadSeqRef.current });
        return;
      }

      if (screen !== 'classroom') return;

      if (openModal === null) {
        if (btn === 'A' && activeZoneId) {
          handleOpenZone(activeZoneId);
          return;
        }
        if (btn === 'A' && activeHotspot) {
          handleTriggerHotspot(activeHotspot);
          return;
        }
        if (btn === 'Y') {
          soundFX.playInteract();
          setOpenModal('quick');
          return;
        }
        if (btn === 'START') {
          soundFX.playInteract();
          setOpenModal('settings');
          return;
        }
      } else {
        if (btn === 'B') {
          handleCloseModal();
          return;
        }
        if (btn === 'Y' && openModal === 'quick') {
          handleCloseModal();
          return;
        }
        if (btn === 'START') {
          if (openModal === 'settings') {
            handleCloseModal();
          } else {
            soundFX.playInteract();
            setOpenModal('settings');
          }
          return;
        }
        gamepadSeqRef.current += 1;
        setLastGamepadEvent({ btn, seq: gamepadSeqRef.current });
      }
    },
    [
      activeHotspot,
      activeZoneId,
      coverImportOpen,
      handleCloseModal,
      handleOpenZone,
      handleTriggerHotspot,
      openModal,
      screen,
    ]
  );

  const { connected: gamepadConnected, controllerName, axisRef: gamepadAxisRef } =
    useGamepad(handleGamepadButton);

  // Global Keyboard Shortcuts inside Classroom
  useEffect(() => {
    if (screen !== 'classroom') return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (e.key === 'Escape') {
        if (openModal !== null) {
          e.preventDefault();
          handleCloseModal();
        }
        return;
      }

      if (isInputFocused) return;

      if (openModal === null) {
        if (
          (e.key.toLowerCase() === 'f' || e.key === 'Enter' || e.key === ' ') &&
          (activeZoneId || activeHotspot)
        ) {
          e.preventDefault();
          if (activeZoneId) {
            handleOpenZone(activeZoneId);
          } else if (activeHotspot) {
            handleTriggerHotspot(activeHotspot);
          }
        } else if (e.key.toLowerCase() === 'm' || e.key === 'Tab') {
          e.preventDefault();
          soundFX.playInteract();
          setOpenModal('quick');
        }
      } else if (e.key.toLowerCase() === 'm' && openModal === 'quick') {
        e.preventDefault();
        handleCloseModal();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeHotspot,
    activeZoneId,
    handleCloseModal,
    handleOpenZone,
    handleTriggerHotspot,
    openModal,
    screen,
  ]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      soundFX.muted = next;
      if (!next) soundFX.playInteract();
      return next;
    });
  };

  const handleEnterClassroom = (
    newProfile: UserProfile,
    spawnPos?: { x: number; y: number }
  ) => {
    soundFX.playInteract();
    setProfile(newProfile);
    setActiveZoneId(null);
    setActiveHotspot(null);
    if (spawnPos) {
      localMotionRef.current = {
        x: spawnPos.x,
        y: spawnPos.y,
        facingX: 0,
        facingY: -1,
        isMoving: false,
        roomId: 'kelas',
      };
      setTeleportTarget({ x: spawnPos.x, y: spawnPos.y, seq: Date.now() });
    } else {
      setTeleportTarget(null);
    }
    setScreen('classroom');
    setOpenModal(newProfile.role === 'guru' ? 'teacher-dashboard' : null);
  };

  // --- CRUD Handlers (Firestore Online + Local Fallback) ---

  const handleUpsertMaterial = async (item: ClassMaterialItem) => {
    if (dbMode === 'online') {
      await upsertMaterialToDb(item);
      pushToast({
        title: 'Tersimpan ke Database Online!',
        subtitle: item.title,
        variant: 'sync',
      });
    } else {
      setMaterials((prev) => {
        const exists = prev.some((m) => m.id === item.id);
        return exists
          ? prev.map((m) => (m.id === item.id ? item : m))
          : [...prev, item];
      });
    }
  };

  const handleDeleteMaterial = async (id: string) => {
    if (dbMode === 'online') {
      await deleteMaterialFromDb(id);
      pushToast({
        title: 'Dihapus dari Database Online!',
        variant: 'sync',
      });
    } else {
      setMaterials((prev) => prev.filter((m) => m.id !== id));
    }
  };

  const handleUpsertQuestion = async (q: QuizQuestion) => {
    if (dbMode === 'online') {
      await upsertQuizQuestionToDb(q);
      pushToast({
        title: 'Tersimpan ke Database Online!',
        subtitle: q.subject,
        variant: 'sync',
      });
    } else {
      setQuizQuestions((prev) => {
        const exists = prev.some((item) => item.id === q.id);
        return exists
          ? prev.map((item) => (item.id === q.id ? q : item))
          : [...prev, q];
      });
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (dbMode === 'online') {
      await deleteQuizQuestionFromDb(id);
      pushToast({
        title: 'Dihapus dari Database Online!',
        variant: 'sync',
      });
    } else {
      setQuizQuestions((prev) => prev.filter((q) => q.id !== id));
    }
  };

  const handleDeleteScore = async (id: string) => {
    if (dbMode === 'online') {
      await deleteStudentScoreFromDb(id);
    } else {
      setQuizHistory((prev) => prev.filter((h) => h.id !== id));
    }
  };

  const handleUpdateSettings = async (
    newName: string,
    newPin: string,
    newToken: string
  ) => {
    const cleanToken = newToken.trim().toUpperCase();
    setClassroomName(newName);
    setTeacherPin(newPin);
    setStudentToken(cleanToken);
    if (dbMode === 'online') {
      await saveSettingsToDb({
        classroomName: newName,
        teacherPin: newPin,
        studentToken: cleanToken,
        seeded: true,
        updatedAt: Date.now(),
      });
      pushToast({
        title: 'Tersimpan ke Database Online!',
        subtitle: cleanToken ? `${newName} · Token: ${cleanToken}` : newName,
        variant: 'sync',
      });
    }
  };

  const handleImportPackage = async (pkg: ClassPackagePayload) => {
    soundFX.playCorrect();
    const convertedMaterials = packageToMaterials(
      pkg.videoLessons,
      pkg.learningModules
    );
    setClassroomName(pkg.classroomName);
    setMaterials(convertedMaterials);
    setQuizQuestions(pkg.quizQuestions);

    if (dbMode === 'online') {
      try {
        await replaceAllClassDataInDb(
          {
            classroomName: pkg.classroomName,
            teacherPin,
            studentToken,
            seeded: true,
            updatedAt: Date.now(),
          },
          convertedMaterials,
          pkg.quizQuestions
        );
      } catch {
        // Ignore if student lacks write rule; local state still updated
      }
    }

    pushToast({
      title: 'Paket Kelas Berhasil Dimuat',
      subtitle: `${pkg.videoLessons.length} Video · ${pkg.learningModules.length} Materi · ${pkg.quizQuestions.length} Soal`,
      variant: 'xp',
    });
  };

  const handleTeleportToZone = (zoneId: ZoneId, openAfter: boolean) => {
    const zone = CLASSROOM_ZONES.find((z) => z.id === zoneId);
    if (!zone) return;
    soundFX.playTeleport();
    setTeleportTarget({
      x: zone.teleportPos.x,
      y: zone.teleportPos.y,
      seq: Date.now(),
    });
    setActiveZoneId(zoneId);
    setOpenModal(openAfter ? zoneId : null);
  };

  const handleTeleportToRoom = (roomId: RoomId) => {
    const room = SCHOOL_ROOMS.find((r) => r.id === roomId);
    if (!room) return;
    soundFX.playTeleport();
    setTeleportTarget({
      x: room.spawnPos.x,
      y: room.spawnPos.y,
      seq: Date.now(),
    });
    setOpenModal(null);
  };

  const handleTeleportToTeacherDesk = () => {
    soundFX.playTeleport();
    setTeleportTarget({ x: 207, y: 222, seq: Date.now() });
    setOpenModal(null);
  };

  const handleMarkVideoWatched = useCallback(
    (videoId: string, title: string) => {
      if (watchedVideoIds.includes(videoId)) return;
      soundFX.playCorrect();
      setWatchedVideoIds((prev) => [...prev, videoId]);
      awardXp(30, 'Video Selesai Ditonton', title);
    },
    [awardXp, watchedVideoIds]
  );

  const handleMarkModuleRead = useCallback(
    (moduleId: string, title: string) => {
      if (completedModuleIds.includes(moduleId)) return;
      soundFX.playCorrect();
      setCompletedModuleIds((prev) => [...prev, moduleId]);
      awardXp(25, 'Materi Selesai Dibaca', title);
    },
    [awardXp, completedModuleIds]
  );

  const handleCompleteQuiz = useCallback(
    async (entry: QuizHistoryEntry) => {
      if (dbMode === 'online') {
        try {
          await saveStudentScoreToDb(entry);
          pushToast({
            title: 'Tersimpan ke Database Online!',
            subtitle: `Nilai ${entry.studentName} (${entry.score}) tercatat.`,
            variant: 'sync',
          });
        } catch {
          setQuizHistory((prev) => [entry, ...prev]);
        }
      } else {
        setQuizHistory((prev) => [entry, ...prev]);
      }

      if (entry.earnedXp > 0) {
        awardXp(
          entry.earnedXp,
          'Kuis Selesai Dikerjakan',
          `Skor ${entry.score} · ${entry.correctCount}/${entry.totalQuestions} Benar`
        );
      } else {
        pushToast({
          title: 'Kuis Selesai Dikerjakan',
          subtitle: `Skor ${entry.score} · Ayo pelajari pembahasan soalnya!`,
          variant: 'xp',
        });
      }
    },
    [awardXp, dbMode, pushToast]
  );

  const handleResetDefaults = async () => {
    setMaterials(DEFAULT_MATERIALS);
    setQuizQuestions(DEFAULT_QUIZ_QUESTIONS);
    setClassroomName(DEFAULT_CLASSROOM_NAME);
    setTeacherPin(TEACHER_DEFAULT_PIN);
    setStudentToken(DEFAULT_STUDENT_TOKEN);
    setWatchedVideoIds([]);
    setCompletedModuleIds([]);
    setClaimedBonusIds([]);
    setStudentXp(0);
    setAnalogSensitivity(1.0);

    if (dbMode === 'online') {
      await replaceAllClassDataInDb(
        {
          classroomName: DEFAULT_CLASSROOM_NAME,
          teacherPin: TEACHER_DEFAULT_PIN,
          studentToken: DEFAULT_STUDENT_TOKEN,
          seeded: true,
          updatedAt: Date.now(),
        },
        DEFAULT_MATERIALS,
        DEFAULT_QUIZ_QUESTIONS
      );
      pushToast({
        title: 'Tersimpan ke Database Online!',
        subtitle: 'Konten dikembalikan ke data awal.',
        variant: 'sync',
      });
    } else {
      setQuizHistory([]);
    }
  };

  if (screen === 'cover') {
    return (
      <>
        <CoverScreen
          theme={theme}
          onToggleTheme={handleToggleTheme}
          initialProfile={profile}
          classroomName={classroomName}
          teacherPin={teacherPin}
          studentToken={studentToken}
          dbMode={dbMode}
          gamepadConnected={gamepadConnected}
          controllerName={controllerName}
          lastGamepadEvent={lastGamepadEvent}
          importModalOpen={coverImportOpen}
          onEnterClassroom={handleEnterClassroom}
          onOpenImportPackage={() => setCoverImportOpen(true)}
        />
        {coverImportOpen && (
          <ImportPackageModal
            onImportPackage={handleImportPackage}
            onClose={() => setCoverImportOpen(false)}
          />
        )}
      </>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-100 text-slate-900 dark:bg-slate-900 dark:text-slate-100 transition-colors duration-200">
      <ClassroomHUD
        profile={profile}
        classroomName={classroomName}
        theme={theme}
        dbMode={dbMode}
        gamepadConnected={gamepadConnected}
        controllerName={controllerName}
        activeZoneId={activeZoneId}
        canInteract={Boolean(activeZoneId || activeHotspot)}
        studentXp={studentXp}
        watchedVideosCount={watchedVideoIds.length}
        totalVideosCount={videoLessons.length}
        completedModulesCount={completedModuleIds.length}
        totalModulesCount={learningModules.length}
        completedQuizzesCount={quizHistory.length}
        onlineParticipantsCount={activeParticipants.length}
        muted={muted}
        showTouchControls={showTouchControls}
        touchAxisRef={touchAxisRef}
        onToggleTheme={handleToggleTheme}
        onToggleMute={handleToggleMute}
        onToggleTouchControls={() => setShowTouchControls((v) => !v)}
        onOpenQuickMenu={() => {
          soundFX.playInteract();
          setOpenModal((prev) => (prev === 'quick' ? null : 'quick'));
        }}
        onOpenEcosystem={() => {
          soundFX.playInteract();
          setOpenModal((prev) => (prev === 'ecosystem' ? null : 'ecosystem'));
        }}
        onOpenTeacherMode={handleOpenTeacherMode}
        onOpenSettings={() => {
          soundFX.playInteract();
          setOpenModal('settings');
        }}
        onExitToCover={() => {
          soundFX.playClose();
          void removePresenceFromDb(participantId);
          setOpenModal(null);
          setActiveZoneId(null);
          setActiveHotspot(null);
          setScreen('cover');
        }}
        onInteractActiveZone={() => {
          if (openModal !== null) return;
          if (activeZoneId) {
            handleOpenZone(activeZoneId);
          } else if (activeHotspot) {
            handleTriggerHotspot(activeHotspot);
          }
        }}
        onBackAction={() => {
          if (openModal !== null) handleCloseModal();
        }}
      />

      <XpToast toasts={xpToasts} />

      <main className="flex-1 min-h-0 flex items-center justify-center overflow-hidden">
        <ClassroomCanvas
          profile={profile}
          classroomName={classroomName}
          theme={theme}
          modalOpen={openModal !== null}
          analogSensitivity={analogSensitivity}
          gamepadAxisRef={gamepadAxisRef}
          touchAxisRef={touchAxisRef}
          teleportTarget={teleportTarget}
          activeZoneId={activeZoneId}
          activeHotspotId={activeHotspot?.id ?? null}
          remoteParticipants={remoteParticipants}
          onLocalMotion={handleLocalMotion}
          onActiveZoneChange={setActiveZoneId}
          onActiveHotspotChange={setActiveHotspot}
          onOpenZone={handleOpenZone}
          onTriggerHotspot={handleTriggerHotspot}
        />
      </main>

      {openModal === 'smartboard' && (
        <SmartboardModal
          role={profile.role}
          lessons={videoLessons}
          watchedVideoIds={watchedVideoIds}
          onMarkVideoWatched={handleMarkVideoWatched}
          onOpenTeacherDashboard={() => setOpenModal('teacher-dashboard')}
          lastGamepadEvent={lastGamepadEvent}
          onClose={handleCloseModal}
        />
      )}

      {openModal === 'materi' && (
        <MaterialBoardModal
          role={profile.role}
          modules={learningModules}
          completedModuleIds={completedModuleIds}
          onMarkModuleRead={handleMarkModuleRead}
          onOpenTeacherDashboard={() => setOpenModal('teacher-dashboard')}
          lastGamepadEvent={lastGamepadEvent}
          backInterceptorRef={modalBackInterceptorRef}
          onClose={handleCloseModal}
        />
      )}

      {openModal === 'kuis' && (
        <QuizKioskModal
          profile={profile}
          questions={quizQuestions}
          quizHistory={quizHistory}
          onCompleteQuiz={handleCompleteQuiz}
          onOpenTeacherDashboard={() => setOpenModal('teacher-dashboard')}
          lastGamepadEvent={lastGamepadEvent}
          onClose={handleCloseModal}
        />
      )}

      {openModal === 'room-hub' && activeLearningRoom && (
        <RoomHubModal
          roomId={activeLearningRoom}
          role={profile.role}
          materials={materials}
          watchedVideoIds={watchedVideoIds}
          completedModuleIds={completedModuleIds}
          onMarkVideoWatched={handleMarkVideoWatched}
          onMarkModuleRead={handleMarkModuleRead}
          onOpenTeacherDashboardForRoom={(targetRoom) => {
            setTeacherRoomTarget(targetRoom);
            setOpenModal('teacher-dashboard');
          }}
          onOpenQuizZone={() => {
            soundFX.playInteract();
            setOpenModal('kuis');
          }}
          lastGamepadEvent={lastGamepadEvent}
          backInterceptorRef={modalBackInterceptorRef}
          onClose={handleCloseModal}
        />
      )}

      {openModal === 'ecosystem' && (
        <EcosystemModal
          selfId={participantId}
          tokenGroup={activeTokenGroup}
          dbMode={dbMode}
          participants={activeParticipants}
          messages={ecosystemMessages}
          lastGamepadEvent={lastGamepadEvent}
          onSendMessage={handleSendEcosystemMessage}
          onTeleportToParticipant={(peer) => {
            soundFX.playTeleport();
            setTeleportTarget({
              x: Math.min(WORLD_WIDTH - 80, Math.max(80, peer.x + 28)),
              y: Math.min(1720, Math.max(80, peer.y + 12)),
              seq: Date.now(),
            });
            setOpenModal(null);
          }}
          onTeleportToRoom={handleTeleportToRoom}
          onClose={handleCloseModal}
        />
      )}

      {openModal === 'quick' && (
        <QuickMenuModal
          profile={profile}
          theme={theme}
          showTouchControls={showTouchControls}
          lastGamepadEvent={lastGamepadEvent}
          onClose={handleCloseModal}
          onTeleportToZone={handleTeleportToZone}
          onTeleportToRoom={handleTeleportToRoom}
          onTeleportToTeacherDesk={handleTeleportToTeacherDesk}
          onToggleTheme={handleToggleTheme}
          onToggleTouchControls={() => setShowTouchControls((v) => !v)}
          onOpenImportPackage={() => setOpenModal('import')}
          onOpenSettingsModal={() => setOpenModal('settings')}
          onReturnToCover={() => {
            soundFX.playClose();
            setOpenModal(null);
            setScreen('cover');
          }}
        />
      )}

      {openModal === 'import' && (
        <ImportPackageModal
          onImportPackage={handleImportPackage}
          onClose={handleCloseModal}
        />
      )}

      {openModal === 'settings' && (
        <SettingsModal
          theme={theme}
          muted={muted}
          showTouchControls={showTouchControls}
          analogSensitivity={analogSensitivity}
          gamepadConnected={gamepadConnected}
          controllerName={controllerName}
          lastGamepadEvent={lastGamepadEvent}
          onToggleTheme={handleToggleTheme}
          onToggleMute={handleToggleMute}
          onToggleTouchControls={() => setShowTouchControls((v) => !v)}
          onChangeSensitivity={setAnalogSensitivity}
          onResetLocalData={() => {
            void handleResetDefaults();
          }}
          onClose={handleCloseModal}
        />
      )}

      {openModal === 'teacher-pin' && (
        <TeacherPinModal
          expectedPin={teacherPin}
          onSuccess={() => {
            soundFX.playInteract();
            setProfile((prev) => ({ ...prev, role: 'guru' }));
            setOpenModal('teacher-dashboard');
          }}
          onClose={handleCloseModal}
        />
      )}

      {openModal === 'teacher-dashboard' && (
        <TeacherDashboardModal
          classroomName={classroomName}
          teacherPin={teacherPin}
          studentToken={studentToken}
          dbMode={dbMode}
          dbSource={dbSource}
          activeProjectId={activeProjectId}
          materials={materials}
          lessons={videoLessons}
          modules={learningModules}
          questions={quizQuestions}
          quizHistory={quizHistory}
          initialRoomTarget={teacherRoomTarget}
          lastGamepadEvent={lastGamepadEvent}
          onUpsertMaterial={handleUpsertMaterial}
          onDeleteMaterial={handleDeleteMaterial}
          onUpsertQuestion={handleUpsertQuestion}
          onDeleteQuestion={handleDeleteQuestion}
          onDeleteScore={handleDeleteScore}
          onUpdateSettings={handleUpdateSettings}
          onResetDefaults={handleResetDefaults}
          onReconnectDatabase={handleReconnectDatabase}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
}
