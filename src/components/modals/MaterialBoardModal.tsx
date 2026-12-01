import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  Maximize2,
  Minimize2,
  Settings2,
  Sparkles,
  X,
} from 'lucide-react';
import { GamepadButtonEvent } from '../../hooks/useGamepad';
import { ContentType, LearningModule, UserRole } from '../../types/classroom';
import { normalizeSafeUrl, parsePdfOrDriveUrl } from '../../utils/media';

interface MaterialBoardModalProps {
  role: UserRole;
  modules: LearningModule[];
  completedModuleIds: string[];
  onMarkModuleRead: (moduleId: string, title: string) => void;
  onOpenTeacherDashboard: () => void;
  lastGamepadEvent: { btn: GamepadButtonEvent; seq: number } | null;
  backInterceptorRef?: React.MutableRefObject<(() => boolean) | null>;
  onClose: () => void;
}

function getModuleType(mod: LearningModule): Exclude<ContentType, 'video'> {
  if (mod.contentType === 'pdf' || mod.contentType === 'tautan' || mod.contentType === 'teks') {
    return mod.contentType;
  }
  if (mod.pdfUrl) return 'pdf';
  if (mod.externalUrl && !mod.content) return 'tautan';
  return 'teks';
}

function getTypeLabel(type: Exclude<ContentType, 'video'>): string {
  if (type === 'pdf') return 'Dokumen PDF';
  if (type === 'tautan') return 'Tautan Interaktif';
  return 'Modul Teks';
}

function renderFormattedContent(text: string) {
  const blocks = text.split(/\n\s*\n/).filter(Boolean);
  return blocks.map((block, bIdx) => {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const allBullets = lines.every(
      (l) => l.startsWith('- ') || l.startsWith('* ')
    );

    if (allBullets) {
      return (
        <ul key={bIdx} className="space-y-2 pl-1">
          {lines.map((line, lIdx) => (
            <li
              key={lIdx}
              className="flex items-start gap-2.5 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed"
            >
              <span className="text-emerald-500 font-bold mt-0.5">•</span>
              <span>{line.replace(/^[-*]\s+/, '')}</span>
            </li>
          ))}
        </ul>
      );
    }

    return (
      <div key={bIdx} className="space-y-2">
        {lines.map((line, lIdx) => {
          if (line.startsWith('- ') || line.startsWith('* ')) {
            return (
              <div
                key={lIdx}
                className="flex items-start gap-2.5 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed pl-1"
              >
                <span className="text-emerald-500 font-bold mt-0.5">•</span>
                <span>{line.replace(/^[-*]\s+/, '')}</span>
              </div>
            );
          }
          return (
            <p
              key={lIdx}
              className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed"
            >
              {line}
            </p>
          );
        })}
      </div>
    );
  });
}

export const MaterialBoardModal: React.FC<MaterialBoardModalProps> = ({
  role,
  modules,
  completedModuleIds,
  onMarkModuleRead,
  onOpenTeacherDashboard,
  lastGamepadEvent,
  backInterceptorRef,
  onClose,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<string>('Semua');
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(
    modules[0]?.id ?? null
  );
  const [isFullscreenViewer, setIsFullscreenViewer] = useState(false);
  const [showLinkEmbed, setShowLinkEmbed] = useState(true);

  const subjects = useMemo(() => {
    const unique = Array.from(new Set(modules.map((m) => m.subject)));
    return ['Semua', ...unique];
  }, [modules]);

  const filteredModules = useMemo(() => {
    if (subjectFilter === 'Semua') return modules;
    return modules.filter((m) => m.subject === subjectFilter);
  }, [modules, subjectFilter]);

  const activeModule = useMemo(() => {
    const found = filteredModules.find((m) => m.id === selectedModuleId);
    return found ?? filteredModules[0] ?? null;
  }, [filteredModules, selectedModuleId]);

  const activeType = activeModule ? getModuleType(activeModule) : 'teks';
  const isCompleted = activeModule
    ? completedModuleIds.includes(activeModule.id)
    : false;

  const pdfInfo = useMemo(() => {
    if (!activeModule) return null;
    const rawPdf =
      activeModule.pdfUrl ||
      (activeType === 'pdf' ? activeModule.referenceUrl || activeModule.externalUrl : '');
    if (!rawPdf) return null;
    return parsePdfOrDriveUrl(rawPdf);
  }, [activeModule, activeType]);

  const safeExternalUrl = useMemo(() => {
    if (!activeModule) return '';
    return normalizeSafeUrl(
      activeModule.externalUrl || activeModule.referenceUrl || ''
    );
  }, [activeModule]);

  const externalDriveInfo = useMemo(() => {
    if (!safeExternalUrl) return null;
    return parsePdfOrDriveUrl(safeExternalUrl);
  }, [safeExternalUrl]);

  const linkPreviewEmbedUrl =
    externalDriveInfo?.isGoogleDrive && externalDriveInfo.embedUrl
      ? externalDriveInfo.embedUrl
      : safeExternalUrl;

  // Reset fullscreen when switching modules
  useEffect(() => {
    setIsFullscreenViewer(false);
    setShowLinkEmbed(true);
  }, [activeModule?.id]);

  // Intercept B / Esc to exit fullscreen viewer before closing modal
  useEffect(() => {
    if (!backInterceptorRef) return;
    if (isFullscreenViewer) {
      backInterceptorRef.current = () => {
        setIsFullscreenViewer(false);
        return true;
      };
    } else {
      backInterceptorRef.current = null;
    }
    return () => {
      if (backInterceptorRef) backInterceptorRef.current = null;
    };
  }, [backInterceptorRef, isFullscreenViewer]);

  useEffect(() => {
    if (!lastGamepadEvent) return;
    const { btn } = lastGamepadEvent;

    if (isFullscreenViewer) {
      if (btn === 'A' && activeModule && !isCompleted) {
        onMarkModuleRead(activeModule.id, activeModule.title);
      } else if (btn === 'Y') {
        setIsFullscreenViewer(false);
      }
      return;
    }

    if (btn === 'LB' || btn === 'RB') {
      const idx = subjects.indexOf(subjectFilter);
      const nextSubj =
        btn === 'LB'
          ? subjects[(idx - 1 + subjects.length) % subjects.length]
          : subjects[(idx + 1) % subjects.length];
      setSubjectFilter(nextSubj);
      const firstMatch =
        nextSubj === 'Semua'
          ? modules[0]
          : modules.find((m) => m.subject === nextSubj);
      if (firstMatch) setSelectedModuleId(firstMatch.id);
      return;
    }

    if (filteredModules.length === 0 || !activeModule) return;
    const currentIdx = filteredModules.findIndex((m) => m.id === activeModule.id);

    if (btn === 'UP') {
      const next =
        filteredModules[
          (currentIdx - 1 + filteredModules.length) % filteredModules.length
        ];
      if (next) setSelectedModuleId(next.id);
    } else if (btn === 'DOWN') {
      const next = filteredModules[(currentIdx + 1) % filteredModules.length];
      if (next) setSelectedModuleId(next.id);
    } else if (btn === 'RIGHT' && (pdfInfo?.isValidUrl || safeExternalUrl)) {
      setIsFullscreenViewer(true);
    } else if (btn === 'A' && !isCompleted) {
      onMarkModuleRead(activeModule.id, activeModule.title);
    }
  }, [
    activeModule,
    filteredModules,
    isCompleted,
    isFullscreenViewer,
    lastGamepadEvent,
    modules,
    onMarkModuleRead,
    pdfInfo,
    safeExternalUrl,
    subjectFilter,
    subjects,
  ]);

  const fullscreenEmbedUrl =
    activeType === 'pdf' && pdfInfo?.isValidUrl
      ? pdfInfo.embedUrl
      : activeType === 'tautan' && linkPreviewEmbedUrl
      ? linkPreviewEmbedUrl
      : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="materi-modal-title"
    >
      {/* Fullscreen Viewer Overlay */}
      {isFullscreenViewer && activeModule && fullscreenEmbedUrl && (
        <div className="fixed inset-0 z-[70] flex flex-col bg-slate-950 text-white">
          <div className="px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-900 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="w-5 h-5 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <h3 className="text-sm font-bold truncate">{activeModule.title}</h3>
                <p className="text-[11px] text-slate-400 truncate">
                  {activeModule.subject} · Mode Layar Penuh
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isCompleted}
                onClick={() => onMarkModuleRead(activeModule.id, activeModule.title)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold ${
                  isCompleted
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isCompleted ? 'Sudah Dibaca' : 'Tandai Dibaca (+25 XP)'}</span>
              </button>
              <a
                href={
                  activeType === 'pdf' && pdfInfo?.openUrl
                    ? pdfInfo.openUrl
                    : fullscreenEmbedUrl
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 text-slate-200 hover:bg-slate-800"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tab Baru</span>
              </a>
              <button
                type="button"
                onClick={() => setIsFullscreenViewer(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
              >
                <Minimize2 className="w-4 h-4" />
                <span>Keluar [B / Esc]</span>
              </button>
            </div>
          </div>
          <div className="flex-1 bg-slate-900">
            <iframe
              src={fullscreenEmbedUrl}
              title={activeModule.title}
              className="w-full h-full border-0"
              allow="autoplay; fullscreen"
              allowFullScreen
            />
          </div>
        </div>
      )}

      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="materi-modal-title"
                className="text-lg font-bold text-slate-900 dark:text-white truncate"
              >
                Papan Materi Digital
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Modul Teks, Dokumen PDF &amp; Tautan Interaktif · Progres{' '}
                <span className="font-mono tabular-nums font-semibold">
                  {completedModuleIds.length}/{modules.length}
                </span>{' '}
                materi selesai
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {role === 'guru' && (
              <button
                type="button"
                onClick={onOpenTeacherDashboard}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
              >
                <Settings2 className="w-4 h-4" />
                <span>Kelola Materi</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Papan Materi"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Subject Filter Bar */}
        <div className="px-6 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex items-center gap-2 overflow-x-auto shrink-0">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1 whitespace-nowrap">
            Filter Mata Pelajaran:
          </span>
          {subjects.map((subj) => {
            const active = subj === subjectFilter;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => {
                  setSubjectFilter(subj);
                  const firstMatch =
                    subj === 'Semua'
                      ? modules[0]
                      : modules.find((m) => m.subject === subj);
                  if (firstMatch) setSelectedModuleId(firstMatch.id);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {subj}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Filtered Module List */}
          <aside className="lg:col-span-4 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
              Daftar Materi ({filteredModules.length})
            </h3>
            {filteredModules.map((mod) => {
              const active = activeModule?.id === mod.id;
              const done = completedModuleIds.includes(mod.id);
              const modType = getModuleType(mod);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setSelectedModuleId(mod.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate">
                      {mod.subject} · {getTypeLabel(modType)}
                    </span>
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <span className="font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                        +25 XP
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                    {mod.title}
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Right: Editorial Reading Pane + Integrated PDF / Link Viewer */}
          <main className="lg:col-span-8">
            {!activeModule ? (
              <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                Belum ada modul materi yang sesuai filter.
              </div>
            ) : (
              <article className="space-y-5">
                <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {activeModule.subject} · {getTypeLabel(activeType)} ·{' '}
                      {activeModule.readMinutes} mnt
                    </p>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                      {activeModule.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeModule.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isCompleted}
                    onClick={() =>
                      onMarkModuleRead(activeModule.id, activeModule.title)
                    }
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                      isCompleted
                        ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 cursor-default'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                    }`}
                  >
                    {isCompleted ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Sudah Dibaca (+25 XP)</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Tandai Sudah Dibaca (+25 XP)</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Integrated PDF Viewer */}
                {activeType === 'pdf' && pdfInfo?.isValidUrl && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-950 overflow-hidden shadow-inner">
                    <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                      <span className="flex items-center gap-2 font-semibold">
                        <FileText className="w-4 h-4 text-emerald-400" />
                        <span>
                          {pdfInfo.isGoogleDrive
                            ? 'Google Drive PDF Preview'
                            : 'PDF Viewer Terintegrasi'}
                        </span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsFullscreenViewer(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Buka Layar Penuh</span>
                        </button>
                        <a
                          href={pdfInfo.openUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-700 text-slate-200 hover:bg-slate-800"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Tab Baru</span>
                        </a>
                      </div>
                    </div>
                    <div className="w-full h-[420px] sm:h-[480px] bg-slate-900">
                      <iframe
                        src={pdfInfo.embedUrl}
                        title={activeModule.title}
                        className="w-full h-full border-0"
                        allow="autoplay; fullscreen"
                        allowFullScreen
                      />
                    </div>
                  </div>
                )}

                {/* Interactive Link Viewer */}
                {activeType === 'tautan' && safeExternalUrl && (
                  <div className="space-y-3">
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                          <Globe className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            Tautan Media / Simulasi Interaktif
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate max-w-xs sm:max-w-md">
                            {safeExternalUrl}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setIsFullscreenViewer(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Buka Layar Penuh</span>
                        </button>
                        <a
                          href={safeExternalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Buka Tautan</span>
                        </a>
                      </div>
                    </div>

                    {showLinkEmbed && (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-950">
                        <div className="px-4 py-2 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                          <span>Pratinjau Tautan (Jika tidak tampil, klik &ldquo;Buka Tautan&rdquo;)</span>
                          <button
                            type="button"
                            onClick={() => setShowLinkEmbed(false)}
                            className="font-semibold hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                          >
                            Sembunyikan Pratinjau
                          </button>
                        </div>
                        <iframe
                          src={linkPreviewEmbedUrl}
                          title={activeModule.title}
                          className="w-full h-[380px] border-0 bg-white"
                          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                          allow="autoplay; fullscreen"
                          allowFullScreen
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Text Content */}
                {activeModule.content && (
                  <div className="space-y-4">
                    {renderFormattedContent(activeModule.content)}
                  </div>
                )}

                {activeModule.sections && activeModule.sections.length > 0 && (
                  <div className="space-y-4 pt-2">
                    {activeModule.sections.map((sec, idx) => (
                      <section key={idx} className="space-y-2.5">
                        {sec.formula && (
                          <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-sm font-semibold text-slate-900 dark:text-sky-300">
                            {sec.formula}
                          </div>
                        )}
                        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-sm text-emerald-900 dark:text-emerald-200">
                          <strong className="font-semibold">Inti Materi:</strong>{' '}
                          {sec.keyPoint}
                        </div>
                      </section>
                    ))}
                  </div>
                )}

                {/* External Reference Link for Text Modules */}
                {activeType === 'teks' && safeExternalUrl && (
                  <div className="pt-2">
                    <a
                      href={safeExternalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-emerald-500 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4 text-emerald-500" />
                      <span>Buka Link Referensi / PDF</span>
                    </a>
                  </div>
                )}
              </article>
            )}
          </main>
        </div>

        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <span>
            [D-Pad Atas/Bawah] Pilih Materi · [D-Pad Kanan] Layar Penuh · [A] Tandai Dibaca (+25 XP)
          </span>
          <span>[LB/RB] Filter Mapel · [B / Esc] Tutup</span>
        </div>
      </div>
    </div>
  );
};
