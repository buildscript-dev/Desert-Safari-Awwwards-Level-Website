// Global scroll store + ScrollTrigger wiring.
'use client';
import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger';
import { sampleScenes } from './timeline';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);

export const SCROLL = {
  progress: 0,
  velocity: 0,
  mouse: { x: 0, y: 0 },
  loaded: false,
  auto: false,
  reducedMotion: false,
};
if (typeof window !== 'undefined') {
  SCROLL.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Cinematic autopilot: after IDLE_AFTER seconds without input the journey
// plays itself — one full sunrise-to-night pass every LOOP_SECONDS (14 min),
// then loops back to dawn. Any scroll/touch/key hands control back instantly.
const LOOP_SECONDS = 840;
const IDLE_AFTER = 5;

export function useScrollWiring() {
  useEffect(() => {
    const trigger = ScrollTrigger.create({
      trigger: document.documentElement,
      start: 0,
      end: () => document.documentElement.scrollHeight - window.innerHeight,
      scrub: 0.6,
      onUpdate: self => {
        SCROLL.progress = self.progress;
        SCROLL.velocity = self.getVelocity() / 1000;
      },
    });
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return; // touch handled below, x-only
      SCROLL.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      SCROLL.mouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove);
    // Touch parallax: horizontal thumb position steers the look-around.
    // Vertical stays with the scroll gesture — fighting it reads as jitter.
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) SCROLL.mouse.x = (t.clientX / window.innerWidth) * 2 - 1;
    };
    window.addEventListener('touchmove', onTouch, { passive: true });

    // Autopilot loop. Deliberately NOT listening to 'scroll' — our own
    // scrollTo would count as input and cancel the ride.
    let lastInput = performance.now();
    let last = performance.now();
    const poke = () => { lastInput = performance.now(); SCROLL.auto = false; };
    const inputEvents = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    inputEvents.forEach(ev => window.addEventListener(ev, poke, { passive: true }));
    let raf = requestAnimationFrame(function step(now: number) {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (!SCROLL.reducedMotion && (now - lastInput) / 1000 > IDLE_AFTER) {
        SCROLL.auto = true;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        // Cinematic pacing: linger mid-chapter while the text is up, move
        // quicker through transitions. Averages ≈1× so the loop stays ~14min.
        const { local } = sampleScenes(SCROLL.progress);
        const pace = 1.25 - 0.5 * Math.sin(Math.PI * Math.max(0, Math.min(1, local)));
        const next = window.scrollY + (max / LOOP_SECONDS) * pace * dt;
        if (next >= max - 1) {
          // Film cut: black curtain hides the scrub rewinding to dawn.
          window.dispatchEvent(new CustomEvent('sirocco:loop'));
          window.scrollTo(0, 0);
        } else {
          window.scrollTo(0, next);
        }
      }
      raf = requestAnimationFrame(step);
    });

    SCROLL.loaded = true;
    return () => {
      trigger.kill();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('touchmove', onTouch);
      inputEvents.forEach(ev => window.removeEventListener(ev, poke));
      cancelAnimationFrame(raf);
    };
  }, []);
}
