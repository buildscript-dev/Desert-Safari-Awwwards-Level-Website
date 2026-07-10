// Side panels: Chapter navigation (jump + favourite + note), Journal, Newsletter.
'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Star, ArrowRight, BookOpen, Send, Trash2, Mail } from '@/components/icons';
import { SCENES, jumpToScene, type SceneId } from '@/scenes/timeline';
import { getFavs, toggleFav, getJournal, addJournal, removeJournal, addNewsletter, validateEmail } from '@/lib/store';
import { useStoreTick } from '@/lib/useStore';
import { RippleButton } from './ui';
import { SCROLL } from '@/scenes/ScrollTimeline';

function PanelShell({ title, icon, open, onClose, children }: {
  title: string; icon: ReactNode; open: boolean; onClose: () => void; children: ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed top-0 right-0 bottom-0 z-[90] w-full max-w-sm p-6 overflow-y-auto"
          initial={{ x: 420, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 420, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
        >
          <div className="glass border border-white/15 rounded-3xl h-full p-6 flex flex-col">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <span className="text-amber-300">{icon}</span>
                <h2 className="font-display text-2xl text-white">{title}</h2>
              </div>
              <button onClick={onClose} aria-label="Close panel"
                className="w-9 h-9 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ChapterNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  useStoreTick();
  const favs = getFavs();
  const [noteFor, setNoteFor] = useState<SceneId | null>(null);
  const [note, setNote] = useState('');

  const saveNote = (s: typeof SCENES[number]) => {
    if (!note.trim()) return;
    addJournal(s.id, s.title, note.trim());
    setNote(''); setNoteFor(null);
  };

  const currentIdx = (() => {
    const p = SCROLL.progress;
    const i = SCENES.findIndex(s => p >= s.start && p < s.end);
    return i < 0 ? SCENES.length - 1 : i;
  })();

  return (
    <PanelShell title="Chapters" icon={<BookOpen className="w-5 h-5" />} open={open} onClose={onClose}>
      <div className="space-y-2 overflow-y-auto pr-1 -mr-1 flex-1">
        {SCENES.map((s, i) => {
          const isFav = favs.includes(s.id);
          const isCurrent = i === currentIdx;
          return (
            <div key={s.id} className="rounded-2xl bg-white/5 border border-white/10 hover:border-amber-400/40 transition-colors">
              <div className="flex items-center gap-3 p-3.5">
                <span className={`font-mono text-xs w-6 text-center ${isCurrent ? 'text-amber-300' : 'text-white/35'}`}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <button
                  onClick={() => { jumpToScene(s.id); onClose(); }}
                  className="flex-1 text-left"
                >
                  <div className="text-white text-sm font-medium">{s.title}</div>
                  <div className="text-white/40 text-xs">{s.subtitle}</div>
                </button>
                <button
                  onClick={() => toggleFav(s.id)}
                  aria-label="Favourite"
                  className="p-1.5 rounded-full hover:bg-white/10 transition-colors"
                >
                  <Star className={`w-4 h-4 ${isFav ? 'fill-amber-400 text-amber-400' : 'text-white/40'}`} />
                </button>
                <button
                  onClick={() => setNoteFor(noteFor === s.id ? null : s.id)}
                  aria-label="Add note"
                  className="p-1.5 rounded-full hover:bg-white/10 transition-colors text-white/40 hover:text-white"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <AnimatePresence>
                {noteFor === s.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    className="px-3.5 pb-3.5 overflow-hidden"
                  >
                    <textarea
                      value={note} onChange={e => setNote(e.target.value)}
                      placeholder={`A note about ${s.title}…`}
                      rows={2}
                      className="auth-input resize-none mb-2"
                    />
                    <RippleButton variant="amber" className="!py-1.5 !text-xs" onClick={() => saveNote(s)}>
                      <Send className="w-3 h-3" /> Save to Journal
                    </RippleButton>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </PanelShell>
  );
}

export function JournalPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  useStoreTick();
  const entries = getJournal();

  return (
    <PanelShell title="Journal" icon={<BookOpen className="w-5 h-5" />} open={open} onClose={onClose}>
      {entries.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center text-white/40">
          <BookOpen className="w-10 h-10 mb-4 opacity-40" />
          <p className="text-sm max-w-xs">Your journal is empty. Open Chapters and jot a note about a moment in the journey.</p>
        </div>
      ) : (
        <div className="space-y-3 overflow-y-auto pr-1 -mr-1 flex-1">
          {entries.map(e => (
            <motion.div
              key={e.id} layout
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl bg-white/5 border border-white/10 p-4"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-amber-300 text-xs font-mono uppercase tracking-wider">{e.sceneTitle}</span>
                <button onClick={() => removeJournal(e.id)} aria-label="Delete entry"
                  className="text-white/30 hover:text-rose-400 transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-white/80 text-sm leading-relaxed">{e.note}</p>
              <p className="text-white/30 text-xs mt-2">{new Date(e.createdAt).toLocaleString()}</p>
            </motion.div>
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function NewsletterBar({ open, onClose }: { open: boolean; onClose: () => void }) {
  useStoreTick();
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateEmail(email)) return setMsg({ ok: false, text: 'Please enter a valid email.' });
    const r = addNewsletter(email.trim());
    if (!r.ok) return setMsg({ ok: false, text: r.error! });
    setMsg({ ok: true, text: 'You are on the list. The desert will call.' });
    setEmail('');
  };

  return (
    <PanelShell title="Join the Caravan" icon={<Mail className="w-5 h-5" />} open={open} onClose={onClose}>
      <div className="flex-1 flex flex-col">
        <p className="text-white/65 text-sm leading-relaxed mb-6">
          Get a note when new chapters of the journey are released. No noise — only dispatches from the sand.
        </p>
        <form onSubmit={submit} className="space-y-3 mt-auto">
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 focus-within:border-amber-400/60 transition-colors">
            <Mail className="w-4 h-4 text-white/40" />
            <input
              type="email" value={email} onChange={e => { setEmail(e.target.value); setMsg(null); }}
              placeholder="you@example.com" className="auth-input"
            />
          </div>
          <AnimatePresence>
            {msg && (
              <motion.p
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className={`text-sm ${msg.ok ? 'text-emerald-400' : 'text-rose-400'}`}
              >{msg.text}</motion.p>
            )}
          </AnimatePresence>
          <RippleButton type="submit" variant="amber" className="w-full !py-3">
            <Send className="w-4 h-4" /> Subscribe
          </RippleButton>
        </form>
      </div>
    </PanelShell>
  );
}

import type { ReactNode } from 'react';
