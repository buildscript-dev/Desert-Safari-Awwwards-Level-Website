// Tiny inline SVG icon set — avoids an extra dependency.
// Each icon takes a className and renders a 24x24 stroke icon.
import type { CSSProperties } from 'react';

type P = { className?: string; style?: CSSProperties };
const base = (className?: string) => ({
  className,
  width: 24, height: 24, viewBox: '0 0 24 24',
  fill: 'none', stroke: 'currentColor', strokeWidth: 2,
  strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
});

export const X = ({ className, style }: P) => (
  <svg {...base(className)} style={style}><path d="M18 6 6 18M6 6l12 12" /></svg>
);
export const Mail = ({ className, style }: P) => (
  <svg {...base(className)} style={style}><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></svg>
);
export const Lock = ({ className, style }: P) => (
  <svg {...base(className)} style={style}><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
);
export const User = ({ className, style }: P) => (
  <svg {...base(className)} style={style}><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
);
export const Compass = ({ className, style }: P) => (
  <svg {...base(className)} style={style}><circle cx="12" cy="12" r="10" /><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z" /></svg>
);
export const Star = ({ className, style }: P) => (
  <svg {...base(className)} style={style}><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
);
export const ArrowRight = ({ className, style }: P) => (
  <svg {...base(className)} style={style}><path d="M5 12h14M12 5l7 7-7 7" /></svg>
);
export const BookOpen = ({ className, style }: P) => (
  <svg {...base(className)} style={style}><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></svg>
);
export const Send = ({ className, style }: P) => (
  <svg {...base(className)} style={style}><path d="m22 2-7 20-4-9-9-4z" /><path d="M22 2 11 13" /></svg>
);
export const Trash2 = ({ className, style }: P) => (
  <svg {...base(className)} style={style}><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="M10 11v6M14 11v6" /></svg>
);
export const Volume2 = ({ className, style }: P) => (
  <svg {...base(className)} style={style}><path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" /></svg>
);
export const VolumeX = ({ className, style }: P) => (
  <svg {...base(className)} style={style}><path d="M11 5 6 9H2v6h4l5 4z" /><path d="m23 9-6 6M17 9l6 6" /></svg>
);
export const LogOut = ({ className, style }: P) => (
  <svg {...base(className)} style={style}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></svg>
);
export const ChevronDown = ({ className, style }: P) => (
  <svg {...base(className)} style={style}><path d="m6 9 6 6 6-6" /></svg>
);
export const Ticket = ({ className, style }: P) => (
  <svg {...base(className)} style={style}><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z" /><path d="M13 5v2M13 17v2M13 11v2" /></svg>
);
