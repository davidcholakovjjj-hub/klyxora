import L from 'leaflet';
import {
  Bookmark,
  Check,
  Coins,
  Crown,
  Flame,
  Heart,
  Lock,
  MapPin,
  Mic,
  MicOff,
  Palette,
  PhoneOff,
  Play,
  QrCode,
  Search,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Trash2,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import qrcode from 'qrcode-generator';
import { useEffect, useMemo, useRef, useState } from 'react';
import { THEMES } from '../data/themes.ts';
import { audioEngine } from '../services/audio.ts';
import type { ChatMessage, Profile, Room } from '../services/supabase.ts';
import {
  AVATAR_OPTIONS,
  AV_DELUXE_ACC,
  AV_PREMIUM_ACC,
  avatarDataUrl,
  type AvatarConfig,
} from '../utils/avatars.ts';
import { canAccessTheme, extractYouTubeId, formatCoins } from '../utils/formatting.ts';
import { animateModalIn, animateStaggerIn } from '../utils/gsapMotion.ts';
import { DownloadZipButton } from './DownloadZipButton.tsx';

export type ModalId =
  | null
  | 'settings'
  | 'store'
  | 'avatar'
  | 'quests'
  | 'fyp'
  | 'map'
  | 'whiteboard'
  | 'watch'
  | 'call'
  | 'saved'
  | 'qr'
  | 'palette'
  | 'admin';

interface FeatureModalsProps {
  activeModal: ModalId;
  onClose: () => void;
  profile: Profile;
  themeId: string;
  onSelectTheme: (id: string) => void;
  potatoMode: boolean;
  onTogglePotato: () => void;
  muted: boolean;
  onToggleMute: () => void;
  avatarCfg: AvatarConfig;
  onUpdateAvatar: (cfg: AvatarConfig) => void;
  savedMessages: ChatMessage[];
  onRemoveSaved: (id: string) => void;
  rooms: Room[];
  onSelectRoom: (id: string) => void;
  onOpenModal: (id: ModalId) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
  isDemo: boolean;
}

const COIN_PACKS = [
  { id: 'starter', label: 'Starter Pack', coins: 500, eur: 2.99 },
  { id: 'boost', label: 'Boost Pack', coins: 1500, eur: 6.99, featured: true },
  { id: 'creator', label: 'Creator Vault', coins: 4000, eur: 14.99 },
  { id: 'whale', label: 'Supernova Chest', coins: 12000, eur: 34.99 },
];

const QUESTS = [
  { id: 'q1', title: 'Send 5 messages in any channel', reward: 25, progress: 3, target: 5 },
  { id: 'q2', title: 'Try a new 3D world theme', reward: 40, progress: 1, target: 1 },
  { id: 'q3', title: 'Play Tic-Tac-Toe or RPS via slash command', reward: 30, progress: 0, target: 1 },
  { id: 'q4', title: 'Customize your Avatar Studio look', reward: 50, progress: 0, target: 1 },
];

const LEADERBOARD = [
  { rank: 1, name: 'Nova', streak: 28, coins: 4820, badge: 'FOUNDER' },
  { rank: 2, name: 'Kai', streak: 21, coins: 3910, badge: 'PRO' },
  { rank: 3, name: 'Mina', streak: 16, coins: 2740, badge: 'ARTIST' },
  { rank: 4, name: 'Zero', streak: 12, coins: 1980, badge: 'AUDIO' },
];

const FYP_POSTS = [
  {
    id: 'p1',
    author: 'Nova',
    tag: '3D Worlds',
    title: 'Midnight Cyber skyline hits differently with the new Three.js gyro rings.',
    likes: 128,
    accent: 'from-purple-500/30 to-cyan-500/20',
  },
  {
    id: 'p2',
    author: 'Mina',
    tag: 'Sakura',
    title: 'Built a pastel Torii lantern lobby for late-night study sessions.',
    likes: 94,
    accent: 'from-pink-500/30 to-amber-500/15',
  },
  {
    id: 'p3',
    author: 'Kai',
    tag: 'Calls',
    title: 'Dropped a new beat pad soundboard combo inside the Voice Studio.',
    likes: 76,
    accent: 'from-emerald-500/25 to-sky-500/20',
  },
];

const MAP_PINS = [
  { name: 'Nova (You)', city: 'Dublin', lat: 53.3498, lng: -6.2603, color: '#c084fc' },
  { name: 'Kai', city: 'London', lat: 51.5072, lng: -0.1276, color: '#67e8f9' },
  { name: 'Mina', city: 'Tokyo', lat: 35.6762, lng: 139.6503, color: '#f472b6' },
  { name: 'Zero', city: 'New York', lat: 40.7128, lng: -74.006, color: '#4ade80' },
];

function KlyxMapPanel() {
  const mapElRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = mapElRef.current;
    if (!el) return;
    const map = L.map(el, { zoomControl: true, attributionControl: true }).setView([48.5, 2.3], 3);
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '&copy; Esri &copy; OpenStreetMap contributors',
        maxZoom: 16,
      }
    ).addTo(map);
    MAP_PINS.forEach((p) => {
      L.circleMarker([p.lat, p.lng], {
        radius: 9,
        color: '#ffffff',
        weight: 2,
        fillColor: p.color,
        fillOpacity: 0.9,
      })
        .addTo(map)
        .bindPopup(`<strong>${p.name}</strong><br/>${p.city}`);
    });
    setTimeout(() => map.invalidateSize(), 120);
    return () => {
      map.remove();
    };
  }, []);
  return (
    <div className="space-y-3">
      <div className="h-[360px] w-full rounded-xl overflow-hidden border border-white/12" ref={mapElRef} />
      <div className="flex flex-wrap gap-2">
        {MAP_PINS.map((p) => (
          <div key={p.name} className="kx-card rounded-lg px-3 py-1.5 text-xs flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }} />
            <span className="font-medium text-white">{p.name}</span>
            <span className="text-slate-400">{p.city}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function WhiteboardPanel({ onNotify }: { onNotify: (m: string, t?: 'info' | 'success' | 'error') => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [color, setColor] = useState('#c084fc');
  const [size, setSize] = useState(4);
  const drawing = useRef(false);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drawing.current = true;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const p = getPos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const p = getPos(e);
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  const up = () => {
    drawing.current = false;
  };
  const clear = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, c.width, c.height);
  };
  const save = () => {
    const c = canvasRef.current;
    if (!c) return;
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = 'klyxora-board.png';
    a.click();
    onNotify('Whiteboard saved as PNG', 'success');
  };

  useEffect(() => {
    clear();
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {['#c084fc', '#67e8f9', '#f472b6', '#4ade80', '#facc15', '#f8fafc'].map((swatch) => (
            <button
              key={swatch}
              type="button"
              aria-label={`Color ${swatch}`}
              onClick={() => setColor(swatch)}
              className={`w-6 h-6 rounded-full border-2 cursor-pointer transition ${
                color === swatch ? 'border-white scale-110' : 'border-transparent'
              }`}
              style={{ background: swatch }}
            />
          ))}
          <input
            type="range"
            min={2}
            max={16}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            aria-label="Brush size"
            className="w-24 accent-purple-400"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clear}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/8 hover:bg-white/15 border border-white/12 cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={save}
            className="kx-btn-primary px-3 py-1.5 rounded-lg text-xs cursor-pointer"
          >
            Export PNG
          </button>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        width={760}
        height={360}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerLeave={up}
        className="w-full h-[320px] rounded-xl border border-white/12 cursor-crosshair touch-none bg-[#09090b]"
      />
    </div>
  );
}

export function FeatureModals({
  activeModal,
  onClose,
  profile,
  themeId,
  onSelectTheme,
  potatoMode,
  onTogglePotato,
  muted,
  onToggleMute,
  avatarCfg,
  onUpdateAvatar,
  savedMessages,
  onRemoveSaved,
  rooms,
  onSelectRoom,
  onOpenModal,
  onNotify,
  isDemo,
}: FeatureModalsProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [themeFilter, setThemeFilter] = useState('All');
  const [watchUrl, setWatchUrl] = useState('https://www.youtube.com/watch?v=jfKfPfyJRdk');
  const [paletteQuery, setPaletteQuery] = useState('');
  const [callMic, setCallMic] = useState(true);
  const [callCam, setCallCam] = useState(true);
  const [voiceFx, setVoiceFx] = useState('normal');
  const [likedPosts, setLikedPosts] = useState<Record<string, boolean>>({});
  const [claimedQuests, setClaimedQuests] = useState<Record<string, boolean>>({});

  const isPremium = Boolean(profile.is_admin || (profile.premium_until && new Date(profile.premium_until) > new Date()));
  const isDeluxe = Boolean(profile.is_admin || (profile.deluxe_until && new Date(profile.deluxe_until) > new Date()));

  useEffect(() => {
    if (!activeModal) return;
    animateModalIn(sheetRef.current);
    animateStaggerIn(sheetRef.current, '.kx-stagger-item');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeModal, onClose]);

  const categories = useMemo(() => ['All', ...Array.from(new Set(THEMES.map((t) => t.category)))], []);

  const qrSvgUrl = useMemo(() => {
    if (activeModal !== 'qr') return '';
    try {
      const qr = qrcode(0, 'M');
      qr.addData(typeof window !== 'undefined' ? window.location.origin : 'https://klyxora.space');
      qr.make();
      return qr.createDataURL(6, 2);
    } catch {
      return '';
    }
  }, [activeModal]);

  if (!activeModal) return null;

  const titles: Record<Exclude<ModalId, null>, string> = {
    settings: 'Settings & 3D Themes',
    store: 'KLYXORA Store & Plans',
    avatar: 'Avatar Studio',
    quests: 'Quests & Leaderboard',
    fyp: 'For You Feed',
    map: 'KlyxMap Live',
    whiteboard: 'Collaborative Whiteboard',
    watch: 'Watch Together',
    call: 'Voice & Video Studio',
    saved: 'Saved Bookmarks',
    qr: 'Invite via QR Code',
    palette: 'Command Palette',
    admin: 'Moderation Vault',
  };

  const ytId = extractYouTubeId(watchUrl);

  const paletteActions = [
    ...rooms.map((r) => ({ id: `room-${r.id}`, label: `Open #${r.name}`, group: 'Channels', run: () => onSelectRoom(r.id) })),
    { id: 'act-settings', label: 'Open Settings & Themes', group: 'App', run: () => onOpenModal('settings') },
    { id: 'act-store', label: 'Open Store & Coins', group: 'App', run: () => onOpenModal('store') },
    { id: 'act-avatar', label: 'Open Avatar Studio', group: 'App', run: () => onOpenModal('avatar') },
    { id: 'act-map', label: 'Open KlyxMap', group: 'App', run: () => onOpenModal('map') },
    { id: 'act-call', label: 'Start Voice & Video Studio', group: 'App', run: () => onOpenModal('call') },
    { id: 'act-wb', label: 'Open Whiteboard', group: 'App', run: () => onOpenModal('whiteboard') },
    { id: 'act-watch', label: 'Open Watch Together', group: 'App', run: () => onOpenModal('watch') },
    { id: 'act-qr', label: 'Show QR Invite', group: 'App', run: () => onOpenModal('qr') },
    ...THEMES.map((t) => ({
      id: `theme-${t.id}`,
      label: `Switch theme: ${t.name}`,
      group: '3D Themes',
      run: () => {
        onSelectTheme(t.id);
        onNotify(`Switched to ${t.name} 3D world`, 'success');
      },
    })),
  ].filter((a) => a.label.toLowerCase().includes(paletteQuery.trim().toLowerCase()));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 kx-3d-stage"
      role="dialog"
      aria-modal="true"
      aria-label={titles[activeModal]}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={sheetRef}
        className="w-full max-w-3xl max-h-[88vh] kx-surface rounded-2xl flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
          <h2 className="text-lg font-bold text-white tracking-tight">{titles[activeModal]}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg bg-white/8 hover:bg-white/16 flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto kx-scroll space-y-5 flex-1">
          {activeModal === 'settings' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl kx-card">
                <div>
                  <div className="text-sm font-semibold text-white">Performance & Audio</div>
                  <div className="text-xs text-slate-400">Toggle lightweight mode or procedural sound effects.</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onTogglePotato}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      potatoMode ? 'bg-amber-500/20 border-amber-400/40 text-amber-200' : 'bg-white/8 border-white/12 text-slate-200'
                    }`}
                  >
                    Potato Mode: {potatoMode ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/8 border border-white/12 text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    {muted ? 'Muted' : 'Sound On'}
                  </button>
                  <DownloadZipButton variant="compact" label="Download ZIP" onNotify={onNotify} />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-sm font-semibold text-white inline-flex items-center gap-2">
                    <Palette className="w-4 h-4 text-[var(--accent-primary)]" />
                    42 Three.js 3D Worlds
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setThemeFilter(cat)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer border ${
                          themeFilter === cat
                            ? 'bg-white/16 border-white/35 text-white'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {THEMES.filter((t) => themeFilter === 'All' || t.category === themeFilter).map((t) => {
                    const allowed = canAccessTheme(t.tier, { isPremium, isDeluxe, isAdmin: profile.is_admin });
                    const active = t.id === themeId;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          if (!allowed) {
                            onOpenModal('store');
                            return;
                          }
                          audioEngine.playSfx('theme');
                          onSelectTheme(t.id);
                          onNotify(`Applied ${t.name} theme`, 'success');
                        }}
                        className={`kx-stagger-item text-left p-2.5 rounded-xl border transition cursor-pointer ${
                          active ? 'border-white/55 bg-white/14' : 'border-white/10 bg-black/30 hover:bg-white/8'
                        }`}
                      >
                        <div
                          className="h-9 rounded-lg mb-2 flex items-end justify-between p-1.5"
                          style={{ background: `linear-gradient(135deg, ${t.bg}, ${t.primary}66, ${t.secondary}55)` }}
                        >
                          <span className="text-[10px] font-mono uppercase text-white/90">{t.world}</span>
                          {!allowed && <Lock className="w-3 h-3 text-white/80" />}
                          {active && <Check className="w-3.5 h-3.5 text-white" />}
                        </div>
                        <div className="text-xs font-semibold text-white truncate">{t.name}</div>
                        <div className="text-[10px] text-slate-400 uppercase">{t.tier}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeModal === 'store' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl kx-card flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Coins className="w-7 h-7 text-amber-300" />
                  <div>
                    <div className="text-xs text-slate-400 uppercase tracking-wider">Wallet Balance</div>
                    <div className="text-2xl font-extrabold text-white">{formatCoins(profile.coins)} coins</div>
                  </div>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-purple-500/20 border border-purple-400/30 text-purple-200">
                  {isDeluxe ? 'Deluxe Active' : isPremium ? 'Premium Active' : 'Standard Tier'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {COIN_PACKS.map((pk) => (
                  <div
                    key={pk.id}
                    className={`kx-stagger-item p-4 rounded-xl border flex items-center justify-between gap-3 ${
                      pk.featured ? 'bg-purple-500/15 border-purple-400/40' : 'kx-card'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold text-white">{pk.label}</div>
                      <div className="text-xs text-amber-300 font-mono">{formatCoins(pk.coins)} coins</div>
                    </div>
                    <a
                      href="https://revolut.me/david_z5_cizl"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="kx-btn-primary px-3 py-1.5 rounded-lg text-xs whitespace-nowrap"
                    >
                      €{pk.eur.toFixed(2)}
                    </a>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl kx-card space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Crown className="w-4 h-4 text-amber-300" />
                  Premium & Deluxe Perks
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Unlocks luxury 3D themes (Royal Gold, Diamond, Galaxy, Nebula), Pro Voice FX (Overlord, Alien, Underwater, Megaphone), and exclusive Avatar Studio accessories.
                </p>
                {isDemo && (
                  <p className="text-[11px] text-emerald-300">
                    Live Preview mode has all 42 themes & studio tools unlocked for exploration.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeModal === 'avatar' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              <div className="md:col-span-4 flex flex-col items-center gap-3 p-4 rounded-xl kx-card">
                <img
                  src={avatarDataUrl(avatarCfg)}
                  alt="Your custom avatar preview"
                  className="w-40 h-40 rounded-2xl border border-white/15 shadow-xl"
                />
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playSfx('click');
                    onUpdateAvatar({
                      bg: Math.floor(Math.random() * AVATAR_OPTIONS.bg.length),
                      skin: Math.floor(Math.random() * AVATAR_OPTIONS.skin.length),
                      hair: Math.floor(Math.random() * AVATAR_OPTIONS.hair.length),
                      hairColor: Math.floor(Math.random() * AVATAR_OPTIONS.hairColor.length),
                      eyes: Math.floor(Math.random() * AVATAR_OPTIONS.eyes.length),
                      mouth: Math.floor(Math.random() * AVATAR_OPTIONS.mouth.length),
                      acc: Math.floor(Math.random() * AVATAR_OPTIONS.acc.length),
                      shirt: Math.floor(Math.random() * AVATAR_OPTIONS.shirt.length),
                    });
                  }}
                  className="w-full py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/16 border border-white/12 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" /> Randomize
                </button>
              </div>
              <div className="md:col-span-8 space-y-3">
                {(['hair', 'eyes', 'mouth', 'acc'] as const).map((key) => (
                  <div key={key} className="space-y-1.5">
                    <div className="text-[11px] uppercase tracking-wider text-slate-400">{key}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {AVATAR_OPTIONS[key].map((opt, idx) => {
                        const locked =
                          key === 'acc' &&
                          ((AV_DELUXE_ACC.has(opt) && !isDeluxe) || (AV_PREMIUM_ACC.has(opt) && !isPremium));
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              if (locked) {
                                onOpenModal('store');
                                return;
                              }
                              onUpdateAvatar({ ...avatarCfg, [key]: idx });
                            }}
                            className={`px-2.5 py-1.5 rounded-lg text-xs capitalize border cursor-pointer ${
                              avatarCfg[key] === idx
                                ? 'bg-purple-500/25 border-purple-400/50 text-white'
                                : 'bg-white/6 border-white/10 text-slate-300 hover:bg-white/12'
                            }`}
                          >
                            {opt} {locked ? '· Pro' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {(['bg', 'hairColor', 'shirt', 'skin'] as const).map((key) => (
                  <div key={key} className="space-y-1.5">
                    <div className="text-[11px] uppercase tracking-wider text-slate-400">{key}</div>
                    <div className="flex flex-wrap gap-2">
                      {AVATAR_OPTIONS[key].map((val, idx) => {
                        const styleBg = Array.isArray(val)
                          ? `linear-gradient(135deg, ${val[0]}, ${val[1]})`
                          : String(val);
                        return (
                          <button
                            key={idx}
                            type="button"
                            aria-label={`${key} ${idx + 1}`}
                            onClick={() => onUpdateAvatar({ ...avatarCfg, [key]: idx })}
                            className={`w-7 h-7 rounded-full border-2 cursor-pointer transition ${
                              avatarCfg[key] === idx ? 'border-white scale-110' : 'border-transparent'
                            }`}
                            style={{ background: styleBg }}
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeModal === 'quests' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2.5">
                <div className="text-sm font-semibold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[var(--accent-primary)]" /> Daily Quests
                </div>
                {QUESTS.map((q) => {
                  const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
                  const done = q.progress >= q.target;
                  const claimed = !!claimedQuests[q.id];
                  return (
                    <div key={q.id} className="kx-stagger-item p-3.5 rounded-xl kx-card space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-white">{q.title}</span>
                        <span className="text-[11px] font-mono text-amber-300">+{q.reward}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
                          }}
                        />
                      </div>
                      {done && !claimed && (
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playSfx('coin');
                            setClaimedQuests((prev) => ({ ...prev, [q.id]: true }));
                            onNotify(`Quest reward +${q.reward} ready (server-verified in live accounts)`, 'success');
                          }}
                          className="kx-btn-primary px-3 py-1 rounded-lg text-[11px] cursor-pointer"
                        >
                          Claim Reward
                        </button>
                      )}
                      {claimed && <div className="text-[11px] text-emerald-300">Claimed</div>}
                    </div>
                  );
                })}
              </div>
              <div className="space-y-2.5">
                <div className="text-sm font-semibold text-white flex items-center gap-2">
                  <Flame className="w-4 h-4 text-orange-400" /> Lounge Leaderboard
                </div>
                {LEADERBOARD.map((row) => (
                  <div key={row.rank} className="kx-stagger-item p-3 rounded-xl kx-card flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="w-6 text-center font-mono text-xs text-slate-400">#{row.rank}</span>
                      <div>
                        <div className="text-sm font-semibold text-white">{row.name}</div>
                        <div className="text-[11px] text-slate-400">{row.streak} day streak</div>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-amber-300">{formatCoins(row.coins)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeModal === 'fyp' && (
            <div className="space-y-3">
              {FYP_POSTS.map((post) => {
                const liked = !!likedPosts[post.id];
                return (
                  <article
                    key={post.id}
                    className={`kx-stagger-item p-4 rounded-xl border border-white/12 bg-gradient-to-br ${post.accent} space-y-2`}
                  >
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span className="font-semibold text-white">@{post.author}</span>
                      <span className="font-mono text-[11px] uppercase">{post.tag}</span>
                    </div>
                    <p className="text-sm font-medium text-white leading-relaxed">{post.title}</p>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        setLikedPosts((prev) => ({ ...prev, [post.id]: !prev[post.id] }));
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                        liked ? 'bg-rose-500/25 border-rose-400/40 text-rose-200' : 'bg-black/30 border-white/12 text-slate-200'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-rose-400' : ''}`} />
                      {post.likes + (liked ? 1 : 0)}
                    </button>
                  </article>
                );
              })}
            </div>
          )}

          {activeModal === 'map' && <KlyxMapPanel />}

          {activeModal === 'whiteboard' && <WhiteboardPanel onNotify={onNotify} />}

          {activeModal === 'watch' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="url"
                  value={watchUrl}
                  onChange={(e) => setWatchUrl(e.target.value)}
                  placeholder="Paste YouTube URL…"
                  className="flex-1 kx-input rounded-xl px-3 py-2 text-sm"
                />
                <span className="px-3 py-2 rounded-xl bg-white/8 border border-white/12 text-xs text-slate-300 inline-flex items-center gap-1.5">
                  <Play className="w-3.5 h-3.5" /> Safe Embed
                </span>
              </div>
              {ytId ? (
                <div className="aspect-video w-full rounded-xl overflow-hidden border border-white/12 bg-black">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${ytId}`}
                    title="Watch Together Video"
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="p-6 rounded-xl kx-card text-center text-xs text-slate-400">
                  Enter a valid YouTube link to start watching together safely.
                </div>
              )}
            </div>
          )}

          {activeModal === 'call' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="h-44 rounded-xl kx-card flex flex-col items-center justify-center gap-2 border border-purple-400/30">
                  <img src={avatarDataUrl(avatarCfg)} alt={profile.username} className="w-16 h-16 rounded-full" />
                  <span className="text-sm font-semibold text-white">{profile.username} (You)</span>
                  <span className="text-[11px] font-mono text-emerald-300">
                    {callMic ? 'Mic Live' : 'Muted'} · {callCam ? 'Cam On' : 'Cam Off'}
                  </span>
                </div>
                <div className="h-44 rounded-xl kx-card flex flex-col items-center justify-center gap-2">
                  <div className="w-16 h-16 rounded-full bg-cyan-500/20 border border-cyan-400/35 flex items-center justify-center text-xl font-bold text-cyan-200">
                    K
                  </div>
                  <span className="text-sm font-semibold text-white">Kai</span>
                  <span className="text-[11px] font-mono text-slate-400">Connected · FX: {voiceFx}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl kx-card">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCallMic((v) => !v)}
                    aria-label="Toggle microphone"
                    className={`p-2.5 rounded-xl border cursor-pointer ${
                      callMic ? 'bg-white/10 border-white/15 text-white' : 'bg-rose-500/25 border-rose-400/40 text-rose-200'
                    }`}
                  >
                    {callMic ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCallCam((v) => !v)}
                    aria-label="Toggle camera"
                    className={`p-2.5 rounded-xl border cursor-pointer ${
                      callCam ? 'bg-white/10 border-white/15 text-white' : 'bg-rose-500/25 border-rose-400/40 text-rose-200'
                    }`}
                  >
                    {callCam ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                  </button>
                  <select
                    value={voiceFx}
                    onChange={(e) => {
                      audioEngine.playSfx('click');
                      setVoiceFx(e.target.value);
                    }}
                    aria-label="Voice FX mode"
                    className="kx-input rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="normal">Voice: Normal</option>
                    <option value="studio">Voice: Studio Crisp</option>
                    <option value="robot">Voice: Robot</option>
                    <option value="overlord">Voice: Overlord (Deluxe)</option>
                    <option value="alien">Voice: Alien (Deluxe)</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playSfx('callEnd');
                    onClose();
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PhoneOff className="w-3.5 h-3.5" /> Leave Call
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">Live Soundboard</div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {(['airhorn', 'applause', 'bell', 'boing', 'laser', 'chime'] as const).map((pad) => (
                    <button
                      key={pad}
                      type="button"
                      onClick={() => audioEngine.playSoundboard(pad)}
                      className="py-2 rounded-lg text-xs font-medium capitalize bg-white/8 hover:bg-white/16 border border-white/12 cursor-pointer transition"
                    >
                      {pad}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeModal === 'saved' && (
            <div className="space-y-2.5">
              {savedMessages.length === 0 ? (
                <div className="p-8 rounded-xl kx-card text-center text-sm text-slate-400">
                  <Bookmark className="w-6 h-6 mx-auto mb-2 opacity-60" />
                  Bookmark any message in chat to keep it here.
                </div>
              ) : (
                savedMessages.map((m) => (
                  <div key={m.id} className="p-3 rounded-xl kx-card flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-purple-300">{m.username}</div>
                      <p className="text-sm text-slate-100 mt-0.5">{m.content}</p>
                    </div>
                    <button
                      type="button"
                      aria-label="Remove bookmark"
                      onClick={() => onRemoveSaved(m.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-white/8 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {activeModal === 'qr' && (
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="p-4 rounded-2xl bg-white shadow-2xl">
                {qrSvgUrl ? (
                  <img src={qrSvgUrl} alt="KLYXORA invite QR code" className="w-48 h-48" />
                ) : (
                  <QrCode className="w-48 h-48 text-slate-900" />
                )}
              </div>
              <div className="text-center space-y-1">
                <div className="text-sm font-semibold text-white">Scan to join KLYXORA</div>
                <div className="text-xs font-mono text-slate-400">
                  {typeof window !== 'undefined' ? window.location.origin : 'https://klyxora.space'}
                </div>
              </div>
            </div>
          )}

          {activeModal === 'palette' && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={paletteQuery}
                  onChange={(e) => setPaletteQuery(e.target.value)}
                  placeholder="Jump to a channel, modal, or 3D theme…"
                  autoFocus
                  className="w-full kx-input rounded-xl pl-9 pr-3 py-2.5 text-sm"
                />
              </div>
              <div className="max-h-72 overflow-y-auto kx-scroll space-y-1">
                {paletteActions.slice(0, 28).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      item.run();
                      if (!item.id.startsWith('act-')) onClose();
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-sm flex items-center justify-between hover:bg-white/10 transition cursor-pointer"
                  >
                    <span className="text-slate-100">{item.label}</span>
                    <span className="text-[10px] font-mono uppercase text-slate-400">{item.group}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeModal === 'admin' && (
            <div className="space-y-3">
              <div className="p-4 rounded-xl kx-card flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-sm font-bold text-white">Moderation Vault</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    All coin awards, report resolutions, and bans execute strictly through server-side RPCs (`claim_easter_egg`, moderation policies) with zero client-side balance mutation.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl kx-card">
                  <div className="text-[11px] text-slate-400">Open Reports</div>
                  <div className="text-xl font-bold text-white">0</div>
                </div>
                <div className="p-3 rounded-xl kx-card">
                  <div className="text-[11px] text-slate-400">Active Themes</div>
                  <div className="text-xl font-bold text-white">{THEMES.length}</div>
                </div>
                <div className="p-3 rounded-xl kx-card">
                  <div className="text-[11px] text-slate-400">Status</div>
                  <div className="text-xl font-bold text-emerald-300">Clean</div>
                </div>
              </div>
              <div className="p-3 rounded-xl kx-card flex items-center justify-between text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-cyan-300" />
                  Download the complete refactored codebase anytime
                </span>
                <DownloadZipButton variant="compact" label="Export ZIP" onNotify={onNotify} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
