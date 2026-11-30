import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';

interface TeacherPinModalProps {
  expectedPin: string;
  onSuccess: () => void;
  onClose: () => void;
}

export const TeacherPinModal: React.FC<TeacherPinModalProps> = ({
  expectedPin,
  onSuccess,
  onClose,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() === expectedPin) {
      setError('');
      onSuccess();
    } else {
      setError('PIN Guru tidak cocok. Silakan periksa kembali.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-pin-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="teacher-pin-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Verifikasi Mode Guru
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Masukkan PIN untuk membuka Dashboard Mode Guru
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup verifikasi PIN"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="hud-teacher-pin"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
            >
              PIN Akses Guru
            </label>
            <input
              id="hud-teacher-pin"
              type="password"
              inputMode="text"
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Masukkan PIN Guru..."
              className="w-full px-4 py-2.5 rounded-xl font-mono text-base tracking-widest bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
            >
              Buka Dashboard Guru
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
