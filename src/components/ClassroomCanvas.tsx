import React, { useEffect, useRef } from 'react';
import {
  AVATAR_PRESETS,
  CAMPUS_NPCS,
  CLASSROOM_OBSTACLES,
  CLASSROOM_ZONES,
  NPC_STUDENTS,
  ROOM_HOTSPOTS,
  SCHOOL_ROOMS,
  STUDENT_DESKS,
  TEACHER_DESK,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../data/defaultContent';
import {
  AvatarPreset,
  InteractiveZoneConfig,
  ParticipantPresence,
  Rect,
  RoomHotspot,
  RoomId,
  SchoolRoomConfig,
  ThemeMode,
  UserProfile,
  ZoneId,
} from '../types/classroom';
import { shiftHex } from '../utils/avatar';

interface ClassroomCanvasProps {
  profile: UserProfile;
  classroomName: string;
  theme: ThemeMode;
  modalOpen: boolean;
  analogSensitivity?: number;
  gamepadAxisRef: React.MutableRefObject<{ x: number; y: number }>;
  touchAxisRef: React.MutableRefObject<{ x: number; y: number }>;
  teleportTarget: { x: number; y: number; seq: number } | null;
  activeZoneId: ZoneId | null;
  activeHotspotId?: string | null;
  remoteParticipants?: ParticipantPresence[];
  onLocalMotion?: (motion: {
    x: number;
    y: number;
    facingX: number;
    facingY: number;
    isMoving: boolean;
    roomId: RoomId;
  }) => void;
  onActiveZoneChange: (zoneId: ZoneId | null) => void;
  onActiveHotspotChange?: (hotspot: RoomHotspot | null) => void;
  onOpenZone: (zoneId: ZoneId) => void;
  onTriggerHotspot?: (hotspot: RoomHotspot) => void;
}

const PLAYER_RADIUS = 16;
const PLAYER_SPEED = 265;

const MINIMAP_RECT: Rect = {
  x: VIEW_WIDTH - 210,
  y: 14,
  w: 196,
  h: 126,
};

function circleRectCollides(cx: number, cy: number, r: number, rect: Rect): boolean {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < r * r;
}

function pointInRect(px: number, py: number, rect: Rect): boolean {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function detectRoom(px: number, py: number): SchoolRoomConfig {
  for (const room of SCHOOL_ROOMS) {
    if (pointInRect(px, py, room.bounds)) return room;
  }
  return SCHOOL_ROOMS[3]; // fallback lorong
}

function drawAvatarCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  preset: Pick<AvatarPreset, 'shirtColor' | 'accentColor' | 'skinColor' | 'hairColor' | 'hairStyle'>,
  label: string,
  options: {
    walkPhase?: number;
    facingX?: number;
    facingY?: number;
    isPlayer?: boolean;
    isTeacher?: boolean;
    isStaff?: boolean;
    seated?: boolean;
  } = {}
) {
  const {
    walkPhase = 0,
    facingX = 0,
    facingY = 1,
    isPlayer = false,
    isTeacher = false,
    isStaff = false,
    seated = false,
  } = options;

  const isWalking = !seated && Math.abs(walkPhase) > 0.001;
  const stride = seated ? 0 : Math.sin(walkPhase);
  const bob = seated ? 0 : Math.abs(stride) * 2.2;
  const facingBack = facingY < -0.55;

  const skinBase = preset.skinColor;
  const skinLight = shiftHex(skinBase, 18);
  const skinShadow = shiftHex(skinBase, -24);
  const hairBase = preset.hairColor;
  const hairHighlight = shiftHex(hairBase, 34);
  const hairShadow = shiftHex(hairBase, -18);
  const shirtBase = preset.shirtColor;
  const shirtDark = shiftHex(shirtBase, -22);

  ctx.save();
  ctx.translate(x, y);

  // Soft ground contact shadow
  const shadowGrad = ctx.createRadialGradient(0, 15, 2, 0, 15, 17);
  shadowGrad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
  shadowGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(0, 15, 17, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Player selection ring
  if (isPlayer) {
    ctx.strokeStyle = preset.accentColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 15, 21, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Articulated Legs & Leather Shoes (SMA Gray Trousers / Teacher Dark Slacks)
  if (!seated) {
    const leftLegShift = isWalking ? stride * 3.8 : 0;
    const rightLegShift = isWalking ? -stride * 3.8 : 0;
    const trouserColor = isTeacher ? '#1E293B' : '#475569';
    const trouserHighlight = isTeacher ? '#334155' : '#64748B';

    // Left leg
    ctx.fillStyle = trouserColor;
    drawRoundedRect(ctx, -7.2, 6 - bob + leftLegShift * 0.25, 5.8, 9, 2.5);
    ctx.fill();
    ctx.fillStyle = trouserHighlight;
    ctx.fillRect(-5.6, 7 - bob + leftLegShift * 0.25, 1.8, 6);

    // Right leg
    ctx.fillStyle = trouserColor;
    drawRoundedRect(ctx, 1.4, 6 - bob + rightLegShift * 0.25, 5.8, 9, 2.5);
    ctx.fill();
    ctx.fillStyle = trouserHighlight;
    ctx.fillRect(3.0, 7 - bob + rightLegShift * 0.25, 1.8, 6);

    // Shoes with subtle toe highlight
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(-4.3, 14.5 + leftLegShift * 0.35, 3.8, 2.3, 0, 0, Math.PI * 2);
    ctx.ellipse(4.3, 14.5 + rightLegShift * 0.35, 3.8, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(-4.3, 13.8 + leftLegShift * 0.35, 1.6, 0.7, 0, 0, Math.PI * 2);
    ctx.ellipse(4.3, 13.8 + rightLegShift * 0.35, 1.6, 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Swinging Arms & Hands
  const armSwing = seated ? 0 : stride * 3.2;
  const sleeveColor = isTeacher || isStaff ? shirtBase : '#F8FAFC';
  const sleeveShade = isTeacher || isStaff ? shirtDark : '#CBD5E1';

  // Left arm
  ctx.fillStyle = sleeveColor;
  drawRoundedRect(ctx, -14.8, -6.5 - bob - armSwing * 0.4, 4.6, 9.5, 2.2);
  ctx.fill();
  ctx.strokeStyle = sleeveShade;
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.fillStyle = skinBase;
  ctx.beginPath();
  ctx.arc(-12.5, 3.5 - bob - armSwing * 0.4, 2.3, 0, Math.PI * 2);
  ctx.fill();

  // Right arm
  ctx.fillStyle = sleeveColor;
  drawRoundedRect(ctx, 10.2, -6.5 - bob + armSwing * 0.4, 4.6, 9.5, 2.2);
  ctx.fill();
  ctx.strokeStyle = sleeveShade;
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.fillStyle = skinBase;
  ctx.beginPath();
  ctx.arc(12.5, 3.5 - bob + armSwing * 0.4, 2.3, 0, Math.PI * 2);
  ctx.fill();

  // Back hair layer behind shoulders for bob / ponytail
  if (!facingBack && preset.hairStyle === 'bob') {
    ctx.fillStyle = hairShadow;
    drawRoundedRect(ctx, -12, -20 - bob, 24, 17, 9);
    ctx.fill();
  } else if (!facingBack && preset.hairStyle === 'ponytail') {
    ctx.fillStyle = hairShadow;
    ctx.beginPath();
    ctx.ellipse(11.5, -14 - bob, 4.2, 7.2, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tailored Torso (SMA Putih Abu-Abu / Blazer Guru / Apron Staff)
  if (isTeacher || isStaff) {
    const torsoGrad = ctx.createLinearGradient(-11, -8 - bob, 11, 8 - bob);
    torsoGrad.addColorStop(0, shirtBase);
    torsoGrad.addColorStop(1, shirtDark);
    ctx.fillStyle = torsoGrad;
    drawRoundedRect(ctx, -11.5, -8 - bob, 23, 16.5, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (!facingBack) {
      // Inner crisp shirt & tie
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(-4.5, -8 - bob);
      ctx.lineTo(0, 1 - bob);
      ctx.lineTo(4.5, -8 - bob);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.moveTo(-1.3, -6 - bob);
      ctx.lineTo(1.3, -6 - bob);
      ctx.lineTo(1, 3 - bob);
      ctx.lineTo(0, 4.5 - bob);
      ctx.lineTo(-1, 3 - bob);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Crisp White SMA Shirt with soft hem shading
    const shirtGrad = ctx.createLinearGradient(0, -8 - bob, 0, 8.5 - bob);
    shirtGrad.addColorStop(0, '#FFFFFF');
    shirtGrad.addColorStop(1, '#E2E8F0');
    ctx.fillStyle = shirtGrad;
    drawRoundedRect(ctx, -11.5, -8 - bob, 23, 16.5, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Almamater / Outerwear shoulder panels matching preset
    ctx.fillStyle = shirtBase;
    drawRoundedRect(ctx, -11.5, -8 - bob, 4.8, 15.5, 3);
    ctx.fill();
    drawRoundedRect(ctx, 6.7, -8 - bob, 4.8, 15.5, 3);
    ctx.fill();

    if (!facingBack) {
      // Collar points
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(-4.5, -8 - bob);
      ctx.lineTo(-1.2, -3.5 - bob);
      ctx.lineTo(0, -6.2 - bob);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4.5, -8 - bob);
      ctx.lineTo(1.2, -3.5 - bob);
      ctx.lineTo(0, -6.2 - bob);
      ctx.closePath();
      ctx.fill();

      // Gray SMA Tie with knot
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(-1.8, -6.8 - bob);
      ctx.lineTo(1.8, -6.8 - bob);
      ctx.lineTo(0.9, -4.4 - bob);
      ctx.lineTo(-0.9, -4.4 - bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.moveTo(-1.2, -4.4 - bob);
      ctx.lineTo(1.2, -4.4 - bob);
      ctx.lineTo(1.6, 4.5 - bob);
      ctx.lineTo(0, 6.4 - bob);
      ctx.lineTo(-1.6, 4.5 - bob);
      ctx.closePath();
      ctx.fill();

      // OSIS Pocket Badge
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(3.2, -2 - bob, 2.8, 3);
    }
  }

  // Anatomical Neck + Chin Shadow
  ctx.fillStyle = skinShadow;
  drawRoundedRect(ctx, -3.6, -12.5 - bob, 7.2, 6.2, 2.5);
  ctx.fill();

  // Ears
  const earOffsetX = Math.max(-1.5, Math.min(1.5, facingX * 1.5));
  ctx.fillStyle = skinBase;
  ctx.strokeStyle = skinShadow;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.ellipse(-10.2 + earOffsetX * 0.4, -18.5 - bob, 2.1, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(10.2 + earOffsetX * 0.4, -18.5 - bob, 2.1, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Contoured Oval Human Head with 3D Radial Skin Gradient
  const faceGrad = ctx.createRadialGradient(-2.5, -22 - bob, 2, 0, -19 - bob, 13);
  faceGrad.addColorStop(0, skinLight);
  faceGrad.addColorStop(0.68, skinBase);
  faceGrad.addColorStop(1, skinShadow);
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(0, -19.2 - bob, 10.4, 11.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  if (facingBack) {
    // Back of head / full natural hair view when walking up or seated facing board
    ctx.fillStyle = hairBase;
    ctx.beginPath();
    ctx.ellipse(0, -20.2 - bob, 11, 11.4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (preset.hairStyle === 'cap') {
      ctx.fillStyle = shirtBase;
      ctx.beginPath();
      ctx.ellipse(0, -20.8 - bob, 11.2, 11.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = preset.accentColor;
      drawRoundedRect(ctx, -4, -17 - bob, 8, 2.5, 1.2);
      ctx.fill();
    } else if (preset.hairStyle === 'ponytail') {
      ctx.fillStyle = hairShadow;
      ctx.beginPath();
      ctx.ellipse(0, -13 - bob, 4.2, 6.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = preset.accentColor;
      ctx.beginPath();
      ctx.arc(0, -18 - bob, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Hair specular sheen arc on back of head
      ctx.strokeStyle = hairHighlight;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -21 - bob, 7, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  } else {
    // Facial Features (Facing Viewer / Diagonal)
    const lookX = Math.max(-2.2, Math.min(2.2, facingX * 2.2));
    const lookY = Math.max(-1.0, Math.min(1.4, facingY * 1.1));

    // Soft natural cheek warmth
    ctx.fillStyle = 'rgba(225, 29, 72, 0.12)';
    ctx.beginPath();
    ctx.ellipse(-5.4 + lookX * 0.7, -15.4 + lookY * 0.5 - bob, 2.2, 1.1, 0, 0, Math.PI * 2);
    ctx.ellipse(5.4 + lookX * 0.7, -15.4 + lookY * 0.5 - bob, 2.2, 1.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyebrows
    ctx.strokeStyle = hairShadow;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6.2 + lookX, -21.2 + lookY - bob);
    ctx.quadraticCurveTo(-4.2 + lookX, -22 + lookY - bob, -2.4 + lookX, -21.4 + lookY - bob);
    ctx.moveTo(2.4 + lookX, -21.4 + lookY - bob);
    ctx.quadraticCurveTo(4.2 + lookX, -22 + lookY - bob, 6.2 + lookX, -21.2 + lookY - bob);
    ctx.stroke();

    // Expressive Eyes: Sclera + Iris + Pupil + Specular Catchlight
    for (const ex of [-4.1, 4.1]) {
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(ex + lookX, -18.4 + lookY - bob, 2.15, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#2B1B12';
      ctx.beginPath();
      ctx.arc(ex + lookX * 1.15, -18.4 + lookY - bob, 1.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + 0.45 + lookX * 1.15, -18.9 + lookY - bob, 0.42, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle Nose Bridge & Tip Shadow
    ctx.strokeStyle = skinShadow;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lookX * 0.9, -18.5 + lookY - bob);
    ctx.lineTo(lookX * 0.9 - 0.3, -15.6 + lookY - bob);
    ctx.stroke();

    // Natural Warm Smile
    ctx.strokeStyle = '#9F4A47';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(lookX * 0.8, -13.6 + lookY * 0.5 - bob, 2.6, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    // Teacher Eyeglasses
    if (isTeacher) {
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.15;
      drawRoundedRect(ctx, -7 + lookX, -20.4 + lookY - bob, 5.6, 4.2, 1.3);
      ctx.stroke();
      drawRoundedRect(ctx, 1.4 + lookX, -20.4 + lookY - bob, 5.6, 4.2, 1.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-1.4 + lookX, -18.4 + lookY - bob);
      ctx.lineTo(1.4 + lookX, -18.4 + lookY - bob);
      ctx.stroke();
    }

    // Layered Front Hair Styles
    ctx.fillStyle = hairBase;
    if (preset.hairStyle === 'cap') {
      ctx.fillStyle = hairBase;
      ctx.fillRect(-10.4, -23.5 - bob, 2.2, 4);
      ctx.fillRect(8.2, -23.5 - bob, 2.2, 4);
      ctx.fillStyle = shirtBase;
      ctx.beginPath();
      ctx.arc(0, -21.2 - bob, 11, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = preset.accentColor;
      drawRoundedRect(ctx, -10.6, -23.4 - bob, 22.8, 3.6, 1.8);
      ctx.fill();
    } else if (preset.hairStyle === 'spiky') {
      ctx.beginPath();
      ctx.moveTo(-10.5, -19.5 - bob);
      ctx.lineTo(-9.5, -27 - bob);
      ctx.lineTo(-5.5, -24.5 - bob);
      ctx.lineTo(-3, -30.5 - bob);
      ctx.lineTo(0.5, -25.5 - bob);
      ctx.lineTo(3.5, -31.2 - bob);
      ctx.lineTo(6.8, -25 - bob);
      ctx.lineTo(10, -27.5 - bob);
      ctx.lineTo(10.5, -19.5 - bob);
      ctx.quadraticCurveTo(4, -24.2 - bob, 0, -23.2 - bob);
      ctx.quadraticCurveTo(-5, -24.2 - bob, -10.5, -19.5 - bob);
      ctx.fill();
    } else if (preset.hairStyle === 'curly') {
      for (const [hx, hy, hr] of [
        [-7.5, -25.5, 4.4],
        [-2.5, -28.2, 4.8],
        [3.2, -28, 4.8],
        [7.8, -25.2, 4.3],
      ]) {
        ctx.beginPath();
        ctx.arc(hx, hy - bob, hr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = hairHighlight;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(-2, -28 - bob, 2.1, 0, Math.PI * 2);
      ctx.arc(3.5, -27.5 - bob, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (preset.hairStyle === 'ponytail') {
      ctx.beginPath();
      ctx.arc(0, -21.2 - bob, 10.9, Math.PI * 0.96, Math.PI * 0.04);
      ctx.quadraticCurveTo(4, -24.5 - bob, -1, -23.5 - bob);
      ctx.quadraticCurveTo(-5.5, -24.5 - bob, -10.6, -20.8 - bob);
      ctx.fill();
    } else if (preset.hairStyle === 'bob') {
      ctx.beginPath();
      ctx.arc(0, -20.5 - bob, 11.4, Math.PI * 0.88, Math.PI * 0.12);
      ctx.quadraticCurveTo(3.5, -23.8 - bob, 0, -22.8 - bob);
      ctx.quadraticCurveTo(-3.5, -23.8 - bob, -10.8, -17.8 - bob);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, -21.4 - bob, 10.8, Math.PI * 0.95, Math.PI * 0.05);
      ctx.quadraticCurveTo(4, -24.8 - bob, 0, -23.6 - bob);
      ctx.quadraticCurveTo(-4.5, -24.5 - bob, -10.6, -20.2 - bob);
      ctx.fill();
    }

    // Hair Gloss Highlight
    if (preset.hairStyle !== 'cap' && preset.hairStyle !== 'curly') {
      ctx.strokeStyle = hairHighlight;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -22.5 - bob, 6.8, Math.PI * 1.18, Math.PI * 1.78);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // Name Label above head
  ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
  const displayLabel = isTeacher ? `${label} (Guru)` : label;
  const textWidth = ctx.measureText(displayLabel).width;
  const boxW = textWidth + 14;
  const boxH = 20;
  const labelY = -52 - bob;

  ctx.fillStyle = isPlayer
    ? 'rgba(15, 23, 42, 0.9)'
    : 'rgba(30, 41, 59, 0.82)';
  drawRoundedRect(ctx, -boxW / 2, labelY, boxW, boxH, 6);
  ctx.fill();

  if (isPlayer) {
    ctx.strokeStyle = preset.accentColor;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(displayLabel, 0, labelY + boxH / 2 + 0.5);

  ctx.restore();
}

export const ClassroomCanvas: React.FC<ClassroomCanvasProps> = ({
  profile,
  classroomName,
  theme,
  modalOpen,
  analogSensitivity = 1,
  gamepadAxisRef,
  touchAxisRef,
  teleportTarget,
  activeZoneId,
  activeHotspotId,
  remoteParticipants = [],
  onLocalMotion,
  onActiveZoneChange,
  onActiveHotspotChange,
  onOpenZone,
  onTriggerHotspot,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerRef = useRef({
    x: 490,
    y: 575,
    facingX: 0,
    facingY: -1,
    walkPhase: 0,
  });
  const cameraRef = useRef({ x: 0, y: 0 });
  const clickTargetRef = useRef<{
    x: number;
    y: number;
    openZoneAfter?: ZoneId;
    triggerHotspotAfter?: RoomHotspot;
  } | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const teleportRingRef = useRef<{ x: number; y: number; alpha: number } | null>(null);
  const lastZoneRef = useRef<ZoneId | null>(null);
  const lastHotspotIdRef = useRef<string | null>(null);
  const remoteParticipantsRef = useRef<ParticipantPresence[]>(remoteParticipants);
  remoteParticipantsRef.current = remoteParticipants;
  const remoteSmoothRef = useRef<
    Record<string, { x: number; y: number; walkPhase: number }>
  >({});
  const onLocalMotionRef = useRef(onLocalMotion);
  onLocalMotionRef.current = onLocalMotion;
  const lastMotionEmitRef = useRef(0);
  const lastMovingStateRef = useRef(false);
  const lastRoomIdRef = useRef<RoomId>('kelas');

  const activePreset =
    AVATAR_PRESETS.find((a) => a.id === profile.avatarId) ?? AVATAR_PRESETS[0];

  // Handle teleport requests
  useEffect(() => {
    if (!teleportTarget) return;
    playerRef.current.x = teleportTarget.x;
    playerRef.current.y = teleportTarget.y;
    playerRef.current.facingX = 0;
    playerRef.current.facingY = -1;
    clickTargetRef.current = null;
    teleportRingRef.current = { x: teleportTarget.x, y: teleportTarget.y, alpha: 1 };
  }, [teleportTarget]);

  // Keyboard movement listener
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = true;
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    const blur = () => {
      keysRef.current = {};
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  // Main 60fps Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // 1. Update player movement when no modal is open
      const p = playerRef.current;
      let vx = 0;
      let vy = 0;

      if (!modalOpen) {
        const k = keysRef.current;
        if (k['w'] || k['arrowup']) vy -= 1;
        if (k['s'] || k['arrowdown']) vy += 1;
        if (k['a'] || k['arrowleft']) vx -= 1;
        if (k['d'] || k['arrowright']) vx += 1;

        // Gamepad analog/D-pad
        const gx = gamepadAxisRef.current.x;
        const gy = gamepadAxisRef.current.y;
        if (Math.hypot(gx, gy) > 0.01) {
          vx = gx * analogSensitivity;
          vy = gy * analogSensitivity;
          clickTargetRef.current = null;
        }

        // Touch D-Pad
        const tx = touchAxisRef.current.x;
        const ty = touchAxisRef.current.y;
        if (Math.hypot(tx, ty) > 0.01) {
          vx = tx;
          vy = ty;
          clickTargetRef.current = null;
        }

        if (
          Math.hypot(vx, vy) > 0.01 &&
          Math.hypot(gx, gy) <= 0.01 &&
          Math.hypot(tx, ty) <= 0.01
        ) {
          clickTargetRef.current = null;
        }

        // Click-to-walk
        if (Math.hypot(vx, vy) < 0.01 && clickTargetRef.current) {
          const dx = clickTargetRef.current.x - p.x;
          const dy = clickTargetRef.current.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 8) {
            vx = dx / dist;
            vy = dy / dist;
          } else {
            const openAfter = clickTargetRef.current.openZoneAfter;
            const hotspotAfter = clickTargetRef.current.triggerHotspotAfter;
            clickTargetRef.current = null;
            if (openAfter) {
              onOpenZone(openAfter);
            } else if (hotspotAfter && onTriggerHotspot) {
              onTriggerHotspot(hotspotAfter);
            }
          }
        }

        const mag = Math.hypot(vx, vy);
        const maxScale = Math.max(1, analogSensitivity);
        if (mag > maxScale) {
          vx = (vx / mag) * maxScale;
          vy = (vy / mag) * maxScale;
        }

        if (mag > 0.01) {
          p.facingX = vx;
          p.facingY = vy;
          p.walkPhase += dt * 11 * Math.min(1, mag);

          const nextX = p.x + vx * PLAYER_SPEED * dt;
          let blockedX = false;
          for (const obs of CLASSROOM_OBSTACLES) {
            if (circleRectCollides(nextX, p.y, PLAYER_RADIUS, obs)) {
              blockedX = true;
              break;
            }
          }
          if (!blockedX) p.x = nextX;

          const nextY = p.y + vy * PLAYER_SPEED * dt;
          let blockedY = false;
          for (const obs of CLASSROOM_OBSTACLES) {
            if (circleRectCollides(p.x, nextY, PLAYER_RADIUS, obs)) {
              blockedY = true;
              break;
            }
          }
          if (!blockedY) p.y = nextY;
        }

        const isCurrentlyMoving = mag > 0.01;
        const detectedRoomNow = detectRoom(p.x, p.y).id;
        const shouldEmit =
          isCurrentlyMoving !== lastMovingStateRef.current ||
          detectedRoomNow !== lastRoomIdRef.current ||
          (isCurrentlyMoving && now - lastMotionEmitRef.current > 220) ||
          now - lastMotionEmitRef.current > 3500;

        if (shouldEmit && onLocalMotionRef.current) {
          lastMotionEmitRef.current = now;
          lastMovingStateRef.current = isCurrentlyMoving;
          lastRoomIdRef.current = detectedRoomNow;
          onLocalMotionRef.current({
            x: Math.round(p.x),
            y: Math.round(p.y),
            facingX: Number(p.facingX.toFixed(2)),
            facingY: Number(p.facingY.toFixed(2)),
            isMoving: isCurrentlyMoving,
            roomId: detectedRoomNow,
          });
        }
      }

      // Smooth camera-follow clamped to world bounds
      const targetCamX = Math.max(
        0,
        Math.min(WORLD_WIDTH - VIEW_WIDTH, p.x - VIEW_WIDTH / 2)
      );
      const targetCamY = Math.max(
        0,
        Math.min(WORLD_HEIGHT - VIEW_HEIGHT, p.y - VIEW_HEIGHT / 2)
      );
      const lerp = 1 - Math.exp(-10 * dt);
      cameraRef.current.x += (targetCamX - cameraRef.current.x) * lerp;
      cameraRef.current.y += (targetCamY - cameraRef.current.y) * lerp;
      const camX = cameraRef.current.x;
      const camY = cameraRef.current.y;

      // 2. Check proximity to the 3 main Interactive Zones & Room Hotspots
      let detectedZone: InteractiveZoneConfig | null = null;
      for (const zone of CLASSROOM_ZONES) {
        if (pointInRect(p.x, p.y, zone.triggerRect)) {
          detectedZone = zone;
          break;
        }
      }
      const detectedId = detectedZone ? detectedZone.id : null;
      if (detectedId !== lastZoneRef.current) {
        lastZoneRef.current = detectedId;
        onActiveZoneChange(detectedId);
      }

      let detectedHotspot: RoomHotspot | null = null;
      if (!detectedZone) {
        for (const hs of ROOM_HOTSPOTS) {
          if (pointInRect(p.x, p.y, hs.triggerRect)) {
            detectedHotspot = hs;
            break;
          }
        }
      }
      const detectedHotspotId = detectedHotspot ? detectedHotspot.id : null;
      if (detectedHotspotId !== lastHotspotIdRef.current) {
        lastHotspotIdRef.current = detectedHotspotId;
        onActiveHotspotChange?.(detectedHotspot);
      }

      // 3. HiDPI scaling
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.floor(VIEW_WIDTH * dpr);
      const targetH = Math.floor(VIEW_HEIGHT * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Clear viewport
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

      // === WORLD SPACE RENDER ===
      ctx.save();
      ctx.translate(-camX, -camY);

      const pulse = 0.55 + 0.45 * Math.sin(now * 0.005);

      // --- ROOM FLOORS ---
      // 1) Ruang Kelas XI IPA (Cream warm ceramic floor)
      ctx.fillStyle = '#F7F3EA';
      ctx.fillRect(32, 32, 908, 636);

      // 2) Lab Komputer (Cool anti-static blue-slate tile)
      ctx.fillStyle = '#EEF2FF';
      ctx.fillRect(960, 32, 900, 636);

      // 3) Perpustakaan (Warm wood parquet)
      ctx.fillStyle = '#F5EFE6';
      ctx.fillRect(1880, 32, 888, 636);

      // 3b) Ruang Kelas Multimedia (Studio acoustic dark-rose/slate tile)
      ctx.fillStyle = '#FDF2F8';
      ctx.fillRect(2788, 32, 860, 636);
      ctx.fillStyle = 'rgba(236, 72, 153, 0.08)';
      drawRoundedRect(ctx, 2990, 210, 456, 260, 18);
      ctx.fill();

      // 4) Lorong Kelas (Bright terrazzo corridor)
      ctx.fillStyle = '#F1F5F9';
      ctx.fillRect(32, 688, 3616, 262);

      // 5) Lab Biologi (Mint clean science tile)
      ctx.fillStyle = '#ECFDF5';
      ctx.fillRect(32, 970, 648, 798);

      // 6) Lab Kimia (Light lavender chemical tile)
      ctx.fillStyle = '#F5F3FF';
      ctx.fillRect(700, 970, 640, 798);

      // 7) Kantin Sekolah (Warm checkered tile)
      ctx.fillStyle = '#FFF7ED';
      ctx.fillRect(1360, 970, 640, 798);
      ctx.fillStyle = 'rgba(251, 146, 60, 0.12)';
      for (let cx = 1360; cx < 2000; cx += 64) {
        for (let cy = 970; cy < 1768; cy += 64) {
          if (((cx - 1360) / 64 + (cy - 970) / 64) % 2 === 0) {
            ctx.fillRect(cx, cy, 64, 64);
          }
        }
      }

      // 8) Lapangan Olahraga & Taman (Outdoor grass + court)
      ctx.fillStyle = '#86EFAC';
      ctx.fillRect(2020, 970, 1628, 798);
      // Grass stripes
      ctx.fillStyle = 'rgba(22, 163, 74, 0.12)';
      for (let gy = 970; gy < 1768; gy += 60) {
        if (((gy - 970) / 60) % 2 === 0) {
          ctx.fillRect(2020, gy, 1628, 30);
        }
      }

      // Subtle tile grid across indoor rooms
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = 1;
      for (let gx = 32; gx < 3648; gx += 64) {
        ctx.beginPath();
        ctx.moveTo(gx, 32);
        ctx.lineTo(gx, 950);
        ctx.stroke();
      }
      for (let gy = 32; gy < 950; gy += 64) {
        ctx.beginPath();
        ctx.moveTo(32, gy);
        ctx.lineTo(3648, gy);
        ctx.stroke();
      }

      // --- ROOM 1: RUANG KELAS XI IPA (SMA) ---
      // Center classroom rug
      ctx.fillStyle = 'rgba(14, 165, 233, 0.06)';
      drawRoundedRect(ctx, 215, 235, 550, 290, 20);
      ctx.fill();
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Interactive Zone Floor Highlights (Smartboard, Materi, Kuis)
      for (const zone of CLASSROOM_ZONES) {
        const isActive = detectedId === zone.id;
        ctx.save();
        ctx.fillStyle = isActive ? `${zone.accentHex}29` : `${zone.accentHex}10`;
        drawRoundedRect(
          ctx,
          zone.triggerRect.x + 6,
          zone.triggerRect.y + 6,
          zone.triggerRect.w - 12,
          zone.triggerRect.h - 12,
          14
        );
        ctx.fill();
        ctx.strokeStyle = isActive ? zone.accentHex : `${zone.accentHex}55`;
        ctx.lineWidth = isActive ? 3 : 1.5;
        ctx.setLineDash(isActive ? [] : [6, 6]);
        ctx.stroke();
        ctx.restore();
      }

      // Room Hotspot Floor Highlights (other rooms)
      for (const hs of ROOM_HOTSPOTS) {
        const isActive = detectedHotspotId === hs.id;
        ctx.save();
        ctx.fillStyle = isActive ? `${hs.accentHex}30` : `${hs.accentHex}12`;
        drawRoundedRect(
          ctx,
          hs.triggerRect.x + 4,
          hs.triggerRect.y + 4,
          hs.triggerRect.w - 8,
          hs.triggerRect.h - 8,
          12
        );
        ctx.fill();
        ctx.strokeStyle = isActive ? hs.accentHex : `${hs.accentHex}66`;
        ctx.lineWidth = isActive ? 3 : 1.5;
        ctx.setLineDash(isActive ? [] : [6, 6]);
        ctx.stroke();
        ctx.restore();
      }

      // === ARCHITECTURAL WALLS ===
      ctx.fillStyle = theme === 'dark' ? '#CBD5E1' : '#DCE4EE';
      // Perimeter walls
      ctx.fillRect(0, 0, WORLD_WIDTH, 32);
      ctx.fillRect(0, WORLD_HEIGHT - 32, WORLD_WIDTH, 32);
      ctx.fillRect(0, 0, 32, WORLD_HEIGHT);
      ctx.fillRect(WORLD_WIDTH - 32, 0, 32, WORLD_HEIGHT);

      // Wall base shadows
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(32, 28, WORLD_WIDTH - 64, 6);

      // Top Wing Dividers
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(940, 32, 20, 636);
      ctx.fillRect(1860, 32, 20, 636);
      ctx.fillRect(2768, 32, 20, 636);

      // Top Wing -> Lorong Wall segments (doorways open!)
      const topWallSegs: Rect[] = [
        { x: 32, y: 668, w: 378, h: 20 },
        { x: 570, y: 668, w: 390, h: 20 },
        { x: 960, y: 668, w: 370, h: 20 },
        { x: 1490, y: 668, w: 390, h: 20 },
        { x: 1880, y: 668, w: 360, h: 20 },
        { x: 2400, y: 668, w: 368, h: 20 },
        { x: 2788, y: 668, w: 350, h: 20 },
        { x: 3298, y: 668, w: 350, h: 20 },
      ];
      for (const s of topWallSegs) {
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(s.x, s.y + s.h - 4, s.w, 4);
      }

      // Lorong -> Bottom Wing Wall segments (doorways open!)
      const botWallSegs: Rect[] = [
        { x: 32, y: 950, w: 253, h: 20 },
        { x: 435, y: 950, w: 265, h: 20 },
        { x: 700, y: 950, w: 245, h: 20 },
        { x: 1095, y: 950, w: 265, h: 20 },
        { x: 1360, y: 950, w: 245, h: 20 },
        { x: 1755, y: 950, w: 265, h: 20 },
        { x: 2020, y: 950, w: 270, h: 20 },
        { x: 2490, y: 950, w: 1158, h: 20 },
      ];
      for (const s of botWallSegs) {
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(s.x, s.y + s.h - 4, s.w, 4);
      }

      // Bottom Wing Dividers
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(680, 970, 20, 798);
      ctx.fillRect(1340, 970, 20, 798);
      ctx.fillRect(2000, 970, 20, 798);

      // Doorway threshold mats & directional signs
      const doorways = [
        { x: 410, y: 668, w: 160, label: 'PINTU KELUAR → LORONG' },
        { x: 1330, y: 668, w: 160, label: 'LAB KOMPUTER' },
        { x: 2240, y: 668, w: 160, label: 'PERPUSTAKAAN' },
        { x: 3138, y: 668, w: 160, label: 'KELAS MULTIMEDIA' },
        { x: 285, y: 950, w: 150, label: 'LAB BIOLOGI' },
        { x: 945, y: 950, w: 150, label: 'LAB KIMIA' },
        { x: 1605, y: 950, w: 150, label: 'KANTIN SMA' },
        { x: 2290, y: 950, w: 200, label: 'LAPANGAN' },
      ];
      for (const d of doorways) {
        ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
        ctx.fillRect(d.x, d.y + 4, d.w, 12);
        // Open wooden door leaves at doorway edges
        ctx.fillStyle = '#92400E';
        ctx.fillRect(d.x - 4, d.y - 2, 8, 24);
        ctx.fillRect(d.x + d.w - 4, d.y - 2, 8, 24);
        // Doorway sign
        const signW = Math.max(116, d.label.length * 6.4 + 18);
        ctx.fillStyle = '#0F172A';
        drawRoundedRect(ctx, d.x + d.w / 2 - signW / 2, d.y + 1, signW, 18, 5);
        ctx.fill();
        ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(d.label, d.x + d.w / 2, d.y + 10);
      }

      // Dedicated Classroom Exit Door to Cover Screen (right beside classroom doorway)
      {
        const activeExit = detectedHotspotId === 'hotspot-pintu-keluar';
        const ex = 582;
        const ey = 616;
        // Door mat
        ctx.fillStyle = activeExit ? 'rgba(225, 29, 72, 0.28)' : 'rgba(225, 29, 72, 0.14)';
        drawRoundedRect(ctx, ex - 4, ey - 8, 64, 58, 8);
        ctx.fill();
        // Door frame & wooden door panel
        ctx.fillStyle = '#451A03';
        drawRoundedRect(ctx, ex + 4, ey + 30, 48, 22, 4);
        ctx.fill();
        ctx.fillStyle = '#B45309';
        drawRoundedRect(ctx, ex + 8, ey + 33, 40, 16, 3);
        ctx.fill();
        // Gold handle
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.arc(ex + 41, ey + 41, 2.5, 0, Math.PI * 2);
        ctx.fill();
        // EXIT Sign
        ctx.fillStyle = activeExit ? '#E11D48' : '#059669';
        drawRoundedRect(ctx, ex + 2, ey + 10, 52, 16, 4);
        ctx.fill();
        ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('EXIT KELUAR', ex + 28, ey + 18);
      }

      // === RUANG KELAS XI IPA DETAILS ===
      // Classroom Banner Sign
      {
        const signW = 360;
        const signX = 480 - signW / 2;
        ctx.fillStyle = '#0F172A';
        drawRoundedRect(ctx, signX, 6, signW, 22, 6);
        ctx.fill();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(classroomName || 'Kelas XI IPA · SMA Pak GuruAI', 480, 17);
      }

      // SMA Decor on Front Wall: Foto Presiden & Wapres + Garuda Pancasila!
      // Left Portrait (Presiden)
      ctx.fillStyle = '#78350F';
      drawRoundedRect(ctx, 212, 42, 26, 32, 3);
      ctx.fill();
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(216, 46, 18, 24);
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(225, 55, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(220, 61, 10, 8);

      // Garuda Pancasila emblem above/beside Smartboard (x: 256)
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(270, 56, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(265, 52, 10, 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(265, 56, 10, 4);

      // Right Portrait (Wakil Presiden)
      ctx.fillStyle = '#78350F';
      drawRoundedRect(ctx, 682, 42, 26, 32, 3);
      ctx.fill();
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(686, 46, 18, 24);
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(695, 55, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(690, 61, 10, 8);

      // Jam Dinding SMA
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(746, 56, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(746, 56);
      ctx.lineTo(746, 47);
      ctx.moveTo(746, 56);
      ctx.lineTo(753, 56);
      ctx.stroke();

      // Jadwal Piket Board on front-right wall
      ctx.fillStyle = '#059669';
      drawRoundedRect(ctx, 780, 42, 74, 34, 4);
      ctx.fill();
      ctx.strokeStyle = '#064E3B';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '700 8px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#ECFDF5';
      ctx.textAlign = 'center';
      ctx.fillText('JADWAL PIKET', 817, 53);
      ctx.fillStyle = '#A7F3D0';
      ctx.fillRect(790, 61, 54, 3);
      ctx.fillRect(790, 67, 42, 3);

      // Zone 1: Smartboard Video
      {
        const sb = CLASSROOM_ZONES[0].objectRect;
        const active = detectedId === 'smartboard';
        if (active) {
          ctx.fillStyle = `rgba(14, 165, 233, ${0.22 * pulse})`;
          drawRoundedRect(ctx, sb.x - 8, sb.y - 6, sb.w + 16, sb.h + 14, 12);
          ctx.fill();
        }
        ctx.fillStyle = '#0F172A';
        drawRoundedRect(ctx, sb.x, sb.y, sb.w, sb.h, 8);
        ctx.fill();
        ctx.fillStyle = active ? '#0284C7' : '#1E293B';
        drawRoundedRect(ctx, sb.x + 8, sb.y + 7, sb.w - 16, sb.h - 14, 4);
        ctx.fill();
        ctx.fillStyle = '#E0F2FE';
        ctx.beginPath();
        ctx.moveTo(sb.x + 30, sb.y + 20);
        ctx.lineTo(sb.x + 30, sb.y + 38);
        ctx.lineTo(sb.x + 48, sb.y + 29);
        ctx.closePath();
        ctx.fill();
        ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.fillText('SMARTBOARD VIDEO', sb.x + 60, sb.y + 24);
        ctx.font = '500 10.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#BAE6FD';
        ctx.fillText('Pak GuruAI Studio · Materi Video', sb.x + 60, sb.y + 40);
      }

      // Zone 2: Papan Materi Digital
      {
        const pm = CLASSROOM_ZONES[1].objectRect;
        const active = detectedId === 'materi';
        if (active) {
          ctx.fillStyle = `rgba(16, 185, 129, ${0.24 * pulse})`;
          drawRoundedRect(ctx, pm.x - 4, pm.y - 8, pm.w + 14, pm.h + 16, 12);
          ctx.fill();
        }
        ctx.fillStyle = '#1E293B';
        drawRoundedRect(ctx, pm.x, pm.y, pm.w, pm.h, 10);
        ctx.fill();
        ctx.fillStyle = active ? '#059669' : '#065F46';
        drawRoundedRect(ctx, pm.x + 10, pm.y + 12, pm.w - 18, pm.h - 24, 6);
        ctx.fill();
        ctx.fillStyle = '#A7F3D0';
        for (let ly = pm.y + 32; ly < pm.y + pm.h - 32; ly += 22) {
          drawRoundedRect(ctx, pm.x + 18, ly, 30, 6, 3);
          ctx.fill();
        }
        ctx.save();
        ctx.translate(pm.x + pm.w + 16, pm.y + pm.h / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#065F46';
        ctx.textAlign = 'center';
        ctx.fillText('PAPAN MATERI DIGITAL', 0, 0);
        ctx.restore();
      }

      // Zone 3: Kios Kuis & Ujian
      {
        const kk = CLASSROOM_ZONES[2].objectRect;
        const active = detectedId === 'kuis';
        if (active) {
          ctx.fillStyle = `rgba(245, 158, 11, ${0.24 * pulse})`;
          drawRoundedRect(ctx, kk.x - 10, kk.y - 8, kk.w + 14, kk.h + 16, 12);
          ctx.fill();
        }
        ctx.fillStyle = '#1E293B';
        drawRoundedRect(ctx, kk.x, kk.y, kk.w, kk.h, 10);
        ctx.fill();
        ctx.fillStyle = active ? '#D97706' : '#92400E';
        drawRoundedRect(ctx, kk.x + 8, kk.y + 12, kk.w - 18, kk.h - 24, 6);
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        for (let qy = kk.y + 32; qy < kk.y + kk.h - 32; qy += 28) {
          drawRoundedRect(ctx, kk.x + 16, qy, 12, 12, 3);
          ctx.fill();
          drawRoundedRect(ctx, kk.x + 33, qy + 3, 18, 6, 3);
          ctx.fill();
        }
        ctx.save();
        ctx.translate(kk.x - 16, kk.y + kk.h / 2);
        ctx.rotate(Math.PI / 2);
        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#92400E';
        ctx.textAlign = 'center';
        ctx.fillText('KIOS KUIS & UJIAN', 0, 0);
        ctx.restore();
      }

      // Potted Plants in Kelas
      for (const [px, py] of [
        [73, 75],
        [897, 75],
      ]) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
        ctx.beginPath();
        ctx.ellipse(px, py + 14, 16, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#B45309';
        ctx.beginPath();
        ctx.arc(px, py + 4, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#15803D';
        for (let a = 0; a < 5; a++) {
          const ang = (a / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(
            px + Math.cos(ang) * 8,
            py - 2 + Math.sin(ang) * 6,
            8,
            4.5,
            ang,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }

      // Back cabinets in Kelas
      for (const bx of [110, 650]) {
        ctx.fillStyle = '#78350F';
        drawRoundedRect(ctx, bx, 598, 200, 46, 6);
        ctx.fill();
        ctx.fillStyle = '#92400E';
        drawRoundedRect(ctx, bx + 6, 604, 188, 34, 4);
        ctx.fill();
        const colors = ['#38BDF8', '#34D399', '#FBBF24', '#FB7185', '#A78BFA'];
        for (let i = 0; i < 11; i++) {
          ctx.fillStyle = colors[i % colors.length];
          ctx.fillRect(bx + 14 + i * 16, 608, 10, 26);
        }
      }

      // Meja Guru
      {
        const td = TEACHER_DESK;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
        drawRoundedRect(ctx, td.x + 4, td.y + 6, td.w, td.h, 8);
        ctx.fill();
        ctx.fillStyle = '#92400E';
        drawRoundedRect(ctx, td.x, td.y + 6, td.w, td.h, 8);
        ctx.fill();
        ctx.fillStyle = '#D97706';
        drawRoundedRect(ctx, td.x, td.y, td.w, td.h - 6, 8);
        ctx.fill();
        ctx.fillStyle = '#334155';
        drawRoundedRect(ctx, td.x + 20, td.y + 14, 40, 26, 4);
        ctx.fill();
        ctx.fillStyle = '#38BDF8';
        drawRoundedRect(ctx, td.x + 24, td.y + 17, 32, 16, 2);
        ctx.fill();
        ctx.fillStyle = '#059669';
        drawRoundedRect(ctx, td.x + 88, td.y + 12, 32, 22, 3);
        ctx.fill();
        ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#451A03';
        ctx.textAlign = 'center';
        ctx.fillText('MEJA GURU', td.x + td.w / 2, td.y + td.h + 12);
      }

      // Student Desks + Tas Ransel SMA + Seated NPCs
      STUDENT_DESKS.forEach((desk, index) => {
        const chairX = desk.x + desk.w / 2;
        const chairY = desk.y + desk.h + 10;
        ctx.fillStyle = '#475569';
        drawRoundedRect(ctx, chairX - 18, chairY - 12, 36, 20, 6);
        ctx.fill();

        // Backpack hanging beside chair
        ctx.fillStyle = index % 2 === 0 ? '#1D4ED8' : '#BE123C';
        drawRoundedRect(ctx, desk.x + desk.w - 14, desk.y + desk.h - 2, 14, 16, 4);
        ctx.fill();

        const npc = NPC_STUDENTS.find((n) => n.deskIndex === index);
        if (npc) {
          drawAvatarCharacter(
            ctx,
            chairX,
            chairY - 4,
            {
              shirtColor: npc.shirtColor,
              accentColor: '#94A3B8',
              skinColor: npc.skinColor,
              hairColor: npc.hairColor,
              hairStyle: npc.hairStyle,
            },
            npc.name,
            { seated: true, facingX: 0, facingY: -1 }
          );
        }

        ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
        drawRoundedRect(ctx, desk.x + 3, desk.y + 5, desk.w, desk.h, 8);
        ctx.fill();
        ctx.fillStyle = '#B45309';
        drawRoundedRect(ctx, desk.x, desk.y + 5, desk.w, desk.h, 8);
        ctx.fill();
        ctx.fillStyle = '#F5DEB3';
        drawRoundedRect(ctx, desk.x, desk.y, desk.w, desk.h - 5, 8);
        ctx.fill();
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        drawRoundedRect(ctx, desk.x + 20, desk.y + 12, 26, 18, 2);
        ctx.fill();
      });

      // === ROOM 2: LAB KOMPUTER ===
      // Room Banner
      ctx.fillStyle = '#312E81';
      drawRoundedRect(ctx, 1280, 38, 260, 36, 8);
      ctx.fill();
      ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#E0E7FF';
      ctx.textAlign = 'center';
      ctx.fillText('LAB KOMPUTER · MEDIA & KUIS', 1410, 56);

      // Server Rack
      ctx.fillStyle = '#0F172A';
      drawRoundedRect(ctx, 1005, 55, 120, 56, 8);
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#22C55E' : '#38BDF8';
        ctx.beginPath();
        ctx.arc(1025 + i * 24, 83, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText('SERVER', 1065, 67);

      // 4 PC Workstation Tables
      for (const tbl of [
        { x: 1055, y: 200, w: 240, h: 64 },
        { x: 1525, y: 200, w: 240, h: 64 },
        { x: 1055, y: 390, w: 240, h: 64 },
        { x: 1525, y: 390, w: 240, h: 64 },
      ]) {
        ctx.fillStyle = '#334155';
        drawRoundedRect(ctx, tbl.x, tbl.y, tbl.w, tbl.h, 8);
        ctx.fill();
        ctx.fillStyle = '#CBD5E1';
        drawRoundedRect(ctx, tbl.x + 4, tbl.y + 4, tbl.w - 8, tbl.h - 10, 6);
        ctx.fill();
        for (let m = 0; m < 3; m++) {
          const mx = tbl.x + 24 + m * 74;
          ctx.fillStyle = '#0F172A';
          drawRoundedRect(ctx, mx, tbl.y + 12, 46, 26, 3);
          ctx.fill();
          ctx.fillStyle = '#38BDF8';
          drawRoundedRect(ctx, mx + 3, tbl.y + 15, 40, 20, 2);
          ctx.fill();
          ctx.fillStyle = '#475569';
          ctx.fillRect(mx + 6, tbl.y + 42, 34, 8);
        }
      }

      // === ROOM 3: PERPUSTAKAAN SMA ===
      ctx.fillStyle = '#065F46';
      drawRoundedRect(ctx, 2215, 38, 210, 34, 8);
      ctx.fill();
      ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#D1FAE5';
      ctx.textAlign = 'center';
      ctx.fillText('PERPUSTAKAAN & KATALOG PDF', 2320, 55);

      // Bookcases
      for (const shelf of [
        { x: 1930, y: 80, w: 240, h: 52 },
        { x: 2470, y: 80, w: 240, h: 52 },
      ]) {
        ctx.fillStyle = '#78350F';
        drawRoundedRect(ctx, shelf.x, shelf.y, shelf.w, shelf.h, 6);
        ctx.fill();
        const cols = ['#0EA5E9', '#10B981', '#F59E0B', '#E11D48', '#8B5CF6'];
        for (let i = 0; i < 13; i++) {
          ctx.fillStyle = cols[i % cols.length];
          ctx.fillRect(shelf.x + 12 + i * 17, shelf.y + 10, 12, 32);
        }
      }
      for (const sideShelf of [
        { x: 1920, y: 280, w: 60, h: 220 },
        { x: 2668, y: 280, w: 60, h: 220 },
      ]) {
        ctx.fillStyle = '#78350F';
        drawRoundedRect(ctx, sideShelf.x, sideShelf.y, sideShelf.w, sideShelf.h, 6);
        ctx.fill();
        const cols = ['#FBBF24', '#38BDF8', '#34D399', '#FB7185'];
        for (let i = 0; i < 11; i++) {
          ctx.fillStyle = cols[i % cols.length];
          ctx.fillRect(sideShelf.x + 12, sideShelf.y + 14 + i * 18, 36, 12);
        }
      }
      // Reading Tables
      for (const rt of [
        { x: 2100, y: 240, w: 180, h: 72 },
        { x: 2370, y: 240, w: 180, h: 72 },
      ]) {
        ctx.fillStyle = '#B45309';
        drawRoundedRect(ctx, rt.x, rt.y, rt.w, rt.h, 10);
        ctx.fill();
        ctx.fillStyle = '#FDE68A';
        drawRoundedRect(ctx, rt.x + 6, rt.y + 5, rt.w - 12, rt.h - 12, 8);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(rt.x + 32, rt.y + 20, 34, 24);
        ctx.fillRect(rt.x + 114, rt.y + 20, 34, 24);
      }
      // Librarian Desk
      ctx.fillStyle = '#0F766E';
      drawRoundedRect(ctx, 1960, 540, 160, 58, 8);
      ctx.fill();
      ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#CCFBF1';
      ctx.fillText('MEJA PUSTAKAWAN', 2040, 570);

      // === ROOM 3B: RUANG KELAS MULTIMEDIA ===
      // Banner
      ctx.fillStyle = '#831843';
      drawRoundedRect(ctx, 3058, 38, 320, 34, 8);
      ctx.fill();
      ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#FCE7F3';
      ctx.textAlign = 'center';
      ctx.fillText('RUANG KELAS MULTIMEDIA · STUDIO 4K', 3218, 55);

      // Main 4K Cinema Projection Screen (in front of hotspot)
      ctx.fillStyle = '#0F172A';
      drawRoundedRect(ctx, 3088, 78, 260, 46, 8);
      ctx.fill();
      const mmGrad = ctx.createLinearGradient(3096, 84, 3340, 118);
      mmGrad.addColorStop(0, '#DB2777');
      mmGrad.addColorStop(0.5, '#7C3AED');
      mmGrad.addColorStop(1, '#0EA5E9');
      ctx.fillStyle = mmGrad;
      drawRoundedRect(ctx, 3096, 84, 244, 34, 5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.moveTo(3211, 93);
      ctx.lineTo(3229, 101);
      ctx.lineTo(3211, 109);
      ctx.closePath();
      ctx.fill();

      // Meja Mixing Audio & Video (2840, 190, 190x64)
      ctx.fillStyle = '#1E293B';
      drawRoundedRect(ctx, 2840, 190, 190, 64, 8);
      ctx.fill();
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, 2848, 198, 174, 48, 5);
      ctx.fill();
      // Audio faders & dual preview monitors
      for (let f = 0; f < 6; f++) {
        ctx.fillStyle = f % 2 === 0 ? '#EC4899' : '#38BDF8';
        ctx.fillRect(2860 + f * 14, 212 + ((f * 7) % 14), 6, 18);
      }
      ctx.fillStyle = '#0EA5E9';
      ctx.fillRect(2952, 206, 58, 30);

      // Green Screen & Podcast Studio Booth (3425, 150, 180x96)
      ctx.fillStyle = '#15803D';
      drawRoundedRect(ctx, 3425, 150, 180, 96, 10);
      ctx.fill();
      ctx.fillStyle = '#22C55E';
      drawRoundedRect(ctx, 3433, 158, 164, 42, 6);
      ctx.fill();
      ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('GREEN SCREEN & PODCAST', 3515, 179);
      // Camera & Ring Light icon on studio floor
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(3495, 214, 40, 22);
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(3465, 224, 9, 0, Math.PI * 2);
      ctx.stroke();

      // Editing & Animation Workstations (2840,380 & 3390,380)
      for (const ew of [
        { x: 2840, y: 380, w: 200, h: 64 },
        { x: 3390, y: 380, w: 200, h: 64 },
      ]) {
        ctx.fillStyle = '#312E81';
        drawRoundedRect(ctx, ew.x, ew.y, ew.w, ew.h, 8);
        ctx.fill();
        ctx.fillStyle = '#E0E7FF';
        drawRoundedRect(ctx, ew.x + 6, ew.y + 6, ew.w - 12, ew.h - 12, 6);
        ctx.fill();
        for (let m = 0; m < 2; m++) {
          const mx = ew.x + 24 + m * 86;
          ctx.fillStyle = '#0F172A';
          drawRoundedRect(ctx, mx, ew.y + 12, 66, 30, 4);
          ctx.fill();
          ctx.fillStyle = m === 0 ? '#F472B6' : '#38BDF8';
          drawRoundedRect(ctx, mx + 4, ew.y + 16, 58, 22, 2);
          ctx.fill();
        }
      }

      // Camera & Lighting Gear Rack (2840, 545, 150x52)
      ctx.fillStyle = '#475569';
      drawRoundedRect(ctx, 2840, 545, 150, 52, 8);
      ctx.fill();
      ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText('RAK KAMERA & MIC', 2915, 571);

      // === LORONG KELAS LOCKERS & MADING ===
      for (const locker of [
        { x: 90, y: 692, w: 240, h: 32 },
        { x: 640, y: 692, w: 250, h: 32 },
        { x: 1560, y: 692, w: 240, h: 32 },
        { x: 1940, y: 692, w: 240, h: 32 },
        { x: 2820, y: 692, w: 240, h: 32 },
      ]) {
        ctx.fillStyle = '#1E40AF';
        drawRoundedRect(ctx, locker.x, locker.y, locker.w, locker.h, 4);
        ctx.fill();
        ctx.strokeStyle = '#93C5FD';
        ctx.lineWidth = 1;
        for (let lx = locker.x + 30; lx < locker.x + locker.w; lx += 30) {
          ctx.beginPath();
          ctx.moveTo(lx, locker.y + 4);
          ctx.lineTo(lx, locker.y + locker.h - 4);
          ctx.stroke();
        }
      }
      // Mading OSIS SMA (x: 1020, y: 692)
      ctx.fillStyle = '#78350F';
      drawRoundedRect(ctx, 1020, 692, 240, 32, 5);
      ctx.fill();
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(1032, 696, 46, 22);
      ctx.fillStyle = '#DBEAFE';
      ctx.fillRect(1088, 696, 54, 22);
      ctx.fillStyle = '#FCE7F3';
      ctx.fillRect(1152, 696, 46, 22);
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#0F172A';
      ctx.fillText('MADING OSIS SMA', 1140, 738);

      // Pintu Utama Sekolah (Exit door at left end of Lorong)
      {
        const activeMainExit = detectedHotspotId === 'hotspot-pintu-keluar-lorong';
        ctx.fillStyle = '#0F172A';
        drawRoundedRect(ctx, 32, 782, 22, 96, 4);
        ctx.fill();
        ctx.fillStyle = '#38BDF8';
        drawRoundedRect(ctx, 36, 788, 12, 40, 2);
        ctx.fill();
        drawRoundedRect(ctx, 36, 832, 12, 40, 2);
        ctx.fill();
        ctx.fillStyle = activeMainExit ? '#E11D48' : '#059669';
        drawRoundedRect(ctx, 56, 818, 64, 20, 5);
        ctx.fill();
        ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.fillText('PINTU KELUAR', 88, 828);
      }

      // === ROOM 5: LAB BIOLOGI ===
      ctx.fillStyle = '#14532D';
      drawRoundedRect(ctx, 210, 995, 300, 32, 8);
      ctx.fill();
      ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#DCFCE7';
      ctx.fillText('LAB BIOLOGI · MIKROSKOP & SEL', 360, 1011);

      // Specimen Cabinet
      ctx.fillStyle = '#065F46';
      drawRoundedRect(ctx, 56, 1060, 60, 220, 8);
      ctx.fill();
      for (let sy = 1080; sy < 1260; sy += 42) {
        ctx.fillStyle = '#A7F3D0';
        drawRoundedRect(ctx, 68, sy, 36, 28, 4);
        ctx.fill();
      }
      // Microscope benches
      for (const mb of [
        { x: 200, y: 1180, w: 260, h: 68 },
        { x: 200, y: 1410, w: 260, h: 68 },
      ]) {
        ctx.fillStyle = '#1E293B';
        drawRoundedRect(ctx, mb.x, mb.y, mb.w, mb.h, 8);
        ctx.fill();
        ctx.fillStyle = '#334155';
        drawRoundedRect(ctx, mb.x + 6, mb.y + 6, mb.w - 12, mb.h - 14, 6);
        ctx.fill();
        // Microscopes
        for (const mx of [mb.x + 50, mb.x + 180]) {
          ctx.fillStyle = '#E2E8F0';
          ctx.fillRect(mx, mb.y + 18, 26, 26);
          ctx.fillStyle = '#16A34A';
          ctx.beginPath();
          ctx.arc(mx + 13, mb.y + 31, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Terrarium
      ctx.fillStyle = '#15803D';
      drawRoundedRect(ctx, 90, 1620, 180, 72, 12);
      ctx.fill();
      ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#ECFDF5';
      ctx.fillText('TERARIUM BOTANI', 180, 1656);

      // === ROOM 6: LAB KIMIA ===
      ctx.fillStyle = '#4C1D95';
      drawRoundedRect(ctx, 870, 995, 300, 32, 8);
      ctx.fill();
      ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#EDE9FE';
      ctx.fillText('LAB KIMIA · REAKSI & TABEL PERIODIK', 1020, 1011);

      // Periodic Table on right wall
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, 1245, 1120, 60, 220, 6);
      ctx.fill();
      ctx.strokeStyle = '#6D28D9';
      ctx.lineWidth = 2;
      ctx.stroke();
      const ptCols = ['#38BDF8', '#F472B6', '#FBBF24', '#34D399'];
      for (let py = 1135; py < 1320; py += 20) {
        for (let px = 1255; px < 1295; px += 18) {
          ctx.fillStyle = ptCols[(px + py) % ptCols.length];
          ctx.fillRect(px, py, 14, 14);
        }
      }

      // Chemistry benches with colorful flasks
      for (const cb of [
        { x: 840, y: 1180, w: 260, h: 70 },
        { x: 840, y: 1410, w: 260, h: 70 },
      ]) {
        ctx.fillStyle = '#0F172A';
        drawRoundedRect(ctx, cb.x, cb.y, cb.w, cb.h, 8);
        ctx.fill();
        const flaskCols = ['#0EA5E9', '#EC4899', '#F59E0B', '#10B981'];
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = flaskCols[i];
          ctx.beginPath();
          ctx.arc(cb.x + 42 + i * 56, cb.y + 35, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#E2E8F0';
          ctx.fillRect(cb.x + 39 + i * 56, cb.y + 18, 6, 10);
        }
      }
      // Lemari Asam (Fume Hood)
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, 870, 1650, 280, 66, 8);
      ctx.fill();
      ctx.fillStyle = '#BAE6FD';
      drawRoundedRect(ctx, 886, 1662, 248, 36, 4);
      ctx.fill();
      ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#0F172A';
      ctx.fillText('LEMARI ASAM (FUME HOOD)', 1010, 1680);

      // === ROOM 7: KANTIN SEKOLAH ===
      ctx.fillStyle = '#9A3412';
      drawRoundedRect(ctx, 1545, 995, 270, 32, 8);
      ctx.fill();
      ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#FFEDD5';
      ctx.fillText('KANTIN SEHAT SMA PAK GURUAI', 1680, 1011);

      // Dining tables
      for (const dtbl of [
        { x: 1440, y: 1190, w: 180, h: 68 },
        { x: 1740, y: 1190, w: 180, h: 68 },
        { x: 1590, y: 1360, w: 180, h: 68 },
      ]) {
        ctx.fillStyle = '#EA580C';
        drawRoundedRect(ctx, dtbl.x, dtbl.y, dtbl.w, dtbl.h, 12);
        ctx.fill();
        ctx.fillStyle = '#FFEDD5';
        drawRoundedRect(ctx, dtbl.x + 6, dtbl.y + 6, dtbl.w - 12, dtbl.h - 14, 8);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(dtbl.x + 48, dtbl.y + 32, 10, 0, Math.PI * 2);
        ctx.arc(dtbl.x + 132, dtbl.y + 32, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      // Ibu Kantin Counter
      ctx.fillStyle = '#9A3412';
      drawRoundedRect(ctx, 1440, 1590, 480, 64, 10);
      ctx.fill();
      ctx.fillStyle = '#FDBA74';
      drawRoundedRect(ctx, 1448, 1596, 464, 46, 6);
      ctx.fill();
      ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#7C2D12';
      ctx.fillText('KONTER KANTIN · BAKSO · MIE AYAM · ES TEH', 1680, 1619);

      // === ROOM 8: LAPANGAN OLAHRAGA ===
      // Court surface
      ctx.fillStyle = '#C2410C';
      drawRoundedRect(ctx, 2120, 1095, 560, 560, 14);
      ctx.fill();
      ctx.fillStyle = '#EA580C';
      drawRoundedRect(ctx, 2138, 1113, 524, 524, 10);
      ctx.fill();
      // White Court Lines
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.strokeRect(2138, 1113, 524, 524);
      ctx.beginPath();
      ctx.moveTo(2138, 1375);
      ctx.lineTo(2662, 1375);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(2400, 1375, 58, 0, Math.PI * 2);
      ctx.stroke();
      // Basketball Hoops
      for (const hy of [1113, 1627]) {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(2370, hy - 5, 60, 10);
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(2400, hy + (hy < 1300 ? 18 : -18), 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Bleachers (Tribun)
      ctx.fillStyle = '#475569';
      drawRoundedRect(ctx, 2045, 1180, 48, 340, 8);
      ctx.fill();
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(2055, 1192, 10, 316);
      ctx.fillRect(2073, 1192, 10, 316);

      // Tiang Bendera Merah Putih
      ctx.fillStyle = '#E2E8F0';
      drawRoundedRect(ctx, 2665, 1015, 50, 50, 8);
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.fillRect(2688, 975, 4, 65);
      const wave = Math.sin(now * 0.006) * 3;
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(2692, 976 + wave * 0.3, 38, 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(2692, 988 + wave * 0.3, 38, 12);

      // Expanded Futsal Pitch & Taman Gazebo (right side of Lapangan)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.strokeRect(2840, 1095, 680, 420);
      ctx.beginPath();
      ctx.moveTo(3180, 1095);
      ctx.lineTo(3180, 1515);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(3180, 1305, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#92400E';
      drawRoundedRect(ctx, 3060, 1585, 200, 52, 10);
      ctx.fill();
      ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#FEF3C7';
      ctx.textAlign = 'center';
      ctx.fillText('GAZEBO TAMAN SEKOLAH', 3160, 1611);

      // === CAMPUS NPCs ===
      for (const npc of CAMPUS_NPCS) {
        drawAvatarCharacter(
          ctx,
          npc.x,
          npc.y,
          {
            shirtColor: npc.shirtColor,
            accentColor: npc.accentColor,
            skinColor: npc.skinColor,
            hairColor: npc.hairColor,
            hairStyle: npc.hairStyle,
          },
          npc.name,
          { isStaff: npc.isStaff, facingY: 1 }
        );
      }

      // Teleport ripple effect
      if (teleportRingRef.current) {
        const ring = teleportRingRef.current;
        ring.alpha -= dt * 1.8;
        if (ring.alpha <= 0) {
          teleportRingRef.current = null;
        } else {
          ctx.strokeStyle = `rgba(14, 165, 233, ${ring.alpha})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(ring.x, ring.y, 18 + (1 - ring.alpha) * 36, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Click-to-walk marker
      if (clickTargetRef.current) {
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(clickTargetRef.current.x, clickTargetRef.current.y, 10, 0, Math.PI * 2);
        ctx.stroke();
      }

      // === REAL-TIME CONNECTED CLASSMATES & TEACHERS ===
      const remoteLerp = 1 - Math.exp(-12 * dt);
      const activeRemoteIds = new Set<string>();
      for (const peer of remoteParticipantsRef.current) {
        activeRemoteIds.add(peer.id);
        let smooth = remoteSmoothRef.current[peer.id];
        if (!smooth) {
          smooth = { x: peer.x, y: peer.y, walkPhase: 0 };
          remoteSmoothRef.current[peer.id] = smooth;
        }
        const dx = peer.x - smooth.x;
        const dy = peer.y - smooth.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 320) {
          smooth.x = peer.x;
          smooth.y = peer.y;
        } else {
          smooth.x += dx * remoteLerp;
          smooth.y += dy * remoteLerp;
        }
        if (peer.isMoving || dist > 3) {
          smooth.walkPhase += dt * 10;
        } else {
          smooth.walkPhase = 0;
        }

        const peerPreset =
          AVATAR_PRESETS.find((a) => a.id === peer.avatarId) ?? AVATAR_PRESETS[0];

        drawAvatarCharacter(ctx, smooth.x, smooth.y, peerPreset, peer.name, {
          walkPhase: smooth.walkPhase,
          facingX: peer.facingX,
          facingY: peer.facingY,
          isPlayer: false,
          isTeacher: peer.role === 'guru',
        });

        // Subtle emerald online status indicator next to remote classmate
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(smooth.x, smooth.y - 60, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      for (const cachedId of Object.keys(remoteSmoothRef.current)) {
        if (!activeRemoteIds.has(cachedId)) {
          delete remoteSmoothRef.current[cachedId];
        }
      }

      // Player Avatar
      drawAvatarCharacter(ctx, p.x, p.y, activePreset, profile.name, {
        walkPhase: p.walkPhase,
        facingX: p.facingX,
        facingY: p.facingY,
        isPlayer: true,
        isTeacher: profile.role === 'guru',
      });

      // Floating Interaction Prompt above player
      const activePromptTarget = detectedZone
        ? { label: detectedZone.actionLabel, accent: detectedZone.accentHex }
        : detectedHotspot
        ? { label: detectedHotspot.actionLabel, accent: detectedHotspot.accentHex }
        : null;

      if (activePromptTarget && !modalOpen) {
        const promptText = `[F / 🎮 A] ${activePromptTarget.label}`;
        ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
        const tw = ctx.measureText(promptText).width;
        const pw = tw + 28;
        const ph = 34;

        let promptX = p.x;
        let promptY = p.y - 78 - Math.sin(now * 0.006) * 3;
        promptX = Math.max(
          camX + pw / 2 + 16,
          Math.min(camX + VIEW_WIDTH - pw / 2 - 16, promptX)
        );
        promptY = Math.max(camY + 60, promptY);

        ctx.fillStyle = '#0F172A';
        drawRoundedRect(ctx, promptX - pw / 2, promptY, pw, ph, 10);
        ctx.fill();
        ctx.strokeStyle = activePromptTarget.accent;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(promptText, promptX, promptY + ph / 2 + 0.5);
      }

      ctx.restore(); // End world space

      // === SCREEN SPACE HUD OVERLAYS ===
      // 1. Top-Left Active Room Indicator
      const currentRoom = detectRoom(p.x, p.y);
      {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
        drawRoundedRect(ctx, 14, 14, 328, 44, 10);
        ctx.fill();
        ctx.strokeStyle = currentRoom.accentHex;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = currentRoom.accentHex;
        ctx.beginPath();
        ctx.arc(30, 36, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(currentRoom.name, 42, 29);

        ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#94A3B8';
        ctx.fillText(currentRoom.subtitle, 42, 44);
        ctx.restore();
      }

      // 2. Top-Right Interactive Campus Mini-Map
      {
        const mm = MINIMAP_RECT;
        const scaleX = mm.w / WORLD_WIDTH;
        const scaleY = mm.h / WORLD_HEIGHT;

        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
        drawRoundedRect(ctx, mm.x - 4, mm.y - 4, mm.w + 8, mm.h + 24, 12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        for (const room of SCHOOL_ROOMS) {
          const rx = mm.x + room.bounds.x * scaleX;
          const ry = mm.y + room.bounds.y * scaleY;
          const rw = room.bounds.w * scaleX;
          const rh = room.bounds.h * scaleY;
          ctx.fillStyle =
            currentRoom.id === room.id ? room.accentHex : `${room.accentHex}88`;
          drawRoundedRect(ctx, rx, ry, rw, rh, 2);
          ctx.fill();
        }

        // Remote connected peers on Mini-Map
        for (const peer of remoteParticipantsRef.current) {
          const rx = mm.x + peer.x * scaleX;
          const ry = mm.y + peer.y * scaleY;
          ctx.fillStyle = peer.role === 'guru' ? '#FBBF24' : '#34D399';
          ctx.beginPath();
          ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Player dot on Mini-Map
        const dotX = mm.x + p.x * scaleX;
        const dotY = mm.y + p.y * scaleY;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(dotX, dotY, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.font = '600 9.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#CBD5E1';
        ctx.textAlign = 'center';
        ctx.fillText('Peta Sekolah (Klik ruang untuk teleport)', mm.x + mm.w / 2, mm.y + mm.h + 11);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [
    activePreset,
    analogSensitivity,
    classroomName,
    gamepadAxisRef,
    modalOpen,
    onActiveHotspotChange,
    onActiveZoneChange,
    onOpenZone,
    onTriggerHotspot,
    profile.name,
    profile.role,
    theme,
    touchAxisRef,
  ]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (modalOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const viewX = ((e.clientX - rect.left) / rect.width) * VIEW_WIDTH;
    const viewY = ((e.clientY - rect.top) / rect.height) * VIEW_HEIGHT;

    // 1. Check Mini-Map click to quick-teleport to any school room
    if (pointInRect(viewX, viewY, MINIMAP_RECT)) {
      const worldClickX = ((viewX - MINIMAP_RECT.x) / MINIMAP_RECT.w) * WORLD_WIDTH;
      const worldClickY = ((viewY - MINIMAP_RECT.y) / MINIMAP_RECT.h) * WORLD_HEIGHT;
      const targetRoom = SCHOOL_ROOMS.find((r) =>
        pointInRect(worldClickX, worldClickY, r.bounds)
      );
      if (targetRoom) {
        playerRef.current.x = targetRoom.spawnPos.x;
        playerRef.current.y = targetRoom.spawnPos.y;
        clickTargetRef.current = null;
        teleportRingRef.current = {
          x: targetRoom.spawnPos.x,
          y: targetRoom.spawnPos.y,
          alpha: 1,
        };
      }
      return;
    }

    const x = viewX + cameraRef.current.x;
    const y = viewY + cameraRef.current.y;

    for (const zone of CLASSROOM_ZONES) {
      if (pointInRect(x, y, zone.objectRect) || pointInRect(x, y, zone.triggerRect)) {
        if (activeZoneId === zone.id) {
          onOpenZone(zone.id);
        } else {
          clickTargetRef.current = {
            x: zone.teleportPos.x,
            y: zone.teleportPos.y,
            openZoneAfter: zone.id,
          };
        }
        return;
      }
    }

    for (const hs of ROOM_HOTSPOTS) {
      if (pointInRect(x, y, hs.triggerRect)) {
        if (activeHotspotId === hs.id && onTriggerHotspot) {
          onTriggerHotspot(hs);
        } else {
          clickTargetRef.current = {
            x: hs.triggerRect.x + hs.triggerRect.w / 2,
            y: hs.triggerRect.y + hs.triggerRect.h / 2,
            triggerHotspotAfter: hs,
          };
        }
        return;
      }
    }

    clickTargetRef.current = {
      x: Math.max(48, Math.min(WORLD_WIDTH - 48, x)),
      y: Math.max(48, Math.min(WORLD_HEIGHT - 48, y)),
    };
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center p-2 sm:p-4">
      <div className="relative w-full max-w-[1200px] aspect-[3/2] max-h-full rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-700 shadow-lg bg-slate-200 dark:bg-slate-800">
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasPointerDown}
          className="w-full h-full block cursor-pointer touch-none"
          aria-label="Kanvas Sekolah Ruang Meta SMA 2D"
        />
      </div>
    </div>
  );
};
