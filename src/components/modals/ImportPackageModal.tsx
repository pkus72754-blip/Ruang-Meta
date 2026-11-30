import React, { useState } from 'react';
import { CheckCircle2, FileUp, PackageOpen, Upload, X } from 'lucide-react';
import { ClassPackagePayload } from '../../types/classroom';

interface ImportPackageModalProps {
  onImportPackage: (payload: ClassPackagePayload) => void;
  onClose: () => void;
}

export function validateClassPackage(rawText: string): ClassPackagePayload | null {
  try {
    const parsed = JSON.parse(rawText.trim()) as Partial<ClassPackagePayload>;
    if (
      !parsed ||
      !Array.isArray(parsed.videoLessons) ||
      !Array.isArray(parsed.learningModules) ||
      !Array.isArray(parsed.quizQuestions)
    ) {
      return null;
    }
    return {
      version: typeof parsed.version === 'number' ? parsed.version : 1,
      exportedAt: parsed.exportedAt || new Date().toISOString(),
      classroomName:
        typeof parsed.classroomName === 'string' && parsed.classroomName.trim()
          ? parsed.classroomName.trim()
          : 'Ruang Kelas Impor · Pak GuruAI',
      videoLessons: parsed.videoLessons,
      learningModules: parsed.learningModules,
      quizQuestions: parsed.quizQuestions,
    };
  } catch {
    return null;
  }
}

export const ImportPackageModal: React.FC<ImportPackageModalProps> = ({
  onImportPackage,
  onClose,
}) => {
  const [rawCode, setRawCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [importedSummary, setImportedSummary] = useState<string | null>(null);

  const handleApplyRaw = (text: string) => {
    const valid = validateClassPackage(text);
    if (!valid) {
      setErrorMsg(
        'Format Paket Kelas JSON tidak valid. Pastikan file atau kode berasal dari Export Paket Kelas Mode Guru.'
      );
      return;
    }
    setErrorMsg('');
    onImportPackage(valid);
    setImportedSummary(
      `Berhasil memuat "${valid.classroomName}": ${valid.videoLessons.length} Video, ${valid.learningModules.length} Materi, ${valid.quizQuestions.length} Soal Kuis.`
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setRawCode(content);
      handleApplyRaw(content);
    };
    reader.onerror = () => {
      setErrorMsg('Gagal membaca file JSON.');
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-package-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <PackageOpen className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="import-package-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Import Paket Kelas
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Muat Video, Materi, &amp; Soal Kuis dari Guru ke perangkatmu
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Import Paket Kelas"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* File Upload */}
          <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 hover:border-sky-500 transition-colors cursor-pointer text-center">
            <Upload className="w-6 h-6 text-sky-500" />
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Unggah File Paket Kelas (.json)
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Klik untuk memilih file .json dari perangkat
            </span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {/* Paste Code */}
          <div>
            <label
              htmlFor="import-package-code"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Atau Tempel Kode Paket Kelas (JSON)
            </label>
            <textarea
              id="import-package-code"
              rows={5}
              value={rawCode}
              onChange={(e) => setRawCode(e.target.value)}
              placeholder='Tempel kode JSON paket kelas di sini...'
              className="w-full px-3.5 py-2.5 rounded-xl font-mono text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {errorMsg}
            </p>
          )}

          {importedSummary && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{importedSummary}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {importedSummary ? 'Selesai' : 'Tutup'}
            </button>
            <button
              type="button"
              disabled={!rawCode.trim()}
              onClick={() => handleApplyRaw(rawCode)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white disabled:text-slate-500 cursor-pointer disabled:cursor-not-allowed"
            >
              <FileUp className="w-4 h-4" />
              <span>Muat Paket Kelas</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
