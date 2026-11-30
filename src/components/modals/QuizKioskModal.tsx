import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  History,
  RotateCcw,
  Settings2,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { GamepadButtonEvent } from '../../hooks/useGamepad';
import {
  QuizHistoryEntry,
  QuizQuestion,
  UserProfile,
} from '../../types/classroom';
import { soundFX } from '../../utils/sound';

interface QuizKioskModalProps {
  profile: UserProfile;
  questions: QuizQuestion[];
  quizHistory: QuizHistoryEntry[];
  onCompleteQuiz: (entry: QuizHistoryEntry) => void;
  onOpenTeacherDashboard: () => void;
  lastGamepadEvent: { btn: GamepadButtonEvent; seq: number } | null;
  onClose: () => void;
}

export const QuizKioskModal: React.FC<QuizKioskModalProps> = ({
  profile,
  questions,
  quizHistory,
  onCompleteQuiz,
  onOpenTeacherDashboard,
  lastGamepadEvent,
  onClose,
}) => {
  const [viewMode, setViewMode] = useState<'quiz' | 'history'>('quiz');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [focusedOption, setFocusedOption] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const safeIndex = Math.min(currentIndex, Math.max(0, questions.length - 1));
  const currentQuestion = questions[safeIndex];
  const chosenIndex = currentQuestion
    ? selectedAnswers[currentQuestion.id]
    : undefined;

  useEffect(() => {
    setImgFailed(false);
  }, [currentQuestion?.id]);

  const finishQuiz = (finalAnswers: Record<string, number>) => {
    const correctCount = questions.reduce(
      (acc, q) => (finalAnswers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const wrongCount = questions.length - correctCount;
    const earnedXp = questions.reduce(
      (acc, q) =>
        finalAnswers[q.id] === q.correctIndex ? acc + (q.points || 20) : acc,
      0
    );
    const totalPoints = questions.reduce((acc, q) => acc + (q.points || 20), 0);
    const score = totalPoints
      ? Math.round((earnedXp / totalPoints) * 100)
      : 0;

    if (score >= 60) {
      soundFX.playCorrect();
    } else {
      soundFX.playInteract();
    }

    const now = new Date();
    const entry: QuizHistoryEntry = {
      id: `hist-${now.getTime()}`,
      studentName: profile.name,
      className: profile.className,
      score,
      correctCount,
      wrongCount,
      totalQuestions: questions.length,
      earnedXp,
      completedAtIso: now.toISOString(),
      completedAtLabel: now.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
      timestamp: now.getTime(),
    };

    onCompleteQuiz(entry);
    setFinished(true);
  };

  const handleSelectOption = (optionIdx: number) => {
    if (!currentQuestion || finished) return;
    soundFX.playInteract();
    const updated = { ...selectedAnswers, [currentQuestion.id]: optionIdx };
    setSelectedAnswers(updated);
    setFocusedOption(optionIdx);
  };

  const handleNextOrFinish = (overrideAnswers?: Record<string, number>) => {
    const answersToUse = overrideAnswers ?? selectedAnswers;
    if (!currentQuestion || answersToUse[currentQuestion.id] === undefined) return;

    if (safeIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setFocusedOption(0);
    } else {
      finishQuiz(answersToUse);
    }
  };

  const restartQuiz = () => {
    setViewMode('quiz');
    setCurrentIndex(0);
    setFocusedOption(0);
    setSelectedAnswers({});
    setFinished(false);
  };

  // Gamepad controls inside Quiz Kiosk
  useEffect(() => {
    if (!lastGamepadEvent) return;
    const { btn } = lastGamepadEvent;

    if (viewMode === 'history') {
      if (btn === 'LB' || btn === 'RB') setViewMode('quiz');
      return;
    }

    if (!currentQuestion) return;

    if (finished) {
      if (btn === 'A') restartQuiz();
      else if (btn === 'LB' || btn === 'RB') setViewMode('history');
      return;
    }

    if (btn === 'UP') {
      setFocusedOption(
        (o) => (o - 1 + currentQuestion.options.length) % currentQuestion.options.length
      );
    } else if (btn === 'DOWN') {
      setFocusedOption((o) => (o + 1) % currentQuestion.options.length);
    } else if (btn === 'LB' && safeIndex > 0) {
      setCurrentIndex((i) => i - 1);
      setFocusedOption(0);
    } else if (btn === 'RB' && chosenIndex !== undefined) {
      handleNextOrFinish();
    } else if (btn === 'A') {
      if (chosenIndex !== focusedOption) {
        handleSelectOption(focusedOption);
      } else {
        handleNextOrFinish();
      }
    } else if (btn === 'RIGHT' && chosenIndex !== undefined) {
      handleNextOrFinish();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastGamepadEvent, viewMode, finished, focusedOption, chosenIndex, currentIndex]);

  // Keyboard shortcuts (1-4, Arrows, Enter)
  useEffect(() => {
    if (viewMode !== 'quiz') return;
    const onKey = (e: KeyboardEvent) => {
      if (finished) {
        if (e.key === 'Enter') restartQuiz();
        return;
      }
      if (!currentQuestion) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < currentQuestion.options.length) {
          handleSelectOption(idx);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedOption(
          (o) => (o - 1 + currentQuestion.options.length) % currentQuestion.options.length
        );
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedOption((o) => (o + 1) % currentQuestion.options.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (chosenIndex !== undefined) {
          handleNextOrFinish();
        } else {
          handleSelectOption(focusedOption);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, finished, focusedOption, chosenIndex, currentIndex]);

  const correctCount = questions.reduce(
    (acc, q) => (selectedAnswers[q.id] === q.correctIndex ? acc + 1 : acc),
    0
  );
  const wrongCount = questions.length - correctCount;
  const earnedXP = questions.reduce(
    (acc, q) =>
      selectedAnswers[q.id] === q.correctIndex ? acc + (q.points || 20) : acc,
    0
  );
  const totalXP = questions.reduce((acc, q) => acc + (q.points || 20), 0);
  const finalScore = totalXP ? Math.round((earnedXP / totalXP) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kuis-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="kuis-modal-title"
                className="text-lg font-bold text-slate-900 dark:text-white truncate"
              >
                Kios Kuis &amp; Ujian Interaktif
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Total Soal:{' '}
                <span className="font-mono tabular-nums">{questions.length}</span> ·{' '}
                <span className="font-mono tabular-nums">{totalXP} XP</span>
                {quizHistory.length > 0 && (
                  <>
                    {' '}
                    · Riwayat:{' '}
                    <span className="font-mono tabular-nums">
                      {quizHistory.length}x dikerjakan
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setViewMode((m) => (m === 'quiz' ? 'history' : 'quiz'))
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                viewMode === 'history'
                  ? 'border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>{viewMode === 'history' ? 'Kembali ke Kuis' : 'Riwayat'}</span>
            </button>

            {profile.role === 'guru' && (
              <button
                type="button"
                onClick={onOpenTeacherDashboard}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
              >
                <Settings2 className="w-4 h-4" />
                <span className="hidden sm:inline">Kelola Soal</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Kios Kuis"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {viewMode === 'history' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Riwayat Pengerjaan Kuis ({quizHistory.length})
                </h3>
              </div>

              {quizHistory.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                  Belum ada riwayat pengerjaan kuis yang tercatat.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {quizHistory.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-0.5">
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          {item.studentName} · {item.className}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {item.completedAtLabel} · Benar{' '}
                          <span className="font-mono tabular-nums font-semibold">
                            {item.correctCount}/{item.totalQuestions}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 font-mono tabular-nums">
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                          +{item.earnedXp} XP
                        </span>
                        <span className="text-lg font-extrabold text-sky-600 dark:text-sky-400">
                          Skor {item.score}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : questions.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
              Belum ada soal kuis. Guru dapat menambahkan soal melalui Dashboard Mode Guru.
            </div>
          ) : finished ? (
            /* Layar Hasil Kuis & Rincian Pembahasan Semua Soal */
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                  <Trophy className="w-8 h-8" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Hasil Kuis · {profile.name} ({profile.className})
                  </p>
                  <h3 className="text-4xl font-mono font-extrabold tabular-nums text-sky-600 dark:text-sky-400 mt-1">
                    Skor {finalScore}
                  </h3>
                </div>

                <div className="grid grid-cols-3 gap-3 max-w-md mx-auto pt-2">
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Benar
                    </div>
                    <div className="text-lg font-mono font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {correctCount}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Salah
                    </div>
                    <div className="text-lg font-mono font-extrabold tabular-nums text-rose-600 dark:text-rose-400">
                      {wrongCount}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      XP Didapat
                    </div>
                    <div className="text-lg font-mono font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
                      +{earnedXP}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={restartQuiz}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Kerjakan Ulang [A]</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Kembali ke Kelas [B]
                  </button>
                </div>
              </div>

              {/* Rincian Pembahasan Setiap Soal */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Rincian Pembahasan ({questions.length} Soal)
                </h4>
                {questions.map((q, idx) => {
                  const userChoice = selectedAnswers[q.id];
                  const isCorrect = userChoice === q.correctIndex;
                  return (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/30 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          <span className="font-mono text-xs text-slate-500 mr-1.5">
                            #{idx + 1}
                          </span>
                          {q.question}
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 ${
                            isCorrect
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {isCorrect ? (
                            <>
                              <CheckCircle2 className="w-4 h-4" />
                              <span>+{q.points || 20} XP</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4" />
                              <span>Salah</span>
                            </>
                          )}
                        </span>
                      </div>

                      <div className="text-xs space-y-1">
                        <p className="text-slate-600 dark:text-slate-300">
                          Jawabanmu:{' '}
                          <strong
                            className={
                              isCorrect
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }
                          >
                            {userChoice !== undefined
                              ? `${String.fromCharCode(65 + userChoice)}. ${q.options[userChoice]}`
                              : 'Tidak dijawab'}
                          </strong>
                        </p>
                        {!isCorrect && (
                          <p className="text-emerald-700 dark:text-emerald-300">
                            Kunci Benar:{' '}
                            <strong>
                              {String.fromCharCode(65 + q.correctIndex)}.{' '}
                              {q.options[q.correctIndex]}
                            </strong>
                          </p>
                        )}
                        <p className="text-slate-500 dark:text-slate-400 pt-1">
                          <strong className="text-slate-700 dark:text-slate-200">
                            Pembahasan:
                          </strong>{' '}
                          {q.explanation}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : currentQuestion ? (
            /* Active Question View */
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {currentQuestion.subject} ·{' '}
                    <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                      {currentQuestion.points || 20} XP
                    </span>
                  </span>
                  <span className="font-mono tabular-nums font-semibold">
                    Soal {safeIndex + 1} / {questions.length}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-500 transition-all duration-200"
                    style={{
                      width: `${((safeIndex + 1) / questions.length) * 100}%`,
                    }}
                  />
                </div>
              </div>

              {currentQuestion.imageUrl && !imgFailed && (
                <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 max-h-56 flex items-center justify-center">
                  <img
                    src={currentQuestion.imageUrl}
                    alt={`Ilustrasi soal ${safeIndex + 1}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="max-h-56 w-auto object-contain"
                  />
                </div>
              )}

              <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
                {currentQuestion.question}
              </h3>

              <div className="space-y-2.5">
                {currentQuestion.options.map((option, idx) => {
                  const isFocused = idx === focusedOption;
                  const isSelected = chosenIndex === idx;

                  let styleClass =
                    'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600';

                  if (isSelected) {
                    styleClass =
                      'border-amber-500 bg-amber-500/15 ring-2 ring-amber-500/35 text-slate-900 dark:text-white';
                  } else if (isFocused) {
                    styleClass =
                      'border-sky-500 bg-sky-500/10 ring-2 ring-sky-500/30 text-slate-900 dark:text-white';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      onMouseEnter={() => setFocusedOption(idx)}
                      className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border text-left text-sm font-medium transition-colors cursor-pointer ${styleClass}`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-7 h-7 rounded-lg border font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span>{option}</span>
                      </div>
                      {isSelected && (
                        <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                          Dipilih
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 flex items-center justify-between gap-4">
                <button
                  type="button"
                  disabled={safeIndex === 0}
                  onClick={() => {
                    if (safeIndex > 0) {
                      setCurrentIndex((i) => i - 1);
                      setFocusedOption(0);
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  Sebelumnya
                </button>

                <button
                  type="button"
                  disabled={chosenIndex === undefined}
                  onClick={() => handleNextOrFinish()}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white disabled:text-slate-500 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {safeIndex + 1 < questions.length
                    ? 'Soal Berikutnya [A / Enter]'
                    : 'Selesai & Lihat Nilai [A / Enter]'}
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <span>[D-Pad / 1-4] Pilih Jawaban · [A / Enter] Lanjut</span>
          <span>[B / Esc] Tutup Kios</span>
        </div>
      </div>
    </div>
  );
};
