import React, { useEffect, useState } from 'react';
import {
  Gamepad2,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  Touchpad,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GamepadButtonEvent } from '../../hooks/useGamepad';
import { ThemeMode } from '../../types/classroom';
import { soundFX } from '../../utils/sound';

interface SettingsModalProps {
  theme: ThemeMode;
  muted: boolean;
  showTouchControls: boolean;
  analogSensitivity: number;
  gamepadConnected: boolean;
  controllerName: string;
  lastGamepadEvent: { btn: GamepadButtonEvent; seq: number } | null;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onToggleTouchControls: () => void;
  onChangeSensitivity: (val: number) => void;
  onResetLocalData: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  theme,
  muted,
  showTouchControls,
  analogSensitivity,
  gamepadConnected,
  controllerName,
  lastGamepadEvent,
  onToggleTheme,
  onToggleMute,
  onToggleTouchControls,
  onChangeSensitivity,
  onResetLocalData,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  // Allow adjusting sensitivity with Gamepad LEFT / RIGHT
  useEffect(() => {
    if (!lastGamepadEvent) return;
    if (lastGamepadEvent.btn === 'LEFT') {
      onChangeSensitivity(
        Math.max(0.5, Math.round((analogSensitivity - 0.1) * 10) / 10)
      );
    } else if (lastGamepadEvent.btn === 'RIGHT') {
      onChangeSensitivity(
        Math.min(1.8, Math.round((analogSensitivity + 0.1) * 10) / 10)
      );
    }
  }, [analogSensitivity, lastGamepadEvent, onChangeSensitivity]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="settings-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Pengaturan Sistem &amp; Kontroler
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sensitivitas Analog ROG Ally, Efek Suara, &amp; Data Lokal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Pengaturan"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* 1. Analog Controller Sensitivity */}
          <section className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-sky-500" />
                <label
                  htmlFor="analog-sensitivity"
                  className="text-sm font-bold text-slate-900 dark:text-white"
                >
                  Sensitivitas Analog Kontroler
                </label>
              </div>
              <span className="font-mono tabular-nums text-xs font-bold text-sky-600 dark:text-sky-400">
                {analogSensitivity.toFixed(1)}x
              </span>
            </div>

            <input
              id="analog-sensitivity"
              type="range"
              min={0.5}
              max={1.8}
              step={0.1}
              value={analogSensitivity}
              onChange={(e) => onChangeSensitivity(Number(e.target.value))}
              className="w-full accent-sky-500 cursor-pointer"
            />

            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>0.5x (Presisi Halus)</span>
              <span>Deadzone: 0.15</span>
              <span>1.8x (Cepat)</span>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-700/70 space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {gamepadConnected
                  ? `🎮 Terdeteksi: ${controllerName}`
                  : 'Panduan Tombol Kontroler (ASUS ROG Ally / Xbox / PS)'}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400">
                <div>
                  <strong className="font-mono text-slate-800 dark:text-slate-200">
                    Analog / D-Pad
                  </strong>{' '}
                  : Jalan &amp; Navigasi
                </div>
                <div>
                  <strong className="font-mono text-slate-800 dark:text-slate-200">
                    Tombol A
                  </strong>{' '}
                  : Interaksi / Konfirmasi
                </div>
                <div>
                  <strong className="font-mono text-slate-800 dark:text-slate-200">
                    Tombol B
                  </strong>{' '}
                  : Tutup / Kembali
                </div>
                <div>
                  <strong className="font-mono text-slate-800 dark:text-slate-200">
                    Tombol Y
                  </strong>{' '}
                  : Menu Cepat Teleport
                </div>
                <div>
                  <strong className="font-mono text-slate-800 dark:text-slate-200">
                    LB / RB
                  </strong>{' '}
                  : Pindah Tab / Filter
                </div>
                <div>
                  <strong className="font-mono text-slate-800 dark:text-slate-200">
                    Start
                  </strong>{' '}
                  : Menu / Pengaturan
                </div>
              </div>
            </div>
          </section>

          {/* 2. Sound Effects & UI Preferences */}
          <section className="space-y-2.5">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/30 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {muted ? (
                  <VolumeX className="w-5 h-5 text-slate-400" />
                ) : (
                  <Volume2 className="w-5 h-5 text-emerald-500" />
                )}
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    Efek Suara (Web Audio SFX)
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Suara klik, jawaban benar/salah, teleport, &amp; naik level
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!muted && (
                  <button
                    type="button"
                    onClick={() => soundFX.playLevelUp()}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Tes
                  </button>
                )}
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    !muted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {muted ? 'Nonaktif' : 'Aktif'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onToggleTheme}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/30 flex items-center justify-between gap-3 text-left hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Moon className="w-4 h-4 text-slate-600" />
                  )}
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {theme === 'dark' ? 'Tema Gelap' : 'Tema Terang'}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                  Ubah
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleTouchControls}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/30 flex items-center justify-between gap-3 text-left hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Touchpad className="w-4 h-4 text-sky-500" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    D-Pad Sentuh
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                  {showTouchControls ? 'Aktif' : 'Nonaktif'}
                </span>
              </button>
            </div>
          </section>

          {/* 3. Reset Local Data */}
          <section className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Reset Data Lokal
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {resetDone
                  ? 'Seluruh data lokal berhasil direset ke awal.'
                  : 'Hapus progres XP, riwayat kuis, dan kembalikan materi awal.'}
              </div>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-100/60 dark:hover:bg-rose-950/60 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Data Lokal</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetLocalData();
                    setConfirmReset(false);
                    setResetDone(true);
                  }}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                >
                  Ya, Reset
                </button>
              </div>
            )}
          </section>
        </div>

        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <span>[D-Pad Kiri/Kanan] Atur Sensitivitas</span>
          <span>[B / Esc] Tutup Pengaturan</span>
        </div>
      </div>
    </div>
  );
};
