// AuthModal — client-side login / signup with validation + animations.
'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Lock, User as UserIcon, Compass } from '@/components/icons';
import { RippleButton } from './ui';
import { signUp, logIn, validateEmail } from '@/lib/store';
import { useStoreTick } from '@/lib/useStore';

export function AuthModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useStoreTick();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (open) { setError(''); setSuccess(''); }
  }, [open, mode]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!validateEmail(email)) return setError('Please enter a valid email address.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (mode === 'signup') {
      if (name.trim().length < 2) return setError('Please enter your name.');
      const r = signUp(name.trim(), email.trim(), password);
      if (!r.ok) return setError(r.error!);
      setSuccess(`Welcome aboard, ${name.trim().split(' ')[0]}.`);
      setTimeout(onClose, 900);
    } else {
      const r = logIn(email.trim(), password);
      if (!r.ok) return setError(r.error!);
      setSuccess('Welcome back, traveller.');
      setTimeout(onClose, 900);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        >
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-md"
            onClick={onClose}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          />
          <motion.div
            initial={{ scale: 0.92, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, y: 24, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="relative w-full max-w-md glass border border-white/15 rounded-3xl p-7 shadow-2xl"
          >
            <button
              onClick={onClose}
              aria-label="Close"
              className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
                <Compass className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h2 className="font-display text-2xl text-white">
                  {mode === 'login' ? 'Welcome Back' : 'Begin Your Journey'}
                </h2>
                <p className="text-white/50 text-xs mt-0.5">
                  {mode === 'login' ? 'Sign in to save your progress' : 'Create an account to track chapters'}
                </p>
              </div>
            </div>

            <div className="flex gap-1 p-1 rounded-full bg-white/5 mb-6">
              {(['login', 'signup'] as const).map(m => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`relative flex-1 py-2 text-sm rounded-full transition-colors ${mode === m ? 'text-black' : 'text-white/60 hover:text-white'}`}
                >
                  {mode === m && (
                    <motion.span layoutId="authTab" className="absolute inset-0 rounded-full bg-amber-400" transition={{ type: 'spring', stiffness: 300, damping: 26 }} />
                  )}
                  <span className="relative z-10">{m === 'login' ? 'Sign In' : 'Sign Up'}</span>
                </button>
              ))}
            </div>

            <form onSubmit={submit} className="space-y-3">
              {mode === 'signup' && (
                <Field icon={<UserIcon className="w-4 h-4" />} label="Name">
                  <input
                    value={name} onChange={e => setName(e.target.value)}
                    placeholder="Your name"
                    className="auth-input"
                  />
                </Field>
              )}
              <Field icon={<Mail className="w-4 h-4" />} label="Email">
                <input
                  type="email" value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com" className="auth-input"
                />
              </Field>
              <Field icon={<Lock className="w-4 h-4" />} label="Password">
                <input
                  type="password" value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••" className="auth-input"
                />
              </Field>

              <AnimatePresence>
                {error && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    className="text-rose-400 text-sm"
                  >{error}</motion.p>
                )}
                {success && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    className="text-emerald-400 text-sm"
                  >{success}</motion.p>
                )}
              </AnimatePresence>

              <RippleButton type="submit" variant="amber" className="w-full !py-3 mt-2">
                {mode === 'login' ? 'Sign In' : 'Create Account'}
              </RippleButton>
            </form>

            <p className="text-white/35 text-xs mt-5 text-center leading-relaxed">
              Demo authentication — credentials are stored locally in your browser only.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Field({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-white/50 text-xs uppercase tracking-wider">{label}</span>
      <div className="mt-1.5 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 focus-within:border-amber-400/60 transition-colors">
        <span className="text-white/40">{icon}</span>
        {children}
      </div>
    </label>
  );
}

import type { ReactNode } from 'react';
