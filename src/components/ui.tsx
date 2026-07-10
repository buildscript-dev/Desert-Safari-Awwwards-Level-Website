// Small reusable animated UI primitives (buttons, ripples, magnetic hover).
'use client';
import { useRef, useState, useCallback, ReactNode, MouseEvent } from 'react';
import { motion } from 'framer-motion';

interface Ripple { id: number; x: number; y: number; }

export function RippleButton({
  children, onClick, className = '', variant = 'solid', type = 'button', disabled, ariaLabel,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  variant?: 'solid' | 'ghost' | 'amber';
  type?: 'button' | 'submit';
  disabled?: boolean;
  ariaLabel?: string;
}) {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const idRef = useRef(0);

  const handleClick = useCallback((e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const id = idRef.current++;
    setRipples(r => [...r, { id, x: e.clientX - rect.left, y: e.clientY - rect.top }]);
    setTimeout(() => setRipples(r => r.filter(rp => rp.id !== id)), 650);
    onClick?.();
  }, [onClick]);

  const variants: Record<string, string> = {
    solid: 'bg-white/90 text-black hover:bg-white',
    amber: 'bg-amber-500 text-black hover:bg-amber-400 shadow-[0_0_24px_rgba(255,170,60,0.5)]',
    ghost: 'border border-white/20 text-white/90 hover:bg-white/10',
  };

  return (
    <motion.button
      type={type}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={handleClick}
      whileHover={{ scale: disabled ? 1 : 1.04 }}
      whileTap={{ scale: disabled ? 1 : 0.96 }}
      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
      className={`relative overflow-hidden rounded-full px-5 py-2.5 text-sm font-medium tracking-wide transition-colors ${variants[variant]} ${disabled ? 'opacity-50 pointer-events-none' : ''} ${className}`}
    >
      <span className="relative z-10 flex items-center justify-center gap-2">{children}</span>
      {ripples.map(r => (
        <motion.span
          key={r.id}
          className="absolute rounded-full bg-current opacity-30 pointer-events-none"
          style={{ left: r.x, top: r.y, x: '-50%', y: '-50%' }}
          initial={{ width: 0, height: 0, opacity: 0.4 }}
          animate={{ width: 320, height: 320, opacity: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
        />
      ))}
    </motion.button>
  );
}

// Magnetic hover — element drifts toward the cursor.
export function Magnetic({
  children, strength = 0.4, className = '',
}: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <motion.div
      ref={ref}
      className={className}
      onMouseMove={(e) => {
        const el = ref.current; if (!el) return;
        const r = el.getBoundingClientRect();
        const x = (e.clientX - (r.left + r.width / 2)) * strength;
        const y = (e.clientY - (r.top + r.height / 2)) * strength;
        el.style.transform = `translate(${x}px, ${y}px)`;
      }}
      onMouseLeave={(e) => { if (e.currentTarget) e.currentTarget.style.transform = 'translate(0,0)'; }}
      transition={{ type: 'spring', stiffness: 200, damping: 15 }}
    >
      {children}
    </motion.div>
  );
}
