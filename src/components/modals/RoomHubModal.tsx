import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clapperboard,
  Cpu,
  ExternalLink,
  FileText,
  FlaskConical,
  Globe,
  Library,
  Maximize2,
  Microscope,
  Minimize2,
  MonitorPlay,
  Plus,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { SCHOOL_ROOMS } from '../../data/defaultContent';
import { GamepadButtonEvent } from '../../hooks/useGamepad';
import {
  ClassMaterialItem,
  ContentType,
  LearningRoomId,
  UserRole,
} from '../../types/classroom';
import {
  normalizeSafeUrl,
  parsePdfOrDriveUrl,
  parseVideoSourceUrl,
} from '../../utils/media';

interface RoomHubModalProps {
  roomId: Exclude<LearningRoomId, 'kelas'>;
  role: UserRole;
  materials: ClassMaterialItem[];
  watchedVideoIds: string[];
  completedModuleIds: string[];
  onMarkVideoWatched: (videoId: string, title: string) => void;
  onMarkModuleRead: (moduleId: string, title: string) => void;
  onOpenTeacherDashboardForRoom: (roomId: LearningRoomId) => void;
  onOpenQuizZone?: () => void;
  lastGamepadEvent: { btn: GamepadButtonEvent; seq: number } | null;
  backInterceptorRef?: React.MutableRefObject<(() => boolean) | null>;
  onClose: () => void;
}

const ROOM_ICONS: Record<Exclude<LearningRoomId, 'kelas'>, React.ReactNode> = {
  'lab-komputer': <Cpu className="w-5 h-5" />,
  perpustakaan: <Library className="w-5 h-5" />,
  'lab-biologi': <Microscope className="w-5 h-5" />,
  'lab-kimia': <FlaskConical className="w-5 h-5" />,
  'kelas-multimedia': <Clapperboard className="w-5 h-5" />,
};

const TYPE_META: Record<ContentType, { label: string; shortLabel: string }> = {
  video: { label: 'Video Pembelajaran', shortLabel: 'Video' },
  teks: { label: 'Modul Materi', shortLabel: 'Materi' },
  pdf: { label: 'Dokumen PDF', shortLabel: 'PDF' },
  tautan: { label: 'Link URL', shortLabel: 'Link URL' },
};

function renderFormattedText(text: string) {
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
              <span className="text-sky-500 font-bold mt-0.5">•</span>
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
                <span className="text-sky-500 font-bold mt-0.5">•</span>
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

export const RoomHubModal: React.FC<RoomHubModalProps> = ({
  roomId,
  role,
  materials,
  watchedVideoIds,
  completedModuleIds,
  onMarkVideoWatched,
  onMarkModuleRead,
  onOpenTeacherDashboardForRoom,
  onOpenQuizZone,
  lastGamepadEvent,
  backInterceptorRef,
  onClose,
}) => {
  const roomMeta =
    SCHOOL_ROOMS.find((r) => r.id === roomId) ?? SCHOOL_ROOMS[1];

  const [typeFilter, setTypeFilter] = useState<'semua' | ContentType>('semua');
  const [includeGeneral, setIncludeGeneral] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isFullscreenViewer, setIsFullscreenViewer] = useState(false);
  const [showLinkEmbed, setShowLinkEmbed] = useState(true);

  const roomMaterials = useMemo(() => {
    return materials.filter((item) => {
      const target = item.roomId ?? 'kelas';
      if (target === roomId || target === 'semua') return true;
      if (includeGeneral && target === 'kelas') return true;
      return false;
    });
  }, [includeGeneral, materials, roomId]);

  const filteredMaterials = useMemo(() => {
    if (typeFilter === 'semua') return roomMaterials;
    return roomMaterials.filter((item) => item.contentType === typeFilter);
  }, [roomMaterials, typeFilter]);

  const activeItem = useMemo(() => {
    if (filteredMaterials.length === 0) return null;
    const found = filteredMaterials.find((m) => m.id === selectedId);
    return found ?? filteredMaterials[0];
  }, [filteredMaterials, selectedId]);

  const isCompleted = activeItem
    ? activeItem.contentType === 'video'
      ? watchedVideoIds.includes(activeItem.id)
      : completedModuleIds.includes(activeItem.id)
    : false;

  const videoParsed = useMemo(() => {
    if (!activeItem || activeItem.contentType !== 'video') return null;
    return parseVideoSourceUrl(
      activeItem.youtubeUrl || activeItem.externalUrl || ''
    );
  }, [activeItem]);

  const pdfParsed = useMemo(() => {
    if (!activeItem) return null;
    const rawPdf =
      activeItem.pdfUrl ||
      (activeItem.contentType === 'pdf' ? activeItem.externalUrl : '');
    if (!rawPdf) return null;
    return parsePdfOrDriveUrl(rawPdf);
  }, [activeItem]);

  const safeExternalUrl = useMemo(() => {
    if (!activeItem) return '';
    return normalizeSafeUrl(activeItem.externalUrl || activeItem.pdfUrl || '');
  }, [activeItem]);

  const externalDriveParsed = useMemo(() => {
    if (!safeExternalUrl) return null;
    return parsePdfOrDriveUrl(safeExternalUrl);
  }, [safeExternalUrl]);

  const linkPreviewEmbedUrl =
    externalDriveParsed?.isGoogleDrive && externalDriveParsed.embedUrl
      ? externalDriveParsed.embedUrl
      : safeExternalUrl;

  const fullscreenEmbedUrl =
    activeItem?.contentType === 'video' &&
    videoParsed?.kind === 'gdrive' &&
    videoParsed.embedUrl
      ? videoParsed.embedUrl
      : activeItem?.contentType === 'pdf' && pdfParsed?.isValidUrl
      ? pdfParsed.embedUrl
      : activeItem?.contentType === 'tautan' && linkPreviewEmbedUrl
      ? linkPreviewEmbedUrl
      : '';

  useEffect(() => {
    setIsFullscreenViewer(false);
    setShowLinkEmbed(true);
  }, [activeItem?.id]);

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

  const handleMarkDone = () => {
    if (!activeItem || isCompleted) return;
    if (activeItem.contentType === 'video') {
      onMarkVideoWatched(activeItem.id, activeItem.title);
    } else {
      onMarkModuleRead(activeItem.id, activeItem.title);
    }
  };

  // Gamepad controls inside RoomHubModal
  useEffect(() => {
    if (!lastGamepadEvent) return;
    const { btn } = lastGamepadEvent;

    if (isFullscreenViewer) {
      if (btn === 'A' && activeItem && !isCompleted) {
        handleMarkDone();
      } else if (btn === 'Y') {
        setIsFullscreenViewer(false);
      }
      return;
    }

    const filterOrder: Array<'semua' | ContentType> = [
      'semua',
      'video',
      'teks',
      'pdf',
      'tautan',
    ];

    if (btn === 'LB' || btn === 'RB') {
      const idx = filterOrder.indexOf(typeFilter);
      const next =
        btn === 'LB'
          ? filterOrder[(idx - 1 + filterOrder.length) % filterOrder.length]
          : filterOrder[(idx + 1) % filterOrder.length];
      setTypeFilter(next);
      return;
    }

    if (filteredMaterials.length === 0 || !activeItem) return;
    const currentIdx = filteredMaterials.findIndex((m) => m.id === activeItem.id);

    if (btn === 'UP') {
      const prev =
        filteredMaterials[
          (currentIdx - 1 + filteredMaterials.length) % filteredMaterials.length
        ];
      if (prev) setSelectedId(prev.id);
    } else if (btn === 'DOWN') {
      const next =
        filteredMaterials[(currentIdx + 1) % filteredMaterials.length];
      if (next) setSelectedId(next.id);
    } else if (btn === 'RIGHT' && fullscreenEmbedUrl) {
      setIsFullscreenViewer(true);
    } else if (btn === 'A' && !isCompleted) {
      handleMarkDone();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastGamepadEvent]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-hub-modal-title"
    >
      {/* Fullscreen PDF / External Link Viewer */}
      {isFullscreenViewer && activeItem && fullscreenEmbedUrl && (
        <div className="fixed inset-0 z-[70] flex flex-col bg-slate-950 text-white">
          <div className="px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-900 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="w-5 h-5 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <h3 className="text-sm font-bold truncate">{activeItem.title}</h3>
                <p className="text-[11px] text-slate-400 truncate">
                  {roomMeta.name} · Mode Layar Penuh
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isCompleted}
                onClick={handleMarkDone}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold ${
                  isCompleted
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {activeItem.contentType === 'video'
                    ? isCompleted
                      ? 'Selesai Ditonton'
                      : 'Tandai Selesai (+30 XP)'
                    : isCompleted
                    ? 'Sudah Dibaca'
                    : 'Tandai Dibaca (+25 XP)'}
                </span>
              </button>
              <a
                href={
                  activeItem.contentType === 'video' && videoParsed?.openUrl
                    ? videoParsed.openUrl
                    : activeItem.contentType === 'pdf' && pdfParsed?.openUrl
                    ? pdfParsed.openUrl
                    : safeExternalUrl || fullscreenEmbedUrl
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
              title={activeItem.title}
              className="w-full h-full border-0"
              allow="autoplay; fullscreen"
              allowFullScreen
            />
          </div>
        </div>
      )}

      <div className="w-full max-w-6xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
              style={{ backgroundColor: roomMeta.accentHex }}
            >
              {ROOM_ICONS[roomId]}
            </div>
            <div className="min-w-0">
              <h2
                id="room-hub-modal-title"
                className="text-lg font-extrabold text-slate-900 dark:text-white truncate"
              >
                {roomMeta.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Akses Video, Materi, Dokumen PDF &amp; Link URL ({roomMaterials.length} konten)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {roomId === 'lab-komputer' && onOpenQuizZone && (
              <button
                type="button"
                onClick={onOpenQuizZone}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Buka Kios Kuis</span>
              </button>
            )}
            {role === 'guru' && (
              <button
                type="button"
                onClick={() => onOpenTeacherDashboardForRoom(roomId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Konten ke {roomMeta.shortName}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={`Tutup ${roomMeta.name}`}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Type Filter Bar */}
        <div className="px-6 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                { id: 'semua', label: 'Semua', icon: null },
                { id: 'video', label: 'Video', icon: <MonitorPlay className="w-3.5 h-3.5" /> },
                { id: 'teks', label: 'Materi', icon: <BookOpen className="w-3.5 h-3.5" /> },
                { id: 'pdf', label: 'PDF', icon: <FileText className="w-3.5 h-3.5" /> },
                { id: 'tautan', label: 'Link URL', icon: <Globe className="w-3.5 h-3.5" /> },
              ] as const
            ).map((tab) => {
              const active = typeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIncludeGeneral((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
              includeGeneral
                ? 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {includeGeneral ? '✓ Termasuk Materi Kelas' : '+ Lihat Juga Materi Kelas'}
          </button>
        </div>

        {/* Main Split Layout */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Material List */}
          <aside className="lg:col-span-4 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
              Koleksi {roomMeta.shortName} ({filteredMaterials.length})
            </h3>
            {filteredMaterials.length === 0 ? (
              <div className="p-5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Belum ada {typeFilter === 'semua' ? 'konten' : TYPE_META[typeFilter].shortLabel} khusus untuk {roomMeta.shortName}.
                </p>
                {role === 'guru' ? (
                  <button
                    type="button"
                    onClick={() => onOpenTeacherDashboardForRoom(roomId)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Konten</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIncludeGeneral(true)}
                    className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    Tampilkan materi umum kelas
                  </button>
                )}
              </div>
            ) : (
              filteredMaterials.map((item) => {
                const active = activeItem?.id === item.id;
                const done =
                  item.contentType === 'video'
                    ? watchedVideoIds.includes(item.id)
                    : completedModuleIds.includes(item.id);
                const xpReward = item.contentType === 'video' ? '+30 XP' : '+25 XP';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'border-sky-500 bg-sky-500/10'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="truncate font-medium">
                        {TYPE_META[item.contentType].shortLabel} · {item.subject}
                      </span>
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <span className="font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                          {xpReward}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </div>
                  </button>
                );
              })
            )}
          </aside>

          {/* Right: Direct Viewer (Video / PDF / Link URL / Text) */}
          <main className="lg:col-span-8">
            {!activeItem ? (
              <div className="py-14 text-center text-sm text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                Pilih video, materi, PDF, atau link URL di sisi kiri untuk langsung membukanya.
              </div>
            ) : (
              <article className="space-y-5">
                <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                      {TYPE_META[activeItem.contentType].label} · {activeItem.subject}
                    </p>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                      {activeItem.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeItem.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isCompleted}
                    onClick={handleMarkDone}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                      isCompleted
                        ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 cursor-default'
                        : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                    }`}
                  >
                    {isCompleted ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {activeItem.contentType === 'video'
                            ? 'Selesai Ditonton (+30 XP)'
                            : 'Sudah Dibaca (+25 XP)'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>
                          {activeItem.contentType === 'video'
                            ? 'Tandai Selesai (+30 XP)'
                            : 'Tandai Dibaca (+25 XP)'}
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {/* VIDEO PLAYER */}
                {activeItem.contentType === 'video' && (
                  videoParsed?.kind === 'youtube' && videoParsed.embedUrl ? (
                    <div className="aspect-video rounded-xl overflow-hidden bg-slate-950 border-4 border-slate-800 dark:border-slate-700 shadow-inner">
                      <iframe
                        src={videoParsed.embedUrl}
                        title={activeItem.title}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : videoParsed?.kind === 'gdrive' && videoParsed.embedUrl ? (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-950 overflow-hidden shadow-inner">
                      <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                        <span className="flex items-center gap-2 font-semibold text-sky-400">
                          <MonitorPlay className="w-4 h-4" />
                          <span>Google Drive Video Player</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setIsFullscreenViewer(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                            <span>Layar Penuh</span>
                          </button>
                          {videoParsed.openUrl && (
                            <a
                              href={videoParsed.openUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-700 text-slate-200 hover:bg-slate-800"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Buka di Drive</span>
                            </a>
                          )}
                        </div>
                      </div>
                      <div className="aspect-video bg-slate-950">
                        <iframe
                          src={videoParsed.embedUrl}
                          title={activeItem.title}
                          className="w-full h-full border-0"
                          allow="autoplay; fullscreen"
                          allowFullScreen
                        />
                      </div>
                    </div>
                  ) : videoParsed?.kind === 'direct-video' &&
                    videoParsed.directVideoUrl ? (
                    <div className="aspect-video rounded-xl overflow-hidden bg-slate-950 border-4 border-slate-800 dark:border-slate-700 shadow-inner">
                      <video
                        src={videoParsed.directVideoUrl}
                        controls
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : videoParsed?.openUrl || safeExternalUrl ? (
                    <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-3">
                      <span className="text-sm text-slate-700 dark:text-slate-300">
                        Buka tautan video pembelajaran di tab baru:
                      </span>
                      <a
                        href={videoParsed?.openUrl || safeExternalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white shrink-0"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Tonton Video</span>
                      </a>
                    </div>
                  ) : (
                    <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400">
                      URL video YouTube atau Google Drive belum tersedia untuk video ini.
                    </div>
                  )
                )}

                {/* PDF VIEWER */}
                {activeItem.contentType === 'pdf' && pdfParsed?.isValidUrl && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-950 overflow-hidden shadow-inner">
                    <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                      <span className="flex items-center gap-2 font-semibold">
                        <FileText className="w-4 h-4 text-emerald-400" />
                        <span>
                          {pdfParsed.isGoogleDrive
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
                          <span>Layar Penuh</span>
                        </button>
                        <a
                          href={pdfParsed.openUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-700 text-slate-200 hover:bg-slate-800"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Tab Baru</span>
                        </a>
                      </div>
                    </div>
                    <div className="w-full h-[420px] bg-slate-900">
                      <iframe
                        src={pdfParsed.embedUrl}
                        title={activeItem.title}
                        className="w-full h-full border-0"
                        allow="autoplay; fullscreen"
                        allowFullScreen
                      />
                    </div>
                  </div>
                )}

                {/* LINK URL VIEWER */}
                {activeItem.contentType === 'tautan' && safeExternalUrl && (
                  <div className="space-y-3">
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                          <Globe className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            Tautan Interaktif / Sumber Belajar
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
                          <span>Layar Penuh</span>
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
                          <span>Pratinjau Tautan (Jika situs menolak embed, klik &ldquo;Buka Tautan&rdquo;)</span>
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
                          title={activeItem.title}
                          className="w-full h-[360px] border-0 bg-white"
                          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                          allow="autoplay; fullscreen"
                          allowFullScreen
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* TEXT CONTENT */}
                {activeItem.content && (
                  <div className="space-y-4">
                    {renderFormattedText(activeItem.content)}
                  </div>
                )}

                {/* Reference URL on Text modules */}
                {activeItem.contentType === 'teks' && safeExternalUrl && (
                  <div className="pt-2">
                    <a
                      href={safeExternalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-sky-500 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4 text-sky-500" />
                      <span>Buka Link Referensi / PDF Terkait</span>
                    </a>
                  </div>
                )}
              </article>
            )}
          </main>
        </div>

        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <span>
            [D-Pad Atas/Bawah] Pilih Konten · [LB/RB] Filter Tipe · [A] Tandai Selesai
          </span>
          <span>[B / Esc] Tutup</span>
        </div>
      </div>
    </div>
  );
};
