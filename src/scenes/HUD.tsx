// HUD — brand, scroll progress, and interactive controls (chapters, journal,
// newsletter, audio mute, auth). All buttons drive real logic + animations.
'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Star, Mail, Volume2, VolumeX, Compass, LogOut, ChevronDown, Ticket } from '@/components/icons';
import { SCROLL } from './ScrollTimeline';
import { SCENES, sampleScenes } from './timeline';
import { currentUser, logOut, getFavs } from '@/lib/store';
import { useStoreTick } from '@/lib/useStore';
import { AudioController, toggleAudioMuted, AUDIO } from './AudioManager';
import { Magnetic } from '@/components/ui';

interface HUDProps {
  onOpenChapters: () => void;
  onOpenJournal: () => void;
  onOpenNewsletter: () => void;
  onOpenAuth: () => void;
  onOpenBooking: () => void;
}

// Field conditions per chapter — the small "you are here" data card.
const FACTS: Record<string, { temp: string; wind: string; place: string }> = {
  sunrise: { temp: '9°C', wind: '6 km/h E', place: 'Erg outskirts · 31.1°N 4.0°W' },
  dunes: { temp: '24°C', wind: '18 km/h NE', place: 'Open sand sea · no fixed point' },
  road: { temp: '31°C', wind: '26 km/h N', place: 'Caravan route, est. 900 BCE' },
  canyon: { temp: '27°C', wind: '9 km/h through the gap', place: 'The Gate · slot passage' },
  overlook: { temp: '25°C', wind: '22 km/h W', place: 'Rim overlook · 410 m above the floor' },
  golden: { temp: '19°C', wind: '11 km/h SW', place: 'West faces · last direct light' },
  night: { temp: '2°C', wind: 'calm', place: 'Base camp · zero light pollution' },
};

export function HUD({ onOpenChapters, onOpenJournal, onOpenNewsletter, onOpenAuth, onOpenBooking }: HUDProps) {
  useStoreTick();
  // Continuous values (bar scale, percent, hint text) update via refs so the
  // whole HUD doesn't re-render 60×/sec; React state only flips on discrete
  // changes (chapter index, start/late thresholds).
  const barRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const [ui, setUi] = useState({ idx: 0, atStart: true, late: false });
  const [muted, setMuted] = useState(AUDIO.muted);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const p = SCROLL.progress;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      if (pctRef.current) pctRef.current.textContent = Math.round(p * 100).toString().padStart(2, '0') + '%';
      if (hintRef.current) hintRef.current.textContent = SCROLL.auto ? '▶ cinematic — scroll to take over' : 'scroll ↓';
      const idx = sampleScenes(p).idx;
      const atStart = p < 0.03;
      const late = p > 0.72;
      setUi(u => (u.idx !== idx || u.atStart !== atStart || u.late !== late) ? { idx, atStart, late } : u);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const user = currentUser();
  const favCount = getFavs().length;
  const cur = SCENES[ui.idx];
  const curIdx = ui.idx;

  return (
    <>
      <AudioController />

      {/* Scroll progress — thin gradient line across the very top */}
      <div className="fixed top-0 left-0 right-0 z-40 h-[2px] pointer-events-none">
        <div
          ref={barRef}
          className="h-full bg-gradient-to-r from-amber-500 via-amber-300 to-amber-500 shadow-[0_0_8px_rgba(255,180,80,0.7)]"
          style={{ transform: 'scaleX(0)', transformOrigin: 'left' }}
        />
      </div>

      {/* Brand — no box, just the mark floating over the world */}
      <nav className="fixed top-6 left-5 md:top-5 md:left-1/2 md:-translate-x-1/2 z-30 flex items-center gap-3">
        <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(255,200,120,0.8)] animate-pulse" />
        <span className="font-display italic text-white text-lg drop-shadow-[0_1px_8px_rgba(0,0,0,0.5)]">Sirocco</span>
        <span className="text-white/50 text-xs font-mono tracking-widest uppercase ml-1 hidden sm:inline drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]">Desert Journey</span>
      </nav>

      {/* Top-right controls */}
      <div className="fixed top-5 right-5 z-40 flex items-center gap-2">
        {/* Icon cluster collides with the centered brand on phones — mobile
            keeps the lean cinematic view: mute + sign-in only. */}
        <div className="hidden md:flex items-center gap-2">
          <HudButton onClick={onOpenChapters} label="Chapters" icon={<BookOpen className="w-4 h-4" />} />
          <HudButton onClick={onOpenJournal} label="Journal" icon={<Star className="w-4 h-4" />} badge={favCount > 0 ? String(favCount) : undefined} />
          <HudButton onClick={onOpenNewsletter} label="Newsletter" icon={<Mail className="w-4 h-4" />} />
          <HudButton onClick={onOpenBooking} label="Book the expedition" icon={<Ticket className="w-4 h-4" />} />
        </div>
        <HudButton
          onClick={() => { toggleAudioMuted(); setMuted(AUDIO.muted); }}
          label={muted ? 'Unmute' : 'Mute'}
          icon={muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        />
        {user ? (
          <div className="flex items-center gap-2 pl-1">
            <div className="flex items-center gap-2 px-3 py-2 rounded-full glass border border-white/10">
              <div className="w-6 h-6 rounded-full bg-amber-500/30 flex items-center justify-center text-amber-200 text-xs font-medium">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <span className="text-white/80 text-xs hidden sm:inline">{user.name.split(' ')[0]}</span>
            </div>
            <button onClick={logOut} aria-label="Sign out"
              className="w-10 h-10 rounded-full glass border border-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <motion.button
            onClick={onOpenAuth}
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500 text-black text-sm font-medium hover:bg-amber-400 transition-colors shadow-[0_0_20px_rgba(255,170,60,0.4)]"
          >
            <Compass className="w-4 h-4" /> Sign In
          </motion.button>
        )}
      </div>

      {/* Left chapter rail */}
      <div className="fixed left-6 top-1/2 -translate-y-1/2 z-30 hidden md:flex flex-col gap-3">
        {SCENES.map((s, i) => {
          const active = i === curIdx;
          return (
            <button key={s.id} onClick={() => {
              const max = document.documentElement.scrollHeight - window.innerHeight;
              window.scrollTo({ top: Math.max(0, s.start * max), behavior: 'smooth' });
            }} className="group flex items-center gap-2" aria-label={s.title}>
              <div className={`h-px transition-all duration-300 ${active ? 'w-10 bg-amber-300' : 'w-5 bg-white/25 group-hover:bg-white/50'}`} />
              <span className={`text-[10px] font-mono uppercase tracking-wider transition-opacity opacity-0 group-hover:opacity-100 ${active ? 'text-amber-200' : 'text-white group-hover:opacity-60'}`}>
                {s.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Progress percent */}
      <div ref={pctRef} className="fixed bottom-6 left-6 z-30 text-white/60 font-mono text-xs">
        00%
      </div>

      {/* Begin Journey CTA — only at the very start */}
      <AnimatePresence>
        {ui.atStart && (
          <motion.div
            className="fixed bottom-10 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-3"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            transition={{ delay: 0.6 }}
          >
            <Magnetic strength={0.5}>
              <motion.button
                onClick={() => window.scrollTo({ top: window.innerHeight, behavior: 'smooth' })}
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2 px-7 py-3.5 rounded-full bg-amber-500 text-black font-medium tracking-wide hover:bg-amber-400 transition-colors shadow-[0_0_40px_rgba(255,170,60,0.5)]"
              >
                Begin the Journey <ChevronDown className="w-4 h-4" />
              </motion.button>
            </Magnetic>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Field conditions — crossfades per chapter */}
      <div className="fixed bottom-14 right-6 z-30 hidden md:block text-right">
        <AnimatePresence mode="wait">
          <motion.div
            key={cur.id}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.5 }}
            className="font-mono text-[10px] leading-relaxed text-white/50 uppercase tracking-wider"
          >
            <div className="text-amber-200/80">{FACTS[cur.id]?.place}</div>
            <div>{FACTS[cur.id]?.temp} · wind {FACTS[cur.id]?.wind}</div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Late-journey call to action — the site sells the real trip */}
      <AnimatePresence>
        {ui.late && (
          <motion.button
            onClick={onOpenBooking}
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }}
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
            className="fixed bottom-16 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-6 py-3 rounded-full bg-amber-500 text-black font-medium shadow-[0_0_30px_rgba(255,170,60,0.45)] hover:bg-amber-400 transition-colors"
          >
            <Ticket className="w-4 h-4" /> Book this journey for real
          </motion.button>
        )}
      </AnimatePresence>

      <div ref={hintRef} className="fixed bottom-6 right-6 z-30 text-white/40 font-mono text-xs">
        scroll ↓
      </div>
    </>
  );
}

function HudButton({ onClick, label, icon, badge }: {
  onClick: () => void; label: string; icon: ReactNode; badge?: string;
}) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
      aria-label={label}
      title={label}
      className="relative w-10 h-10 rounded-full glass border border-white/10 flex items-center justify-center text-white/70 hover:text-amber-200 hover:border-amber-400/40 transition-colors"
    >
      {icon}
      {badge && (
        <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-amber-500 text-black text-[9px] font-bold flex items-center justify-center">
          {badge}
        </span>
      )}
    </motion.button>
  );
}

import type { ReactNode } from 'react';
