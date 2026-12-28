export interface AvatarConfig {
  bg: number;
  skin: number;
  hair: number;
  hairColor: number;
  eyes: number;
  mouth: number;
  acc: number;
  shirt: number;
}

export const AVATAR_OPTIONS = {
  bg: [
    ['#1e1b4b', '#7c3aed'],
    ['#042f2e', '#14b8a6'],
    ['#3b0764', '#ec4899'],
    ['#0f172a', '#38bdf8'],
    ['#450a0a', '#f97316'],
    ['#14532d', '#4ade80'],
    ['#1c1917', '#fbbf24'],
    ['#172554', '#a78bfa'],
  ],
  skin: ['#fde2c4', '#f1c27d', '#d9a066', '#b57b4a', '#8d5524', '#5c3818', '#c4d7ff', '#c7f9cc'],
  hair: ['short', 'spiky', 'wave', 'bob', 'bun', 'mohawk', 'bald'],
  hairColor: ['#18181b', '#52341e', '#b45309', '#facc15', '#dc2626', '#c084fc', '#22d3ee', '#f472b6'],
  eyes: ['round', 'happy', 'wink', 'cool', 'laser'],
  mouth: ['smile', 'grin', 'o', 'smirk', 'cat'],
  acc: ['none', 'glasses', 'headphones', 'crown', 'halo', 'tophat', 'unicorn', 'devil'],
  shirt: ['#7c3aed', '#06b6d4', '#ec4899', '#f97316', '#22c55e', '#facc15', '#3b82f6', '#e11d48'],
} as const;

export const AV_PREMIUM_ACC = new Set(['crown', 'halo', 'headphones']);
export const AV_DELUXE_ACC = new Set(['tophat', 'unicorn', 'devil']);

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  bg: 0,
  skin: 1,
  hair: 0,
  hairColor: 5,
  eyes: 0,
  mouth: 0,
  acc: 0,
  shirt: 0,
};

export function renderAvatarSvg(cfg: AvatarConfig): string {
  const bg = AVATAR_OPTIONS.bg[cfg.bg % AVATAR_OPTIONS.bg.length];
  const skin = AVATAR_OPTIONS.skin[cfg.skin % AVATAR_OPTIONS.skin.length];
  const hairStyle = AVATAR_OPTIONS.hair[cfg.hair % AVATAR_OPTIONS.hair.length];
  const hairColor = AVATAR_OPTIONS.hairColor[cfg.hairColor % AVATAR_OPTIONS.hairColor.length];
  const eyeStyle = AVATAR_OPTIONS.eyes[cfg.eyes % AVATAR_OPTIONS.eyes.length];
  const mouthStyle = AVATAR_OPTIONS.mouth[cfg.mouth % AVATAR_OPTIONS.mouth.length];
  const acc = AVATAR_OPTIONS.acc[cfg.acc % AVATAR_OPTIONS.acc.length];
  const shirt = AVATAR_OPTIONS.shirt[cfg.shirt % AVATAR_OPTIONS.shirt.length];

  let hairBack = '';
  let hairFront = '';
  if (hairStyle === 'short') {
    hairFront = `<path d="M25 50c0-20 11-31 25-31s25 11 25 31l-3-2c-3-9-9-15-22-15s-19 6-22 15z" fill="${hairColor}"/><path d="M25 46c0-5 2-9 5-12v14l-5 2zM75 46c0-5-2-9-5-12v14l5 2z" fill="${hairColor}"/>`;
  } else if (hairStyle === 'spiky') {
    hairFront = `<path d="M24 50l4-18 10 6 4-16 10 10 8-14 6 14 10-8 2 26c-8-10-16-14-28-14s-19 4-26 14z" fill="${hairColor}"/>`;
  } else if (hairStyle === 'wave') {
    hairBack = `<ellipse cx="50" cy="54" rx="28" ry="26" fill="${hairColor}"/>`;
    hairFront = `<path d="M24 48c2-18 12-28 26-28s24 10 26 28c-8-10-18-10-26-4-8-6-18-6-26 4z" fill="${hairColor}"/>`;
  } else if (hairStyle === 'bob') {
    hairBack = `<path d="M22 44c0-18 12-28 28-28s28 10 28 28v26H22z" fill="${hairColor}"/>`;
    hairFront = `<path d="M24 46c4-14 14-22 26-22s22 8 26 22c-10-5-42-5-52 0z" fill="${hairColor}"/>`;
  } else if (hairStyle === 'bun') {
    hairBack = `<circle cx="50" cy="18" r="10" fill="${hairColor}"/>`;
    hairFront = `<path d="M26 48c0-17 11-26 24-26s24 9 24 26c-7-8-15-11-24-11s-17 3-24 11z" fill="${hairColor}"/>`;
  } else if (hairStyle === 'mohawk') {
    hairFront = `<path d="M42 16l8-8 8 8 2 20H40z" fill="${hairColor}"/>`;
  }

  let eyesSvg = '';
  if (eyeStyle === 'round') {
    eyesSvg = `<circle cx="40" cy="52" r="3.6" fill="#111827"/><circle cx="60" cy="52" r="3.6" fill="#111827"/><circle cx="41.2" cy="50.8" r="1.2" fill="#fff"/><circle cx="61.2" cy="50.8" r="1.2" fill="#fff"/>`;
  } else if (eyeStyle === 'happy') {
    eyesSvg = `<path d="M35 53q5-6 10 0M55 53q5-6 10 0" stroke="#111827" stroke-width="3" stroke-linecap="round" fill="none"/>`;
  } else if (eyeStyle === 'wink') {
    eyesSvg = `<circle cx="40" cy="52" r="3.6" fill="#111827"/><circle cx="41.2" cy="50.8" r="1.2" fill="#fff"/><path d="M55 52q5-5 10 0" stroke="#111827" stroke-width="3" stroke-linecap="round" fill="none"/>`;
  } else if (eyeStyle === 'cool') {
    eyesSvg = `<rect x="30" y="47" width="17" height="10" rx="3" fill="#09090b"/><rect x="53" y="47" width="17" height="10" rx="3" fill="#09090b"/><path d="M47 51h6" stroke="#09090b" stroke-width="3"/><path d="M33 49l5 6M56 49l5 6" stroke="#67e8f9" stroke-width="1.4" opacity="0.7"/>`;
  } else if (eyeStyle === 'laser') {
    eyesSvg = `<rect x="34" y="49" width="12" height="5" rx="2.5" fill="#f43f5e"/><rect x="54" y="49" width="12" height="5" rx="2.5" fill="#f43f5e"/><circle cx="40" cy="51.5" r="2" fill="#fff"/><circle cx="60" cy="51.5" r="2" fill="#fff"/>`;
  }

  let mouthSvg = '';
  if (mouthStyle === 'smile') {
    mouthSvg = `<path d="M42 63q8 6 16 0" stroke="#111827" stroke-width="2.6" stroke-linecap="round" fill="none"/>`;
  } else if (mouthStyle === 'grin') {
    mouthSvg = `<path d="M41 62q9 9 18 0z" fill="#fff" stroke="#111827" stroke-width="2"/>`;
  } else if (mouthStyle === 'o') {
    mouthSvg = `<ellipse cx="50" cy="64" rx="4" ry="4.6" fill="#111827"/>`;
  } else if (mouthStyle === 'smirk') {
    mouthSvg = `<path d="M43 64q7 2 14-3" stroke="#111827" stroke-width="2.6" stroke-linecap="round" fill="none"/>`;
  } else if (mouthStyle === 'cat') {
    mouthSvg = `<path d="M42 63q4 4 8 0 4 4 8 0" stroke="#111827" stroke-width="2.4" stroke-linecap="round" fill="none"/>`;
  }

  let accSvg = '';
  if (acc === 'glasses') {
    accSvg = `<circle cx="40" cy="52" r="8" fill="none" stroke="#e2e8f0" stroke-width="2.2"/><circle cx="60" cy="52" r="8" fill="none" stroke="#e2e8f0" stroke-width="2.2"/><path d="M48 52h4" stroke="#e2e8f0" stroke-width="2.2"/>`;
  } else if (acc === 'headphones') {
    accSvg = `<path d="M24 50c0-17 11-28 26-28s26 11 26 28" fill="none" stroke="#09090b" stroke-width="5"/><rect x="19" y="45" width="9" height="17" rx="4" fill="#c084fc"/><rect x="72" y="45" width="9" height="17" rx="4" fill="#c084fc"/>`;
  } else if (acc === 'crown') {
    accSvg = `<path d="M32 28l3-13 9 7 6-10 6 10 9-7 3 13z" fill="#facc15" stroke="#b45309" stroke-width="1.6"/>`;
  } else if (acc === 'halo') {
    accSvg = `<ellipse cx="50" cy="14" rx="18" ry="5" fill="none" stroke="#fde047" stroke-width="3.2"/>`;
  } else if (acc === 'tophat') {
    accSvg = `<rect x="33" y="8" width="34" height="18" rx="3" fill="#09090b" stroke="#a855f7" stroke-width="1.5"/><rect x="26" y="24" width="48" height="6" rx="3" fill="#09090b"/><rect x="33" y="20" width="34" height="4" fill="#c084fc"/>`;
  } else if (acc === 'unicorn') {
    accSvg = `<path d="M45 25l5-20 5 20z" fill="#f0abfc" stroke="#facc15" stroke-width="1.5"/>`;
  } else if (acc === 'devil') {
    accSvg = `<path d="M32 28l-8-14 14 7zM68 28l8-14-14 7z" fill="#e11d48"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs>
      <linearGradient id="avbg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg[0]}"/>
        <stop offset="100%" stop-color="${bg[1]}"/>
      </linearGradient>
    </defs>
    <rect width="100" height="100" rx="22" fill="url(#avbg)"/>
    <circle cx="50" cy="96" r="32" fill="${shirt}"/>
    ${hairBack}
    <circle cx="50" cy="52" r="24" fill="${skin}"/>
    <circle cx="33" cy="58" r="4" fill="#f472b6" opacity="0.28"/>
    <circle cx="67" cy="58" r="4" fill="#f472b6" opacity="0.28"/>
    ${eyesSvg}
    ${mouthSvg}
    ${hairFront}
    ${accSvg}
  </svg>`;
}

export function avatarDataUrl(cfg: AvatarConfig): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(renderAvatarSvg(cfg))}`;
}
