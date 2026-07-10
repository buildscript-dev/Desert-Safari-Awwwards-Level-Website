// Global scroll store + ScrollTrigger wiring.
'use client';
import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);

export const SCROLL = {
  progress: 0,
  velocity: 0,
  mouse: { x: 0, y: 0 },
  loaded: false,
};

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
      SCROLL.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      SCROLL.mouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove);
    SCROLL.loaded = true;
    return () => {
      trigger.kill();
      window.removeEventListener('pointermove', onMove);
    };
  }, []);
}
