import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Clapperboard,
  Compass,
  Cpu,
  Dumbbell,
  FlaskConical,
  Library,
  LogOut,
  MapPin,
  Microscope,
  MonitorPlay,
  Moon,
  PackageOpen,
  School,
  Settings,
  Sun,
  Touchpad,
  Trophy,
  UserCheck,
  Utensils,
  X,
} from 'lucide-react';
import { CLASSROOM_ZONES, SCHOOL_ROOMS } from '../../data/defaultContent';
import { GamepadButtonEvent } from '../../hooks/useGamepad';
import { RoomId, ThemeMode, UserProfile, ZoneId } from '../../types/classroom';

interface QuickMenuModalProps {
  profile: UserProfile;
  theme: ThemeMode;
  showTouchControls: boolean;
  lastGamepadEvent: { btn: GamepadButtonEvent; seq: number } | null;
  onClose: () => void;
  onTeleportToZone: (zoneId: ZoneId, openAfter: boolean) => void;
  onTeleportToRoom: (roomId: RoomId) => void;
  onTeleportToTeacherDesk: () => void;
  onToggleTheme: () => void;
  onToggleTouchControls: () => void;
  onOpenImportPackage: () => void;
  onOpenSettingsModal: () => void;
  onReturnToCover: () => void;
}

const ROOM_ICONS: Record<RoomId, React.ReactNode> = {
  kelas: <School className="w-4 h-4 text-sky-500" />,
  'lab-komputer': <Cpu className="w-4 h-4 text-indigo-500" />,
  perpustakaan: <Library className="w-4 h-4 text-emerald-500" />,
  'kelas-multimedia': <Clapperboard className="w-4 h-4 text-pink-500" />,
  lorong: <MapPin className="w-4 h-4 text-slate-500" />,
  'lab-biologi': <Microscope className="w-4 h-4 text-green-600" />,
  'lab-kimia': <FlaskConical className="w-4 h-4 text-violet-500" />,
  kantin: <Utensils className="w-4 h-4 text-orange-500" />,
  lapangan: <Dumbbell className="w-4 h-4 text-rose-500" />,
};

export const QuickMenuModal: React.FC<QuickMenuModalProps> = ({
  profile,
  theme,
  showTouchControls,
  lastGamepadEvent,
  onClose,
  onTeleportToZone,
  onTeleportToRoom,
  onTeleportToTeacherDesk,
  onToggleTheme,
  onToggleTouchControls,
  onOpenImportPackage,
  onOpenSettingsModal,
  onReturnToCover,
}) => {
  const [focusIndex, setFocusIndex] = useState(0);

  const items: Array<{
    id: string;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    isRoom?: boolean;
    action: () => void;
  }> = [
    ...SCHOOL_ROOMS.map((room) => ({
      id: `room-${room.id}`,
      label: `Teleport ke ${room.name}`,
      subtitle: room.subtitle,
      icon: ROOM_ICONS[room.id],
      isRoom: true,
      action: () => onTeleportToRoom(room.id),
    })),
    {
      id: 'smartboard',
      label: 'Buka Smartboard Video',
      subtitle: 'Tonton video pembelajaran di Ruang Kelas XI IPA',
      icon: <MonitorPlay className="w-5 h-5 text-sky-500" />,
      action: () => onTeleportToZone('smartboard', true),
    },
    {
      id: 'materi',
      label: 'Buka Papan Materi Digital',
      subtitle: 'Baca modul belajar & dokumen PDF',
      icon: <BookOpen className="w-5 h-5 text-emerald-500" />,
      action: () => onTeleportToZone('materi', true),
    },
    {
      id: 'kuis',
      label: 'Buka Kios Kuis & Ujian',
      subtitle: 'Kerjakan kuis interaktif & lihat skor',
      icon: <Trophy className="w-5 h-5 text-amber-500" />,
      action: () => onTeleportToZone('kuis', true),
    },
    {
      id: 'guru',
      label: 'Teleport ke Meja Guru',
      subtitle: 'Menuju area depan podium Pak GuruAI',
      icon: <UserCheck className="w-5 h-5 text-indigo-500" />,
      action: onTeleportToTeacherDesk,
    },
    {
      id: 'import',
      label: 'Import Paket Kelas (.json / Kode)',
      subtitle: 'Muat video, materi, dan soal kuis dari Guru',
      icon: <PackageOpen className="w-5 h-5 text-sky-500" />,
      action: onOpenImportPackage,
    },
    {
      id: 'settings',
      label: 'Pengaturan Kontroler & Audio',
      subtitle: 'Sensitivitas analog ROG Ally, efek suara, & reset data',
      icon: <Settings className="w-5 h-5 text-slate-600 dark:text-slate-300" />,
      action: onOpenSettingsModal,
    },
    {
      id: 'touch',
      label: showTouchControls
        ? 'Sembunyikan D-Pad Layar Sentuh'
        : 'Tampilkan D-Pad Layar Sentuh',
      subtitle: 'Kontrol sentuh virtual untuk tablet & handheld',
      icon: <Touchpad className="w-5 h-5 text-slate-500" />,
      action: onToggleTouchControls,
    },
    {
      id: 'theme',
      label: theme === 'dark' ? 'Ubah ke Mode Terang' : 'Ubah ke Mode Gelap',
      subtitle: 'Sesuaikan tema visual antarmuka',
      icon:
        theme === 'dark' ? (
          <Sun className="w-5 h-5 text-amber-400" />
        ) : (
          <Moon className="w-5 h-5 text-slate-600" />
        ),
      action: onToggleTheme,
    },
    {
      id: 'cover',
      label: 'Kembali ke Halaman Depan (Cover)',
      subtitle: 'Ganti nama, kelas, avatar, atau masuk Mode Guru',
      icon: <LogOut className="w-5 h-5 text-rose-500" />,
      action: onReturnToCover,
    },
  ];

  // Gamepad navigation inside Quick Menu
  useEffect(() => {
    if (!lastGamepadEvent) return;
    const { btn } = lastGamepadEvent;
    if (btn === 'UP') {
      setFocusIndex((i) => (i - 1 + items.length) % items.length);
    } else if (btn === 'DOWN') {
      setFocusIndex((i) => (i + 1) % items.length);
    } else if (btn === 'A') {
      items[focusIndex]?.action();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastGamepadEvent]);

  // Keyboard arrow navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusIndex((i) => (i - 1 + items.length) % items.length);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusIndex((i) => (i + 1) % items.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        items[focusIndex]?.action();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusIndex, showTouchControls, theme]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-menu-title"
    >
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-sky-500" />
            <div>
              <h2
                id="quick-menu-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Menu Cepat &amp; Peta Sekolah
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {profile.name} · {profile.className} ·{' '}
                {profile.role === 'guru' ? 'Mode Guru' : 'Siswa SMA'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Menu Cepat"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-2 max-h-[70vh] overflow-y-auto">
          {items.map((item, idx) => {
            const focused = idx === focusIndex;
            const zoneExists =
              item.isRoom || CLASSROOM_ZONES.some((z) => z.id === item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                onMouseEnter={() => setFocusIndex(idx)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl text-left border transition-colors cursor-pointer ${
                  focused
                    ? 'border-sky-500 bg-sky-500/10'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {item.label}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                {zoneExists && (
                  <span className="text-[11px] font-mono font-semibold text-sky-600 dark:text-sky-400 shrink-0">
                    Teleport
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>D-Pad / Panah: Pilih · [A / Enter]: Buka</span>
          <span>[B / Esc / Y]: Tutup</span>
        </div>
      </div>
    </div>
  );
};
