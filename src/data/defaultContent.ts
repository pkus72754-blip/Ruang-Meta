import {
  AvatarPreset,
  ClassMaterialItem,
  InteractiveZoneConfig,
  LearningModule,
  MaterialRoomTarget,
  NpcStudent,
  QuizQuestion,
  Rect,
  RoomHotspot,
  SchoolRoomConfig,
  SpawnPointOption,
  VideoLesson,
} from '../types/classroom';

export const TEACHER_DEFAULT_PIN = 'bajuri39';
export const DEFAULT_STUDENT_TOKEN = 'META2026';
export const DEFAULT_CLASSROOM_NAME = 'Kelas XI IPA · SMA Pak GuruAI';

export const MATERIAL_ROOM_OPTIONS: {
  id: MaterialRoomTarget;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'kelas', label: 'Ruang Kelas XI IPA', shortLabel: 'Kelas' },
  { id: 'lab-komputer', label: 'Lab Komputer & Informatika', shortLabel: 'Lab Komputer' },
  { id: 'perpustakaan', label: 'Perpustakaan SMA', shortLabel: 'Perpustakaan' },
  { id: 'lab-biologi', label: 'Lab Biologi', shortLabel: 'Lab Biologi' },
  { id: 'lab-kimia', label: 'Lab Kimia', shortLabel: 'Lab Kimia' },
  {
    id: 'kelas-multimedia',
    label: 'Ruang Kelas Multimedia',
    shortLabel: 'Kelas Multimedia',
  },
  { id: 'semua', label: 'Semua Ruangan (Umum)', shortLabel: 'Semua Ruang' },
];

export const SPAWN_POINTS: SpawnPointOption[] = [
  { id: 'lobi', label: 'Lobi Kelas', pos: { x: 490, y: 575 } },
  { id: 'smartboard', label: 'Depan Smartboard', pos: { x: 480, y: 152 } },
  { id: 'materi', label: 'Papan Materi', pos: { x: 148, y: 340 } },
  { id: 'kuis', label: 'Kios Kuis', pos: { x: 822, y: 340 } },
];

export const VIEW_WIDTH = 1200;
export const VIEW_HEIGHT = 800;

export const WORLD_WIDTH = 3680;
export const WORLD_HEIGHT = 1800;

export const SCHOOL_ROOMS: SchoolRoomConfig[] = [
  {
    id: 'kelas',
    name: 'Ruang Kelas XI IPA',
    shortName: 'Kelas XI IPA',
    subtitle: 'Smartboard Video, Papan Materi Digital & Kios Kuis',
    bounds: { x: 32, y: 32, w: 908, h: 636 },
    spawnPos: { x: 490, y: 585 },
    accentHex: '#0EA5E9',
    mapColor: '#E0F2FE',
  },
  {
    id: 'lab-komputer',
    name: 'Lab Komputer & Informatika',
    shortName: 'Lab Komputer',
    subtitle: 'Workstation PC, Server & Uji Kuis Digital',
    bounds: { x: 960, y: 32, w: 900, h: 636 },
    spawnPos: { x: 1410, y: 585 },
    accentHex: '#6366F1',
    mapColor: '#E0E7FF',
  },
  {
    id: 'perpustakaan',
    name: 'Perpustakaan SMA',
    shortName: 'Perpustakaan',
    subtitle: 'Koleksi Buku, Pojok Baca & Katalog Modul PDF',
    bounds: { x: 1880, y: 32, w: 888, h: 636 },
    spawnPos: { x: 2320, y: 585 },
    accentHex: '#10B981',
    mapColor: '#D1FAE5',
  },
  {
    id: 'kelas-multimedia',
    name: 'Ruang Kelas Multimedia',
    shortName: 'Kelas Multimedia',
    subtitle: 'Studio Video, Podcast, Desain Grafis & Layar Sinema 4K',
    bounds: { x: 2788, y: 32, w: 860, h: 636 },
    spawnPos: { x: 3218, y: 585 },
    accentHex: '#EC4899',
    mapColor: '#FCE7F3',
  },
  {
    id: 'lorong',
    name: 'Lorong Kelas & Mading',
    shortName: 'Lorong Sekolah',
    subtitle: 'Penghubung Ruang Kelas, Loker Siswa & Mading OSIS',
    bounds: { x: 32, y: 688, w: 3616, h: 262 },
    spawnPos: { x: 1380, y: 820 },
    accentHex: '#64748B',
    mapColor: '#F1F5F9',
  },
  {
    id: 'lab-biologi',
    name: 'Lab Biologi',
    shortName: 'Lab Biologi',
    subtitle: 'Mikroskop, Spesimen Sel & Modul Sains',
    bounds: { x: 32, y: 970, w: 648, h: 798 },
    spawnPos: { x: 360, y: 1055 },
    accentHex: '#16A34A',
    mapColor: '#DCFCE7',
  },
  {
    id: 'lab-kimia',
    name: 'Lab Kimia',
    shortName: 'Lab Kimia',
    subtitle: 'Meja Reaksi, Lemari Asam & Video Eksperimen',
    bounds: { x: 700, y: 970, w: 640, h: 798 },
    spawnPos: { x: 1020, y: 1055 },
    accentHex: '#8B5CF6',
    mapColor: '#EDE9FE',
  },
  {
    id: 'kantin',
    name: 'Kantin Sekolah',
    shortName: 'Kantin SMA',
    subtitle: 'Konter Jajanan Sehat, Bakso & Es Teh',
    bounds: { x: 1360, y: 970, w: 640, h: 798 },
    spawnPos: { x: 1680, y: 1055 },
    accentHex: '#F97316',
    mapColor: '#FFEDD5',
  },
  {
    id: 'lapangan',
    name: 'Lapangan Olahraga & Taman',
    shortName: 'Lapangan',
    subtitle: 'Lapangan Basket, Futsal, Tiang Bendera & Taman Sekolah',
    bounds: { x: 2020, y: 970, w: 1628, h: 798 },
    spawnPos: { x: 2390, y: 1055 },
    accentHex: '#E11D48',
    mapColor: '#FEE2E2',
  },
];

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'sky-scholar',
    name: 'Biru Langit',
    shirtColor: '#0284C7',
    accentColor: '#38BDF8',
    skinColor: '#F3C6A5',
    hairColor: '#1E293B',
    hairStyle: 'short',
  },
  {
    id: 'emerald-explorer',
    name: 'Hijau Zamrud',
    shirtColor: '#059669',
    accentColor: '#34D399',
    skinColor: '#E5B28A',
    hairColor: '#3B2314',
    hairStyle: 'bob',
  },
  {
    id: 'amber-creator',
    name: 'Kuning Amber',
    shirtColor: '#D97706',
    accentColor: '#FBBF24',
    skinColor: '#F5CBA7',
    hairColor: '#27272A',
    hairStyle: 'cap',
  },
  {
    id: 'rose-innovator',
    name: 'Merah Mawar',
    shirtColor: '#E11D48',
    accentColor: '#FB7185',
    skinColor: '#EAC09E',
    hairColor: '#451A03',
    hairStyle: 'ponytail',
  },
  {
    id: 'indigo-tech',
    name: 'Nila Teknologi',
    shirtColor: '#4F46E5',
    accentColor: '#818CF8',
    skinColor: '#D9A077',
    hairColor: '#0F172A',
    hairStyle: 'spiky',
  },
  {
    id: 'teal-strategist',
    name: 'Teal Strategis',
    shirtColor: '#0D9488',
    accentColor: '#2DD4BF',
    skinColor: '#F1C29B',
    hairColor: '#292524',
    hairStyle: 'curly',
  },
];

export const CLASSROOM_ZONES: InteractiveZoneConfig[] = [
  {
    id: 'smartboard',
    title: 'Smartboard Video',
    shortTitle: 'Smartboard',
    actionLabel: 'Buka Smartboard Video',
    description: 'Tonton video pembelajaran interaktif dari Pak GuruAI Studio.',
    objectRect: { x: 300, y: 36, w: 360, h: 58 },
    triggerRect: { x: 280, y: 86, w: 400, h: 105 },
    teleportPos: { x: 480, y: 152 },
    accentHex: '#0EA5E9',
  },
  {
    id: 'materi',
    title: 'Papan Materi Digital',
    shortTitle: 'Papan Materi',
    actionLabel: 'Buka Papan Materi Digital',
    description: 'Baca modul terstruktur, PDF, rumus inti, dan tautan belajar.',
    objectRect: { x: 36, y: 230, w: 66, h: 220 },
    triggerRect: { x: 36, y: 210, w: 155, h: 260 },
    teleportPos: { x: 148, y: 340 },
    accentHex: '#10B981',
  },
  {
    id: 'kuis',
    title: 'Kios Kuis & Ujian',
    shortTitle: 'Kios Kuis',
    actionLabel: 'Buka Kios Kuis & Ujian',
    description: 'Uji pemahamanmu dengan soal latihan interaktif dan nilai instan.',
    objectRect: { x: 870, y: 230, w: 66, h: 220 },
    triggerRect: { x: 785, y: 210, w: 151, h: 260 },
    teleportPos: { x: 822, y: 340 },
    accentHex: '#F59E0B',
  },
];

export const ROOM_HOTSPOTS: RoomHotspot[] = [
  {
    id: 'hotspot-lab-komputer',
    roomId: 'lab-komputer',
    title: 'Lab Komputer & Informatika',
    actionLabel: 'Buka Video, Materi, PDF & Link Lab Komputer',
    triggerRect: { x: 1280, y: 78, w: 260, h: 100 },
    accentHex: '#6366F1',
    targetLearningRoom: 'lab-komputer',
  },
  {
    id: 'hotspot-perpustakaan',
    roomId: 'perpustakaan',
    title: 'Perpustakaan SMA',
    actionLabel: 'Buka Video, Materi, PDF & Link Perpustakaan',
    triggerRect: { x: 2210, y: 74, w: 220, h: 108 },
    accentHex: '#10B981',
    targetLearningRoom: 'perpustakaan',
  },
  {
    id: 'hotspot-lab-biologi',
    roomId: 'lab-biologi',
    title: 'Lab Biologi',
    actionLabel: 'Buka Video, Materi, PDF & Link Lab Biologi',
    triggerRect: { x: 190, y: 1150, w: 280, h: 135 },
    accentHex: '#16A34A',
    targetLearningRoom: 'lab-biologi',
  },
  {
    id: 'hotspot-lab-kimia',
    roomId: 'lab-kimia',
    title: 'Lab Kimia',
    actionLabel: 'Buka Video, Materi, PDF & Link Lab Kimia',
    triggerRect: { x: 830, y: 1150, w: 280, h: 135 },
    accentHex: '#8B5CF6',
    targetLearningRoom: 'lab-kimia',
  },
  {
    id: 'hotspot-kelas-multimedia',
    roomId: 'kelas-multimedia',
    title: 'Ruang Kelas Multimedia',
    actionLabel: 'Buka Video, Materi, PDF & Link Kelas Multimedia',
    triggerRect: { x: 3068, y: 40, w: 300, h: 160 },
    accentHex: '#EC4899',
    targetLearningRoom: 'kelas-multimedia',
  },
  {
    id: 'hotspot-lorong-mading',
    roomId: 'lorong',
    title: 'Mading OSIS SMA',
    actionLabel: 'Baca Mading OSIS (+15 XP)',
    triggerRect: { x: 1015, y: 724, w: 250, h: 72 },
    accentHex: '#0EA5E9',
    bonusXpId: 'mading-sekolah',
    bonusXpAmount: 15,
    bonusTitle: 'Membaca Mading OSIS SMA',
    bonusSubtitle: 'Info kegiatan & prestasi siswa SMA Pak GuruAI',
  },
  {
    id: 'hotspot-kantin',
    roomId: 'kantin',
    title: 'Konter Kantin Sehat',
    actionLabel: 'Istirahat & Jajan Sehat (+15 XP)',
    triggerRect: { x: 1500, y: 1495, w: 360, h: 92 },
    accentHex: '#F97316',
    bonusXpId: 'kantin-sehat',
    bonusXpAmount: 15,
    bonusTitle: 'Istirahat di Kantin SMA',
    bonusSubtitle: 'Energi belajar kembali penuh setelah menikmati menu sehat!',
  },
  {
    id: 'hotspot-lapangan',
    roomId: 'lapangan',
    title: 'Lapangan Basket & Futsal',
    actionLabel: 'Latihan Basket & Ekskul (+15 XP)',
    triggerRect: { x: 2295, y: 1310, w: 200, h: 140 },
    accentHex: '#E11D48',
    bonusXpId: 'lapangan-olahraga',
    bonusXpAmount: 15,
    bonusTitle: 'Aktif di Lapangan Olahraga',
    bonusSubtitle: 'Semangat sportifitas anak SMA! Tubuh bugar, belajar fokus.',
  },
  {
    id: 'hotspot-pintu-keluar',
    roomId: 'kelas',
    title: 'Pintu Keluar Kelas',
    actionLabel: 'Keluar Kelas ke Halaman Depan',
    triggerRect: { x: 574, y: 604, w: 72, h: 62 },
    accentHex: '#E11D48',
    exitToCover: true,
  },
  {
    id: 'hotspot-pintu-keluar-lorong',
    roomId: 'lorong',
    title: 'Pintu Utama Sekolah',
    actionLabel: 'Keluar Sekolah ke Halaman Depan',
    triggerRect: { x: 40, y: 780, w: 86, h: 100 },
    accentHex: '#E11D48',
    exitToCover: true,
  },
];

export const STUDENT_DESKS: Rect[] = [
  { x: 250, y: 270, w: 120, h: 58 },
  { x: 430, y: 270, w: 120, h: 58 },
  { x: 610, y: 270, w: 120, h: 58 },
  { x: 250, y: 430, w: 120, h: 58 },
  { x: 430, y: 430, w: 120, h: 58 },
  { x: 610, y: 430, w: 120, h: 58 },
];

export const TEACHER_DESK: Rect = { x: 135, y: 132, w: 145, h: 62 };

export const CLASSROOM_OBSTACLES: Rect[] = [
  // Outer Campus Perimeter Walls
  { x: 0, y: 0, w: WORLD_WIDTH, h: 32 },
  { x: 0, y: WORLD_HEIGHT - 32, w: WORLD_WIDTH, h: 32 },
  { x: 0, y: 0, w: 32, h: WORLD_HEIGHT },
  { x: WORLD_WIDTH - 32, y: 0, w: 32, h: WORLD_HEIGHT },

  // Vertical walls in Top Wing (y: 32..668)
  { x: 940, y: 32, w: 20, h: 636 },
  { x: 1860, y: 32, w: 20, h: 636 },
  { x: 2768, y: 32, w: 20, h: 636 },

  // Horizontal wall separating Top Wing & Lorong (y: 668..688) with wide doorways
  { x: 32, y: 668, w: 378, h: 20 }, // kelas left of door (door: 410..570)
  { x: 570, y: 668, w: 390, h: 20 }, // kelas right of door
  { x: 960, y: 668, w: 370, h: 20 }, // lab-komputer left of door (door: 1330..1490)
  { x: 1490, y: 668, w: 390, h: 20 }, // lab-komputer right of door
  { x: 1880, y: 668, w: 360, h: 20 }, // perpustakaan left of door (door: 2240..2400)
  { x: 2400, y: 668, w: 368, h: 20 }, // perpustakaan right of door
  { x: 2788, y: 668, w: 350, h: 20 }, // kelas-multimedia left of door (door: 3138..3298)
  { x: 3298, y: 668, w: 350, h: 20 }, // kelas-multimedia right of door

  // Horizontal wall separating Lorong & Bottom Wing (y: 950..970) with wide doorways
  { x: 32, y: 950, w: 253, h: 20 }, // lab-biologi left of door (door: 285..435)
  { x: 435, y: 950, w: 265, h: 20 }, // lab-biologi right of door
  { x: 700, y: 950, w: 245, h: 20 }, // lab-kimia left of door (door: 945..1095)
  { x: 1095, y: 950, w: 265, h: 20 }, // lab-kimia right of door
  { x: 1360, y: 950, w: 245, h: 20 }, // kantin left of door (door: 1605..1755)
  { x: 1755, y: 950, w: 265, h: 20 }, // kantin right of door
  { x: 2020, y: 950, w: 270, h: 20 }, // lapangan left of gate (gate: 2290..2490)
  { x: 2490, y: 950, w: 1158, h: 20 }, // lapangan right of gate to campus right wall

  // Vertical walls in Bottom Wing (y: 970..1768)
  { x: 680, y: 970, w: 20, h: 798 },
  { x: 1340, y: 970, w: 20, h: 798 },
  { x: 2000, y: 970, w: 20, h: 798 },

  // --- Ruang Kelas XI IPA Furniture ---
  { x: 36, y: 230, w: 66, h: 220 }, // Papan Materi Digital
  { x: 870, y: 230, w: 66, h: 220 }, // Kios Kuis
  TEACHER_DESK,
  ...STUDENT_DESKS.map((d) => ({ x: d.x, y: d.y, w: d.w, h: d.h + 16 })),
  { x: 50, y: 52, w: 46, h: 46 }, // Potted plant left
  { x: 874, y: 52, w: 46, h: 46 }, // Potted plant right
  { x: 110, y: 598, w: 200, h: 46 }, // Back cabinet left
  { x: 650, y: 598, w: 200, h: 46 }, // Back cabinet right

  // --- Lab Komputer Furniture ---
  { x: 1005, y: 55, w: 120, h: 56 }, // Server rack
  { x: 1055, y: 200, w: 240, h: 64 },
  { x: 1525, y: 200, w: 240, h: 64 },
  { x: 1055, y: 390, w: 240, h: 64 },
  { x: 1525, y: 390, w: 240, h: 64 },

  // --- Perpustakaan Furniture ---
  { x: 1930, y: 80, w: 240, h: 52 },
  { x: 2470, y: 80, w: 240, h: 52 },
  { x: 1920, y: 280, w: 60, h: 220 },
  { x: 2668, y: 280, w: 60, h: 220 },
  { x: 2100, y: 240, w: 180, h: 72 },
  { x: 2370, y: 240, w: 180, h: 72 },
  { x: 1960, y: 540, w: 160, h: 58 },

  // --- Lorong Sekolah Lockers & Mading ---
  { x: 90, y: 692, w: 240, h: 32 },
  { x: 640, y: 692, w: 250, h: 32 },
  { x: 1020, y: 692, w: 240, h: 32 },
  { x: 1560, y: 692, w: 240, h: 32 },
  { x: 1940, y: 692, w: 240, h: 32 },

  // --- Lab Biologi Furniture ---
  { x: 56, y: 1060, w: 60, h: 220 },
  { x: 200, y: 1180, w: 260, h: 68 },
  { x: 200, y: 1410, w: 260, h: 68 },
  { x: 90, y: 1620, w: 180, h: 72 },

  // --- Lab Kimia Furniture ---
  { x: 840, y: 1180, w: 260, h: 70 },
  { x: 840, y: 1410, w: 260, h: 70 },
  { x: 1245, y: 1120, w: 60, h: 220 },
  { x: 870, y: 1650, w: 280, h: 66 },

  // --- Kantin Sekolah Furniture ---
  { x: 1440, y: 1190, w: 180, h: 68 },
  { x: 1740, y: 1190, w: 180, h: 68 },
  { x: 1590, y: 1360, w: 180, h: 68 },
  { x: 1440, y: 1590, w: 480, h: 64 },

  // --- Ruang Kelas Multimedia Furniture ---
  { x: 2840, y: 190, w: 190, h: 64 }, // Meja Mixing Audio & Video
  { x: 2840, y: 380, w: 200, h: 64 }, // Workstation Editing 1
  { x: 3390, y: 380, w: 200, h: 64 }, // Workstation Editing 2
  { x: 3425, y: 150, w: 180, h: 96 }, // Green Screen & Podcast Booth
  { x: 2840, y: 545, w: 150, h: 52 }, // Rak Kamera & Lighting

  // --- Lapangan Olahraga & Taman Furniture ---
  { x: 2045, y: 1180, w: 48, h: 340 }, // Bleachers
  { x: 2665, y: 1015, w: 50, h: 50 }, // Tiang Bendera base
  { x: 3060, y: 1585, w: 200, h: 52 }, // Gazebo Taman Sekolah
];

export const NPC_STUDENTS: NpcStudent[] = [
  {
    id: 'npc-1',
    name: 'Raka',
    deskIndex: 0,
    shirtColor: '#0284C7',
    hairColor: '#1E293B',
    skinColor: '#F3C6A5',
    hairStyle: 'short',
    thought: 'Lagi catat Hukum Newton II!',
  },
  {
    id: 'npc-2',
    name: 'Siti',
    deskIndex: 1,
    shirtColor: '#059669',
    hairColor: '#3B2314',
    skinColor: '#E5B28A',
    hairStyle: 'bob',
    thought: 'Siap kerjain kuis biologi.',
  },
  {
    id: 'npc-3',
    name: 'Budi',
    deskIndex: 2,
    shirtColor: '#D97706',
    hairColor: '#27272A',
    skinColor: '#EAC09E',
    hairStyle: 'spiky',
    thought: 'Algoritma flow-nya seru!',
  },
  {
    id: 'npc-4',
    name: 'Alya',
    deskIndex: 3,
    shirtColor: '#E11D48',
    hairColor: '#451A03',
    skinColor: '#F5CBA7',
    hairStyle: 'ponytail',
    thought: 'Jangan lupa cek Papan Materi.',
  },
  {
    id: 'npc-5',
    name: 'Dimas',
    deskIndex: 5,
    shirtColor: '#4F46E5',
    hairColor: '#0F172A',
    skinColor: '#D9A077',
    hairStyle: 'curly',
    thought: 'Main pakai gamepad ROG Ally enak banget!',
  },
];

export interface CampusNpc {
  id: string;
  name: string;
  x: number;
  y: number;
  shirtColor: string;
  accentColor: string;
  skinColor: string;
  hairColor: string;
  hairStyle: AvatarPreset['hairStyle'];
  isStaff?: boolean;
}

export const CAMPUS_NPCS: CampusNpc[] = [
  {
    id: 'cnpc-komp',
    name: 'Fajar',
    x: 1175,
    y: 288,
    shirtColor: '#4F46E5',
    accentColor: '#818CF8',
    skinColor: '#F3C6A5',
    hairColor: '#0F172A',
    hairStyle: 'short',
  },
  {
    id: 'cnpc-perpus',
    name: 'Bu Ratna',
    x: 2040,
    y: 525,
    shirtColor: '#0D9488',
    accentColor: '#2DD4BF',
    skinColor: '#E5B28A',
    hairColor: '#3B2314',
    hairStyle: 'bob',
    isStaff: true,
  },
  {
    id: 'cnpc-perpus-2',
    name: 'Nadia',
    x: 2460,
    y: 335,
    shirtColor: '#059669',
    accentColor: '#34D399',
    skinColor: '#F5CBA7',
    hairColor: '#451A03',
    hairStyle: 'ponytail',
  },
  {
    id: 'cnpc-lorong',
    name: 'Bagas',
    x: 1140,
    y: 790,
    shirtColor: '#0284C7',
    accentColor: '#38BDF8',
    skinColor: '#D9A077',
    hairColor: '#1E293B',
    hairStyle: 'spiky',
  },
  {
    id: 'cnpc-bio',
    name: 'Tari',
    x: 330,
    y: 1272,
    shirtColor: '#059669',
    accentColor: '#34D399',
    skinColor: '#F3C6A5',
    hairColor: '#27272A',
    hairStyle: 'ponytail',
  },
  {
    id: 'cnpc-kimia',
    name: 'Reza',
    x: 970,
    y: 1272,
    shirtColor: '#4F46E5',
    accentColor: '#818CF8',
    skinColor: '#EAC09E',
    hairColor: '#0F172A',
    hairStyle: 'short',
  },
  {
    id: 'cnpc-kantin-ibu',
    name: 'Ibu Kantin',
    x: 1680,
    y: 1685,
    shirtColor: '#D97706',
    accentColor: '#FBBF24',
    skinColor: '#E5B28A',
    hairColor: '#3B2314',
    hairStyle: 'bob',
    isStaff: true,
  },
  {
    id: 'cnpc-kantin-siswa',
    name: 'Gilang',
    x: 1530,
    y: 1280,
    shirtColor: '#E11D48',
    accentColor: '#FB7185',
    skinColor: '#F3C6A5',
    hairColor: '#292524',
    hairStyle: 'curly',
  },
  {
    id: 'cnpc-lapangan',
    name: 'Bayu',
    x: 2510,
    y: 1380,
    shirtColor: '#E11D48',
    accentColor: '#FB7185',
    skinColor: '#D9A077',
    hairColor: '#1E293B',
    hairStyle: 'cap',
  },
  {
    id: 'cnpc-multimedia',
    name: 'Kak Sinta',
    x: 2935,
    y: 285,
    shirtColor: '#E11D48',
    accentColor: '#F472B6',
    skinColor: '#F3C6A5',
    hairColor: '#3B2314',
    hairStyle: 'ponytail',
    isStaff: true,
  },
];

export const DEFAULT_VIDEO_LESSONS: VideoLesson[] = [
  {
    id: 'vid-newton',
    title: 'Hukum Newton & Dinamika Gerak',
    subject: 'Fisika · Bab 2',
    durationSec: 36,
    instructor: 'Pak GuruAI',
    summary:
      'Memahami hubungan antara gaya, massa, dan percepatan benda melalui hukum gerak Newton secara visual.',
    youtubeUrl: 'https://www.youtube.com/watch?v=kKKM8Y-u7ds',
    slides: [
      {
        timestampSec: 0,
        heading: '1. Hukum I & II Newton',
        visualType: 'motion',
        bullets: [
          'Benda mempertahankan keadaan diam atau gerak lurus beraturan kecuali ada gaya luar.',
          'Percepatan sebanding dengan gaya total dan berbanding terbalik dengan massa (F = m × a).',
        ],
        caption: 'Satuan gaya internasional adalah Newton (N = kg·m/s²).',
      },
    ],
  },
  {
    id: 'vid-fotosintesis',
    title: 'Fotosintesis & Transformasi Energi Sel',
    subject: 'Biologi · Bab 4',
    durationSec: 30,
    instructor: 'Pak GuruAI',
    summary:
      'Menelusuri bagaimana kloroplas mengubah energi cahaya matahari, air, dan karbon dioksida menjadi glukosa dan oksigen.',
    youtubeUrl: 'https://youtu.be/sQK3Yr4Sc_k',
    slides: [
      {
        timestampSec: 0,
        heading: 'Reaksi Terang & Siklus Calvin',
        visualType: 'photosynthesis',
        bullets: [
          'Air (H₂O) diserap akar melalui xilem dan karbon dioksida (CO₂) masuk lewat stomata.',
          'Produk utama fotosintesis adalah glukosa (C₆H₁₂O₆) serta gas oksigen (O₂).',
        ],
        caption: 'Persamaan inti: 6CO₂ + 6H₂O + Cahaya → C₆H₁₂O₆ + 6O₂.',
      },
    ],
  },
];

export const DEFAULT_LEARNING_MODULES: LearningModule[] = [
  {
    id: 'mod-fisika',
    title: 'Modul 01: Mekanika & Hukum Gerak Newton',
    subject: 'Fisika Dasar',
    readMinutes: 5,
    summary:
      'Panduan ringkas konsep resultan gaya, kelembaman (inersia), percepatan, serta gaya aksi-reaksi dalam kehidupan sehari-hari.',
    content: `Ketika lebih dari satu gaya bekerja pada sebuah benda, gerak benda ditentukan oleh resultan seluruh gaya tersebut. Hukum Newton merumuskan tiga prinsip dasar mekanika klasik:

- Hukum I Newton (Inersia): Jika resultan gaya sama dengan nol (ΣF = 0), benda diam tetap diam dan benda bergerak lurus beraturan tetap bergerak dengan kecepatan konstan.
- Hukum II Newton (F = m · a): Percepatan benda berbanding lurus dengan gaya total yang bekerja dan berbanding terbalik dengan massanya.
- Hukum III Newton (Aksi = -Reaksi): Setiap gaya aksi menimbulkan gaya reaksi yang sama besar dan berlawanan arah pada dua benda berbeda.

Contoh perhitungan cepat: Sebuah kotak bermassa 5 kg didorong dengan gaya total 30 N di lantai licin, maka percepatannya adalah a = 30 / 5 = 6 m/s².`,
    referenceUrl: 'https://id.wikipedia.org/wiki/Hukum_gerak_Newton',
    sections: [
      {
        heading: 'Konsep Resultan Gaya',
        body: 'Ketika lebih dari satu gaya bekerja pada sebuah benda, gerak benda ditentukan oleh resultan (penjumlahan vektor) seluruh gaya tersebut.',
        formula: 'ΣF = m · a',
        keyPoint: 'Benda bermassa 5 kg yang diberi gaya 30 N mengalami percepatan 6 m/s².',
      },
    ],
  },
  {
    id: 'mod-biologi',
    title: 'Modul 02: Struktur Sel & Fotosintesis Tumbuhan',
    subject: 'Biologi Seluler',
    readMinutes: 4,
    summary:
      'Mengenal peran kloroplas, jaringan pengangkut xilem-floem, dan tahapan reaksi fotosintesis pada tumbuhan hijau.',
    content: `Fotosintesis adalah proses biokimia penyusunan zat organik (glukosa) dari zat anorganik menggunakan energi cahaya matahari di dalam organel kloroplas.

- Bahan baku utama: Air (H₂O) yang diserap akar dan diangkut pembuluh xilem, serta gas Karbon Dioksida (CO₂) yang masuk melalui stomata daun.
- Reaksi Terang: Terjadi di membran tilakoid dengan bantuan cahaya matahari, memecah molekul air (fotolisis) dan melepaskan gas Oksigen (O₂).
- Siklus Calvin (Reaksi Gelap): Berlangsung di stroma kloroplas untuk mengikat CO₂ menjadi molekul glukosa (C₆H₁₂O₆).
- Distribusi hasil: Glukosa diedarkan ke seluruh bagian tumbuhan melalui pembuluh floem.`,
    referenceUrl: 'https://id.wikipedia.org/wiki/Fotosintesis',
    sections: [
      {
        heading: 'Persamaan Reaksi Fotosintesis',
        body: 'Klorofil menyerap spektrum cahaya merah dan biru secara optimal untuk menggerakkan sintesis karbohidrat.',
        formula: '6CO₂ + 6H₂O + Cahaya → C₆H₁₂O₆ + 6O₂',
        keyPoint: 'Xilem mengangkut air dari akar ke daun; floem mengedarkan hasil fotosintesis.',
      },
    ],
  },
];

export const DEFAULT_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    subject: 'Fisika',
    question:
      'Sebuah benda bermassa 5 kg dikenai gaya total sebesar 30 N. Berapakah percepatan yang dialami benda tersebut?',
    options: ['4 m/s²', '6 m/s²', '15 m/s²', '150 m/s²'],
    correctIndex: 1,
    explanation: 'Berdasarkan Hukum II Newton, a = F / m = 30 N / 5 kg = 6 m/s².',
    points: 20,
  },
  {
    id: 'q2',
    subject: 'Fisika',
    question:
      'Saat bus berhenti mendadak, tubuh penumpang terdorong ke depan. Peristiwa ini sesuai dengan konsep...',
    options: [
      'Hukum I Newton (Inersia)',
      'Hukum III Newton (Aksi-Reaksi)',
      'Hukum Kekekalan Energi',
      'Gaya Sentripetal',
    ],
    correctIndex: 0,
    explanation:
      'Hukum I Newton menyatakan benda yang sedang bergerak cenderung mempertahankan keadaan geraknya (kelembaman).',
    points: 20,
  },
  {
    id: 'q3',
    subject: 'Biologi',
    question:
      'Organel sel tumbuhan yang menjadi tempat berlangsungnya proses fotosintesis adalah...',
    options: ['Mitokondria', 'Ribosom', 'Kloroplas', 'Badan Golgi'],
    correctIndex: 2,
    explanation:
      'Kloroplas mengandung pigmen klorofil yang menangkap energi cahaya untuk reaksi fotosintesis.',
    points: 20,
  },
  {
    id: 'q4',
    subject: 'Biologi',
    question:
      'Gas apakah yang dilepaskan ke udara sebagai hasil sampingan dari reaksi terang fotosintesis?',
    options: [
      'Karbon Dioksida (CO₂)',
      'Nitrogen (N₂)',
      'Oksigen (O₂)',
      'Metana (CH₄)',
    ],
    correctIndex: 2,
    explanation:
      'Pemecahan molekul air (fotolisis) pada reaksi terang menghasilkan gas oksigen (O₂).',
    points: 20,
  },
  {
    id: 'q5',
    subject: 'Informatika',
    question:
      'Pencarian biner (Binary Search) hanya dapat bekerja dengan akurat apabila kumpulan datanya sudah dalam kondisi...',
    options: [
      'Acak sempurna',
      'Terurut (Sorted)',
      'Berukuran ganjil',
      'Berisi angka negatif',
    ],
    correctIndex: 1,
    explanation:
      'Binary Search membandingkan elemen tengah dan membuang separuh ruang pencarian, sehingga data wajib terurut.',
    points: 20,
  },
];

const BASE_SEED_TIME = 1700000000000;

export const DEFAULT_MATERIALS: ClassMaterialItem[] = [
  ...DEFAULT_VIDEO_LESSONS.map((v, idx): ClassMaterialItem => ({
    id: v.id,
    contentType: 'video',
    title: v.title,
    subject: v.subject,
    summary: v.summary,
    youtubeUrl: v.youtubeUrl || '',
    instructor: v.instructor || 'Pak GuruAI',
    durationSec: v.durationSec || 30,
    roomId: idx === 1 ? 'lab-biologi' : 'kelas',
    createdAt: BASE_SEED_TIME + idx * 1000,
    updatedAt: BASE_SEED_TIME + idx * 1000,
  })),
  ...DEFAULT_LEARNING_MODULES.map((m, idx): ClassMaterialItem => ({
    id: m.id,
    contentType: 'teks',
    title: m.title,
    subject: m.subject,
    summary: m.summary,
    content: m.content || m.summary,
    externalUrl: m.referenceUrl || '',
    readMinutes: m.readMinutes || 4,
    roomId: idx === 1 ? 'lab-biologi' : 'kelas',
    createdAt: BASE_SEED_TIME + 10000 + idx * 1000,
    updatedAt: BASE_SEED_TIME + 10000 + idx * 1000,
  })),
  {
    id: 'lab-komp-algoritma',
    contentType: 'teks',
    title: 'Algoritma Pencarian Biner & Struktur Data Dasar',
    subject: 'Informatika · Lab Komputer',
    summary:
      'Panduan praktik pemrograman SMA: memahami kompleksitas O(log n) dan implementasi Binary Search.',
    content: `Dalam pemrograman modern, efisiensi pencarian data sangat menentukan kecepatan aplikasi.\n\n- Pencarian Linear memeriksa elemen satu per satu dengan kompleksitas O(n).\n- Binary Search membagi ruang pencarian menjadi dua bagian setiap langkah (syarat: data terurut) sehingga jauh lebih cepat dengan kompleksitas O(log n).\n- Cobalah implementasikan menggunakan Python atau JavaScript di workstation Lab Komputer.`,
    externalUrl: 'https://visualgo.net/en',
    readMinutes: 5,
    roomId: 'lab-komputer',
    createdAt: BASE_SEED_TIME + 20000,
    updatedAt: BASE_SEED_TIME + 20000,
  },
  {
    id: 'lab-komp-link',
    contentType: 'tautan',
    title: 'Simulasi Visualisasi Algoritma (VisuAlgo)',
    subject: 'Informatika · Praktik',
    summary: 'Tautan interaktif untuk memvisualisasikan sorting, binary search, dan struktur data.',
    externalUrl: 'https://visualgo.net/en',
    readMinutes: 4,
    roomId: 'lab-komputer',
    createdAt: BASE_SEED_TIME + 21000,
    updatedAt: BASE_SEED_TIME + 21000,
  },
  {
    id: 'perpus-katalog-literasi',
    contentType: 'teks',
    title: 'Panduan Literasi Digital & Referensi Ilmiah SMA',
    subject: 'Literasi · Perpustakaan',
    summary: 'Cara memilih sumber referensi ilmiah tepercaya dan merangkum jurnal sains siswa SMA.',
    content: `Perpustakaan SMA Pak GuruAI menyediakan akses modul bacaan, PDF ringkasan materi, dan tautan sumber belajar terbuka.\n\n- Periksa kredibilitas penulis, tahun terbit, dan sitasi sumber.\n- Gunakan teknik mencatat Cornell Note-Taking agar ringkasan mudah ditinjau sebelum ujian.\n- Simpan tautan referensi penting untuk tugas proyek IPA maupun IPS.`,
    externalUrl: 'https://id.wikipedia.org/wiki/Metode_ilmiah',
    readMinutes: 4,
    roomId: 'perpustakaan',
    createdAt: BASE_SEED_TIME + 22000,
    updatedAt: BASE_SEED_TIME + 22000,
  },
  {
    id: 'lab-kimia-phet',
    contentType: 'tautan',
    title: 'Simulasi Lab Virtual Kimia — Skala pH & Asam Basa',
    subject: 'Kimia · Praktikum',
    summary: 'Eksperimen interaktif menguji larutan asam, netral, dan basa secara langsung.',
    externalUrl: 'https://phet.colorado.edu/in/simulations/ph-scale',
    readMinutes: 5,
    roomId: 'lab-kimia',
    createdAt: BASE_SEED_TIME + 23000,
    updatedAt: BASE_SEED_TIME + 23000,
  },
  {
    id: 'lab-kimia-modul',
    contentType: 'teks',
    title: 'Keselamatan Kerja & Reaksi Asam-Basa di Lab Kimia',
    subject: 'Kimia · Bab 5',
    summary: 'Prosedur aman praktikum laboratorium kimia SMA dan pengenalan indikator pH.',
    content: `Sebelum melakukan eksperimen di meja reaksi Lab Kimia, setiap siswa wajib mematuhi prosedur keselamatan:\n\n- Gunakan jas lab, sarung tangan, dan kacamata pelindung.\n- Larutan asam memiliki pH < 7 (mengubah lakmus biru menjadi merah), sedangkan basa memiliki pH > 7.\n- Reaksi penetralan antara asam kuat dan basa kuat menghasilkan garam dan air.`,
    readMinutes: 4,
    roomId: 'lab-kimia',
    createdAt: BASE_SEED_TIME + 24000,
    updatedAt: BASE_SEED_TIME + 24000,
  },
  {
    id: 'multimedia-modul-produksi',
    contentType: 'teks',
    title: 'Dasar Produksi Video, Audio & Desain Grafis SMA',
    subject: 'Multimedia · Studio',
    summary:
      'Panduan lengkap komposisi kamera (Rule of Thirds), pencahayaan 3 titik, serta penyuntingan video edukasi.',
    content: `Selamat datang di Ruang Kelas Multimedia SMA Pak GuruAI! Ruang ini dirancang untuk mengasah kreativitas konten digital, desain visual, dan produksi audio-video.\n\n- Komposisi Visual: Terapkan aturan sepertiga (Rule of Thirds) agar objek utama terlihat seimbang.\n- Pencahayaan 3 Titik: Gunakan Key Light, Fill Light, dan Back Light untuk hasil rekaman studio yang bersih.\n- Kualitas Audio: Rekam suara di area tenang dengan jarak mikrofon konsisten sebelum menyatukannya di timeline editing.`,
    readMinutes: 5,
    roomId: 'kelas-multimedia',
    createdAt: BASE_SEED_TIME + 25000,
    updatedAt: BASE_SEED_TIME + 25000,
  },
  {
    id: 'multimedia-link-desain',
    contentType: 'tautan',
    title: 'Studio Desain Grafis Online (Photopea Editor)',
    subject: 'Multimedia · Desain Grafis',
    summary:
      'Tautan editor grafis berbasis web gratis untuk praktik desain poster, thumbnail, dan manipulasi layer.',
    externalUrl: 'https://www.photopea.com',
    readMinutes: 4,
    roomId: 'kelas-multimedia',
    createdAt: BASE_SEED_TIME + 26000,
    updatedAt: BASE_SEED_TIME + 26000,
  },
];

export function materialToVideoLesson(item: ClassMaterialItem): VideoLesson {
  const starterMatch = DEFAULT_VIDEO_LESSONS.find((v) => v.id === item.id);
  return {
    id: item.id,
    title: item.title,
    subject: item.subject,
    durationSec: item.durationSec ?? starterMatch?.durationSec ?? 30,
    instructor: item.instructor || 'Pak GuruAI',
    summary: item.summary,
    youtubeUrl: item.youtubeUrl,
    roomId: item.roomId ?? 'kelas',
    slides: starterMatch?.slides ?? [
      {
        timestampSec: 0,
        heading: item.title,
        visualType: 'custom',
        bullets: [item.summary],
        caption: 'Materi video ditambahkan melalui Dashboard Mode Guru.',
      },
    ],
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

export function materialToLearningModule(item: ClassMaterialItem): LearningModule {
  const starterMatch = DEFAULT_LEARNING_MODULES.find((m) => m.id === item.id);
  return {
    id: item.id,
    contentType: item.contentType,
    title: item.title,
    subject: item.subject,
    readMinutes: item.readMinutes ?? starterMatch?.readMinutes ?? 4,
    summary: item.summary,
    content: item.content,
    pdfUrl: item.pdfUrl,
    externalUrl: item.externalUrl,
    referenceUrl: item.externalUrl || item.pdfUrl,
    roomId: item.roomId ?? 'kelas',
    sections: starterMatch?.sections,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

export function packageToMaterials(
  videos: VideoLesson[],
  modules: LearningModule[]
): ClassMaterialItem[] {
  const now = Date.now();
  const mappedVideos: ClassMaterialItem[] = videos.map((v, idx) => ({
    id: v.id || `vid-${now}-${idx}`,
    contentType: 'video',
    title: v.title,
    subject: v.subject || 'Umum',
    summary: v.summary || v.title,
    youtubeUrl: v.youtubeUrl || v.customVideoUrl || '',
    instructor: v.instructor || 'Pak GuruAI',
    durationSec: v.durationSec || 30,
    roomId: v.roomId ?? 'kelas',
    createdAt: v.createdAt ?? now + idx,
    updatedAt: now,
  }));

  const mappedModules: ClassMaterialItem[] = modules.map((m, idx) => {
    const type =
      m.contentType && m.contentType !== 'video'
        ? m.contentType
        : m.pdfUrl
        ? 'pdf'
        : m.externalUrl && !m.content
        ? 'tautan'
        : 'teks';
    return {
      id: m.id || `mod-${now}-${idx}`,
      contentType: type,
      title: m.title,
      subject: m.subject || 'Materi Belajar',
      summary: m.summary || m.title,
      content: m.content || '',
      pdfUrl: m.pdfUrl || '',
      externalUrl: m.externalUrl || m.referenceUrl || '',
      readMinutes: m.readMinutes || 4,
      roomId: m.roomId ?? 'kelas',
      createdAt: m.createdAt ?? now + 1000 + idx,
      updatedAt: now,
    };
  });

  return [...mappedVideos, ...mappedModules];
}

