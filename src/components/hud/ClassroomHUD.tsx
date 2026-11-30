import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Gamepad2,
  Home,
  LogOut,
  Moon,
  Settings,
  Sun,
  Touchpad,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AVATAR_PRESETS } from '../../data/defaultContent';
import { DatabaseMode, ThemeMode, UserProfile, ZoneId } from '../../types/classroom';
import { AvatarPreview } from '../AvatarPreview';

interface ClassroomHUDProps {
  profile: UserProfile;
  classroomName: string;
  theme: ThemeMode;
  dbMode: DatabaseMode;
  gamepadConnected: boolean;
  controllerName: string;
  activeZoneId: ZoneId | null;
  canInteract?: boolean;
  studentXp: number;
  watchedVideosCount: number;
  totalVideosCount: number;
  completedModulesCount: number;
  totalModulesCount: number;
  completedQuizzesCount: number;
  onlineParticipantsCount?: number;
  muted: boolean;
  showTouchControls: boolean;
  touchAxisRef: React.MutableRefObject<{ x: number; y: number }>;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onToggleTouchControls: () => void;
  onOpenQuickMenu: () => void;
  onOpenEcosystem?: () => void;
  onOpenTeacherMode: () => void;
  onOpenSettings: () => void;
  onExitToCover: () => void;
  onInteractActiveZone: () => void;
  onBackAction: () => void;
}

export const ClassroomHUD: React.FC<ClassroomHUDProps> = ({
  profile,
  classroomName,
  theme,
  dbMode,
  gamepadConnected,
  controllerName,
  activeZoneId,
  canInteract,
  studentXp,
  watchedVideosCount,
  totalVideosCount,
  completedModulesCount,
  totalModulesCount,
  completedQuizzesCount,
  onlineParticipantsCount = 1,
  muted,
  showTouchControls,
  touchAxisRef,
  onToggleTheme,
  onToggleMute,
  onToggleTouchControls,
  onOpenQuickMenu,
  onOpenEcosystem,
  onOpenTeacherMode,
  onOpenSettings,
  onExitToCover,
  onInteractActiveZone,
  onBackAction,
}) => {
  const avatarPreset =
    AVATAR_PRESETS.find((a) => a.id === profile.avatarId) ?? AVATAR_PRESETS[0];
  const level = Math.floor(studentXp / 100) + 1;
  const xpInLevel = studentXp % 100;

  const setDir = (x: number, y: number) => {
    touchAxisRef.current = { x, y };
  };

  const clearDir = () => {
    touchAxisRef.current = { x: 0, y: 0 };
  };

  return (
    <>
      {/* Top Bar HUD */}
      <header className="w-full border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm z-20 shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-4">
          {/* Zone 1: Student Gamification Profile HUD */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="shrink-0">
              <AvatarPreview
                preset={avatarPreset}
                size={38}
                isTeacher={profile.role === 'guru'}
              />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 text-xs truncate">
                <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                  {profile.name}
                </span>
                <span className="font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
                  Lv.{level}
                </span>
                <span aria-hidden="true" className="hidden sm:inline text-slate-400">
                  ·
                </span>
                <span className="hidden sm:inline text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                  {classroomName}
                </span>
              </div>

              {/* XP Progress Bar + Counters */}
              <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-1.5 shrink-0">
                  <div
                    className="w-20 sm:w-24 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
                    title={`${studentXp} Total XP`}
                  >
                    <div
                      className="h-full bg-sky-500 transition-all duration-300"
                      style={{ width: `${xpInLevel}%` }}
                    />
                  </div>
                  <span className="font-mono tabular-nums font-semibold text-sky-600 dark:text-sky-400">
                    {xpInLevel}/100 XP
                  </span>
                </div>

                <div className="hidden md:flex items-center gap-2 font-mono tabular-nums">
                  <span aria-hidden="true">·</span>
                  <span>
                    Video {watchedVideosCount}/{totalVideosCount}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Materi {completedModulesCount}/{totalModulesCount}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Kuis {completedQuizzesCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Zone 2: Database Status, Controller Indicator & Action Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap ${
                dbMode === 'online'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-300'
              }`}
            >
              {dbMode === 'online'
                ? '🟢 Online Database (Synced)'
                : '⚠️ Mode Lokal (Offline)'}
            </span>

            {gamepadConnected && (
              <span
                title={controllerName}
                className="hidden xl:inline-flex items-center gap-1.5 mr-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap"
              >
                <Gamepad2 className="w-4 h-4" />
                <span>🎮 Controller Connected</span>
              </span>
            )}

            {onOpenEcosystem && (
              <button
                type="button"
                onClick={onOpenEcosystem}
                title="Lihat siswa & guru yang terhubung di Ruang Meta"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span className="tabular-nums">{onlineParticipantsCount} Online</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenTeacherMode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Mode Guru</span>
            </button>

            <button
              type="button"
              onClick={onOpenQuickMenu}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Menu Cepat</span>
              <kbd className="hidden sm:inline font-mono text-[10px] opacity-85 bg-sky-700 px-1 rounded">
                Y
              </kbd>
            </button>

            <button
              type="button"
              onClick={onToggleTouchControls}
              title="Tampilkan / Sembunyikan Kontrol Sentuh"
              aria-pressed={showTouchControls}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showTouchControls
                  ? 'border-sky-500 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Touchpad className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">D-Pad Sentuh</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Aktifkan Suara' : 'Bisukan Suara'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              title="Pengaturan Kontroler, Audio & Data"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Pengaturan</span>
            </button>

            <button
              type="button"
              onClick={onExitToCover}
              title="Keluar ke Halaman Depan"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-rose-300 dark:border-rose-800/70 bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Bottom Compact Controls Bar (Desktop / Handheld Guide) */}
      <div className="w-full px-4 py-1.5 border-t border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3 flex-wrap">
          <span>
            <strong className="font-mono text-slate-700 dark:text-slate-200">WASD / Analog</strong> Jalan
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-mono text-slate-700 dark:text-slate-200">F / A</strong> Interaksi
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-mono text-slate-700 dark:text-slate-200">Esc / B</strong> Tutup
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-mono text-slate-700 dark:text-slate-200">Y</strong> Menu Cepat
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-mono text-slate-700 dark:text-slate-200">Start</strong> Cover
          </span>
        </div>

        <div className="flex items-center gap-3">
          {gamepadConnected && (
            <span className="sm:hidden font-semibold text-emerald-600 dark:text-emerald-400">
              🎮 Controller Connected
            </span>
          )}
          <span className="text-[11px] text-slate-400 dark:text-slate-500">
            Klik lantai atau dekati zona bercahaya untuk belajar
          </span>
        </div>
      </div>

      {/* Virtual On-Screen Touch D-Pad & Gamepad Buttons */}
      {showTouchControls && (
        <div className="pointer-events-none fixed inset-x-0 bottom-12 px-4 sm:px-8 flex items-end justify-between z-30 select-none">
          {/* Left Virtual D-Pad */}
          <div className="pointer-events-auto grid grid-cols-3 gap-1.5 w-36 h-36 p-2 rounded-2xl bg-slate-900/65 dark:bg-slate-950/75 backdrop-blur-md border border-white/15">
            <div />
            <button
              type="button"
              aria-label="Jalan Atas"
              onPointerDown={() => setDir(0, -1)}
              onPointerUp={clearDir}
              onPointerLeave={clearDir}
              onPointerCancel={clearDir}
              className="flex items-center justify-center rounded-xl bg-slate-800/90 active:bg-sky-600 text-white border border-white/10"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
            <div />

            <button
              type="button"
              aria-label="Jalan Kiri"
              onPointerDown={() => setDir(-1, 0)}
              onPointerUp={clearDir}
              onPointerLeave={clearDir}
              onPointerCancel={clearDir}
              className="flex items-center justify-center rounded-xl bg-slate-800/90 active:bg-sky-600 text-white border border-white/10"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="rounded-xl bg-slate-800/40" />
            <button
              type="button"
              aria-label="Jalan Kanan"
              onPointerDown={() => setDir(1, 0)}
              onPointerUp={clearDir}
              onPointerLeave={clearDir}
              onPointerCancel={clearDir}
              className="flex items-center justify-center rounded-xl bg-slate-800/90 active:bg-sky-600 text-white border border-white/10"
            >
              <ArrowRight className="w-5 h-5" />
            </button>

            <div />
            <button
              type="button"
              aria-label="Jalan Bawah"
              onPointerDown={() => setDir(0, 1)}
              onPointerUp={clearDir}
              onPointerLeave={clearDir}
              onPointerCancel={clearDir}
              className="flex items-center justify-center rounded-xl bg-slate-800/90 active:bg-sky-600 text-white border border-white/10"
            >
              <ArrowDown className="w-5 h-5" />
            </button>
            <div />
          </div>

          {/* Right Virtual Action Buttons (A, B, Y, Start) */}
          <div className="pointer-events-auto flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Kembali ke Cover"
                className="w-11 h-11 rounded-full bg-slate-900/75 text-slate-200 border border-white/15 flex items-center justify-center active:scale-95"
              >
                <Home className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenQuickMenu}
                aria-label="Menu Cepat (Y)"
                className="w-12 h-12 rounded-full bg-amber-500/90 active:bg-amber-400 text-slate-950 font-extrabold text-sm border border-white/20 shadow"
              >
                Y
              </button>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBackAction}
                aria-label="Tutup / Kembali (B)"
                className="w-12 h-12 rounded-full bg-rose-600/90 active:bg-rose-500 text-white font-extrabold text-sm border border-white/20 shadow"
              >
                B
              </button>
              <button
                type="button"
                onClick={onInteractActiveZone}
                disabled={!(canInteract ?? Boolean(activeZoneId))}
                aria-label="Interaksi Zona (A)"
                className={`w-14 h-14 rounded-full font-extrabold text-base border shadow transition-transform active:scale-95 ${
                  canInteract ?? Boolean(activeZoneId)
                    ? 'bg-emerald-500 text-slate-950 border-white/40'
                    : 'bg-slate-800/70 text-slate-400 border-white/10'
                }`}
              >
                A
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
