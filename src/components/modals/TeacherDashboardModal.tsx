import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Database,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Globe,
  KeyRound,
  Loader2,
  MonitorPlay,
  Plus,
  RotateCcw,
  Settings,
  Share2,
  ShieldCheck,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  DEFAULT_CLASSROOM_NAME,
  MATERIAL_ROOM_OPTIONS,
} from '../../data/defaultContent';
import { GamepadButtonEvent } from '../../hooks/useGamepad';
import {
  clearCustomFirebaseConfig,
  hasBuiltInFirebaseConfig,
  parseFirebaseConfigInput,
  saveCustomFirebaseConfig,
  setForceOfflineMode,
} from '../../services/firebase';
import {
  ClassMaterialItem,
  ClassPackagePayload,
  ContentType,
  DatabaseConfigSource,
  DatabaseMode,
  LearningModule,
  MaterialRoomTarget,
  QuizHistoryEntry,
  QuizQuestion,
  VideoLesson,
} from '../../types/classroom';
import {
  normalizeSafeUrl,
  parsePdfOrDriveUrl,
  parseVideoSourceUrl,
} from '../../utils/media';

type DashboardTab = 'materi' | 'kuis' | 'rekap' | 'pengaturan' | 'database';

interface TeacherDashboardModalProps {
  classroomName: string;
  teacherPin: string;
  studentToken: string;
  dbMode: DatabaseMode;
  dbSource: DatabaseConfigSource;
  activeProjectId: string | null;
  materials: ClassMaterialItem[];
  lessons: VideoLesson[];
  modules: LearningModule[];
  questions: QuizQuestion[];
  quizHistory: QuizHistoryEntry[];
  initialRoomTarget?: MaterialRoomTarget | null;
  lastGamepadEvent?: { btn: GamepadButtonEvent; seq: number } | null;
  onUpsertMaterial: (item: ClassMaterialItem) => Promise<void>;
  onDeleteMaterial: (id: string) => Promise<void>;
  onUpsertQuestion: (q: QuizQuestion) => Promise<void>;
  onDeleteQuestion: (id: string) => Promise<void>;
  onDeleteScore: (id: string) => Promise<void>;
  onUpdateSettings: (
    classroomName: string,
    teacherPin: string,
    studentToken: string
  ) => Promise<void>;
  onResetDefaults: () => Promise<void>;
  onReconnectDatabase: () => Promise<void>;
  onClose: () => void;
}

const CONTENT_TYPE_META: Record<
  ContentType,
  { label: string; shortLabel: string; accent: string }
> = {
  video: {
    label: 'Video (YT / Drive)',
    shortLabel: 'Video',
    accent: 'text-sky-600 dark:text-sky-400',
  },
  pdf: {
    label: 'Dokumen PDF',
    shortLabel: 'PDF',
    accent: 'text-emerald-600 dark:text-emerald-400',
  },
  teks: {
    label: 'Modul Teks',
    shortLabel: 'Teks',
    accent: 'text-indigo-600 dark:text-indigo-400',
  },
  tautan: {
    label: 'Tautan Interaktif',
    shortLabel: 'Tautan',
    accent: 'text-amber-600 dark:text-amber-400',
  },
};

export const TeacherDashboardModal: React.FC<TeacherDashboardModalProps> = ({
  classroomName,
  teacherPin,
  studentToken,
  dbMode,
  dbSource,
  activeProjectId,
  materials,
  lessons,
  modules,
  questions,
  quizHistory,
  initialRoomTarget = null,
  lastGamepadEvent,
  onUpsertMaterial,
  onDeleteMaterial,
  onUpsertQuestion,
  onDeleteQuestion,
  onDeleteScore,
  onUpdateSettings,
  onResetDefaults,
  onReconnectDatabase,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('materi');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const notify = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2800);
  };

  const savedFeedbackText =
    dbMode === 'online'
      ? 'Tersimpan ke Database Online!'
      : 'Tersimpan ke Penyimpanan Lokal!';

  // Switch Dashboard tabs using LB / RB on ROG Ally / Gamepad
  useEffect(() => {
    if (!lastGamepadEvent) return;
    const order: DashboardTab[] = ['materi', 'kuis', 'rekap', 'pengaturan', 'database'];
    const idx = order.indexOf(activeTab);
    if (lastGamepadEvent.btn === 'LB') {
      setActiveTab(order[(idx - 1 + order.length) % order.length]);
    } else if (lastGamepadEvent.btn === 'RB') {
      setActiveTab(order[(idx + 1) % order.length]);
    }
  }, [activeTab, lastGamepadEvent]);

  // --- TAB 1: UNIFIED KELOLA MATERI & MEDIA STATE ---
  const [editingMaterialId, setEditingMaterialId] = useState<string | null>(null);
  const [mType, setMType] = useState<ContentType>('video');
  const [mRoomId, setMRoomId] = useState<MaterialRoomTarget>(
    initialRoomTarget ?? 'kelas'
  );
  const [mTitle, setMTitle] = useState('');
  const [mSubject, setMSubject] = useState('');
  const [mSummary, setMSummary] = useState('');
  const [mYoutubeUrl, setMYoutubeUrl] = useState('');
  const [mPdfUrl, setMPdfUrl] = useState('');
  const [mContent, setMContent] = useState('');
  const [mExternalUrl, setMExternalUrl] = useState('');
  const [listTypeFilter, setListTypeFilter] = useState<'semua' | ContentType>('semua');
  const [listRoomFilter, setListRoomFilter] = useState<'all-rooms' | MaterialRoomTarget>(
    initialRoomTarget ?? 'all-rooms'
  );

  useEffect(() => {
    if (initialRoomTarget) {
      setMRoomId(initialRoomTarget);
      setListRoomFilter(initialRoomTarget);
      setActiveTab('materi');
    }
  }, [initialRoomTarget]);

  const parsedVideo = useMemo(
    () => parseVideoSourceUrl(mYoutubeUrl),
    [mYoutubeUrl]
  );
  const parsedPdf = useMemo(() => parsePdfOrDriveUrl(mPdfUrl), [mPdfUrl]);
  const safeExternal = useMemo(() => normalizeSafeUrl(mExternalUrl), [mExternalUrl]);

  const filteredMaterials = useMemo(() => {
    return materials.filter((item) => {
      const typeOk = listTypeFilter === 'semua' || item.contentType === listTypeFilter;
      const itemRoom = item.roomId ?? 'kelas';
      const roomOk =
        listRoomFilter === 'all-rooms' ||
        itemRoom === listRoomFilter ||
        itemRoom === 'semua';
      return typeOk && roomOk;
    });
  }, [listRoomFilter, listTypeFilter, materials]);

  const resetMaterialForm = () => {
    setEditingMaterialId(null);
    setMTitle('');
    setMSubject('');
    setMSummary('');
    setMYoutubeUrl('');
    setMPdfUrl('');
    setMContent('');
    setMExternalUrl('');
    setMRoomId(initialRoomTarget ?? 'kelas');
  };

  const handleEditMaterial = (item: ClassMaterialItem) => {
    setEditingMaterialId(item.id);
    setMType(item.contentType);
    setMRoomId(item.roomId ?? 'kelas');
    setMTitle(item.title);
    setMSubject(item.subject);
    setMSummary(item.summary);
    setMYoutubeUrl(item.youtubeUrl || '');
    setMPdfUrl(item.pdfUrl || '');
    setMContent(item.content || '');
    setMExternalUrl(item.externalUrl || '');
  };

  const handleSubmitMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim()) return;

    const now = Date.now();
    const existing = editingMaterialId
      ? materials.find((m) => m.id === editingMaterialId)
      : undefined;

    const autoSummary =
      mSummary.trim() ||
      (mType === 'teks' && mContent.trim()
        ? mContent.trim().split('\n')[0].slice(0, 150)
        : mTitle.trim());

    const prefix =
      mType === 'video'
        ? 'vid'
        : mType === 'pdf'
        ? 'pdf'
        : mType === 'tautan'
        ? 'link'
        : 'mod';

    const payload: ClassMaterialItem = {
      id: editingMaterialId || `${prefix}-${now}`,
      contentType: mType,
      roomId: mRoomId,
      title: mTitle.trim(),
      subject: mSubject.trim() || 'Umum',
      summary: autoSummary,
      content: mType === 'teks' ? mContent.trim() : mSummary.trim() || undefined,
      youtubeUrl: mType === 'video' ? mYoutubeUrl.trim() : undefined,
      pdfUrl: mType === 'pdf' ? mPdfUrl.trim() : undefined,
      externalUrl:
        mType === 'tautan' || mType === 'teks' ? mExternalUrl.trim() || undefined : undefined,
      instructor: existing?.instructor || 'Pak GuruAI',
      durationSec: existing?.durationSec ?? 30,
      readMinutes:
        mType === 'teks'
          ? Math.max(2, Math.ceil((mContent.trim().split(/\s+/).length || 120) / 120))
          : 5,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    setIsSaving(true);
    try {
      await onUpsertMaterial(payload);
      notify(savedFeedbackText);
      resetMaterialForm();
    } catch {
      notify('Gagal menyimpan materi ke database.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteMaterialClick = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteMaterial(id);
      if (editingMaterialId === id) resetMaterialForm();
      notify(
        dbMode === 'online'
          ? 'Materi dihapus dari Database Online!'
          : 'Materi dihapus dari daftar.'
      );
    } catch {
      notify('Gagal menghapus materi.');
    } finally {
      setDeletingId(null);
    }
  };

  // --- TAB 2: KUIS STATE ---
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [qSubject, setQSubject] = useState('');
  const [qPrompt, setQPrompt] = useState('');
  const [qImageUrl, setQImageUrl] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qCorrectIndex, setQCorrectIndex] = useState(0);
  const [qExplanation, setQExplanation] = useState('');
  const [qPoints, setQPoints] = useState(20);

  const resetQuizForm = () => {
    setEditingQuestionId(null);
    setQSubject('');
    setQPrompt('');
    setQImageUrl('');
    setQOptA('');
    setQOptB('');
    setQOptC('');
    setQOptD('');
    setQCorrectIndex(0);
    setQExplanation('');
    setQPoints(20);
  };

  const handleEditQuestion = (q: QuizQuestion) => {
    setEditingQuestionId(q.id);
    setQSubject(q.subject);
    setQPrompt(q.question);
    setQImageUrl(q.imageUrl || '');
    setQOptA(q.options[0] || '');
    setQOptB(q.options[1] || '');
    setQOptC(q.options[2] || '');
    setQOptD(q.options[3] || '');
    setQCorrectIndex(q.correctIndex);
    setQExplanation(q.explanation);
    setQPoints(q.points || 20);
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qPrompt.trim() || !qOptA.trim() || !qOptB.trim() || !qOptC.trim() || !qOptD.trim()) {
      return;
    }
    const now = Date.now();
    const existing = editingQuestionId
      ? questions.find((item) => item.id === editingQuestionId)
      : undefined;

    const payload: QuizQuestion = {
      id: editingQuestionId || `q-${now}`,
      subject: qSubject.trim() || 'Umum',
      question: qPrompt.trim(),
      imageUrl: qImageUrl.trim() || undefined,
      options: [qOptA.trim(), qOptB.trim(), qOptC.trim(), qOptD.trim()],
      correctIndex: qCorrectIndex,
      explanation: qExplanation.trim() || 'Pembahasan oleh Pak GuruAI.',
      points: Math.max(5, Math.min(100, Number(qPoints) || 20)),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    setIsSaving(true);
    try {
      await onUpsertQuestion(payload);
      notify(savedFeedbackText);
      resetQuizForm();
    } catch {
      notify('Gagal menyimpan soal kuis.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteQuestionClick = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteQuestion(id);
      if (editingQuestionId === id) resetQuizForm();
      notify(
        dbMode === 'online'
          ? 'Soal kuis dihapus dari Database Online!'
          : 'Soal kuis dihapus.'
      );
    } catch {
      notify('Gagal menghapus soal kuis.');
    } finally {
      setDeletingId(null);
    }
  };

  // --- TAB 3: REKAP NILAI & BAGIKAN ---
  const [scoreClassFilter, setScoreClassFilter] = useState<string>('Semua');

  const availableClasses = useMemo(() => {
    const unique = Array.from(
      new Set(quizHistory.map((item) => item.className.trim()).filter(Boolean))
    );
    return ['Semua', ...unique];
  }, [quizHistory]);

  const filteredScores = useMemo(() => {
    const sorted = [...quizHistory].sort(
      (a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0)
    );
    if (scoreClassFilter === 'Semua') return sorted;
    return sorted.filter((item) => item.className.trim() === scoreClassFilter);
  }, [quizHistory, scoreClassFilter]);

  const handleDeleteScoreClick = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteScore(id);
      notify('Entri nilai berhasil dihapus.');
    } catch {
      notify('Gagal menghapus entri nilai.');
    } finally {
      setDeletingId(null);
    }
  };

  const buildPackageJson = () => {
    const payload: ClassPackagePayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      classroomName,
      videoLessons: lessons,
      learningModules: modules,
      quizQuestions: questions,
    };
    return JSON.stringify(payload, null, 2);
  };

  const handleExportPackageJson = () => {
    const json = buildPackageJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'paket-kelas-metaverse.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify('File Paket Kelas (.json) berhasil diunduh.');
  };

  const handleCopyPackageCode = async () => {
    const json = buildPackageJson();
    try {
      await navigator.clipboard.writeText(json);
      setCopiedCode(true);
      notify('Kode Paket Kelas disalin ke clipboard.');
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      notify('Gagal menyalin otomatis. Gunakan Export (.json).');
    }
  };

  const handleDownloadScoresCsv = () => {
    const escapeCsv = (val: string | number) => {
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const header = [
      'Nama Siswa',
      'Kelas',
      'Skor',
      'Benar',
      'Total Soal',
      'XP Didapat',
      'Waktu Pengerjaan',
    ].join(',');

    const rows = filteredScores.map((item) =>
      [
        escapeCsv(item.studentName),
        escapeCsv(item.className),
        item.score,
        item.correctCount,
        item.totalQuestions,
        item.earnedXp,
        escapeCsv(item.completedAtLabel),
      ].join(',')
    );

    const csvContent = `\uFEFF${[header, ...rows].join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rekap-nilai-siswa.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify('Rekap Nilai (.csv) berhasil diunduh.');
  };

  // --- TAB 4: PENGATURAN KELAS ---
  const [roomNameInput, setRoomNameInput] = useState(classroomName);
  const [tokenInput, setTokenInput] = useState(studentToken);
  const [tokenError, setTokenError] = useState('');
  const [copiedToken, setCopiedToken] = useState(false);
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setRoomNameInput(classroomName);
  }, [classroomName]);

  useEffect(() => {
    setTokenInput(studentToken);
  }, [studentToken]);

  const handleGenerateRandomToken = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    setTokenInput(code);
    setTokenError('');
  };

  const handleSaveStudentToken = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tokenInput.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleaned.length < 4) {
      setTokenError(
        'Kode Token wajib aktif dan minimal 4 karakter (huruf/angka).'
      );
      return;
    }
    setTokenError('');
    setIsSaving(true);
    try {
      await onUpdateSettings(classroomName, teacherPin, cleaned);
      setTokenInput(cleaned);
      notify(`Token Siswa "${cleaned}" aktif dan disimpan!`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyStudentToken = async () => {
    const val = (tokenInput || studentToken).trim().toUpperCase();
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      setCopiedToken(true);
      notify(`Kode Token "${val}" disalin.`);
      window.setTimeout(() => setCopiedToken(false), 2000);
    } catch {
      notify('Salin manual kode token: ' + val);
    }
  };

  const handleSaveClassroomName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomNameInput.trim()) return;
    setIsSaving(true);
    try {
      await onUpdateSettings(roomNameInput.trim(), teacherPin, studentToken);
      notify(savedFeedbackText);
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPinInput.trim();
    if (cleaned.length < 4) {
      setPinError('PIN Guru minimal terdiri dari 4 karakter.');
      return;
    }
    if (cleaned !== confirmPinInput.trim()) {
      setPinError('Konfirmasi PIN baru tidak cocok.');
      return;
    }
    setPinError('');
    setIsSaving(true);
    try {
      await onUpdateSettings(classroomName, cleaned, studentToken);
      setNewPinInput('');
      setConfirmPinInput('');
      notify(savedFeedbackText);
    } finally {
      setIsSaving(false);
    }
  };

  // --- TAB 5: SETUP DATABASE ---
  const [firebaseJsonInput, setFirebaseJsonInput] = useState('');
  const [dbConfigError, setDbConfigError] = useState('');
  const [isConnectingDb, setIsConnectingDb] = useState(false);

  const handleConnectCustomJson = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFirebaseConfigInput(firebaseJsonInput);
    if (!parsed) {
      setDbConfigError(
        'Format konfigurasi Firebase tidak valid. Pastikan berisi minimal apiKey dan projectId.'
      );
      return;
    }
    setDbConfigError('');
    setIsConnectingDb(true);
    try {
      saveCustomFirebaseConfig(parsed);
      await onReconnectDatabase();
      notify('Konfigurasi Firebase disimpan & dicoba hubungkan.');
    } finally {
      setIsConnectingDb(false);
    }
  };

  const handleUseBuiltInDatabase = async () => {
    setDbConfigError('');
    setIsConnectingDb(true);
    try {
      clearCustomFirebaseConfig();
      await onReconnectDatabase();
      notify('Menggunakan konfigurasi database bawaan.');
    } finally {
      setIsConnectingDb(false);
    }
  };

  const handleSwitchOfflineMode = async () => {
    setDbConfigError('');
    setIsConnectingDb(true);
    try {
      setForceOfflineMode(true);
      await onReconnectDatabase();
      notify('Beralih ke Mode Lokal (Offline).');
    } finally {
      setIsConnectingDb(false);
    }
  };

  const tabs: Array<{ id: DashboardTab; label: string; count?: number; icon: React.ReactNode }> = [
    {
      id: 'materi',
      label: 'Materi & Media',
      count: materials.length,
      icon: <BookOpen className="w-4 h-4" />,
    },
    {
      id: 'kuis',
      label: 'Soal Kuis',
      count: questions.length,
      icon: <Trophy className="w-4 h-4" />,
    },
    {
      id: 'rekap',
      label: 'Rekap Nilai',
      count: quizHistory.length,
      icon: <Share2 className="w-4 h-4" />,
    },
    {
      id: 'pengaturan',
      label: 'Pengaturan Kelas',
      icon: <Settings className="w-4 h-4" />,
    },
    {
      id: 'database',
      label: '⚙️ Setup Database',
      icon: <Database className="w-4 h-4" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-dashboard-title"
    >
      <div className="w-full max-w-6xl h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        {/* Top Bar */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="teacher-dashboard-title"
                className="text-lg font-extrabold text-slate-900 dark:text-white truncate"
              >
                Dashboard Mode Guru · Pak GuruAI Studio
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {classroomName} ·{' '}
                {dbMode === 'online'
                  ? '🟢 Online Database (Synced)'
                  : '⚠️ Mode Lokal (Offline)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('pengaturan')}
              className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                studentToken
                  ? 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>
                {studentToken ? `Token Siswa: ${studentToken}` : 'Buat Token Siswa'}
              </span>
            </button>
            {isSaving && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyimpan...</span>
              </span>
            )}
            {toastMsg && !isSaving && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <Check className="w-4 h-4" />
                <span>{toastMsg}</span>
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Tutup</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="px-6 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="font-mono tabular-nums opacity-75">
                    ({tab.count})
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {toastMsg && (
            <div className="sm:hidden mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <Check className="w-4 h-4" />
              <span>{toastMsg}</span>
            </div>
          )}

          {/* TAB 1: UNIFIED KELOLA MATERI & MEDIA */}
          {activeTab === 'materi' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSubmitMaterial}
                className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-5 space-y-4 h-fit"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {editingMaterialId
                      ? 'Edit Materi & Media'
                      : 'Tambah Materi & Media'}
                  </h3>
                  {editingMaterialId && (
                    <button
                      type="button"
                      onClick={resetMaterialForm}
                      className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      Batal Edit
                    </button>
                  )}
                </div>

                {/* 4-Type Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Tipe Konten
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'video', label: 'Video (YT / Drive)', icon: <MonitorPlay className="w-3.5 h-3.5" /> },
                        { id: 'pdf', label: 'Dokumen PDF', icon: <FileText className="w-3.5 h-3.5" /> },
                        { id: 'teks', label: 'Modul Teks', icon: <BookOpen className="w-3.5 h-3.5" /> },
                        { id: 'tautan', label: 'Tautan Interaktif', icon: <Globe className="w-3.5 h-3.5" /> },
                      ] as const
                    ).map((opt) => {
                      const active = mType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setMType(opt.id)}
                          className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'border-sky-500 bg-sky-600 text-white'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                          }`}
                        >
                          {opt.icon}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Ruangan / Lokasi Akses Siswa
                  </label>
                  <select
                    value={mRoomId}
                    onChange={(e) => setMRoomId(e.target.value as MaterialRoomTarget)}
                    className="w-full px-3.5 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  >
                    {MATERIAL_ROOM_OPTIONS.map((rm) => (
                      <option key={rm.id} value={rm.id}>
                        {rm.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Judul Materi / Media
                  </label>
                  <input
                    type="text"
                    required
                    value={mTitle}
                    onChange={(e) => setMTitle(e.target.value)}
                    placeholder="Misal: Modul PDF Termodinamika / Simulasi PhET"
                    className="w-full px-3.5 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Mata Pelajaran
                  </label>
                  <input
                    type="text"
                    value={mSubject}
                    onChange={(e) => setMSubject(e.target.value)}
                    placeholder="Misal: Fisika · Bab 3"
                    className="w-full px-3.5 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  />
                </div>

                {/* Type-specific inputs */}
                {mType === 'video' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      URL Video (YouTube, Google Drive, atau MP4)
                    </label>
                    <input
                      type="url"
                      required
                      value={mYoutubeUrl}
                      onChange={(e) => setMYoutubeUrl(e.target.value)}
                      placeholder="https://drive.google.com/file/d/.../view atau https://youtu.be/..."
                      className="w-full px-3.5 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                    />
                    {mYoutubeUrl.trim() && (
                      <p className="mt-1.5 text-xs">
                        {parsedVideo.kind === 'youtube' && parsedVideo.videoId ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            YouTube ID:{' '}
                            <code className="font-mono font-bold">
                              {parsedVideo.videoId}
                            </code>{' '}
                            · Siap diputar di Smartboard & Ruang Belajar
                          </span>
                        ) : parsedVideo.kind === 'gdrive' && parsedVideo.videoId ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            Google Drive File ID:{' '}
                            <code className="font-mono font-bold">
                              {parsedVideo.videoId}
                            </code>{' '}
                            · Siap diputar (pastikan izin akses link: Siapa saja yang memiliki link)
                          </span>
                        ) : parsedVideo.kind === 'direct-video' ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            Video langsung (MP4/WebM) · Siap diputar
                          </span>
                        ) : parsedVideo.kind === 'external' ? (
                          <span className="text-sky-600 dark:text-sky-400 font-medium">
                            Tautan video eksternal valid · Dapat dibuka di tab baru
                          </span>
                        ) : (
                          <span className="text-amber-600 dark:text-amber-400">
                            Format URL video belum dikenali. Gunakan link YouTube atau Google Drive.
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                )}

                {mType === 'pdf' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      URL PDF Langsung atau Link Google Drive
                    </label>
                    <input
                      type="url"
                      required
                      value={mPdfUrl}
                      onChange={(e) => setMPdfUrl(e.target.value)}
                      placeholder="https://drive.google.com/file/d/.../view atau https://.../file.pdf"
                      className="w-full px-3.5 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                    />
                    {mPdfUrl.trim() && (
                      <p className="mt-1.5 text-xs">
                        {parsedPdf.isValidUrl ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            {parsedPdf.isGoogleDrive
                              ? 'Link Google Drive otomatis dikonversi ke mode /preview embed.'
                              : 'URL PDF siap ditampilkan di PDF Viewer terintegrasi.'}
                          </span>
                        ) : (
                          <span className="text-rose-600 dark:text-rose-400">
                            URL PDF tidak valid. Gunakan awalan https://
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                )}

                {mType === 'tautan' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      URL Tautan Interaktif (Canva, PhET, Web Edukasi)
                    </label>
                    <input
                      type="url"
                      required
                      value={mExternalUrl}
                      onChange={(e) => setMExternalUrl(e.target.value)}
                      placeholder="https://phet.colorado.edu/... atau https://canva.com/..."
                      className="w-full px-3.5 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                    />
                    {mExternalUrl.trim() && !safeExternal && (
                      <p className="mt-1 text-xs text-rose-500">
                        URL harus berupa tautan http:// atau https:// yang valid.
                      </p>
                    )}
                  </div>
                )}

                {mType === 'teks' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Isi Modul Teks (Paragraf &amp; Poin{' '}
                        <code className="font-mono">- </code>)
                      </label>
                      <textarea
                        required
                        rows={5}
                        value={mContent}
                        onChange={(e) => setMContent(e.target.value)}
                        placeholder={`Tulis paragraf pembuka di sini.\n\n- Poin penting pertama\n- Poin penting kedua`}
                        className="w-full px-3.5 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white leading-relaxed"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Opsional: Link Referensi Eksternal
                      </label>
                      <input
                        type="url"
                        value={mExternalUrl}
                        onChange={(e) => setMExternalUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full px-3.5 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Ringkasan / Deskripsi Singkat
                  </label>
                  <textarea
                    rows={2}
                    value={mSummary}
                    onChange={(e) => setMSummary(e.target.value)}
                    placeholder="Deskripsi singkat yang tampil di kartu materi..."
                    className="w-full px-3.5 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white cursor-pointer"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>
                    {editingMaterialId
                      ? 'Simpan Perubahan Materi'
                      : `Tambah ${CONTENT_TYPE_META[mType].label}`}
                  </span>
                </button>
              </form>

              {/* Right Column: Unified Materials List */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Daftar Materi &amp; Media ({filteredMaterials.length})
                  </h3>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <select
                      aria-label="Filter Ruangan"
                      value={listRoomFilter}
                      onChange={(e) =>
                        setListRoomFilter(
                          e.target.value as 'all-rooms' | MaterialRoomTarget
                        )
                      }
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                    >
                      <option value="all-rooms">Semua Ruangan</option>
                      {MATERIAL_ROOM_OPTIONS.map((rm) => (
                        <option key={rm.id} value={rm.id}>
                          {rm.shortLabel}
                        </option>
                      ))}
                    </select>
                    {(['semua', 'video', 'pdf', 'teks', 'tautan'] as const).map(
                      (f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setListTypeFilter(f)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                            listTypeFilter === f
                              ? 'bg-slate-900 text-white dark:bg-sky-600 border-transparent'
                              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {f === 'semua' ? 'Semua' : CONTENT_TYPE_META[f].shortLabel}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {filteredMaterials.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                    Belum ada materi pada ruangan / kategori ini. Tambahkan lewat form di samping.
                  </p>
                ) : (
                  filteredMaterials.map((item) => {
                    const meta = CONTENT_TYPE_META[item.contentType];
                    const roomLabel =
                      MATERIAL_ROOM_OPTIONS.find(
                        (r) => r.id === (item.roomId ?? 'kelas')
                      )?.shortLabel || 'Kelas';
                    const isDeleting = deletingId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/30 flex items-start justify-between gap-4"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className={`text-xs font-semibold ${meta.accent}`}>
                            {meta.label} · {item.subject} · {roomLabel}
                          </div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            {item.title}
                          </h4>
                          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                            {item.summary}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditMaterial(item)}
                            aria-label={`Edit ${item.title}`}
                            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDeleteMaterialClick(item.id)}
                            aria-label={`Hapus ${item.title}`}
                            className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 disabled:opacity-50 cursor-pointer"
                          >
                            {isDeleting ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 2: KELOLA SOAL KUIS */}
          {activeTab === 'kuis' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSubmitQuestion}
                className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-5 space-y-3.5 h-fit"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {editingQuestionId ? 'Edit Soal Kuis' : 'Tambah Soal Kuis Baru'}
                  </h3>
                  {editingQuestionId && (
                    <button
                      type="button"
                      onClick={resetQuizForm}
                      className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      Batal Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Mata Pelajaran
                    </label>
                    <input
                      type="text"
                      value={qSubject}
                      onChange={(e) => setQSubject(e.target.value)}
                      placeholder="Fisika / Biologi"
                      className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Poin / XP Soal
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={100}
                      step={5}
                      value={qPoints}
                      onChange={(e) => setQPoints(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg text-sm font-mono tabular-nums bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Pertanyaan
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={qPrompt}
                    onChange={(e) => setQPrompt(e.target.value)}
                    placeholder="Tulis pertanyaan kuis di sini..."
                    className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Opsional: URL Gambar Soal
                  </label>
                  <input
                    type="url"
                    value={qImageUrl}
                    onChange={(e) => setQImageUrl(e.target.value)}
                    placeholder="https://.../diagram-soal.png"
                    className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={qOptA}
                    onChange={(e) => setQOptA(e.target.value)}
                    placeholder="Pilihan A"
                    className="px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    required
                    value={qOptB}
                    onChange={(e) => setQOptB(e.target.value)}
                    placeholder="Pilihan B"
                    className="px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    required
                    value={qOptC}
                    onChange={(e) => setQOptC(e.target.value)}
                    placeholder="Pilihan C"
                    className="px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    required
                    value={qOptD}
                    onChange={(e) => setQOptD(e.target.value)}
                    placeholder="Pilihan D"
                    className="px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kunci Jawaban Benar
                  </label>
                  <select
                    value={qCorrectIndex}
                    onChange={(e) => setQCorrectIndex(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  >
                    <option value={0}>Pilihan A</option>
                    <option value={1}>Pilihan B</option>
                    <option value={2}>Pilihan C</option>
                    <option value={3}>Pilihan D</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Pembahasan Singkat
                  </label>
                  <textarea
                    rows={2}
                    value={qExplanation}
                    onChange={(e) => setQExplanation(e.target.value)}
                    placeholder="Jelaskan mengapa kunci jawaban tersebut benar..."
                    className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 cursor-pointer"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>
                    {editingQuestionId ? 'Simpan Perubahan Soal' : 'Tambah ke Kios Kuis'}
                  </span>
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Bank Soal Kuis ({questions.length} Soal)
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    Total Bobot: {questions.reduce((s, q) => s + (q.points || 20), 0)} XP
                  </span>
                </div>

                {questions.map((q, idx) => {
                  const isDeleting = deletingId === q.id;
                  return (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/30 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                            <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                              #{idx + 1}
                            </span>{' '}
                            · {q.subject} ·{' '}
                            <span className="font-mono tabular-nums font-semibold">
                              {q.points || 20} XP
                            </span>
                          </div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            {q.question}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditQuestion(q)}
                            aria-label={`Edit soal ${idx + 1}`}
                            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDeleteQuestionClick(q.id)}
                            aria-label={`Hapus soal ${idx + 1}`}
                            className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 disabled:opacity-50 cursor-pointer"
                          >
                            {isDeleting ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                        {q.options.map((opt, oIdx) => {
                          const isKey = oIdx === q.correctIndex;
                          return (
                            <div
                              key={oIdx}
                              className={`px-2.5 py-1.5 rounded-lg border ${
                                isKey
                                  ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 font-semibold'
                                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              <span className="font-mono mr-1.5">
                                {String.fromCharCode(65 + oIdx)}.
                              </span>
                              {opt}
                            </div>
                          );
                        })}
                      </div>

                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <strong className="text-slate-700 dark:text-slate-300">Pembahasan:</strong>{' '}
                        {q.explanation}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: REKAP NILAI REAL-TIME & BAGIKAN PAKET */}
          {activeTab === 'rekap' && (
            <div className="space-y-6">
              {/* Student Score Recap Table */}
              <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Rekap Nilai Siswa ({filteredScores.length} Entri)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {dbMode === 'online'
                        ? 'Tersinkronisasi otomatis secara real-time dari seluruh siswa.'
                        : 'Mode Lokal: mencatat hasil pengerjaan dari perangkat ini.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      aria-label="Filter Kelas"
                      value={scoreClassFilter}
                      onChange={(e) => setScoreClassFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
                    >
                      {availableClasses.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls === 'Semua' ? 'Semua Kelas' : `Kelas ${cls}`}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={filteredScores.length === 0}
                      onClick={handleDownloadScoresCsv}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 text-white disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>Unduh Rekap (.csv)</span>
                    </button>
                  </div>
                </div>

                {filteredScores.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    Belum ada nilai siswa yang masuk pada filter kelas ini.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="px-5 py-3 font-semibold">Nama</th>
                          <th className="px-5 py-3 font-semibold">Kelas</th>
                          <th className="px-5 py-3 font-semibold">Skor</th>
                          <th className="px-5 py-3 font-semibold">Benar / Total</th>
                          <th className="px-5 py-3 font-semibold">Waktu Pengerjaan</th>
                          <th className="px-5 py-3 font-semibold text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {filteredScores.map((row) => {
                          const isDeleting = deletingId === row.id;
                          return (
                            <tr
                              key={row.id}
                              className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                            >
                              <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">
                                {row.studentName}
                              </td>
                              <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                                {row.className}
                              </td>
                              <td className="px-5 py-3 font-mono font-bold tabular-nums text-sky-600 dark:text-sky-400">
                                {row.score}
                              </td>
                              <td className="px-5 py-3 font-mono tabular-nums text-slate-700 dark:text-slate-200">
                                {row.correctCount}/{row.totalQuestions}
                              </td>
                              <td className="px-5 py-3 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                {row.completedAtLabel}
                              </td>
                              <td className="px-5 py-3 text-right">
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => handleDeleteScoreClick(row.id)}
                                  aria-label={`Hapus nilai ${row.studentName}`}
                                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 disabled:opacity-50 cursor-pointer"
                                >
                                  {isDeleting ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Trash2 className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Export Class Package Backup */}
              <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Share2 className="w-4 h-4 text-sky-500" />
                    <span>Bagikan Paket Kelas Offline (.json)</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Cadangkan atau bagikan {lessons.length} Video, {modules.length} Materi, dan{' '}
                    {questions.length} Soal Kuis dari &ldquo;{classroomName}&rdquo;.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleExportPackageJson}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export Paket Kelas (.json)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyPackageCode}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-500" />
                        <span>Kode Disalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Salin Kode Paket</span>
                      </>
                    )}
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* TAB 4: PENGATURAN KELAS */}
          {activeTab === 'pengaturan' && (
            <div className="max-w-2xl space-y-6">
              {/* Student Access Token Generator */}
              <form
                onSubmit={handleSaveStudentToken}
                className="rounded-xl border border-sky-500/30 bg-sky-500/5 dark:bg-sky-950/20 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-sky-500" />
                      <span>Kode Token Masuk Siswa</span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {studentToken
                        ? `Wajib Aktif: Hanya siswa yang memasukkan token "${studentToken}" di Halaman Depan yang dapat masuk ke ekosistem Ruang Meta.`
                        : 'Token wajib dibuat terlebih dahulu (minimal 4 karakter) sebelum siswa dapat masuk ke Ruang Meta.'}
                    </p>
                  </div>
                  {studentToken && (
                    <button
                      type="button"
                      onClick={handleCopyStudentToken}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-sky-500/40 bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 cursor-pointer"
                    >
                      {copiedToken ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedToken ? 'Disalin' : 'Salin Token'}</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    maxLength={24}
                    required
                    value={tokenInput}
                    onChange={(e) =>
                      setTokenInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
                    }
                    placeholder="Contoh: IPA2026 atau KELAS9A"
                    className="flex-1 px-3.5 py-2.5 rounded-lg text-sm font-mono font-bold tracking-wider uppercase bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateRandomToken}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                  >
                    Acak Token
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white whitespace-nowrap cursor-pointer"
                  >
                    Simpan Token
                  </button>
                </div>

                {tokenError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {tokenError}
                  </p>
                )}
              </form>

              {/* Classroom Name */}
              <form
                onSubmit={handleSaveClassroomName}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-5 space-y-4"
              >
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Nama Ruang Kelas
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Nama ini tampil langsung pada papan nama di bagian atas dinding kelas virtual 2D.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    required
                    maxLength={42}
                    value={roomNameInput}
                    onChange={(e) => setRoomNameInput(e.target.value)}
                    placeholder="Misal: Ruang Kelas XI IPA · Lab Sains"
                    className="flex-1 px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white whitespace-nowrap cursor-pointer"
                  >
                    Simpan Nama Kelas
                  </button>
                </div>
              </form>

              {/* Change Teacher PIN */}
              <form
                onSubmit={handleChangePin}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-amber-500" />
                      <span>Ganti PIN Akses Guru</span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      PIN saat ini:{' '}
                      <code className="font-mono font-bold text-slate-800 dark:text-slate-200">
                        ••••••••
                      </code>{' '}
                      (tersembunyi untuk keamanan)
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="password"
                    inputMode="text"
                    value={newPinInput}
                    onChange={(e) => setNewPinInput(e.target.value)}
                    placeholder="PIN Baru (min. 4 karakter)"
                    className="px-3.5 py-2.5 rounded-lg text-sm font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  />
                  <input
                    type="password"
                    inputMode="text"
                    value={confirmPinInput}
                    onChange={(e) => setConfirmPinInput(e.target.value)}
                    placeholder="Ulangi PIN Baru"
                    className="px-3.5 py-2.5 rounded-lg text-sm font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white"
                  />
                </div>

                {pinError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {pinError}
                  </p>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                  >
                    Perbarui PIN Guru
                  </button>
                </div>
              </form>

              {/* Reset Starter Data */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/20 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Reset Konten ke Data Awal
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Mengembalikan video contoh, modul materi per ruangan, 5 soal kuis, nama kelas, dan PIN guru ke pengaturan awal.
                  </p>
                </div>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Data Awal</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={async () => {
                        setIsSaving(true);
                        try {
                          await onResetDefaults();
                          setRoomNameInput(DEFAULT_CLASSROOM_NAME);
                          setConfirmReset(false);
                          notify('Seluruh data berhasil dikembalikan ke setelan awal.');
                        } finally {
                          setIsSaving(false);
                        }
                      }}
                      className="px-3.5 py-2 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                    >
                      Ya, Reset Sekarang
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: SETUP DATABASE FIREBASE */}
          {activeTab === 'database' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-5">
                <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Database className="w-4 h-4 text-sky-500" />
                      <span>Status Koneksi Database</span>
                    </h3>
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold border ${
                        dbMode === 'online'
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                          : 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      {dbMode === 'online'
                        ? '🟢 Online Database (Synced)'
                        : '⚠️ Mode Lokal (Offline)'}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <div>
                      Sumber konfigurasi:{' '}
                      <strong className="font-mono">
                        {dbSource === 'custom-json'
                          ? 'JSON Kustom (Testing Lokal)'
                          : dbSource === 'vite-env'
                          ? 'Vite Environment (.env)'
                          : dbSource === 'applet-config'
                          ? 'Firebase Studio Provisioned'
                          : 'Tidak Terhubung (localStorage)'}
                      </strong>
                    </div>
                    {activeProjectId && (
                      <div>
                        Project ID:{' '}
                        <code className="font-mono font-bold text-sky-600 dark:text-sky-400">
                          {activeProjectId}
                        </code>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {hasBuiltInFirebaseConfig() && (
                      <button
                        type="button"
                        disabled={isConnectingDb}
                        onClick={handleUseBuiltInDatabase}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                      >
                        Gunakan Database Studio / Env
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isConnectingDb}
                      onClick={handleSwitchOfflineMode}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Uji Mode Lokal (Offline)
                    </button>
                  </div>
                </div>

                <form
                  onSubmit={handleConnectCustomJson}
                  className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
                >
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Tempel Konfigurasi JSON Firebase (Testing Cepat)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Tempel objek JSON atau snippet <code className="font-mono">firebaseConfig</code> dari Firebase Console untuk menguji project Firebase Anda sendiri.
                    </p>
                  </div>

                  <textarea
                    rows={8}
                    value={firebaseJsonInput}
                    onChange={(e) => setFirebaseJsonInput(e.target.value)}
                    placeholder={`{\n  "apiKey": "AIzaSy...",\n  "authDomain": "project-id.firebaseapp.com",\n  "projectId": "project-id",\n  "storageBucket": "project-id.firebasestorage.app",\n  "messagingSenderId": "123456789",\n  "appId": "1:123456:web:abcdef"\n}`}
                    className="w-full px-3.5 py-2.5 rounded-xl font-mono text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />

                  {dbConfigError && (
                    <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {dbConfigError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isConnectingDb || !firebaseJsonInput.trim()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white cursor-pointer"
                  >
                    {isConnectingDb && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Simpan &amp; Hubungkan Firebase</span>
                  </button>
                </form>
              </div>

              <aside className="lg:col-span-5 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 space-y-4 h-fit">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Panduan Singkat Setup Firestore
                </h3>
                <ol className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 list-decimal pl-4 leading-relaxed">
                  <li>
                    Buka <strong>Firebase Console</strong> &rarr; buat atau pilih Project &rarr; aktifkan <strong>Cloud Firestore</strong>.
                  </li>
                  <li>
                    Tambahkan aplikasi Web (<code className="font-mono">&lt;/&gt;</code>) lalu salin objek <code className="font-mono">firebaseConfig</code>.
                  </li>
                  <li>
                    Untuk produksi, isi variabel <code className="font-mono">VITE_FIREBASE_*</code> pada environment Vite. Untuk uji cepat, tempel konfigurasi JSON di formulir sebelah kiri.
                  </li>
                  <li>
                    Aplikasi otomatis menyinkronkan 4 koleksi secara real-time:{' '}
                    <code className="font-mono">kelas_settings</code>,{' '}
                    <code className="font-mono">kelas_materi</code>,{' '}
                    <code className="font-mono">kelas_kuis</code>, dan{' '}
                    <code className="font-mono">nilai_siswa</code>.
                  </li>
                </ol>
              </aside>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
