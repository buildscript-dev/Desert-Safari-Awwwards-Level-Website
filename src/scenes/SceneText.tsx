// HTML text overlay — fades per scene. Modern reveal: each heading character
// rises out of a clip mask with a blur that resolves, subtitle tracking
// expands, body fades up last behind a growing accent line.
'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SCENES, sampleScenes, smoothstep } from './timeline';
import { SCROLL } from './ScrollTimeline';

export function SceneText() {
  const opRef = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const idxRef = useRef(0);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const { local, idx: i } = sampleScenes(SCROLL.progress);
      if (idxRef.current !== i) {
        idxRef.current = i;
        setIdx(i);
      }
      if (opRef.current) {
        const fadeIn = smoothstep(0, 0.08, local);
        const fadeOut = 1 - smoothstep(0.84, 0.98, local);
        const op = Math.min(fadeIn, fadeOut);
        opRef.current.style.opacity = String(op);
        opRef.current.style.transform = `translateY(${(1 - fadeIn) * 24}px)`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const scene = SCENES[idx];
  const chars = Array.from(scene.text.heading);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex items-end pb-32 px-8 md:px-24">
      <div ref={opRef} className="max-w-3xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={scene.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -12, transition: { duration: 0.3 } }}
            transition={{ duration: 0.35 }}
          >
            {/* Chapter tag — tracking expands as it fades in */}
            <motion.div
              className="text-amber-200/80 text-xs uppercase mb-4 font-mono [text-shadow:0_1px_8px_rgba(20,10,0,0.6)]"
              initial={{ opacity: 0, letterSpacing: '0.15em' }}
              animate={{ opacity: 1, letterSpacing: '0.45em' }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
            >
              {scene.subtitle}
            </motion.div>

            {/* Heading — per-character masked rise + blur resolve */}
            <h1 className="text-6xl md:text-8xl font-display text-white drop-shadow-2xl flex flex-wrap leading-[1.05]">
              {chars.map((c, i) => (
                <span key={i} className="inline-block overflow-hidden pb-[0.08em] -mb-[0.08em]">
                  <motion.span
                    className="inline-block"
                    initial={{ y: '115%', opacity: 0, filter: 'blur(10px)' }}
                    animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
                    transition={{ delay: 0.04 + i * 0.024, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {c === ' ' ? ' ' : c}
                  </motion.span>
                </span>
              ))}
            </h1>

            {/* Accent line grows, then the sub + body settle in */}
            <motion.div
              className="h-px bg-gradient-to-r from-amber-300/90 to-transparent mt-5 mb-4"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              style={{ transformOrigin: 'left', width: '9rem' }}
              transition={{ delay: 0.3 + chars.length * 0.012, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            />
            <motion.p
              className="text-amber-100/85 text-lg md:text-xl font-display italic [text-shadow:0_1px_14px_rgba(20,10,0,0.55)]"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + chars.length * 0.012, duration: 0.6, ease: 'easeOut' }}
            >
              {scene.text.sub}
            </motion.p>
            <motion.p
              className="text-white/75 mt-4 text-base md:text-lg font-sans max-w-xl leading-relaxed [text-shadow:0_1px_14px_rgba(20,10,0,0.6)]"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55 + chars.length * 0.012, duration: 0.7, ease: 'easeOut' }}
            >
              {scene.text.body}
            </motion.p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
