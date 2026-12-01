import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Gamepad2,
  GraduationCap,
  HelpCircle,
  KeyRound,
  Layers,
  MapPin,
  Moon,
  PackageOpen,
  Play,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import {
  AVATAR_PRESETS,
  SPAWN_POINTS,
} from '../data/defaultContent';
import { GamepadButtonEvent } from '../hooks/useGamepad';
import {
  DatabaseMode,
  SpawnPointId,
  ThemeMode,
  UserProfile,
} from '../types/classroom';
import { AvatarPreview } from './AvatarPreview';
import { VirtualClassroomWaterBackground } from './VirtualClassroomWaterBackground';

interface CoverScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  initialProfile: UserProfile;
  classroomName: string;
  teacherPin: string;
  studentToken: string;
  dbMode: DatabaseMode;
  gamepadConnected: boolean;
  controllerName: string;
  lastGamepadEvent?: { btn: GamepadButtonEvent; seq: number } | null;
  importModalOpen?: boolean;
  onEnterClassroom: (
    profile: UserProfile,
    spawnPos?: { x: number; y: number }
  ) => void;
  onOpenImportPackage: () => void;
}

const TOTAL_FOCUS_ITEMS = 6 + 4 + 4; // 6 avatars + 4 spawn points + 4 action buttons

export const CoverScreen: React.FC<CoverScreenProps> = ({
  theme,
  onToggleTheme,
  initialProfile,
  classroomName,
  teacherPin,
  studentToken,
  dbMode,
  gamepadConnected,
  controllerName,
  lastGamepadEvent,
  importModalOpen = false,
  onEnterClassroom,
  onOpenImportPackage,
}) => {
  const [name, setName] = useState(initialProfile.name || 'Andi Pratama');
  const [className, setClassName] = useState(initialProfile.className || 'XI IPA 1');
  const [tokenInput, setTokenInput] = useState('');
  const [avatarId, setAvatarId] = useState(
    initialProfile.avatarId || AVATAR_PRESETS[0].id
  );
  const [spawnId, setSpawnId] = useState<SpawnPointId>('lobi');
  const [errorMsg, setErrorMsg] = useState('');

  // Sub-modals on Cover Screen
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  // Gamepad focus index across Cover interactive elements
  const [focusIdx, setFocusIdx] = useState<number | null>(null);

  const selectedAvatar =
    AVATAR_PRESETS.find((a) => a.id === avatarId) ?? AVATAR_PRESETS[0];
  const selectedSpawn =
    SPAWN_POINTS.find((s) => s.id === spawnId) ?? SPAWN_POINTS[0];

  const activeToken = String(studentToken ?? '').trim().toUpperCase();

  const handleEnterStudent = () => {
    const trimmedName = name.trim();
    const trimmedClass = className.trim();
    const enteredToken = tokenInput.trim().toUpperCase();

    if (!trimmedName) {
      setErrorMsg('Silakan isi Nama Siswa terlebih dahulu.');
      return;
    }
    if (!trimmedClass) {
      setErrorMsg('Silakan isi Kelas (misal: X-A, XI IPA, XII).');
      return;
    }
    if (!activeToken) {
      setErrorMsg(
        'Token kelas belum diterbitkan oleh Guru. Siswa tidak dapat masuk sebelum Guru mengaktifkan Kode Token.'
      );
      return;
    }
    if (!enteredToken) {
      setErrorMsg(
        'Kode Token wajib diisi. Siswa yang tidak memiliki token tidak dapat masuk ke dalam kelas.'
      );
      return;
    }
    if (enteredToken !== activeToken) {
      setErrorMsg(
        'Kode Token tidak valid atau tidak sesuai. Periksa kembali Kode Token dari Guru Anda.'
      );
      return;
    }

    setErrorMsg('');
    onEnterClassroom(
      {
        name: trimmedName,
        className: trimmedClass,
        role: 'siswa',
        avatarId,
      },
      selectedSpawn.pos
    );
  };

  const handleConfirmTeacherLogin = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmedName = name.trim() || 'Pak Guru';
    const trimmedClass = className.trim() || classroomName;

    if (pinInput.trim() !== String(teacherPin ?? '')) {
      setPinError('PIN Guru salah. Silakan periksa kembali PIN akses Guru.');
      return;
    }

    setPinError('');
    setTeacherModalOpen(false);
    onEnterClassroom(
      {
        name: trimmedName,
        className: trimmedClass,
        role: 'guru',
        avatarId,
      },
      selectedSpawn.pos
    );
  };

  // Gamepad navigation & shortcuts on Cover Screen (ASUS ROG Ally)
  useEffect(() => {
    if (!lastGamepadEvent || importModalOpen) return;
    const { btn } = lastGamepadEvent;

    if (teacherModalOpen) {
      if (btn === 'B') {
        setTeacherModalOpen(false);
        setPinError('');
      } else if (btn === 'A') {
        handleConfirmTeacherLogin();
      }
      return;
    }

    if (guideModalOpen) {
      if (btn === 'B' || btn === 'A') {
        setGuideModalOpen(false);
      }
      return;
    }

    if (btn === 'X') {
      setPinInput('');
      setPinError('');
      setTeacherModalOpen(true);
      return;
    }

    if (btn === 'RIGHT' || btn === 'DOWN') {
      setFocusIdx((prev) =>
        prev === null ? 0 : (prev + 1) % TOTAL_FOCUS_ITEMS
      );
      return;
    }

    if (btn === 'LEFT' || btn === 'UP') {
      setFocusIdx((prev) =>
        prev === null ? 0 : (prev - 1 + TOTAL_FOCUS_ITEMS) % TOTAL_FOCUS_ITEMS
      );
      return;
    }

    if (btn === 'A') {
      const idx = focusIdx ?? 10; // default to Enter Student CTA
      if (idx >= 0 && idx < 6) {
        setAvatarId(AVATAR_PRESETS[idx].id);
      } else if (idx >= 6 && idx < 10) {
        setSpawnId(SPAWN_POINTS[idx - 6].id);
      } else if (idx === 10) {
        handleEnterStudent();
      } else if (idx === 11) {
        setPinInput('');
        setPinError('');
        setTeacherModalOpen(true);
      } else if (idx === 12) {
        onOpenImportPackage();
      } else if (idx === 13) {
        setGuideModalOpen(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastGamepadEvent]);

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between overflow-x-hidden text-slate-100">
      {/* 1. Full-Screen Virtual Classroom Behind Crystal Water Ripples */}
      <VirtualClassroomWaterBackground theme={theme} />

      {/* 2. Top Status & Utility Bar */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-8 pt-4 flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-slate-900/75 border border-amber-400/45 backdrop-blur-md shadow-lg">
          <GraduationCap className="w-5 h-5 text-amber-300 shrink-0" />
          <span className="text-base sm:text-lg font-extrabold tracking-tight text-amber-300 whitespace-nowrap">
            Pak GuruAI Studio
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
          {gamepadConnected && (
            <span
              title={controllerName}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 backdrop-blur-md whitespace-nowrap"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Controller Connected</span>
            </span>
          )}

          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border backdrop-blur-md whitespace-nowrap ${
              dbMode === 'online'
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
            }`}
          >
            {dbMode === 'online' ? '🟢 Online Database' : '⚠️ Mode Lokal'}
          </span>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-white/20 bg-slate-900/75 hover:bg-slate-800/85 text-slate-100 backdrop-blur-md transition-colors whitespace-nowrap cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-300" />
                <span>Terang</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-sky-300" />
                <span>Gelap</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* 3. Wide Two-Column Horizontal Hero + Login Card */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-5 sm:py-8 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left Column: Tentang Aplikasi Ruang Meta (Wide Presentation) */}
          <section className="lg:col-span-7 flex flex-col justify-between rounded-2xl bg-slate-900/72 backdrop-blur-xl border border-white/15 shadow-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-sky-300">
                <span>Ekosistem Sekolah Virtual 2D</span>
                <span aria-hidden="true">·</span>
                <span>Sinkronisasi Real-Time</span>
                <span aria-hidden="true">·</span>
                <span>Akses Berbasis Token</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.08] [text-wrap:balance] drop-shadow-md">
                Ruang Meta
              </h1>

              <p className="text-sm sm:text-base text-slate-200/95 leading-relaxed max-w-2xl">
                <strong className="text-white">Ruang Meta</strong> adalah ruang belajar virtual interaktif
                karya Pak GuruAI Studio yang mempertemukan guru dan seluruh siswa dalam{' '}
                <strong className="text-sky-300">satu ekosistem sekolah virtual yang sama</strong>.
                Siswa yang masuk menggunakan token kelas dapat berjalan menjelajahi ruangan, melihat kehadiran teman sekelas secara langsung, mengakses materi multimedia, serta mengerjakan kuis interaktif.
              </p>
            </div>

            {/* 4 Key Capabilities Explaining Ruang Meta */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Users className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>Satu Ekosistem Real-Time</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Seluruh siswa dan guru terhubung langsung di dunia virtual yang sama—dapat saling melihat avatar, posisi ruangan, dan berkomunikasi lewat obrolan kelas.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Akses Terkunci Kode Token</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Siswa wajib memiliki Kode Token aktif dari Guru untuk masuk kelas sehingga ruang belajar tetap tertib, aman, dan khusus untuk peserta terdaftar.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Kelas, Lab &amp; Perpustakaan</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Jelajahi Kelas XI IPA, Lab Komputer, Perpustakaan, Kelas Multimedia, Lab Biologi, Lab Kimia, Lorong, Kantin, hingga Lapangan lengkap dengan Video, Modul, Link URL, dan PDF.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <BookOpen className="w-4 h-4 text-violet-400 shrink-0" />
                  <span>Kuis Interaktif &amp; Multi-Kontrol</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Kerjakan kuis berhadiah XP dan Level di Kios Kuis. Kendalikan avatar secara leluasa memakai Keyboard, Mouse/Sentuh, maupun Kontroler ASUS ROG Ally.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300/90">
              <span>
                Kelas Aktif: <strong className="text-white">{classroomName}</strong>
              </span>
              <span className="font-mono text-sky-300">
                {activeToken ? '🔒 Gerbang Token Aktif' : '🔒 Menunggu Token Guru'}
              </span>
            </div>
          </section>

          {/* Right Column: Login & Token Gate Card */}
          <section className="lg:col-span-5 flex flex-col justify-between rounded-2xl bg-slate-900/82 backdrop-blur-xl border border-white/15 shadow-2xl p-5 sm:p-6 space-y-4">
            {/* Card Header with Realistic Avatar Preview */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-white truncate">
                  Gerbang Masuk Ruang Meta
                </h2>
                <p className="text-xs text-slate-300/85">
                  Masukkan identitas &amp; Kode Token dari Guru untuk bergabung
                </p>
              </div>
              <AvatarPreview preset={selectedAvatar} size={56} />
            </div>

            <form
              className="space-y-3.5 flex-1 flex flex-col justify-between"
              onSubmit={(e) => {
                e.preventDefault();
                handleEnterStudent();
              }}
            >
              <div className="space-y-3.5">
                {/* Identity Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="cover-name"
                      className="block text-[11px] font-semibold text-slate-300 mb-1"
                    >
                      Nama Siswa / Guru
                    </label>
                    <input
                      id="cover-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nama lengkap..."
                      maxLength={28}
                      className="w-full px-3 py-2 rounded-lg text-sm bg-slate-950/75 border border-white/15 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cover-class"
                      className="block text-[11px] font-semibold text-slate-300 mb-1"
                    >
                      Kelas
                    </label>
                    <input
                      id="cover-class"
                      type="text"
                      value={className}
                      onChange={(e) => setClassName(e.target.value)}
                      placeholder="X-A, XI IPA, XII"
                      maxLength={18}
                      className="w-full px-3 py-2 rounded-lg text-sm bg-slate-950/75 border border-white/15 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                    />
                  </div>
                </div>

                {/* Mandatory Student Entry Token Input */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label
                      htmlFor="cover-token"
                      className="text-[11px] font-semibold text-slate-200 flex items-center gap-1"
                    >
                      <KeyRound className="w-3 h-3 text-amber-400" />
                      <span>Kode Token Kelas (Wajib untuk Siswa)</span>
                    </label>
                    <span className="text-[11px] font-medium text-amber-300">
                      {activeToken ? 'Wajib diisi' : 'Menunggu Guru'}
                    </span>
                  </div>
                  <input
                    id="cover-token"
                    type="text"
                    value={tokenInput}
                    onChange={(e) =>
                      setTokenInput(
                        e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '')
                      )
                    }
                    placeholder="Masukkan kode token dari Guru..."
                    maxLength={24}
                    className="w-full px-3 py-2 rounded-lg text-sm font-mono font-semibold tracking-wider uppercase bg-slate-950/75 border border-amber-400/35 text-white placeholder:text-slate-400 placeholder:normal-case placeholder:tracking-normal placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                {/* Avatar Selector */}
                <div>
                  <span className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                    Pilih Avatar ({selectedAvatar.name})
                  </span>
                  <div className="grid grid-cols-6 gap-2">
                    {AVATAR_PRESETS.map((preset, idx) => {
                      const selected = preset.id === avatarId;
                      const focused = focusIdx === idx;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setAvatarId(preset.id)}
                          aria-label={`Pilih avatar ${preset.name}`}
                          aria-pressed={selected}
                          className={`flex items-center justify-center p-1 rounded-xl border transition-all cursor-pointer ${
                            selected
                              ? 'border-sky-400 bg-sky-500/20 shadow-[0_0_12px_rgba(56,189,248,0.35)]'
                              : 'border-white/10 bg-slate-950/55 hover:border-white/25'
                          } ${focused ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-slate-900' : ''}`}
                        >
                          <AvatarPreview preset={preset} size={40} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Spawn Zone Selector */}
                <div>
                  <span className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                    Zona Awal Masuk
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {SPAWN_POINTS.map((sp, idx) => {
                      const selected = sp.id === spawnId;
                      const focused = focusIdx === 6 + idx;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => setSpawnId(sp.id)}
                          aria-pressed={selected}
                          className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                            selected
                              ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                              : 'border-white/10 bg-slate-950/55 text-slate-300 hover:border-white/25'
                          } ${focused ? 'ring-2 ring-sky-400' : ''}`}
                        >
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{sp.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {errorMsg && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-lg px-3 py-2"
                  >
                    {errorMsg}
                  </p>
                )}
              </div>

              <div className="space-y-2.5 pt-2">
                {/* Primary & Secondary Action Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="submit"
                    className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-lg transition-colors whitespace-nowrap cursor-pointer ${
                      focusIdx === 10 ? 'ring-2 ring-amber-300 ring-offset-2 ring-offset-slate-900' : ''
                    }`}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>MASUK KELAS (SISWA)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPinInput('');
                      setPinError('');
                      setTeacherModalOpen(true);
                    }}
                    className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-slate-800/90 hover:bg-slate-700 text-amber-300 border border-amber-400/35 transition-colors whitespace-nowrap cursor-pointer ${
                      focusIdx === 11 ? 'ring-2 ring-sky-400 ring-offset-2 ring-offset-slate-900' : ''
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>MODE GURU (PIN)</span>
                  </button>
                </div>

                {/* Supporting Compact Buttons */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={onOpenImportPackage}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white bg-slate-950/50 hover:bg-slate-800/80 border border-white/10 whitespace-nowrap cursor-pointer ${
                      focusIdx === 12 ? 'ring-2 ring-sky-400' : ''
                    }`}
                  >
                    <PackageOpen className="w-3.5 h-3.5 text-sky-400" />
                    <span>Import Paket Kelas</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGuideModalOpen(true)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white bg-slate-950/50 hover:bg-slate-800/80 border border-white/10 whitespace-nowrap cursor-pointer ${
                      focusIdx === 13 ? 'ring-2 ring-sky-400' : ''
                    }`}
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
                    <span>Panduan Kontroler</span>
                  </button>
                </div>
              </div>
            </form>
          </section>
        </div>
      </main>

      {/* 4. Bottom Bar */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-300/85">
        <div className="font-mono text-[11px] bg-slate-900/65 border border-white/10 backdrop-blur-md px-3 py-1 rounded-lg">
          [A] Pilih &nbsp; [X] Mode Guru
        </div>

        <p className="text-xs font-medium text-slate-200/85">
          @copyright Pak GuruAI
        </p>
      </footer>

      {/* Modal: Login Mode Guru (PIN) */}
      {teacherModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cover-guru-pin-title"
        >
          <form
            onSubmit={handleConfirmTeacherLogin}
            className="w-full max-w-md rounded-2xl bg-slate-900 border border-white/15 shadow-2xl p-6 space-y-4 text-white"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="cover-guru-pin-title" className="text-base font-bold">
                    Masuk Mode Guru
                  </h3>
                  <p className="text-xs text-slate-400">
                    Masukkan PIN akses Guru untuk membuka dashboard.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTeacherModalOpen(false)}
                aria-label="Tutup"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <input
                type="password"
                inputMode="text"
                autoFocus
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Masukkan PIN Guru..."
                className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono tracking-wider bg-slate-950 border border-amber-400/40 text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            {pinError && (
              <p role="alert" className="text-xs font-medium text-rose-400">
                {pinError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setTeacherModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
              >
                Masuk Dashboard Guru
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Panduan Kontroler (ASUS ROG Ally / Keyboard) */}
      {guideModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cover-guide-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-white/15 shadow-2xl p-6 space-y-4 text-white">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Gamepad2 className="w-5 h-5 text-sky-400" />
                <h3 id="cover-guide-title" className="text-base font-bold">
                  Panduan Kontroler &amp; Keyboard
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGuideModalOpen(false)}
                aria-label="Tutup"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-slate-300">
              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <span>Berjalan di Sekolah / Navigasi Menu</span>
                <span className="font-mono font-bold text-white">Analog / D-Pad / WASD</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <span>Interaksi Zona, Pintu &amp; Pilih</span>
                <span className="font-mono font-bold text-emerald-300">Tombol A / F / Enter</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <span>Buka Login Mode Guru (Cover)</span>
                <span className="font-mono font-bold text-amber-300">Tombol X</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <span>Menu Cepat &amp; Peta Ruang</span>
                <span className="font-mono font-bold text-sky-300">Tombol Y / M</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span>Kembali / Tutup Modal</span>
                <span className="font-mono font-bold text-rose-300">Tombol B / Esc</span>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setGuideModalOpen(false)}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
