export type UserRole = 'siswa' | 'guru';

export type ZoneId = 'smartboard' | 'materi' | 'kuis';

export type ThemeMode = 'dark' | 'light';

export type ContentType = 'video' | 'pdf' | 'teks' | 'tautan';

export type LearningRoomId =
  | 'kelas'
  | 'lab-komputer'
  | 'perpustakaan'
  | 'lab-biologi'
  | 'lab-kimia'
  | 'kelas-multimedia';

export type MaterialRoomTarget = LearningRoomId | 'semua';

export type DatabaseMode = 'online' | 'offline';

export type DatabaseConfigSource = 'custom-json' | 'vite-env' | 'applet-config' | 'none';

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain?: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  firestoreDatabaseId?: string;
}

export interface AvatarPreset {
  id: string;
  name: string;
  shirtColor: string;
  accentColor: string;
  skinColor: string;
  hairColor: string;
  hairStyle: 'short' | 'bob' | 'curly' | 'cap' | 'ponytail' | 'spiky';
}

export interface UserProfile {
  name: string;
  className: string;
  role: UserRole;
  avatarId: string;
}

export interface VideoSlide {
  timestampSec: number;
  heading: string;
  visualType: 'motion' | 'photosynthesis' | 'algorithm' | 'custom';
  bullets: string[];
  caption: string;
}

export interface VideoLesson {
  id: string;
  title: string;
  subject: string;
  durationSec: number;
  instructor: string;
  summary: string;
  youtubeUrl?: string;
  customVideoUrl?: string;
  roomId?: MaterialRoomTarget;
  slides?: VideoSlide[];
  createdAt?: number;
  updatedAt?: number;
}

export interface LearningModule {
  id: string;
  contentType?: ContentType;
  title: string;
  subject: string;
  readMinutes: number;
  summary: string;
  content?: string;
  pdfUrl?: string;
  externalUrl?: string;
  referenceUrl?: string;
  roomId?: MaterialRoomTarget;
  sections?: {
    heading: string;
    body: string;
    formula?: string;
    keyPoint: string;
  }[];
  createdAt?: number;
  updatedAt?: number;
}

export interface ClassMaterialItem {
  id: string;
  contentType: ContentType;
  title: string;
  subject: string;
  summary: string;
  content?: string;
  youtubeUrl?: string;
  pdfUrl?: string;
  externalUrl?: string;
  instructor?: string;
  durationSec?: number;
  readMinutes?: number;
  roomId?: MaterialRoomTarget;
  createdAt: number;
  updatedAt: number;
}

export interface ClassSettingsDoc {
  classroomName: string;
  teacherPin: string;
  studentToken?: string;
  seeded?: boolean;
  updatedAt: number;
}

export interface QuizQuestion {
  id: string;
  subject: string;
  question: string;
  imageUrl?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  points: number;
  createdAt?: number;
  updatedAt?: number;
}

export interface QuizResult {
  score: number;
  total: number;
  earnedPoints: number;
  totalPoints: number;
  percentage: number;
  completedAt: string;
  answers: Record<string, number>;
}

export interface QuizHistoryEntry {
  id: string;
  studentName: string;
  className: string;
  score: number; // 0-100
  correctCount: number;
  wrongCount: number;
  totalQuestions: number;
  earnedXp: number;
  completedAtIso: string;
  completedAtLabel: string;
  timestamp?: number;
}

export interface XpToastItem {
  id: string;
  xpAmount?: number;
  title: string;
  subtitle?: string;
  variant: 'xp' | 'levelup' | 'sync';
}

export interface ClassPackagePayload {
  version: number;
  exportedAt: string;
  classroomName: string;
  videoLessons: VideoLesson[];
  learningModules: LearningModule[];
  quizQuestions: QuizQuestion[];
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface NpcStudent {
  id: string;
  name: string;
  deskIndex: number;
  shirtColor: string;
  hairColor: string;
  skinColor: string;
  hairStyle: AvatarPreset['hairStyle'];
  thought: string;
}

export interface InteractiveZoneConfig {
  id: ZoneId;
  title: string;
  shortTitle: string;
  actionLabel: string;
  description: string;
  objectRect: Rect;
  triggerRect: Rect;
  teleportPos: { x: number; y: number };
  accentHex: string;
}

export type RoomId =
  | 'kelas'
  | 'lorong'
  | 'lab-komputer'
  | 'perpustakaan'
  | 'lab-biologi'
  | 'lab-kimia'
  | 'kelas-multimedia'
  | 'kantin'
  | 'lapangan';

export interface SchoolRoomConfig {
  id: RoomId;
  name: string;
  shortName: string;
  subtitle: string;
  bounds: Rect;
  spawnPos: { x: number; y: number };
  accentHex: string;
  mapColor: string;
}

export type SpawnPointId = 'lobi' | 'smartboard' | 'materi' | 'kuis';

export interface SpawnPointOption {
  id: SpawnPointId;
  label: string;
  pos: { x: number; y: number };
}

export interface RoomHotspot {
  id: string;
  roomId: RoomId;
  title: string;
  actionLabel: string;
  triggerRect: Rect;
  accentHex: string;
  targetZone?: ZoneId;
  targetLearningRoom?: Exclude<LearningRoomId, 'kelas'>;
  exitToCover?: boolean;
  bonusXpId?: string;
  bonusXpAmount?: number;
  bonusTitle?: string;
  bonusSubtitle?: string;
}

export interface ParticipantPresence {
  id: string;
  name: string;
  className: string;
  role: UserRole;
  avatarId: string;
  roomId: RoomId;
  x: number;
  y: number;
  facingX: number;
  facingY: number;
  isMoving: boolean;
  xp: number;
  tokenGroup: string;
  lastActiveAt: number;
}

export interface EcosystemMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  className: string;
  text: string;
  tokenGroup: string;
  roomId: RoomId;
  timestamp: number;
}
