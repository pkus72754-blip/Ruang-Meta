import React, { useId } from 'react';
import { AvatarPreset } from '../types/classroom';
import { shiftHex } from '../utils/avatar';

interface AvatarPreviewProps {
  preset: AvatarPreset;
  size?: number;
  isTeacher?: boolean;
}

export const AvatarPreview: React.FC<AvatarPreviewProps> = ({
  preset,
  size = 48,
  isTeacher = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const skinBase = preset.skinColor;
  const skinLight = shiftHex(skinBase, 18);
  const skinShadow = shiftHex(skinBase, -26);
  const hairBase = preset.hairColor;
  const hairHighlight = shiftHex(hairBase, 38);
  const hairShadow = shiftHex(hairBase, -18);
  const shirtBase = preset.shirtColor;
  const shirtDark = shiftHex(shirtBase, -24);
  const shirtLight = shiftHex(shirtBase, 18);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`bg-${uid}`} cx="50%" cy="38%" r="60%">
          <stop offset="0%" stopColor={preset.accentColor} stopOpacity="0.34" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0.22" />
        </radialGradient>
        <radialGradient id={`skin-${uid}`} cx="44%" cy="36%" r="62%">
          <stop offset="0%" stopColor={skinLight} />
          <stop offset="68%" stopColor={skinBase} />
          <stop offset="100%" stopColor={skinShadow} />
        </radialGradient>
        <linearGradient id={`cloth-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={shirtLight} />
          <stop offset="55%" stopColor={shirtBase} />
          <stop offset="100%" stopColor={shirtDark} />
        </linearGradient>
        <linearGradient id={`hair-${uid}`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor={hairHighlight} />
          <stop offset="45%" stopColor={hairBase} />
          <stop offset="100%" stopColor={hairShadow} />
        </linearGradient>
        <clipPath id={`circle-${uid}`}>
          <circle cx="32" cy="32" r="30" />
        </clipPath>
      </defs>

      {/* Portrait frame */}
      <circle cx="32" cy="32" r="30" fill={`url(#bg-${uid})`} />
      <circle
        cx="32"
        cy="32"
        r="29.5"
        stroke={preset.accentColor}
        strokeOpacity="0.38"
        strokeWidth="1"
      />

      <g clipPath={`url(#circle-${uid})`}>
        {/* Back hair layer behind shoulders/ears for longer hair */}
        {preset.hairStyle === 'bob' && (
          <path
            d="M17.5 28C16.8 36 18.5 42 22 44.5L42 44.5C45.5 42 47.2 36 46.5 28C45.8 18 40 11 32 11C24 11 18.2 18 17.5 28Z"
            fill={hairShadow}
          />
        )}
        {preset.hairStyle === 'ponytail' && (
          <>
            <path
              d="M42.5 21.5C47.5 22.5 50.5 27.5 49.5 34.5C48.8 39 46 42 43.2 43C44.8 36.5 45 29 41.5 24Z"
              fill={hairShadow}
            />
            <circle cx="43.2" cy="22.4" r="2.1" fill={preset.accentColor} />
          </>
        )}

        {/* Shoulders & Clothing */}
        {isTeacher ? (
          <>
            {/* Tailored Blazer / Batik Jacket */}
            <path
              d="M9.5 62C10.5 49 17.5 40.5 32 40.5C46.5 40.5 53.5 49 54.5 62H9.5Z"
              fill={`url(#cloth-${uid})`}
            />
            {/* Inner white shirt V */}
            <path d="M25.5 41L32 54.5L38.5 41H25.5Z" fill="#F8FAFC" />
            {/* Collar & Tie */}
            <path d="M26 40.5L29.5 45.5L32 42.5L34.5 45.5L38 40.5" fill="#E2E8F0" />
            <path d="M30.5 43.2L32 54.5L33.5 43.2L32 42Z" fill="#1E293B" />
            {/* Lapels */}
            <path d="M25 41L21 49.5L27 52.5L31.5 55.5" stroke={shirtDark} strokeWidth="1.2" fill="none" />
            <path d="M39 41L43 49.5L37 52.5L32.5 55.5" stroke={shirtDark} strokeWidth="1.2" fill="none" />
          </>
        ) : (
          <>
            {/* Outer Almamater / Cardigan */}
            <path
              d="M9.5 62C10.5 49 17.5 40.5 32 40.5C46.5 40.5 53.5 49 54.5 62H9.5Z"
              fill={`url(#cloth-${uid})`}
            />
            {/* Shoulder seam shading */}
            <path
              d="M17 45.5C15 50 14 55.5 13.5 62M47 45.5C49 50 50 55.5 50.5 62"
              stroke={shirtDark}
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
            {/* Crisp White SMA Shirt Center */}
            <path
              d="M22.5 41.2C24 46.5 25.5 54 26 62H38C38.5 54 40 46.5 41.5 41.2C38.5 40.6 35.4 40.5 32 40.5C28.6 40.5 25.5 40.6 22.5 41.2Z"
              fill="#F8FAFC"
            />
            {/* Shirt Collar Points */}
            <path d="M25.5 40.8L29.4 46.2L32 42.8Z" fill="#E2E8F0" />
            <path d="M38.5 40.8L34.6 46.2L32 42.8Z" fill="#E2E8F0" />
            {/* Gray SMA Tie with Knot */}
            <path d="M30.2 42.5L32 45.2L33.8 42.5L32 41.4Z" fill="#475569" />
            <path d="M30.7 45L32 57.5L33.3 45L32 44.3Z" fill="#64748B" />
            {/* OSIS Pocket Emblem */}
            <rect x="35.6" y="48.5" width="3.8" height="4.2" rx="0.8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.6" />
            <rect x="36.3" y="49.2" width="2.4" height="2.4" rx="0.4" fill="#1D4ED8" />
          </>
        )}

        {/* Anatomical Neck + Chin Shadow */}
        <path
          d="M27.2 33.5H36.8V41.5C36.8 43.2 34.7 44.6 32 44.6C29.3 44.6 27.2 43.2 27.2 41.5V33.5Z"
          fill={skinBase}
        />
        <path
          d="M27.2 34.5C29.2 36.8 34.8 36.8 36.8 34.5V37.6C34.5 39 29.5 39 27.2 37.6V34.5Z"
          fill={skinShadow}
          fillOpacity="0.6"
        />

        {/* Ears with inner contour */}
        <ellipse cx="20.4" cy="26.2" rx="2.3" ry="3.6" fill={skinBase} stroke={skinShadow} strokeWidth="0.7" />
        <path d="M20.3 24.6C19.6 25.3 19.7 27 20.4 27.7" stroke={skinShadow} strokeWidth="0.9" strokeLinecap="round" />
        <ellipse cx="43.6" cy="26.2" rx="2.3" ry="3.6" fill={skinBase} stroke={skinShadow} strokeWidth="0.7" />
        <path d="M43.7 24.6C44.4 25.3 44.3 27 43.6 27.7" stroke={skinShadow} strokeWidth="0.9" strokeLinecap="round" />

        {/* Contoured Human Face (Jawline & Cheekbones) */}
        <path
          d="M21 23.2C21 15.6 25.6 11.4 32 11.4C38.4 11.4 43 15.6 43 23.2C43 29.4 40.7 33.6 36.7 36.1C34.9 37.2 33.4 37.7 32 37.7C30.6 37.7 29.1 37.2 27.3 36.1C23.3 33.6 21 29.4 21 23.2Z"
          fill={`url(#skin-${uid})`}
          stroke={skinShadow}
          strokeOpacity="0.45"
          strokeWidth="0.7"
        />

        {/* Soft natural cheek warmth */}
        <ellipse cx="25.6" cy="28.3" rx="2.7" ry="1.4" fill="#E11D48" fillOpacity="0.11" />
        <ellipse cx="38.4" cy="28.3" rx="2.7" ry="1.4" fill="#E11D48" fillOpacity="0.11" />

        {/* Eyebrows */}
        <path
          d="M24.6 21.8C26 20.8 28 20.8 29.6 21.5"
          stroke={hairShadow}
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        <path
          d="M34.4 21.5C36 20.8 38 20.8 39.4 21.8"
          stroke={hairShadow}
          strokeWidth="1.35"
          strokeLinecap="round"
        />

        {/* Realistic Eyes: Sclera + Iris + Pupil + Catchlight */}
        <ellipse cx="27.2" cy="24.8" rx="2.35" ry="1.65" fill="#F8FAFC" />
        <circle cx="27.3" cy="24.8" r="1.25" fill="#3B2314" />
        <circle cx="27.3" cy="24.8" r="0.65" fill="#0F172A" />
        <circle cx="27.85" cy="24.25" r="0.45" fill="#FFFFFF" />
        <path
          d="M24.8 24.4C25.9 23.1 28.5 23.1 29.6 24.4"
          stroke="#1E293B"
          strokeWidth="0.95"
          strokeLinecap="round"
        />

        <ellipse cx="36.8" cy="24.8" rx="2.35" ry="1.65" fill="#F8FAFC" />
        <circle cx="36.7" cy="24.8" r="1.25" fill="#3B2314" />
        <circle cx="36.7" cy="24.8" r="0.65" fill="#0F172A" />
        <circle cx="37.25" cy="24.25" r="0.45" fill="#FFFFFF" />
        <path
          d="M34.4 24.4C35.5 23.1 38.1 23.1 39.2 24.4"
          stroke="#1E293B"
          strokeWidth="0.95"
          strokeLinecap="round"
        />

        {/* Nose bridge & soft tip shadow */}
        <path
          d="M32 24.5L31.5 28.2C31.5 28.8 32.5 28.9 32.8 28.5"
          stroke={skinShadow}
          strokeWidth="1.05"
          strokeLinecap="round"
        />

        {/* Natural Lips & Smile */}
        <path
          d="M29.2 31.3C30.6 32.6 33.4 32.6 34.8 31.3"
          stroke="#9F4A47"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        <path
          d="M30.4 32.4C31.3 33 32.7 33 33.6 32.4"
          stroke="#C9736F"
          strokeOpacity="0.65"
          strokeWidth="0.9"
          strokeLinecap="round"
        />

        {/* Front Layered Hair Styles */}
        {preset.hairStyle === 'short' && (
          <>
            <path
              d="M20.2 24.5C19.6 15.8 24.6 10.2 32 10.2C39.4 10.2 44.4 15.8 43.8 24.5C43 20.6 41.6 18.6 39.2 17.6C36.5 16.5 34.2 18.2 31.6 17.8C29 17.4 26.8 16.4 24.4 17.8C22.2 19 21 21.2 20.2 24.5Z"
              fill={`url(#hair-${uid})`}
            />
            <path
              d="M25.5 14.2C28.5 12.6 33.5 12.4 37.5 14"
              stroke={hairHighlight}
              strokeOpacity="0.65"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </>
        )}

        {preset.hairStyle === 'bob' && (
          <>
            <path
              d="M19.8 26.5C19.6 16.2 24.4 10.3 32 10.3C39.6 10.3 44.4 16.2 44.2 26.5C43 21.2 40.5 17.8 35.8 16.8C34 16.4 33 18.2 32 18.8C31 18.2 30 16.4 28.2 16.8C23.5 17.8 21 21.2 19.8 26.5Z"
              fill={`url(#hair-${uid})`}
            />
            <path
              d="M25.2 14.3C28.5 12.8 34.5 12.8 38.5 14.6"
              stroke={hairHighlight}
              strokeOpacity="0.65"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
          </>
        )}

        {preset.hairStyle === 'cap' && (
          <>
            {/* Side hair locks under cap */}
            <path d="M20.3 21.5H22.6V25.2C21.2 24.6 20.5 23.2 20.3 21.5Z" fill={hairBase} />
            <path d="M43.7 21.5H41.4V25.2C42.8 24.6 43.5 23.2 43.7 21.5Z" fill={hairBase} />
            {/* Cap crown */}
            <path
              d="M19.8 20.2C20.2 13.4 25.4 9.5 32 9.5C38.6 9.5 43.8 13.4 44.2 20.2H19.8Z"
              fill={`url(#cloth-${uid})`}
            />
            <path d="M32 9.6V19.6" stroke={shirtDark} strokeOpacity="0.45" strokeWidth="1" />
            <circle cx="32" cy="9.6" r="1.4" fill={preset.accentColor} />
            {/* Curved Visor + Forehead shadow */}
            <path
              d="M19.5 19.5C24 17.8 40 17.8 46.8 20.2C47.2 21.3 46.5 22.3 45.2 22.1C38.5 20.6 25.5 20.6 19.8 21.6C19.1 21.1 19.1 20 19.5 19.5Z"
              fill={preset.accentColor}
            />
          </>
        )}

        {preset.hairStyle === 'ponytail' && (
          <>
            <path
              d="M20.2 24.5C19.8 15.8 24.6 10.4 32 10.4C39.4 10.4 44.2 15.8 43.8 24.5C42.5 20 39.2 17.2 34.8 16.5C32.5 16.1 30.2 17.8 27.6 17.4C24 17 21.6 19.8 20.2 24.5Z"
              fill={`url(#hair-${uid})`}
            />
            <path
              d="M25.5 14.2C28.8 12.6 34 12.6 37.8 14.2"
              stroke={hairHighlight}
              strokeOpacity="0.6"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </>
        )}

        {preset.hairStyle === 'spiky' && (
          <>
            <path
              d="M20.2 24.5L20.4 17.2L23.4 12.2L27.4 14.8L31.4 9.5L35.6 14.6L40.4 11.8L43.5 17.4L43.8 24.5C42.4 20.4 39.5 17.8 36 17.2C33.4 16.8 31.8 18.6 29.5 18C26.5 17.2 22.5 19.4 20.2 24.5Z"
              fill={`url(#hair-${uid})`}
            />
            <path
              d="M27.6 13.8L31.4 11.2L34.8 14"
              stroke={hairHighlight}
              strokeOpacity="0.6"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </>
        )}

        {preset.hairStyle === 'curly' && (
          <>
            <path
              d="M20 24.5C18.4 20.6 19.5 15.2 23.4 13.2C25.2 10.4 29.2 9.4 32 10.4C34.8 9.4 38.8 10.4 40.6 13.2C44.5 15.2 45.6 20.6 44 24.5C42.8 20.2 40 17.8 36.8 18C34.8 18.1 33.4 17 32 17C30.6 17 29.2 18.1 27.2 18C24 17.8 21.2 20.2 20 24.5Z"
              fill={`url(#hair-${uid})`}
            />
            <circle cx="26.5" cy="14" r="2.2" fill={hairHighlight} fillOpacity="0.35" />
            <circle cx="33.5" cy="13" r="2.5" fill={hairHighlight} fillOpacity="0.32" />
          </>
        )}

        {/* Realistic Teacher Glasses */}
        {isTeacher && (
          <g>
            <rect
              x="23.4"
              y="22.1"
              width="7.4"
              height="5.3"
              rx="1.8"
              fill="#FFFFFF"
              fillOpacity="0.14"
              stroke="#1E293B"
              strokeWidth="1.25"
            />
            <rect
              x="33.2"
              y="22.1"
              width="7.4"
              height="5.3"
              rx="1.8"
              fill="#FFFFFF"
              fillOpacity="0.14"
              stroke="#1E293B"
              strokeWidth="1.25"
            />
            <line x1="30.8" y1="24.5" x2="33.2" y2="24.5" stroke="#1E293B" strokeWidth="1.25" />
            <line x1="21.4" y1="24.2" x2="23.4" y2="24.2" stroke="#1E293B" strokeWidth="1.1" />
            <line x1="40.6" y1="24.2" x2="42.6" y2="24.2" stroke="#1E293B" strokeWidth="1.1" />
          </g>
        )}
      </g>
    </svg>
  );
};
