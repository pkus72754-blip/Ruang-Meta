import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  MonitorPlay,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  SkipBack,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react';
import { GamepadButtonEvent } from '../../hooks/useGamepad';
import { UserRole, VideoLesson } from '../../types/classroom';
import { parseVideoSourceUrl } from '../../utils/media';

interface SmartboardModalProps {
  role: UserRole;
  lessons: VideoLesson[];
  watchedVideoIds: string[];
  onMarkVideoWatched: (videoId: string, title: string) => void;
  onOpenTeacherDashboard: () => void;
  lastGamepadEvent: { btn: GamepadButtonEvent; seq: number } | null;
  onClose: () => void;
}

export const SmartboardModal: React.FC<SmartboardModalProps> = ({
  role,
  lessons,
  watchedVideoIds,
  onMarkVideoWatched,
  onOpenTeacherDashboard,
  lastGamepadEvent,
  onClose,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 1.5>(1);

  const safeIndex = Math.min(selectedIndex, Math.max(0, lessons.length - 1));
  const lesson = lessons[safeIndex];
  const isWatched = lesson ? watchedVideoIds.includes(lesson.id) : false;

  const videoParsed = useMemo(
    () => parseVideoSourceUrl(lesson?.youtubeUrl || lesson?.customVideoUrl || ''),
    [lesson]
  );

  const hasSlides = Boolean(lesson?.slides && lesson.slides.length > 0);
  const isEmbedVideo =
    (videoParsed.kind === 'youtube' || videoParsed.kind === 'gdrive') &&
    Boolean(videoParsed.embedUrl);
  const isDirectVideo =
    videoParsed.kind === 'direct-video' && Boolean(videoParsed.directVideoUrl);

  // Fallback interactive slide timer when no embedded or direct video URL
  useEffect(() => {
    if (!isPlaying || !lesson || isEmbedVideo || isDirectVideo) return;
    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.25 * speed;
        if (next >= lesson.durationSec) {
          setIsPlaying(false);
          return lesson.durationSec;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [isDirectVideo, isEmbedVideo, isPlaying, lesson, speed]);

  // Gamepad controls inside Smartboard
  useEffect(() => {
    if (!lastGamepadEvent || lessons.length === 0 || !lesson) return;
    const { btn } = lastGamepadEvent;
    if (btn === 'A') {
      if (!isWatched) {
        onMarkVideoWatched(lesson.id, lesson.title);
      } else if (!isEmbedVideo && !isDirectVideo) {
        setIsPlaying((p) => !p);
      }
    } else if (btn === 'UP' || btn === 'LB') {
      setSelectedIndex((i) => {
        const next = (i - 1 + lessons.length) % lessons.length;
        setCurrentTime(0);
        setIsPlaying(true);
        return next;
      });
    } else if (btn === 'DOWN' || btn === 'RB') {
      setSelectedIndex((i) => {
        const next = (i + 1) % lessons.length;
        setCurrentTime(0);
        setIsPlaying(true);
        return next;
      });
    } else if (btn === 'LEFT' && !isEmbedVideo && !isDirectVideo) {
      setCurrentTime((t) => Math.max(0, t - 5));
    } else if (btn === 'RIGHT' && !isEmbedVideo && !isDirectVideo) {
      setCurrentTime((t) => Math.min(lesson.durationSec, t + 5));
    }
  }, [
    isDirectVideo,
    isEmbedVideo,
    isWatched,
    lastGamepadEvent,
    lesson,
    lessons.length,
    onMarkVideoWatched,
  ]);

  const activeSlide = useMemo(() => {
    if (!lesson?.slides || lesson.slides.length === 0) return null;
    let found = lesson.slides[0];
    for (const slide of lesson.slides) {
      if (currentTime >= slide.timestampSec) {
        found = slide;
      }
    }
    return found;
  }, [currentTime, lesson]);

  const formatTime = (sec: number) => {
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="smartboard-modal-title"
    >
      <div className="w-full max-w-6xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        {/* Digital Whiteboard Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <MonitorPlay className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="smartboard-modal-title"
                className="text-lg font-bold text-slate-900 dark:text-white truncate"
              >
                Smartboard Video Pembelajaran
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Papan Tulis Digital · Progres{' '}
                <span className="font-mono tabular-nums font-semibold">
                  {watchedVideoIds.length}/{lessons.length}
                </span>{' '}
                video selesai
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
                <span>Kelola Video</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Smartboard"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body: Playlist on LEFT, YouTube Embed Player on RIGHT */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT: Daftar Video dari Guru */}
          <aside className="lg:col-span-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Daftar Video Pembelajaran ({lessons.length})
            </h3>
            <div className="space-y-2.5">
              {lessons.map((item, idx) => {
                const active = idx === safeIndex;
                const watched = watchedVideoIds.includes(item.id);
                const parsed = parseVideoSourceUrl(
                  item.youtubeUrl || item.customVideoUrl || ''
                );
                const sourceTag =
                  parsed.kind === 'youtube'
                    ? ' · YouTube'
                    : parsed.kind === 'gdrive'
                    ? ' · Google Drive'
                    : parsed.kind === 'direct-video'
                    ? ' · Video MP4'
                    : '';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedIndex(idx);
                      setCurrentTime(0);
                      setIsPlaying(true);
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'border-sky-500 bg-sky-500/10'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-sky-600 dark:text-sky-400 font-medium">
                        {item.subject}
                        {sourceTag}
                      </span>
                      {watched ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <span className="font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                          +30 XP
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* RIGHT: Responsive Video Player & Mark Watched */}
          <main className="lg:col-span-8 space-y-4">
            {!lesson ? (
              <div className="aspect-video rounded-xl border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                Belum ada video pembelajaran di daftar.
              </div>
            ) : videoParsed.kind === 'youtube' && videoParsed.embedUrl ? (
              <div className="aspect-video rounded-xl overflow-hidden bg-slate-950 border-4 border-slate-800 dark:border-slate-700 shadow-inner">
                <iframe
                  src={videoParsed.embedUrl}
                  title={lesson.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : videoParsed.kind === 'gdrive' && videoParsed.embedUrl ? (
              <div className="rounded-xl overflow-hidden bg-slate-950 border-4 border-slate-800 dark:border-slate-700 shadow-inner">
                <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-300">
                  <span className="font-semibold text-sky-400">
                    Google Drive Video Player
                  </span>
                  {videoParsed.openUrl && (
                    <a
                      href={videoParsed.openUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-700 text-slate-200 hover:bg-slate-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Buka di Google Drive</span>
                    </a>
                  )}
                </div>
                <div className="aspect-video bg-slate-950">
                  <iframe
                    src={videoParsed.embedUrl}
                    title={lesson.title}
                    className="w-full h-full border-0"
                    allow="autoplay; fullscreen"
                    allowFullScreen
                  />
                </div>
              </div>
            ) : isDirectVideo && videoParsed.directVideoUrl ? (
              <div className="aspect-video rounded-xl overflow-hidden bg-slate-950 border-4 border-slate-800 dark:border-slate-700">
                <video
                  src={videoParsed.directVideoUrl}
                  controls
                  className="w-full h-full object-contain"
                />
              </div>
            ) : videoParsed.kind === 'external' && videoParsed.openUrl ? (
              <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    Tautan Video Eksternal
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Klik tombol di samping untuk membuka video di tab baru.
                  </p>
                </div>
                <a
                  href={videoParsed.openUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white shrink-0"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Tonton Video</span>
                </a>
              </div>
            ) : (
              <div className="rounded-xl overflow-hidden bg-slate-950 border-4 border-slate-800 text-slate-100">
                <div className="relative aspect-video p-6 sm:p-8 flex flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-950 to-sky-950/50">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold text-sky-400">
                      {lesson.subject}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-400">
                      {formatTime(currentTime)} / {formatTime(lesson.durationSec)}
                    </span>
                  </div>

                  {hasSlides && activeSlide ? (
                    <div className="my-auto space-y-3 py-3">
                      <h3 className="text-lg sm:text-2xl font-bold text-white leading-snug">
                        {activeSlide.heading}
                      </h3>
                      <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
                        {activeSlide.bullets.map((b, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-sky-400 font-bold">•</span>
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="my-auto text-center space-y-2">
                      <h3 className="text-xl font-bold text-white">{lesson.title}</h3>
                      <p className="text-sm text-slate-300 max-w-md mx-auto">
                        {lesson.summary}
                      </p>
                    </div>
                  )}

                  {activeSlide && (
                    <div className="px-3.5 py-2 rounded-lg bg-slate-900/90 border border-slate-800 text-xs text-sky-100">
                      {activeSlide.caption}
                    </div>
                  )}
                </div>

                <div className="px-4 py-3 bg-slate-900 border-t border-slate-800 space-y-2.5">
                  <input
                    type="range"
                    min={0}
                    max={lesson.durationSec}
                    step={0.5}
                    value={currentTime}
                    onChange={(e) => setCurrentTime(Number(e.target.value))}
                    aria-label="Linimasa Video"
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsPlaying((p) => !p)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="w-3.5 h-3.5" />
                            <span>Jeda</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            <span>Putar</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCurrentTime((t) => Math.max(0, t - 5))}
                        aria-label="Mundur 5 detik"
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                      >
                        <SkipBack className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentTime((t) => Math.min(lesson.durationSec, t + 5))
                        }
                        aria-label="Maju 5 detik"
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                      >
                        <SkipForward className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentTime(0);
                          setIsPlaying(true);
                        }}
                        aria-label="Ulangi Video"
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSpeed((s) => (s === 1 ? 1.5 : 1))}
                      className="px-2.5 py-1 rounded-md text-xs font-mono font-semibold bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                    >
                      {speed}x
                    </button>
                  </div>
                </div>
              </div>
            )}

            {lesson && (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                    {lesson.subject} · Instruktur: {lesson.instructor}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {lesson.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {lesson.summary}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isWatched}
                  onClick={() => onMarkVideoWatched(lesson.id, lesson.title)}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                    isWatched
                      ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 cursor-default'
                      : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                  }`}
                >
                  {isWatched ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Selesai Ditonton (+30 XP)</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Tandai Selesai Ditonton (+30 XP)</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </main>
        </div>

        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <span>[D-Pad Atas/Bawah] Pilih Video · [A] Tandai Selesai (+30 XP)</span>
          <span>[B / Esc] Tutup Smartboard</span>
        </div>
      </div>
    </div>
  );
};
