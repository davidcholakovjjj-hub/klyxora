import { ArrowRight, Globe2, Lock, Mail, PhoneCall, ShieldCheck, Sparkles, User } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { THEMES } from '../data/themes.ts';
import { audioEngine } from '../services/audio.ts';
import { EMAIL_DOMAIN, isSupabaseConfigured, supabase, type Profile } from '../services/supabase.ts';
import { animateVaultExit, animateViewEntrance, attach3DTilt } from '../utils/gsapMotion.ts';
import { DownloadZipButton } from './DownloadZipButton.tsx';

interface AuthGatewayProps {
  themeId: string;
  onSelectTheme: (id: string) => void;
  onAuthenticated: (profile: Profile, isDemo: boolean) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const QUICK_THEMES = ['carbon', 'cyberpunk', 'galaxy', 'sakura', 'deepocean', 'minecraft', 'aurora', 'space'];

export function AuthGateway({ themeId, onSelectTheme, onAuthenticated, onNotify }: AuthGatewayProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('Online on KLYXORA');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    animateViewEntrance(stageRef.current);
    return attach3DTilt(cardRef.current, 6);
  }, []);

  const enterDemo = () => {
    audioEngine.unlock();
    audioEngine.playSfx('egg');
    animateVaultExit(stageRef.current, () => {
      onAuthenticated(
        {
          id: 'demo-user',
          username: username.trim().slice(0, 24) || 'Nova',
          status: bio.trim().slice(0, 60) || 'Exploring KLYXORA 3D',
          theme: themeId,
          coins: 1250,
          verified: true,
          badge: 'EXPLORER',
          is_admin: true,
        },
        true
      );
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanName = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (cleanName.length < 3) {
      setErrorMsg('Username must be at least 3 letters, numbers, or underscores.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (!supabase || !isSupabaseConfigured) {
      enterDemo();
      return;
    }

    setBusy(true);
    audioEngine.unlock();
    try {
      const email = `${cleanName}@${EMAIL_DOMAIN}`;
      const res =
        mode === 'signup'
          ? await supabase.auth.signUp({
              email,
              password,
              options: { data: { username: username.trim().slice(0, 24), status: bio.trim().slice(0, 80) } },
            })
          : await supabase.auth.signInWithPassword({ email, password });

      if (res.error) {
        setErrorMsg(res.error.message);
        setBusy(false);
        return;
      }

      const userId = res.data.user?.id || `user-${cleanName}`;
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
      audioEngine.playSfx('egg');
      animateVaultExit(stageRef.current, () => {
        onAuthenticated(
          {
            id: userId,
            username: prof?.username || username.trim().slice(0, 24),
            status: prof?.status || bio.trim() || 'Online',
            avatar_url: prof?.avatar_url || null,
            theme: prof?.theme || themeId,
            coins: typeof prof?.coins === 'number' ? prof.coins : 50,
            is_admin: !!prof?.is_admin,
            premium_until: prof?.premium_until || null,
            deluxe_until: prof?.deluxe_until || null,
            verified: !!prof?.verified,
            badge: prof?.badge || null,
          },
          false
        );
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Connection failed. Try Live Preview.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="relative z-10 min-h-screen w-full flex flex-col justify-between px-4 py-6 sm:px-8 kx-3d-stage">
      {/* Top minimal bar */}
      <header className="w-full max-w-6xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="/icons/favicon-96.png"
            alt="KLYXORA logo"
            className="w-10 h-10 rounded-xl shadow-lg border border-white/15"
          />
          <div>
            <div className="text-lg font-extrabold tracking-tight text-white">KLYXORA</div>
            <div className="text-[11px] uppercase tracking-[0.18em] text-slate-300/80">Encrypted Lounge</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <DownloadZipButton variant="subtle" label="Download Code (.zip)" onNotify={onNotify} />
        </div>
      </header>

      {/* Center hero + 3D auth card */}
      <div
        ref={stageRef}
        className="w-full max-w-6xl mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
      >
        <section className="lg:col-span-6 space-y-6">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.04] text-white">
            Talk, call, and drift through{' '}
            <span className="bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)] bg-clip-text text-transparent">
              live 3D worlds.
            </span>
          </h1>
          <p className="text-base sm:text-lg text-slate-200/85 max-w-xl leading-relaxed">
            Real-time channels, encrypted voice & video calls, interactive friend map, avatar studio, and 42 switchable 3D themes built for speed.
          </p>

          <div className="grid grid-cols-3 gap-3 max-w-md pt-1">
            <div className="kx-card rounded-xl p-3">
              <PhoneCall className="w-4 h-4 text-[var(--accent-primary)] mb-1.5" />
              <div className="text-xs font-semibold text-white">HD Calls</div>
              <div className="text-[11px] text-slate-400">Voice FX & boards</div>
            </div>
            <div className="kx-card rounded-xl p-3">
              <Globe2 className="w-4 h-4 text-[var(--accent-secondary)] mb-1.5" />
              <div className="text-xs font-semibold text-white">KlyxMap</div>
              <div className="text-[11px] text-slate-400">Live OSM map</div>
            </div>
            <div className="kx-card rounded-xl p-3">
              <Sparkles className="w-4 h-4 text-[var(--accent-primary)] mb-1.5" />
              <div className="text-xs font-semibold text-white">42 Worlds</div>
              <div className="text-[11px] text-slate-400">Three.js 3D</div>
            </div>
          </div>

          <div className="pt-2">
            <div className="text-[11px] uppercase tracking-[0.16em] text-slate-400 mb-2">
              Preview 3D World
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_THEMES.map((id) => {
                const t = THEMES.find((x) => x.id === id);
                if (!t) return null;
                const active = themeId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('theme');
                      onSelectTheme(id);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer flex items-center gap-1.5 ${
                      active
                        ? 'bg-white/16 border-white/40 text-white'
                        : 'bg-black/40 border-white/12 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block"
                      style={{ background: `linear-gradient(135deg, ${t.primary}, ${t.secondary})` }}
                    />
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="lg:col-span-6 flex justify-center lg:justify-end">
          <div
            ref={cardRef}
            className="w-full max-w-md kx-surface kx-3d-tilt rounded-2xl p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-center gap-1 p-1 rounded-xl bg-black/40 border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg(null);
                }}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                  mode === 'login' ? 'bg-white/14 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg(null);
                }}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                  mode === 'signup' ? 'bg-white/14 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">Handle</span>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="nova_pilot"
                    autoComplete="username"
                    className="w-full kx-input rounded-xl pl-10 pr-3 py-2.5 text-sm"
                  />
                </div>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">Password</span>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    className="w-full kx-input rounded-xl pl-10 pr-3 py-2.5 text-sm"
                  />
                </div>
              </label>

              {mode === 'signup' && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Status line</span>
                  <input
                    type="text"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    maxLength={80}
                    className="w-full kx-input rounded-xl px-3 py-2.5 text-sm"
                  />
                </label>
              )}

              {errorMsg && (
                <p role="alert" className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-lg px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full kx-btn-primary rounded-xl py-2.5 text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{busy ? 'Entering…' : mode === 'signup' ? 'Create Account' : 'Enter Lounge'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="relative flex items-center gap-3 text-[11px] uppercase tracking-widest text-slate-400">
              <div className="h-px flex-1 bg-white/10" />
              <span>or</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <button
              type="button"
              onClick={enterDemo}
              data-testid="enter-preview-button"
              className="w-full rounded-xl py-2.5 text-sm font-semibold bg-white/10 hover:bg-white/16 border border-white/15 text-white flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[var(--accent-secondary)]" />
              <span>Explore Live Preview</span>
            </button>

            <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Zero tracking
              </span>
              <a
                href="mailto:support@klyxora.space"
                className="inline-flex items-center gap-1 text-slate-300 hover:text-white underline underline-offset-2"
              >
                <Mail className="w-3.5 h-3.5" />
                support@klyxora.space
              </a>
            </div>
          </div>
        </section>
      </div>

      <footer className="w-full max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>KLYXORA · Built for smooth 3D transitions & real-time chat</span>
        <span className="font-mono text-[11px]">Press Ctrl+K anywhere for Command Palette</span>
      </footer>
    </main>
  );
}
