// LoadingVeil — first-visit curtain. Brand mark + progress line while the
// scanned mountain, textures and world stream in; lifts with a slow fade
// once everything is on the GPU.
'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useProgress } from '@react-three/drei';

export function LoadingVeil() {
  const { progress, active } = useProgress();
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!active && progress >= 100 && !done) {
      const t = setTimeout(() => setDone(true), 600); // let the last frame settle
      return () => clearTimeout(t);
    }
  }, [active, progress, done]);

  // Safety: never trap the user behind the veil.
  useEffect(() => {
    const t = setTimeout(() => setDone(true), 12000);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#14100b]"
          exit={{ opacity: 0, transition: { duration: 1.1, ease: 'easeInOut' } }}
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="flex flex-col items-center"
          >
            <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_14px_rgba(255,200,120,0.9)] mb-5 animate-pulse" />
            <div className="font-display italic text-4xl text-white mb-1">Sirocco</div>
            <div className="font-mono text-[10px] tracking-[0.5em] uppercase text-white/40 mb-8">Desert Journey</div>
            <div className="w-48 h-px bg-white/15 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-amber-300 transition-transform duration-300"
                style={{ transform: `scaleX(${Math.max(0.04, progress / 100)})`, transformOrigin: 'left' }}
              />
            </div>
            <div className="font-mono text-[10px] text-white/35 mt-3">{Math.round(progress)}%</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
