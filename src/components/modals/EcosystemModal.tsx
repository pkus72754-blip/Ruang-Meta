import React, { useEffect, useRef, useState } from 'react';
import {
  MapPin,
  MessageSquare,
  Navigation,
  Send,
  Users,
  X,
} from 'lucide-react';
import { AVATAR_PRESETS, SCHOOL_ROOMS } from '../../data/defaultContent';
import { GamepadButtonEvent } from '../../hooks/useGamepad';
import {
  DatabaseMode,
  EcosystemMessage,
  ParticipantPresence,
  RoomId,
} from '../../types/classroom';
import { AvatarPreview } from '../AvatarPreview';

interface EcosystemModalProps {
  selfId: string;
  tokenGroup: string;
  dbMode: DatabaseMode;
  participants: ParticipantPresence[];
  messages: EcosystemMessage[];
  lastGamepadEvent: { btn: GamepadButtonEvent; seq: number } | null;
  onSendMessage: (text: string) => Promise<void> | void;
  onTeleportToParticipant: (participant: ParticipantPresence) => void;
  onTeleportToRoom: (roomId: RoomId) => void;
  onClose: () => void;
}

const QUICK_GREETINGS = [
  'Halo semuanya!',
  'Yuk diskusi di Kelas XI IPA',
  'Aku sedang di Perpustakaan',
  'Ayo ke Lab Biologi / Kimia!',
];

export const EcosystemModal: React.FC<EcosystemModalProps> = ({
  selfId,
  tokenGroup,
  dbMode,
  participants,
  messages,
  lastGamepadEvent,
  onSendMessage,
  onTeleportToParticipant,
  onTeleportToRoom,
  onClose,
}) => {
  const [messageInput, setMessageInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    if (!lastGamepadEvent) return;
    if (lastGamepadEvent.btn === 'B') {
      onClose();
    }
  }, [lastGamepadEvent, onClose]);

  const getRoomName = (roomId: RoomId) =>
    SCHOOL_ROOMS.find((r) => r.id === roomId)?.shortName || 'Sekolah';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = messageInput.trim();
    if (!cleaned || isSending) return;
    setIsSending(true);
    try {
      await onSendMessage(cleaned);
      setMessageInput('');
    } finally {
      setIsSending(false);
    }
  };

  const handleQuickSend = async (text: string) => {
    if (isSending) return;
    setIsSending(true);
    try {
      await onSendMessage(text);
    } finally {
      setIsSending(false);
    }
  };

  const sortedParticipants = [...participants].sort((a, b) => {
    if (a.id === selfId) return -1;
    if (b.id === selfId) return 1;
    if (a.role !== b.role) return a.role === 'guru' ? -1 : 1;
    return b.xp - a.xp;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ecosystem-modal-title"
    >
      <div className="w-full max-w-5xl h-[84vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="ecosystem-modal-title"
                className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate"
              >
                Ekosistem Ruang Meta ({participants.length} Terhubung)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Token Ekosistem: <span className="font-mono font-bold">{tokenGroup}</span> ·{' '}
                {dbMode === 'online'
                  ? 'Sinkronisasi Real-Time Lintas Perangkat (Firestore)'
                  : 'Sinkronisasi Lokal Antar-Tab Browser'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Ekosistem"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Two-column body: Connected Peers + Live Chat */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Connected Students & Teachers */}
          <div className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 p-5 overflow-y-auto space-y-3 bg-slate-50/70 dark:bg-slate-950/30">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Siswa &amp; Guru di Ruang Meta
              </h3>
              <span className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                {participants.length} Online
              </span>
            </div>

            {sortedParticipants.map((p) => {
              const isSelf = p.id === selfId;
              const preset =
                AVATAR_PRESETS.find((a) => a.id === p.avatarId) ?? AVATAR_PRESETS[0];
              const level = Math.floor(p.xp / 100) + 1;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
                    isSelf
                      ? 'border-sky-500/50 bg-sky-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarPreview
                      preset={preset}
                      size={42}
                      isTeacher={p.role === 'guru'}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white truncate">
                        <span className="truncate">{p.name}</span>
                        {isSelf && (
                          <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 shrink-0">
                            (Anda)
                          </span>
                        )}
                        {p.role === 'guru' && (
                          <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                            Guru
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{p.className}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">Lv.{level}</span>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => onTeleportToRoom(p.roomId)}
                          className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          <MapPin className="w-3 h-3" />
                          <span>{getRoomName(p.roomId)}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => onTeleportToParticipant(p)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Samperin</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right: Shared Ecosystem Classroom Chat */}
          <div className="lg:col-span-6 flex flex-col min-h-0 bg-white dark:bg-slate-900">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <MessageSquare className="w-4 h-4 text-sky-500" />
                <span>Obrolan Kelas Ekosistem</span>
              </div>
              <span className="text-[11px] text-slate-400">
                Terlihat oleh seluruh peserta bertoken sama
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-2.5">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-6 py-10 text-slate-400">
                  <MessageSquare className="w-8 h-8 mb-2 opacity-50" />
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    Belum ada pesan di obrolan kelas
                  </p>
                  <p className="text-xs mt-1">
                    Kirim sapaan di bawah agar teman sekelas dan guru yang terhubung langsung melihatnya.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderId === selfId;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isMine ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mb-1 px-1">
                        <span className="font-bold text-slate-700 dark:text-slate-200">
                          {msg.senderName}
                        </span>
                        {msg.senderRole === 'guru' && (
                          <span className="text-amber-600 dark:text-amber-400 font-semibold">
                            (Guru)
                          </span>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{getRoomName(msg.roomId)}</span>
                      </div>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm leading-relaxed ${
                          isMine
                            ? 'bg-sky-600 text-white rounded-br-sm'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Greeting Buttons + Input */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_GREETINGS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    disabled={isSending}
                    onClick={() => void handleQuickSend(g)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 hover:bg-sky-500/15 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                  >
                    {g}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={350}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Tulis pesan untuk teman sekelas di Ruang Meta..."
                  className="flex-1 px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  type="submit"
                  disabled={isSending || !messageInput.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white whitespace-nowrap cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Kirim</span>
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="px-6 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <span>Klik "Samperin" untuk langsung menuju lokasi teman di Ruang Meta.</span>
          <span>[B / Esc]: Tutup</span>
        </div>
      </div>
    </div>
  );
};
