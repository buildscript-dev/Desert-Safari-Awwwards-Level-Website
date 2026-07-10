// Audio — a small WebAudio "desert theme": a warm two-voice pad, a slow
// melodic line plucked on the hijaz scale (the sound of the desert), an
// echoing delay, and a wind layer tied to scene wind speed. No asset files.
// Supports a global mute toggle from the UI.
'use client';
import { useEffect, useRef } from 'react';
import { sampleScenes } from './timeline';
import { SCROLL } from './ScrollTimeline';
import { getAudioMuted, setAudioMuted } from '@/lib/store';

export const AUDIO = { muted: false };
if (typeof window !== 'undefined') AUDIO.muted = getAudioMuted();

// Hijaz scale intervals (1 b2 3 4 5 b6 b7) — instantly reads "desert".
const HIJAZ = [0, 1, 4, 5, 7, 8, 10, 12];
// Root note per scene (Hz) — journey slowly descends toward night.
const ROOTS: Record<string, number> = {
  sunrise: 220.0,   // A3
  dunes: 196.0,     // G3
  road: 174.6,      // F3
  canyon: 220.0,    // A3 — lifts through the gate
  overlook: 246.9,  // B3 — the vast opens up
  golden: 196.0,    // G3
  night: 146.8,     // D3 — low and still
};

export function AudioController() {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const padARef = useRef<OscillatorNode | null>(null);
  const padBRef = useRef<OscillatorNode | null>(null);
  const padFilterRef = useRef<BiquadFilterNode | null>(null);
  const windGainRef = useRef<GainNode | null>(null);
  const windFilterRef = useRef<BiquadFilterNode | null>(null);
  const melodyBusRef = useRef<GainNode | null>(null);
  const fbRef = useRef<GainNode | null>(null);
  const started = useRef(false);
  const nextNoteAt = useRef(0);
  const stepRef = useRef(3);
  const nextCrackleAt = useRef(0);
  const nextChirpAt = useRef(0);
  const noiseBufRef = useRef<AudioBuffer | null>(null);

  const start = () => {
    if (started.current) return;
    started.current = true;
    const Ctx = (window.AudioContext || (window as any).webkitAudioContext);
    if (!Ctx) return;
    const ctx = new Ctx();
    ctxRef.current = ctx;

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    masterRef.current = master;

    // --- Warm pad: root + fifth, triangle voices through a soft lowpass ---
    const padA = ctx.createOscillator(); padA.type = 'triangle'; padA.frequency.value = 110;
    const padB = ctx.createOscillator(); padB.type = 'triangle'; padB.frequency.value = 165;
    const padLp = ctx.createBiquadFilter(); padLp.type = 'lowpass'; padLp.frequency.value = 700; padLp.Q.value = 0.6;
    const padG = ctx.createGain(); padG.gain.value = 0.085;
    padA.connect(padLp); padB.connect(padLp); padLp.connect(padG); padG.connect(master);
    // Slow breathing on the filter so the pad never sits still.
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05;
    const lfoG = ctx.createGain(); lfoG.gain.value = 160;
    lfo.connect(lfoG); lfoG.connect(padLp.frequency);
    padA.start(); padB.start(); lfo.start();
    padARef.current = padA; padBRef.current = padB; padFilterRef.current = padLp;

    // --- Melody bus with echo (feedback delay = canyon reverb feel) ---
    const melody = ctx.createGain(); melody.gain.value = 0.9;
    const delay = ctx.createDelay(2); delay.delayTime.value = 0.46;
    const fb = ctx.createGain(); fb.gain.value = 0.34;
    const delayLp = ctx.createBiquadFilter(); delayLp.type = 'lowpass'; delayLp.frequency.value = 1800;
    melody.connect(master);
    melody.connect(delay); delay.connect(delayLp); delayLp.connect(fb); fb.connect(delay);
    delayLp.connect(master);
    melodyBusRef.current = melody;
    fbRef.current = fb;

    // --- Wind: looped noise through a drifting bandpass ---
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const windBp = ctx.createBiquadFilter(); windBp.type = 'bandpass'; windBp.frequency.value = 600; windBp.Q.value = 0.8;
    const windG = ctx.createGain(); windG.gain.value = 0.05;
    noise.connect(windBp); windBp.connect(windG); windG.connect(master);
    noise.start();
    windGainRef.current = windG; windFilterRef.current = windBp;
    noiseBufRef.current = buf;

    nextNoteAt.current = ctx.currentTime + 1.2;
    master.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 3);
  };

  // One plucked note: sine+triangle blend, fast attack, long exponential tail.
  const pluck = (ctx: AudioContext, bus: GainNode, freq: number, vel: number) => {
    const t = ctx.currentTime;
    const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = freq;
    const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = freq * 2.001;
    const g = ctx.createGain();
    const g2 = ctx.createGain(); g2.gain.value = 0.25;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0004, t + 2.4);
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(bus);
    o1.start(t); o2.start(t);
    o1.stop(t + 2.6); o2.stop(t + 2.6);
  };

  useEffect(() => {
    const onFirst = () => { start(); window.removeEventListener('pointerdown', onFirst); window.removeEventListener('keydown', onFirst); };
    window.addEventListener('pointerdown', onFirst);
    window.addEventListener('keydown', onFirst);
    // Silence when the tab is hidden — a background tab droning wind is
    // how people find the mute-tab button, not the site again.
    const onVis = () => {
      const ctx = ctxRef.current;
      if (!ctx) return;
      if (document.hidden) ctx.suspend();
      else ctx.resume();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pointerdown', onFirst);
      window.removeEventListener('keydown', onFirst);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const ctx = ctxRef.current;
      const master = masterRef.current;
      if (ctx && master) {
        const { cur } = sampleScenes(SCROLL.progress);
        const root = ROOTS[cur.id] ?? 196;

        // Pad follows the scene root (root + fifth), gently.
        padARef.current?.frequency.setTargetAtTime(root / 2, ctx.currentTime, 1.2);
        padBRef.current?.frequency.setTargetAtTime((root / 2) * 1.5, ctx.currentTime, 1.2);

        // Stone walls echo: the melody's delay feedback deepens inside the
        // gate and dries out under the open sky and at the still night camp.
        const echo = cur.id === 'canyon' ? 0.52 : cur.id === 'night' ? 0.24 : 0.34;
        fbRef.current?.gain.setTargetAtTime(echo, ctx.currentTime, 1.5);

        // Wind follows scene wind, plus a rush from travel speed — moving
        // fast through air should sound like it.
        const wind = cur.windSpeed ?? 0.4;
        const rush = Math.min(1, Math.abs(SCROLL.velocity) * 0.25);
        windGainRef.current?.gain.setTargetAtTime(0.02 + wind * 0.09 + rush * 0.06, ctx.currentTime, rush > 0.05 ? 0.3 : 1.5);
        windFilterRef.current?.frequency.setTargetAtTime(400 + wind * 700 + rush * 500, ctx.currentTime, 1.5);

        // Melody: a lazy random walk on the hijaz scale. Night plays sparser.
        if (!AUDIO.muted && ctx.currentTime >= nextNoteAt.current && melodyBusRef.current) {
          const sparse = cur.id === 'night' ? 1.8 : 1;
          let step = stepRef.current + (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.75 ? 1 : 2);
          step = Math.max(0, Math.min(HIJAZ.length - 1, step));
          stepRef.current = step;
          const freq = root * Math.pow(2, HIJAZ[step] / 12);
          pluck(ctx, melodyBusRef.current, freq, 0.10 + Math.random() * 0.05);
          nextNoteAt.current = ctx.currentTime + (1.4 + Math.random() * 2.2) * sparse;
        }

        // Dawn chorus: sparse two-note bird chirps while the sun rises —
        // the chapter is literally scored "dawn_chorus" and had no birds.
        if (!AUDIO.muted && cur.id === 'sunrise' && ctx.currentTime >= nextChirpAt.current) {
          const t0 = ctx.currentTime;
          for (let n = 0; n < 2; n++) {
            const at = t0 + n * (0.13 + Math.random() * 0.06);
            const o = ctx.createOscillator();
            o.type = 'sine';
            const f0 = 2400 + Math.random() * 900;
            o.frequency.setValueAtTime(f0, at);
            o.frequency.exponentialRampToValueAtTime(f0 * 0.72, at + 0.11);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0, at);
            g.gain.linearRampToValueAtTime(0.022 + Math.random() * 0.012, at + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0004, at + 0.13);
            o.connect(g); g.connect(master);
            o.start(at); o.stop(at + 0.16);
          }
          nextChirpAt.current = t0 + 1.2 + Math.random() * 3.6;
        }

        // Fire crackle at the night camp: short bright noise pops in
        // irregular clusters, like resin snapping in the flames.
        if (!AUDIO.muted && cur.id === 'night' && ctx.currentTime >= nextCrackleAt.current && noiseBufRef.current) {
          const src = ctx.createBufferSource();
          src.buffer = noiseBufRef.current;
          src.playbackRate.value = 0.7 + Math.random() * 0.8;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1500 + Math.random() * 2500;
          bp.Q.value = 6;
          const g = ctx.createGain();
          const t0 = ctx.currentTime;
          g.gain.setValueAtTime(0, t0);
          g.gain.linearRampToValueAtTime(0.06 + Math.random() * 0.07, t0 + 0.005);
          g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.05 + Math.random() * 0.08);
          src.connect(bp); bp.connect(g); g.connect(master);
          src.start(t0, Math.random() * 1.5, 0.2);
          // Clusters: usually quick follow-ups, sometimes a pause.
          nextCrackleAt.current = t0 + (Math.random() < 0.6 ? 0.05 + Math.random() * 0.2 : 0.5 + Math.random() * 1.2);
        }

        master.gain.setTargetAtTime(AUDIO.muted ? 0 : 0.3, ctx.currentTime, 0.2);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return null;
}

export function toggleAudioMuted() {
  AUDIO.muted = !AUDIO.muted;
  setAudioMuted(AUDIO.muted);
}
