import {
  Bookmark,
  Command,
  Compass,
  Globe2,
  Hash,
  LogOut,
  Menu,
  MessageSquare,
  Palette,
  PenTool,
  PhoneCall,
  Pin,
  QrCode,
  Search,
  Send,
  Settings,
  Shield,
  ShoppingBag,
  Smile,
  Sparkles,
  Trash2,
  Tv,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AuthGateway } from './components/AuthGateway.tsx';
import { DownloadZipButton } from './components/DownloadZipButton.tsx';
import { FeatureModals, type ModalId } from './components/FeatureModals.tsx';
import { MessageContent } from './components/MessageContent.tsx';
import { ThreeBackdrop } from './components/ThreeBackdrop.tsx';
import { getTheme, THEME_MAP } from './data/themes.ts';
import { audioEngine } from './services/audio.ts';
import { supabase, type ChatMessage, type Profile, type Room } from './services/supabase.ts';
import { avatarDataUrl, DEFAULT_AVATAR_CONFIG, type AvatarConfig } from './utils/avatars.ts';
import { filterProfanity, formatCoins, parseSlashCommand } from './utils/formatting.ts';
import { animateViewEntrance } from './utils/gsapMotion.ts';

const ROOMS: Room[] = [
  { id: 'lounge', name: 'general-lounge', topic: 'Main encrypted hangout & live 3D chat' },
  { id: 'showcase', name: '3d-showcase', topic: 'Share themes, setups & screenshots' },
  { id: 'gaming', name: 'squad-gaming', topic: 'Matchmaking, /ttt & /rps games' },
  { id: 'music', name: 'sound-lab', topic: 'Ambience mixes & Watch Together nights' },
  { id: 'dm-kai', name: 'Kai', topic: 'Direct message', is_dm: true },
  { id: 'dm-mina', name: 'Mina', topic: 'Direct message', is_dm: true },
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'm1',
    room_id: 'lounge',
    user_id: 'kai',
    username: 'Kai',
    content: 'Welcome to **KLYXORA 2.0** — every broken link is fixed, and the background is now a unified **Three.js 3D engine** with smooth GSAP transitions.',
    created_at: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
    pinned: true,
    reactions: { '🔥': ['Nova', 'Mina'], '✨': ['Zero'] },
  },
  {
    id: 'm2',
    room_id: 'lounge',
    user_id: 'mina',
    username: 'Mina',
    content: 'Try typing `/theme cyberpunk`, `/roll 20`, `/ttt`, or press `Ctrl+K` to jump across all 42 worlds! ||Secret: click the top Download ZIP button anytime.||',
    created_at: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
    reactions: { '💜': ['Kai'] },
  },
  {
    id: 'm3',
    room_id: 'showcase',
    user_id: 'zero',
    username: 'Zero',
    content: 'Switched to *Galaxy* and *Deep Ocean* back to back — buttery smooth morphing without reloading the canvas.',
    created_at: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
  },
  {
    id: 'm4',
    room_id: 'gaming',
    user_id: 'kai',
    username: 'Kai',
    content: 'Anyone up for a quick match?',
    game: 'ttt',
    created_at: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
  },
  {
    id: 'm5',
    room_id: 'dm-kai',
    user_id: 'kai',
    username: 'Kai',
    content: 'Hey! Open **Call Studio** from the top bar whenever you want to test the soundboard.',
    created_at: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
  },
];

const QUICK_EMOJIS = ['🔥', '💜', '✨', '😂', '🚀', '👍'];

interface ToastItem {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

export default function App() {
  const [themeId, setThemeId] = useState<string>(() => {
    try {
      return localStorage.getItem('klyxora_theme') || 'carbon';
    } catch {
      return 'carbon';
    }
  });
  const [potatoMode, setPotatoMode] = useState(false);
  const [muted, setMuted] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isDemo, setIsDemo] = useState(true);
  const [activeRoomId, setActiveRoomId] = useState('lounge');
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [composer, setComposer] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<ModalId>(null);
  const [avatarCfg, setAvatarCfg] = useState<AvatarConfig>(DEFAULT_AVATAR_CONFIG);
  const [ambience, setAmbience] = useState({ rain: 0, fire: 0, ocean: 0 });
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const appShellRef = useRef<HTMLDivElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const toastCounter = useRef(1);

  const notify = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = toastCounter.current++;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Apply theme attribute to <html> and persist preference
  useEffect(() => {
    const theme = getTheme(themeId);
    document.documentElement.setAttribute('data-theme', theme.id);
    try {
      localStorage.setItem('klyxora_theme', theme.id);
    } catch {
      // ignore storage quota errors
    }
  }, [themeId]);

  useEffect(() => {
    document.documentElement.classList.toggle('kx-potato', potatoMode);
  }, [potatoMode]);

  useEffect(() => {
    audioEngine.setMuted(muted);
  }, [muted]);

  // Register cleaned service worker silently (only in production-like HTTPS/localhost)
  useEffect(() => {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  // Support ?autostart=1 for instant lounge preview
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !profile) {
      setProfile({
        id: 'demo-user',
        username: 'Nova',
        status: 'Exploring KLYXORA 3D',
        theme: themeId,
        coins: 1250,
        verified: true,
        badge: 'EXPLORER',
        is_admin: true,
      });
      setIsDemo(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ctrl+K command palette shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && profile) {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'palette' ? null : 'palette'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [profile]);

  useEffect(() => {
    if (profile) {
      animateViewEntrance(appShellRef.current);
    }
  }, [profile]);

  const activeRoom = useMemo(
    () => ROOMS.find((r) => r.id === activeRoomId) || ROOMS[0],
    [activeRoomId]
  );

  const visibleMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages.filter(
      (m) =>
        m.room_id === activeRoomId &&
        (!q || m.content.toLowerCase().includes(q) || m.username.toLowerCase().includes(q))
    );
  }, [messages, activeRoomId, searchQuery]);

  const pinnedMessage = useMemo(
    () => messages.find((m) => m.room_id === activeRoomId && m.pinned) || null,
    [messages, activeRoomId]
  );

  const savedMessages = useMemo(
    () => messages.filter((m) => savedIds.includes(m.id)),
    [messages, savedIds]
  );

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [visibleMessages.length, activeRoomId]);

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const raw = composer.trim();
    if (!raw) return;

    audioEngine.unlock();
    const cmd = parseSlashCommand(raw);
    if (cmd.handled) {
      setComposer('');
      if (cmd.type === 'clear') {
        setMessages((prev) => prev.filter((m) => m.room_id !== activeRoomId));
        notify('Cleared messages in this channel view', 'info');
        return;
      }
      if (cmd.type === 'theme' && cmd.themeId) {
        if (THEME_MAP[cmd.themeId]) {
          setThemeId(cmd.themeId);
          audioEngine.playSfx('theme');
          notify(`Switched 3D world to ${THEME_MAP[cmd.themeId].name}`, 'success');
        } else {
          notify(`Unknown theme "${cmd.themeId}". Open Settings to browse all 42.`, 'error');
        }
        return;
      }
      if (cmd.text) {
        audioEngine.playSfx('send');
        setMessages((prev) => [
          ...prev,
          {
            id: `msg-${Date.now()}`,
            room_id: activeRoomId,
            user_id: profile.id,
            username: profile.username,
            content: cmd.text!,
            game: cmd.game || null,
            is_system: cmd.type === 'help' || cmd.type === 'invalid',
            created_at: new Date().toISOString(),
          },
        ]);
      }
      return;
    }

    const cleaned = filterProfanity(raw);
    const nextMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      room_id: activeRoomId,
      user_id: profile.id,
      username: profile.username,
      avatar_url: avatarDataUrl(avatarCfg),
      content: cleaned,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, nextMsg]);
    setComposer('');
    setShowEmojiPicker(false);
    audioEngine.playSfx('send');

    if (!isDemo && supabase) {
      void supabase.from('messages').insert({
        room_id: activeRoomId,
        user_id: profile.id,
        content: cleaned,
      });
    }
  };

  const toggleReaction = (msgId: string, emoji: string) => {
    if (!profile) return;
    audioEngine.playSfx('click');
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId) return m;
        const curr = { ...(m.reactions || {}) };
        const users = new Set(curr[emoji] || []);
        if (users.has(profile.username)) users.delete(profile.username);
        else users.add(profile.username);
        if (users.size === 0) delete curr[emoji];
        else curr[emoji] = Array.from(users);
        return { ...m, reactions: curr };
      })
    );
  };

  const togglePin = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.room_id === activeRoomId
          ? { ...m, pinned: m.id === msgId ? !m.pinned : false }
          : m
      )
    );
    notify('Updated pinned message', 'info');
  };

  const toggleBookmark = (msgId: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(msgId);
      notify(exists ? 'Removed bookmark' : 'Saved to bookmarks', 'success');
      return exists ? prev.filter((id) => id !== msgId) : [...prev, msgId];
    });
  };

  const deleteMessage = (msgId: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== msgId));
    notify('Message deleted', 'info');
  };

  const handleAmbienceChange = (key: 'rain' | 'fire' | 'ocean', value: number) => {
    setAmbience((prev) => ({ ...prev, [key]: value }));
    audioEngine.setAmbience(key, value);
  };

  const currentTheme = getTheme(themeId);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      {/* Single unified Three.js WebGL 3D world */}
      <ThreeBackdrop themeId={themeId} potatoMode={potatoMode} />

      {/* Subtle readability scrim (no backdrop-filter so WebGL stays fast) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[1] pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(9,9,11,0.12) 0%, rgba(9,9,11,0.58) 100%)',
        }}
      />

      {!profile ? (
        <AuthGateway
          themeId={themeId}
          onSelectTheme={setThemeId}
          onAuthenticated={(prof, demo) => {
            setProfile(prof);
            setIsDemo(demo);
            if (prof.theme && THEME_MAP[prof.theme]) setThemeId(prof.theme);
            notify(`Welcome back, ${prof.username}!`, 'success');
          }}
          onNotify={notify}
        />
      ) : (
        <div
          ref={appShellRef}
          className="relative z-10 h-screen w-full flex flex-col lg:flex-row p-0 sm:p-3 gap-3 kx-3d-stage"
        >
          {/* Mobile sidebar backdrop */}
          {sidebarOpen && (
            <div
              className="fixed inset-0 z-30 bg-black/60 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          {/* Left Sidebar */}
          <aside
            className={`fixed lg:static inset-y-0 left-0 z-40 w-72 lg:w-68 kx-surface rounded-none sm:rounded-2xl flex flex-col overflow-hidden transition-transform duration-200 ${
              sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
            }`}
          >
            <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <img src="/icons/favicon-96.png" alt="KLYXORA" className="w-8 h-8 rounded-lg border border-white/15" />
                <div>
                  <div className="text-sm font-extrabold tracking-tight text-white">KLYXORA</div>
                  <div className="text-[10px] font-mono uppercase text-[var(--accent-secondary)]">
                    {currentTheme.name} · 3D
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-1.5 rounded-lg bg-white/8 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto kx-scroll p-3 space-y-5">
              {/* Channels */}
              <nav aria-label="Channels" className="space-y-1">
                <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Channels
                </div>
                {ROOMS.filter((r) => !r.is_dm).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      setActiveRoomId(r.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded-xl text-sm flex items-center gap-2 transition cursor-pointer ${
                      activeRoomId === r.id
                        ? 'bg-white/14 text-white font-semibold'
                        : 'text-slate-300 hover:bg-white/8'
                    }`}
                  >
                    <Hash className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                    <span className="truncate">{r.name}</span>
                  </button>
                ))}
              </nav>

              {/* Direct Messages */}
              <nav aria-label="Direct messages" className="space-y-1">
                <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Direct Messages
                </div>
                {ROOMS.filter((r) => r.is_dm).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      setActiveRoomId(r.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded-xl text-sm flex items-center gap-2.5 transition cursor-pointer ${
                      activeRoomId === r.id
                        ? 'bg-white/14 text-white font-semibold'
                        : 'text-slate-300 hover:bg-white/8'
                    }`}
                  >
                    <span className="relative w-6 h-6 rounded-full bg-cyan-500/20 border border-cyan-400/35 flex items-center justify-center text-[11px] font-bold text-cyan-200 shrink-0">
                      {r.name[0]}
                      <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-[#09090b]" />
                    </span>
                    <span className="truncate">{r.name}</span>
                  </button>
                ))}
              </nav>

              {/* Studio Tools */}
              <div className="space-y-1">
                <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Lounge Tools
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'fyp' as ModalId, label: 'For You', icon: Compass },
                    { id: 'map' as ModalId, label: 'KlyxMap', icon: Globe2 },
                    { id: 'quests' as ModalId, label: 'Quests', icon: Sparkles },
                    { id: 'store' as ModalId, label: 'Store', icon: ShoppingBag },
                    { id: 'whiteboard' as ModalId, label: 'Board', icon: PenTool },
                    { id: 'watch' as ModalId, label: 'Watch', icon: Tv },
                    { id: 'saved' as ModalId, label: 'Saved', icon: Bookmark },
                    { id: 'qr' as ModalId, label: 'QR Code', icon: QrCode },
                  ].map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => {
                          audioEngine.playSfx('click');
                          setActiveModal(tool.id);
                          setSidebarOpen(false);
                        }}
                        className="px-2.5 py-2 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-medium text-slate-200 flex items-center gap-1.5 cursor-pointer transition"
                      >
                        <Icon className="w-3.5 h-3.5 text-[var(--accent-secondary)] shrink-0" />
                        <span className="truncate">{tool.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ambience Mixer */}
              <div className="p-3 rounded-xl kx-card space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Ambience Mixer
                  </span>
                  <button
                    type="button"
                    aria-label="Toggle mute"
                    onClick={() => setMuted((m) => !m)}
                    className="text-slate-300 hover:text-white cursor-pointer"
                  >
                    {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {(['rain', 'fire', 'ocean'] as const).map((k) => (
                  <label key={k} className="flex items-center gap-2 text-xs text-slate-300">
                    <span className="w-11 capitalize">{k}</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={ambience[k]}
                      onChange={(e) => handleAmbienceChange(k, Number(e.target.value))}
                      className="flex-1 accent-purple-400"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Profile footer + Download ZIP */}
            <div className="p-3 border-t border-white/10 space-y-2.5 bg-black/25">
              <DownloadZipButton variant="primary" label="Download Code (.zip)" className="w-full" onNotify={notify} />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal('avatar')}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left rounded-xl p-1 hover:bg-white/8 transition cursor-pointer"
                >
                  <img
                    src={avatarDataUrl(avatarCfg)}
                    alt={profile.username}
                    className="w-9 h-9 rounded-xl border border-white/15 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{profile.username}</div>
                    <div className="text-[10px] font-mono text-amber-300">
                      {formatCoins(profile.coins)} coins
                    </div>
                  </div>
                </button>
                <div className="flex items-center gap-1">
                  {profile.is_admin && (
                    <button
                      type="button"
                      aria-label="Moderation Vault"
                      onClick={() => setActiveModal('admin')}
                      className="p-2 rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
                    >
                      <Shield className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Settings"
                    onClick={() => setActiveModal('settings')}
                    className="p-2 rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Sign out"
                    onClick={() => {
                      if (!isDemo && supabase) void supabase.auth.signOut();
                      setProfile(null);
                    }}
                    className="p-2 rounded-lg text-slate-300 hover:text-rose-300 hover:bg-white/10 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Chat Panel */}
          <main className="flex-1 kx-surface rounded-none sm:rounded-2xl flex flex-col overflow-hidden min-w-0 pb-14 lg:pb-0">
            {/* Header */}
            <header className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  aria-label="Open menu"
                  onClick={() => setSidebarOpen(true)}
                  className="lg:hidden p-2 rounded-lg bg-white/8 text-slate-200 cursor-pointer"
                >
                  <Menu className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {activeRoom.is_dm ? (
                      <Users className="w-4 h-4 text-[var(--accent-secondary)] shrink-0" />
                    ) : (
                      <Hash className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                    )}
                    <h1 className="text-sm sm:text-base font-bold text-white truncate">{activeRoom.name}</h1>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">{activeRoom.topic}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="hidden md:flex items-center relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter chat…"
                    aria-label="Filter messages"
                    className="kx-input rounded-lg pl-8 pr-2.5 py-1.5 text-xs w-40"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal('settings')}
                  aria-label="Change 3D theme"
                  className="px-2.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-xs font-medium text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span className="hidden sm:inline">Themes</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playSfx('ring');
                    setActiveModal('call');
                  }}
                  aria-label="Open call studio"
                  className="px-2.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-xs font-medium text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-emerald-300" />
                  <span className="hidden sm:inline">Call</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('palette')}
                  aria-label="Command palette"
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-xs text-slate-200 font-mono cursor-pointer"
                >
                  <Command className="w-3.5 h-3.5" />K
                </button>
              </div>
            </header>

            {/* Pinned banner */}
            {pinnedMessage && (
              <div className="px-4 py-2 bg-purple-500/12 border-b border-purple-400/25 flex items-center gap-2 text-xs text-purple-100">
                <Pin className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                <span className="font-semibold shrink-0">{pinnedMessage.username}:</span>
                <span className="truncate">{pinnedMessage.content.replace(/\*\*/g, '').replace(/\|\|/g, '')}</span>
              </div>
            )}

            {/* Message Feed */}
            <div className="flex-1 overflow-y-auto kx-scroll px-4 pt-4 pb-8 space-y-3">
              {visibleMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-12">
                  <MessageSquare className="w-8 h-8 mb-2 opacity-50" />
                  <p className="text-sm font-medium text-slate-200">Quiet in #{activeRoom.name}</p>
                  <p className="text-xs mt-1">Say hello or try <code className="font-mono text-cyan-300">/ttt</code> or <code className="font-mono text-cyan-300">/help</code></p>
                </div>
              ) : (
                visibleMessages.map((msg) => {
                  const mine = msg.user_id === profile.id;
                  const saved = savedIds.includes(msg.id);
                  return (
                    <article
                      key={msg.id}
                      className={`group rounded-2xl px-4 py-3 border transition ${
                        msg.is_system
                          ? 'bg-cyan-500/10 border-cyan-400/25'
                          : mine
                            ? 'bg-purple-500/12 border-purple-400/25'
                            : 'bg-white/[0.04] border-white/[0.08] hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">{msg.username}</span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {new Date(msg.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {msg.pinned && (
                            <span className="text-[10px] font-mono uppercase text-purple-300">Pinned</span>
                          )}
                        </div>
                        <div className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 flex items-center gap-1 transition">
                          <button
                            type="button"
                            aria-label="React fire"
                            onClick={() => toggleReaction(msg.id, '🔥')}
                            className="p-1 rounded hover:bg-white/10 text-xs cursor-pointer"
                          >
                            🔥
                          </button>
                          <button
                            type="button"
                            aria-label="Pin message"
                            onClick={() => togglePin(msg.id)}
                            className="p-1 rounded hover:bg-white/10 text-slate-300 cursor-pointer"
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Bookmark message"
                            onClick={() => toggleBookmark(msg.id)}
                            className={`p-1 rounded hover:bg-white/10 cursor-pointer ${
                              saved ? 'text-amber-300' : 'text-slate-300'
                            }`}
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                          </button>
                          {mine && (
                            <button
                              type="button"
                              aria-label="Delete message"
                              onClick={() => deleteMessage(msg.id)}
                              className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <MessageContent
                        text={msg.content}
                        game={msg.game}
                        onPlayResult={(summary) => notify(summary, 'success')}
                      />

                      {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {Object.entries(msg.reactions).map(([em, users]) => (
                            <button
                              key={em}
                              type="button"
                              onClick={() => toggleReaction(msg.id, em)}
                              className="px-2 py-0.5 rounded-lg text-xs bg-white/8 hover:bg-white/16 border border-white/10 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>{em}</span>
                              <span className="font-mono text-[11px] text-slate-200">{users.length}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Composer */}
            <form onSubmit={handleSend} className="p-3 sm:p-4 border-t border-white/10 relative">
              {showEmojiPicker && (
                <div className="absolute bottom-20 left-4 kx-surface rounded-xl p-2 flex gap-1.5 z-20">
                  {QUICK_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => {
                        setComposer((c) => c + em);
                        setShowEmojiPicker(false);
                      }}
                      className="w-9 h-9 rounded-lg hover:bg-white/14 text-lg cursor-pointer"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Insert emoji"
                  onClick={() => setShowEmojiPicker((v) => !v)}
                  className="p-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-slate-200 cursor-pointer shrink-0"
                >
                  <Smile className="w-4 h-4" />
                </button>
                <input
                  type="text"
                  value={composer}
                  onChange={(e) => setComposer(e.target.value)}
                  placeholder={`Message #${activeRoom.name} · try /roll, /flip, /ttt, /theme galaxy`}
                  aria-label="Message input"
                  className="flex-1 kx-input rounded-xl px-3.5 py-2.5 text-sm min-w-0"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="kx-btn-primary rounded-xl px-4 py-2.5 text-sm inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </div>
            </form>
          </main>

          {/* Mobile Bottom Nav */}
          <nav
            aria-label="Mobile navigation"
            className="fixed bottom-0 inset-x-0 z-20 lg:hidden h-14 kx-surface border-t border-white/12 grid grid-cols-5"
          >
            {[
              { id: 'chat', label: 'Chat', icon: MessageSquare, act: () => setActiveModal(null) },
              { id: 'map', label: 'Map', icon: Globe2, act: () => setActiveModal('map') },
              { id: 'call', label: 'Call', icon: PhoneCall, act: () => setActiveModal('call') },
              { id: 'store', label: 'Store', icon: ShoppingBag, act: () => setActiveModal('store') },
              { id: 'settings', label: 'Themes', icon: Palette, act: () => setActiveModal('settings') },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.act}
                  className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-300 hover:text-white cursor-pointer"
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Feature Modals */}
          <FeatureModals
            activeModal={activeModal}
            onClose={() => setActiveModal(null)}
            profile={profile}
            themeId={themeId}
            onSelectTheme={setThemeId}
            potatoMode={potatoMode}
            onTogglePotato={() => setPotatoMode((p) => !p)}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            avatarCfg={avatarCfg}
            onUpdateAvatar={(cfg) => {
              setAvatarCfg(cfg);
              notify('Avatar updated!', 'success');
            }}
            savedMessages={savedMessages}
            onRemoveSaved={(id) => setSavedIds((prev) => prev.filter((x) => x !== id))}
            rooms={ROOMS}
            onSelectRoom={(id) => setActiveRoomId(id)}
            onOpenModal={(id) => setActiveModal(id)}
            onNotify={notify}
            isDemo={isDemo}
          />
        </div>
      )}

      {/* Toast stack */}
      <div
        aria-live="polite"
        className="fixed bottom-16 lg:bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-xs pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-medium shadow-xl border ${
              t.tone === 'success'
                ? 'bg-emerald-950/95 border-emerald-400/40 text-emerald-100'
                : t.tone === 'error'
                  ? 'bg-rose-950/95 border-rose-400/40 text-rose-100'
                  : 'bg-zinc-900/95 border-white/20 text-slate-100'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
