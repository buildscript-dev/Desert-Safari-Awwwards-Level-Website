'use client';
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
// Split three.js + the whole scene into an async chunk — the loading veil
// paints from the small initial bundle while the world streams in.
const World = dynamic(() => import('@/scenes/World').then(m => m.World), { ssr: false });
import { SceneText } from '@/scenes/SceneText';
import { HUD } from '@/scenes/HUD';
import { useScrollWiring } from '@/scenes/ScrollTimeline';
import { AuthModal } from '@/components/AuthModal';
import { BookingModal } from '@/components/BookingModal';
import { LoadingVeil } from '@/components/LoadingVeil';
import { ChapterNav, JournalPanel, NewsletterBar } from '@/components/SidePanels';

type Panel = 'none' | 'chapters' | 'journal' | 'newsletter';

// Black curtain for the autopilot's loop point: snaps opaque the instant the
// journey wraps (hiding the fast scrub-rewind), holds a beat, then dawn
// fades in — reads as a film cut, not a glitch.
function LoopFade() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const onLoop = () => {
      if (!el) return;
      el.style.transition = 'none';
      el.style.opacity = '1';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        el.style.transition = 'opacity 1.8s ease 0.5s';
        el.style.opacity = '0';
      }));
    };
    window.addEventListener('sirocco:loop', onLoop);
    return () => window.removeEventListener('sirocco:loop', onLoop);
  }, []);
  return (
    <div
      ref={ref}
      className="fixed inset-0 z-[150] bg-black pointer-events-none"
      style={{ opacity: 0 }}
      aria-hidden="true"
    />
  );
}

export default function Page() {
  useScrollWiring();
  const cursorRef = useRef<HTMLDivElement>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [panel, setPanel] = useState<Panel>('none');

  // Escape closes whatever chrome is open — modals and panels alike.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setPanel('none');
      setAuthOpen(false);
      setBookingOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (cursorRef.current) {
        cursorRef.current.style.opacity = '1'; // hidden until the mouse exists
        cursorRef.current.style.transform = `translate(${e.clientX - 10}px, ${e.clientY - 10}px)`;
      }
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const openPanel = (p: Panel) => setPanel(prev => (prev === p ? 'none' : p));

  return (
    <main className="relative">
      {/* First-visit loading curtain */}
      <LoadingVeil />
      {/* 3D world — fixed full-screen, every frame */}
      <div className="fixed inset-0 z-0">
        <World />
      </div>

      {/* Text overlay */}
      <SceneText />

      {/* UI chrome with interactive controls */}
      <HUD
        onOpenChapters={() => openPanel('chapters')}
        onOpenJournal={() => openPanel('journal')}
        onOpenNewsletter={() => openPanel('newsletter')}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenBooking={() => setBookingOpen(true)}
      />

      {/* Side panels */}
      <ChapterNav open={panel === 'chapters'} onClose={() => setPanel('none')} />
      <JournalPanel open={panel === 'journal'} onClose={() => setPanel('none')} />
      <NewsletterBar open={panel === 'newsletter'} onClose={() => setPanel('none')} />

      {/* Auth modal */}
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />

      {/* Expedition booking */}
      <BookingModal open={bookingOpen} onClose={() => setBookingOpen(false)} />

      {/* Scroll driver: tall sentinel so ScrollTrigger can measure full journey */}
      <div id="scroll-container" aria-hidden="true" />

      {/* Autopilot loop curtain — cut to black at night's end, dawn fades in */}
      <LoopFade />

      {/* Custom cursor */}
      <div
        ref={cursorRef}
        className="fixed top-0 left-0 w-5 h-5 rounded-full border border-amber-200/80 z-[110] pointer-events-none mix-blend-difference"
        style={{ transition: 'transform 0.15s cubic-bezier(.2,.8,.2,1)', opacity: 0 }}
      />

      {/* Bottom-of-page reveal space */}
      <div className="relative z-10 pointer-events-none" style={{ height: '50vh' }} />
    </main>
  );
}
