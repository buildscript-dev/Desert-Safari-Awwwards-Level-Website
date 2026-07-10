'use client';
import { useEffect, useRef, useState } from 'react';
import { World } from '@/scenes/World';
import { SceneText } from '@/scenes/SceneText';
import { HUD } from '@/scenes/HUD';
import { useScrollWiring } from '@/scenes/ScrollTimeline';
import { AuthModal } from '@/components/AuthModal';
import { BookingModal } from '@/components/BookingModal';
import { LoadingVeil } from '@/components/LoadingVeil';
import { ChapterNav, JournalPanel, NewsletterBar } from '@/components/SidePanels';

type Panel = 'none' | 'chapters' | 'journal' | 'newsletter';

export default function Page() {
  useScrollWiring();
  const cursorRef = useRef<HTMLDivElement>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [panel, setPanel] = useState<Panel>('none');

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
