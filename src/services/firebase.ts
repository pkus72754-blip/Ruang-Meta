import { FirebaseApp, getApps, initializeApp, deleteApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import {
  Firestore,
  Unsubscribe,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import appletConfigRaw from '../../firebase-applet-config.json';
import {
  ClassMaterialItem,
  ClassSettingsDoc,
  DatabaseConfigSource,
  DatabaseMode,
  EcosystemMessage,
  FirebaseClientConfig,
  ParticipantPresence,
  QuizHistoryEntry,
  QuizQuestion,
  RoomId,
} from '../types/classroom';

export const CUSTOM_FIREBASE_CONFIG_KEY = 'kbm_firebase_custom_config_v5';
export const FORCE_OFFLINE_KEY = 'kbm_firebase_force_offline_v5';

export const COLLECTIONS = {
  settings: 'kelas_settings',
  settingsDocId: 'utama',
  materi: 'kelas_materi',
  kuis: 'kelas_kuis',
  nilai: 'nilai_siswa',
  presence: 'ruang_presence',
  pesan: 'ruang_pesan',
} as const;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

let activeApp: FirebaseApp | null = null;
let activeDb: Firestore | null = null;
let activeAuth: Auth | null = null;
let activeConfig: FirebaseClientConfig | null = null;
let activeSource: DatabaseConfigSource = 'none';

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = activeAuth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function getEnvFirebaseConfig(): FirebaseClientConfig | null {
  const apiKey = (import.meta.env.VITE_FIREBASE_API_KEY || '').trim();
  const projectId = (import.meta.env.VITE_FIREBASE_PROJECT_ID || '').trim();
  if (!apiKey || !projectId) return null;

  return {
    apiKey,
    authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '').trim() || undefined,
    projectId,
    storageBucket:
      (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '').trim() || undefined,
    messagingSenderId:
      (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim() || undefined,
    appId: (import.meta.env.VITE_FIREBASE_APP_ID || '').trim() || undefined,
    firestoreDatabaseId:
      (import.meta.env.VITE_FIREBASE_DATABASE_ID || '').trim() || undefined,
  };
}

function getAppletFirebaseConfig(): FirebaseClientConfig | null {
  const cfg = appletConfigRaw as Partial<FirebaseClientConfig>;
  if (
    !cfg ||
    !cfg.apiKey ||
    !cfg.projectId ||
    cfg.projectId === 'remixed-project-id'
  ) {
    return null;
  }
  return {
    apiKey: cfg.apiKey,
    authDomain: cfg.authDomain,
    projectId: cfg.projectId,
    storageBucket: cfg.storageBucket,
    messagingSenderId: cfg.messagingSenderId,
    appId: cfg.appId,
    firestoreDatabaseId: cfg.firestoreDatabaseId || undefined,
  };
}

export function getStoredCustomFirebaseConfig(): FirebaseClientConfig | null {
  try {
    const raw = localStorage.getItem(CUSTOM_FIREBASE_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FirebaseClientConfig>;
    if (parsed.apiKey && parsed.projectId) {
      return parsed as FirebaseClientConfig;
    }
    return null;
  } catch {
    return null;
  }
}

export function isForceOfflineEnabled(): boolean {
  try {
    return localStorage.getItem(FORCE_OFFLINE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function resolveFirebaseConfig(): {
  config: FirebaseClientConfig | null;
  source: DatabaseConfigSource;
} {
  if (isForceOfflineEnabled()) {
    return { config: null, source: 'none' };
  }

  const customCfg = getStoredCustomFirebaseConfig();
  if (customCfg) {
    return { config: customCfg, source: 'custom-json' };
  }

  const envCfg = getEnvFirebaseConfig();
  if (envCfg) {
    return { config: envCfg, source: 'vite-env' };
  }

  const appletCfg = getAppletFirebaseConfig();
  if (appletCfg) {
    return { config: appletCfg, source: 'applet-config' };
  }

  return { config: null, source: 'none' };
}

export function hasBuiltInFirebaseConfig(): boolean {
  return Boolean(getEnvFirebaseConfig() || getAppletFirebaseConfig());
}

/**
 * Parses either strict JSON or a JS object snippet copied from Firebase Console.
 */
export function parseFirebaseConfigInput(rawText: string): FirebaseClientConfig | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // Try direct JSON first
  try {
    const direct = JSON.parse(trimmed) as Partial<FirebaseClientConfig>;
    if (direct.apiKey && direct.projectId) {
      return direct as FirebaseClientConfig;
    }
  } catch {
    // Fall through to snippet extractor
  }

  // Extract object literal body `{ ... }` and normalize unquoted keys
  const braceMatch = trimmed.match(/\{[\s\S]*\}/);
  if (!braceMatch) return null;

  try {
    const normalizedJson = braceMatch[0]
      .replace(/\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(['"])?([a-zA-Z0-9_]+)(['"])?\s*:/g, '"$2":')
      .replace(/'/g, '"')
      .replace(/,\s*([}\]])/g, '$1');

    const parsed = JSON.parse(normalizedJson) as Partial<FirebaseClientConfig>;
    if (!parsed.apiKey || !parsed.projectId) return null;
    return parsed as FirebaseClientConfig;
  } catch {
    return null;
  }
}

export async function initFirebaseService(): Promise<{
  mode: DatabaseMode;
  source: DatabaseConfigSource;
  config: FirebaseClientConfig | null;
  errorMessage?: string;
}> {
  const { config, source } = resolveFirebaseConfig();

  if (!config) {
    activeDb = null;
    activeAuth = null;
    activeConfig = null;
    activeSource = 'none';
    return { mode: 'offline', source: 'none', config: null };
  }

  try {
    // Clean up old apps if switching config dynamically
    const existingApps = getApps();
    for (const appInstance of existingApps) {
      await deleteApp(appInstance).catch(() => {});
    }

    const appName = `kbm-${config.projectId}-${Date.now()}`;
    activeApp = initializeApp(config, appName);
    activeDb = config.firestoreDatabaseId
      ? getFirestore(activeApp, config.firestoreDatabaseId)
      : getFirestore(activeApp);
    activeAuth = getAuth(activeApp);
    activeConfig = config;
    activeSource = source;

    // Validate live connectivity using getDocFromServer
    const ok = await testConnection(activeDb);
    if (!ok) {
      activeDb = null;
      return {
        mode: 'offline',
        source,
        config,
        errorMessage: 'Klien Firestore sedang offline atau konfigurasi tidak terjangkau.',
      };
    }

    return { mode: 'online', source, config };
  } catch (err) {
    activeDb = null;
    return {
      mode: 'offline',
      source,
      config,
      errorMessage: err instanceof Error ? err.message : 'Gagal menginisialisasi Firebase.',
    };
  }
}

export async function testConnection(dbInstance: Firestore | null = activeDb): Promise<boolean> {
  if (!dbInstance) return false;
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('the client is offline') ||
        error.message.includes('Failed to get document because the client is offline'))
    ) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Other errors (like permission check or non-existent doc) still mean server responded
    if (error instanceof Error && error.message.includes('unavailable')) {
      return false;
    }
    return true;
  }
}

export function getFirebaseRuntimeInfo() {
  return {
    db: activeDb,
    auth: activeAuth,
    config: activeConfig,
    source: activeSource,
    isOnline: Boolean(activeDb),
  };
}

export function saveCustomFirebaseConfig(cfg: FirebaseClientConfig): void {
  try {
    localStorage.setItem(FORCE_OFFLINE_KEY, 'false');
    localStorage.setItem(CUSTOM_FIREBASE_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage restrictions
  }
}

export function clearCustomFirebaseConfig(): void {
  try {
    localStorage.removeItem(CUSTOM_FIREBASE_CONFIG_KEY);
    localStorage.setItem(FORCE_OFFLINE_KEY, 'false');
  } catch {
    // Ignore storage restrictions
  }
}

export function setForceOfflineMode(forceOffline: boolean): void {
  try {
    localStorage.setItem(FORCE_OFFLINE_KEY, forceOffline ? 'true' : 'false');
  } catch {
    // Ignore storage restrictions
  }
}

// --- Sanitization helpers matching firestore.rules & firebase-blueprint.json ---

function sanitizeId(rawId: string, prefix: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `${prefix}-${Date.now()}`;
}

function sanitizeSettingsPayload(data: ClassSettingsDoc): ClassSettingsDoc {
  return {
    classroomName: (data.classroomName || 'Kelas XI IPA · SMA Pak GuruAI').trim().slice(0, 80),
    teacherPin: (data.teacherPin || 'bajuri39').trim().slice(0, 20),
    studentToken: (data.studentToken || '').trim().toUpperCase().slice(0, 24),
    seeded: Boolean(data.seeded ?? true),
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
  };
}

const VALID_MATERIAL_ROOMS = new Set([
  'kelas',
  'lab-komputer',
  'perpustakaan',
  'lab-biologi',
  'lab-kimia',
  'kelas-multimedia',
  'semua',
]);

function sanitizeMaterialPayload(item: ClassMaterialItem): Record<string, unknown> {
  const now = Date.now();
  const payload: Record<string, unknown> = {
    id: sanitizeId(item.id, 'mat'),
    contentType: item.contentType,
    title: (item.title || 'Materi Tanpa Judul').trim().slice(0, 160),
    subject: (item.subject || 'Umum').trim().slice(0, 80),
    summary: (item.summary || '').trim().slice(0, 600),
    createdAt: typeof item.createdAt === 'number' ? item.createdAt : now,
    updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : now,
  };

  if (item.roomId && VALID_MATERIAL_ROOMS.has(item.roomId)) {
    payload.roomId = item.roomId;
  }
  if (item.content && item.content.trim()) {
    payload.content = item.content.trim().slice(0, 20000);
  }
  if (item.youtubeUrl && item.youtubeUrl.trim()) {
    payload.youtubeUrl = item.youtubeUrl.trim().slice(0, 500);
  }
  if (item.pdfUrl && item.pdfUrl.trim()) {
    payload.pdfUrl = item.pdfUrl.trim().slice(0, 1000);
  }
  if (item.externalUrl && item.externalUrl.trim()) {
    payload.externalUrl = item.externalUrl.trim().slice(0, 1000);
  }
  if (item.instructor && item.instructor.trim()) {
    payload.instructor = item.instructor.trim().slice(0, 80);
  }
  if (typeof item.durationSec === 'number') {
    payload.durationSec = Math.max(0, Math.min(36000, item.durationSec));
  }
  if (typeof item.readMinutes === 'number') {
    payload.readMinutes = Math.max(0, Math.min(600, item.readMinutes));
  }

  return payload;
}

function sanitizeQuizPayload(q: QuizQuestion): Record<string, unknown> {
  const now = Date.now();
  const opts = [0, 1, 2, 3].map((i) =>
    (q.options?.[i] || `Pilihan ${String.fromCharCode(65 + i)}`).trim().slice(0, 300)
  );
  const payload: Record<string, unknown> = {
    id: sanitizeId(q.id, 'q'),
    subject: (q.subject || 'Umum').trim().slice(0, 80),
    question: (q.question || 'Pertanyaan kuis').trim().slice(0, 1000),
    options: opts,
    correctIndex: Math.max(0, Math.min(3, Number(q.correctIndex) || 0)),
    explanation: (q.explanation || 'Pembahasan oleh Pak GuruAI.').trim().slice(0, 1200),
    points: Math.max(5, Math.min(100, Number(q.points) || 20)),
    createdAt: typeof q.createdAt === 'number' ? q.createdAt : now,
    updatedAt: typeof q.updatedAt === 'number' ? q.updatedAt : now,
  };

  if (q.imageUrl && q.imageUrl.trim()) {
    payload.imageUrl = q.imageUrl.trim().slice(0, 1000);
  }

  return payload;
}

function sanitizeScorePayload(entry: QuizHistoryEntry): Record<string, unknown> {
  const ts = typeof entry.timestamp === 'number' ? entry.timestamp : Date.now();
  return {
    id: sanitizeId(entry.id, 'hist'),
    studentName: (entry.studentName || 'Siswa').trim().slice(0, 60),
    className: (entry.className || 'Umum').trim().slice(0, 40),
    score: Math.max(0, Math.min(100, Number(entry.score) || 0)),
    correctCount: Math.max(0, Math.min(500, Number(entry.correctCount) || 0)),
    wrongCount: Math.max(0, Math.min(500, Number(entry.wrongCount) || 0)),
    totalQuestions: Math.max(1, Math.min(500, Number(entry.totalQuestions) || 1)),
    earnedXp: Math.max(0, Math.min(50000, Number(entry.earnedXp) || 0)),
    completedAtIso: (entry.completedAtIso || new Date(ts).toISOString()).slice(0, 60),
    completedAtLabel: (entry.completedAtLabel || '').slice(0, 60) || new Date(ts).toLocaleString('id-ID'),
    timestamp: ts,
  };
}

const VALID_WORLD_ROOMS = new Set<RoomId>([
  'kelas',
  'lorong',
  'lab-komputer',
  'perpustakaan',
  'lab-biologi',
  'lab-kimia',
  'kelas-multimedia',
  'kantin',
  'lapangan',
]);

function sanitizePresencePayload(p: ParticipantPresence): ParticipantPresence {
  const room: RoomId = VALID_WORLD_ROOMS.has(p.roomId) ? p.roomId : 'kelas';
  return {
    id: sanitizeId(p.id, 'usr'),
    name: (p.name || 'Siswa').trim().slice(0, 60),
    className: (p.className || 'XI IPA').trim().slice(0, 40),
    role: p.role === 'guru' ? 'guru' : 'siswa',
    avatarId: (p.avatarId || 'sky-scholar').trim().slice(0, 40),
    roomId: room,
    x: Math.max(0, Math.min(3680, Number(p.x) || 490)),
    y: Math.max(0, Math.min(1800, Number(p.y) || 575)),
    facingX: Math.max(-1, Math.min(1, Number(p.facingX) || 0)),
    facingY: Math.max(-1, Math.min(1, Number(p.facingY) || 1)),
    isMoving: Boolean(p.isMoving),
    xp: Math.max(0, Math.min(1000000, Math.round(Number(p.xp) || 0))),
    tokenGroup: (p.tokenGroup || 'DEFAULT').trim().toUpperCase().slice(0, 24) || 'DEFAULT',
    lastActiveAt: typeof p.lastActiveAt === 'number' ? p.lastActiveAt : Date.now(),
  };
}

function sanitizePesanPayload(msg: EcosystemMessage): EcosystemMessage {
  const room: RoomId = VALID_WORLD_ROOMS.has(msg.roomId) ? msg.roomId : 'kelas';
  return {
    id: sanitizeId(msg.id, 'msg'),
    senderId: sanitizeId(msg.senderId, 'usr'),
    senderName: (msg.senderName || 'Siswa').trim().slice(0, 60),
    senderRole: msg.senderRole === 'guru' ? 'guru' : 'siswa',
    className: (msg.className || 'XI IPA').trim().slice(0, 40),
    text: (msg.text || '...').trim().slice(0, 400),
    tokenGroup: (msg.tokenGroup || 'DEFAULT').trim().toUpperCase().slice(0, 24) || 'DEFAULT',
    roomId: room,
    timestamp: typeof msg.timestamp === 'number' ? msg.timestamp : Date.now(),
  };
}

// --- Real-time Subscriptions (onSnapshot) ---

export function subscribeSettings(
  onData: (settings: ClassSettingsDoc | null) => void,
  onError: (err: unknown) => void
): Unsubscribe | null {
  if (!activeDb) return null;
  const path = `${COLLECTIONS.settings}/${COLLECTIONS.settingsDocId}`;
  return onSnapshot(
    doc(activeDb, COLLECTIONS.settings, COLLECTIONS.settingsDocId),
    (snapshot) => {
      if (snapshot.exists()) {
        onData(snapshot.data() as ClassSettingsDoc);
      } else {
        onData(null);
      }
    },
    (error) => {
      console.warn('Firestore subscribeSettings error:', path, error);
      onError(error);
    }
  );
}

export function subscribeMaterials(
  onData: (items: ClassMaterialItem[]) => void,
  onError: (err: unknown) => void
): Unsubscribe | null {
  if (!activeDb) return null;
  const q = query(
    collection(activeDb, COLLECTIONS.materi),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => d.data() as ClassMaterialItem)
        .filter((m) => Boolean(m && typeof m === 'object' && m.id && m.title));
      onData(items);
    },
    (error) => {
      console.warn('Firestore subscribeMaterials error:', error);
      onError(error);
    }
  );
}

export function subscribeQuizQuestions(
  onData: (items: QuizQuestion[]) => void,
  onError: (err: unknown) => void
): Unsubscribe | null {
  if (!activeDb) return null;
  const q = query(
    collection(activeDb, COLLECTIONS.kuis),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => d.data() as QuizQuestion)
        .filter((item) => Boolean(item && typeof item === 'object' && item.id && item.question));
      onData(items);
    },
    (error) => {
      console.warn('Firestore subscribeQuizQuestions error:', error);
      onError(error);
    }
  );
}

export function subscribeStudentScores(
  onData: (items: QuizHistoryEntry[]) => void,
  onError: (err: unknown) => void
): Unsubscribe | null {
  if (!activeDb) return null;
  const q = query(
    collection(activeDb, COLLECTIONS.nilai),
    orderBy('timestamp', 'desc')
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => d.data() as QuizHistoryEntry)
        .filter((item) => Boolean(item && typeof item === 'object' && item.id));
      onData(items);
    },
    (error) => {
      console.warn('Firestore subscribeStudentScores error:', error);
      onError(error);
    }
  );
}

// --- CRUD Operations ---

export async function saveSettingsToDb(settings: ClassSettingsDoc): Promise<void> {
  if (!activeDb) return;
  const path = `${COLLECTIONS.settings}/${COLLECTIONS.settingsDocId}`;
  try {
    await setDoc(
      doc(activeDb, COLLECTIONS.settings, COLLECTIONS.settingsDocId),
      sanitizeSettingsPayload(settings)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertMaterialToDb(item: ClassMaterialItem): Promise<void> {
  if (!activeDb) return;
  const payload = sanitizeMaterialPayload(item);
  const id = payload.id as string;
  const path = `${COLLECTIONS.materi}/${id}`;
  try {
    await setDoc(doc(activeDb, COLLECTIONS.materi, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMaterialFromDb(id: string): Promise<void> {
  if (!activeDb) return;
  const path = `${COLLECTIONS.materi}/${id}`;
  try {
    await deleteDoc(doc(activeDb, COLLECTIONS.materi, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertQuizQuestionToDb(q: QuizQuestion): Promise<void> {
  if (!activeDb) return;
  const payload = sanitizeQuizPayload(q);
  const id = payload.id as string;
  const path = `${COLLECTIONS.kuis}/${id}`;
  try {
    await setDoc(doc(activeDb, COLLECTIONS.kuis, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteQuizQuestionFromDb(id: string): Promise<void> {
  if (!activeDb) return;
  const path = `${COLLECTIONS.kuis}/${id}`;
  try {
    await deleteDoc(doc(activeDb, COLLECTIONS.kuis, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveStudentScoreToDb(entry: QuizHistoryEntry): Promise<void> {
  if (!activeDb) return;
  const payload = sanitizeScorePayload(entry);
  const id = payload.id as string;
  const path = `${COLLECTIONS.nilai}/${id}`;
  try {
    await setDoc(doc(activeDb, COLLECTIONS.nilai, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteStudentScoreFromDb(id: string): Promise<void> {
  if (!activeDb) return;
  const path = `${COLLECTIONS.nilai}/${id}`;
  try {
    await deleteDoc(doc(activeDb, COLLECTIONS.nilai, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Shared Ruang Meta Ecosystem (Real-Time Presence & Class Chat) ---

export function subscribePresence(
  tokenGroup: string,
  onData: (participants: ParticipantPresence[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe | null {
  if (!activeDb) return null;
  const groupKey = (tokenGroup || 'DEFAULT').trim().toUpperCase().slice(0, 24) || 'DEFAULT';
  const q = query(
    collection(activeDb, COLLECTIONS.presence),
    where('tokenGroup', '==', groupKey)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as ParticipantPresence);
      onData(list);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function upsertPresenceToDb(presence: ParticipantPresence): Promise<void> {
  if (!activeDb) return;
  const payload = sanitizePresencePayload(presence);
  try {
    await setDoc(doc(activeDb, COLLECTIONS.presence, payload.id), payload);
  } catch (error) {
    console.warn('Gagal sinkronisasi kehadiran Ruang Meta:', error);
  }
}

export async function removePresenceFromDb(participantId: string): Promise<void> {
  if (!activeDb || !participantId) return;
  const cleanId = sanitizeId(participantId, 'usr');
  try {
    await deleteDoc(doc(activeDb, COLLECTIONS.presence, cleanId));
  } catch {
    // Ignore cleanup errors on unload
  }
}

export function subscribeEcosystemMessages(
  tokenGroup: string,
  onData: (messages: EcosystemMessage[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe | null {
  if (!activeDb) return null;
  const groupKey = (tokenGroup || 'DEFAULT').trim().toUpperCase().slice(0, 24) || 'DEFAULT';
  const q = query(
    collection(activeDb, COLLECTIONS.pesan),
    where('tokenGroup', '==', groupKey)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => d.data() as EcosystemMessage)
        .sort((a, b) => a.timestamp - b.timestamp)
        .slice(-50);
      onData(list);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function sendEcosystemMessageToDb(message: EcosystemMessage): Promise<void> {
  if (!activeDb) return;
  const payload = sanitizePesanPayload(message);
  const path = `${COLLECTIONS.pesan}/${payload.id}`;
  try {
    await setDoc(doc(activeDb, COLLECTIONS.pesan, payload.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedStarterDataIfNeeded(
  defaultSettings: ClassSettingsDoc,
  defaultMaterials: ClassMaterialItem[],
  defaultQuestions: QuizQuestion[]
): Promise<void> {
  const db = activeDb;
  if (!db) return;
  const settingsRef = doc(db, COLLECTIONS.settings, COLLECTIONS.settingsDocId);
  try {
    const existingSettings = await getDoc(settingsRef);
    if (existingSettings.exists() && existingSettings.data()?.seeded) {
      let alreadySeededMultimedia = false;
      try {
        alreadySeededMultimedia =
          localStorage.getItem('kbm_seeded_multimedia_v1') === '1';
      } catch {
        alreadySeededMultimedia = false;
      }
      if (!alreadySeededMultimedia) {
        const mmSnap = await getDocs(
          query(
            collection(db, COLLECTIONS.materi),
            where('roomId', '==', 'kelas-multimedia')
          )
        );
        if (mmSnap.empty) {
          const mmDefaults = defaultMaterials.filter(
            (m) => m.roomId === 'kelas-multimedia'
          );
          if (mmDefaults.length > 0) {
            const mmBatch = writeBatch(db);
            for (const item of mmDefaults) {
              const sanitized = sanitizeMaterialPayload(item);
              mmBatch.set(
                doc(db, COLLECTIONS.materi, sanitized.id as string),
                sanitized
              );
            }
            await mmBatch.commit();
          }
        }
        try {
          localStorage.setItem('kbm_seeded_multimedia_v1', '1');
        } catch {
          // ignore storage access issues
        }
      }
      return;
    }

    const [matSnap, kuisSnap] = await Promise.all([
      getDocs(collection(db, COLLECTIONS.materi)),
      getDocs(collection(db, COLLECTIONS.kuis)),
    ]);

    const batch = writeBatch(db);

    if (!existingSettings.exists()) {
      batch.set(
        settingsRef,
        sanitizeSettingsPayload({ ...defaultSettings, seeded: true })
      );
    } else {
      batch.set(
        settingsRef,
        sanitizeSettingsPayload({
          ...(existingSettings.data() as ClassSettingsDoc),
          seeded: true,
        })
      );
    }

    if (matSnap.empty) {
      for (const item of defaultMaterials) {
        const sanitized = sanitizeMaterialPayload(item);
        batch.set(
          doc(db, COLLECTIONS.materi, sanitized.id as string),
          sanitized
        );
      }
    }

    if (kuisSnap.empty) {
      const baseTime = Date.now();
      defaultQuestions.forEach((q, idx) => {
        const sanitized = sanitizeQuizPayload({
          ...q,
          createdAt: q.createdAt ?? baseTime + idx * 100,
          updatedAt: q.updatedAt ?? baseTime + idx * 100,
        });
        batch.set(
          doc(db, COLLECTIONS.kuis, sanitized.id as string),
          sanitized
        );
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_starter_data');
  }
}

export async function replaceAllClassDataInDb(
  settings: ClassSettingsDoc,
  materials: ClassMaterialItem[],
  questions: QuizQuestion[]
): Promise<void> {
  const db = activeDb;
  if (!db) return;
  try {
    const [matSnap, kuisSnap] = await Promise.all([
      getDocs(collection(db, COLLECTIONS.materi)),
      getDocs(collection(db, COLLECTIONS.kuis)),
    ]);

    if (!matSnap.empty || !kuisSnap.empty) {
      const delBatch = writeBatch(db);
      matSnap.docs.forEach((d) => delBatch.delete(d.ref));
      kuisSnap.docs.forEach((d) => delBatch.delete(d.ref));
      await delBatch.commit();
    }

    const batch = writeBatch(db);

    batch.set(
      doc(db, COLLECTIONS.settings, COLLECTIONS.settingsDocId),
      sanitizeSettingsPayload({ ...settings, seeded: true })
    );

    const baseTime = Date.now();
    materials.forEach((m, idx) => {
      const sanitized = sanitizeMaterialPayload({
        ...m,
        createdAt: m.createdAt ?? baseTime + idx * 100,
        updatedAt: baseTime,
      });
      batch.set(
        doc(db, COLLECTIONS.materi, sanitized.id as string),
        sanitized
      );
    });

    questions.forEach((q, idx) => {
      const sanitized = sanitizeQuizPayload({
        ...q,
        createdAt: q.createdAt ?? baseTime + idx * 100,
        updatedAt: baseTime,
      });
      batch.set(
        doc(db, COLLECTIONS.kuis, sanitized.id as string),
        sanitized
      );
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'replace_class_data');
  }
}
