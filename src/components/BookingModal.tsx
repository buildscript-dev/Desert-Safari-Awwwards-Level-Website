// BookingModal — book a real-feeling desert expedition. Pick a route, date
// and party size; get a boarding-pass style ticket with a booking code.
// Stored locally like everything else on this static site.
'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Ticket, ArrowRight } from '@/components/icons';
import { addBooking, currentUser, validateEmail, type Booking } from '@/lib/store';

const ROUTES = [
  { id: 'dawn', name: 'Dawn Crossing', days: '2 days · camel caravan', price: '$290' },
  { id: 'gate', name: 'The Gate Trek', days: '4 days · through the mountain', price: '$540' },
  { id: 'stars', name: 'Full Journey Under Stars', days: '7 days · dunes to bonfire', price: '$980' },
];

export function BookingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const user = currentUser();
  const [route, setRoute] = useState(ROUTES[1].id);
  const [date, setDate] = useState('');
  const [travelers, setTravelers] = useState(2);
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [error, setError] = useState('');
  const [ticket, setTicket] = useState<Booking | null>(null);

  const submit = () => {
    if (!name.trim()) return setError('Tell us your name.');
    if (!validateEmail(email)) return setError('That email does not look right.');
    if (!date) return setError('Pick a departure date.');
    const r = ROUTES.find(x => x.id === route)!;
    setError('');
    setTicket(addBooking({ route: r.name, date, travelers, name: name.trim(), email }));
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl glass border border-white/15 p-7 text-white shadow-2xl"
            initial={{ y: 30, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          >
            <button onClick={onClose} aria-label="Close" className="absolute top-4 right-4 text-white/50 hover:text-white">
              <X className="w-5 h-5" />
            </button>

            {ticket ? (
              /* ---------- Boarding pass ---------- */
              <div>
                <div className="flex items-center gap-2 text-amber-300 mb-4">
                  <Ticket className="w-5 h-5" />
                  <span className="font-mono text-xs tracking-[0.3em] uppercase">Expedition confirmed</span>
                </div>
                <div className="rounded-xl border border-amber-300/40 bg-gradient-to-br from-amber-500/15 to-transparent p-5">
                  <div className="font-display italic text-2xl mb-1">{ticket.route}</div>
                  <div className="text-white/60 text-sm mb-4">{ticket.date} · {ticket.travelers} traveler{ticket.travelers > 1 ? 's' : ''}</div>
                  <div className="border-t border-dashed border-white/20 pt-4 flex items-end justify-between">
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-widest text-white/40">Booking code</div>
                      <div className="font-mono text-xl text-amber-200">{ticket.id}</div>
                    </div>
                    <div className="text-right text-[10px] font-mono uppercase tracking-widest text-white/40">
                      Sirocco base camp<br />gate opens at dawn
                    </div>
                  </div>
                </div>
                <p className="text-white/50 text-xs mt-4">
                  A confirmation would land in {ticket.email}. Bring water, a scarf, and nothing you are not ready to lose to the sand.
                </p>
              </div>
            ) : (
              /* ---------- Booking form ---------- */
              <div>
                <div className="flex items-center gap-2 text-amber-300 mb-1">
                  <Ticket className="w-5 h-5" />
                  <span className="font-mono text-xs tracking-[0.3em] uppercase">Book the expedition</span>
                </div>
                <h2 className="font-display italic text-3xl mb-5">Walk it for real</h2>

                <div className="space-y-2 mb-4">
                  {ROUTES.map(r => (
                    <button
                      key={r.id}
                      onClick={() => setRoute(r.id)}
                      className={`w-full text-left px-4 py-3 rounded-xl border transition-colors ${route === r.id ? 'border-amber-300/70 bg-amber-500/15' : 'border-white/10 hover:border-white/25'}`}
                    >
                      <div className="flex justify-between items-baseline">
                        <span className="font-medium">{r.name}</span>
                        <span className="text-amber-200 font-mono text-sm">{r.price}</span>
                      </div>
                      <div className="text-white/50 text-xs mt-0.5">{r.days}</div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3 mb-3">
                  <label className="block">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-white/40">Departure</span>
                    <input type="date" value={date} onChange={e => setDate(e.target.value)}
                      className="auth-input mt-1 border-b border-white/15 pb-1 [color-scheme:dark]" />
                  </label>
                  <label className="block">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-white/40">Travelers</span>
                    <input type="number" min={1} max={8} value={travelers}
                      onChange={e => setTravelers(Math.max(1, Math.min(8, Number(e.target.value) || 1)))}
                      className="auth-input mt-1 border-b border-white/15 pb-1" />
                  </label>
                </div>
                <label className="block mb-3">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-white/40">Name</span>
                  <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name"
                    className="auth-input mt-1 border-b border-white/15 pb-1" />
                </label>
                <label className="block mb-4">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-white/40">Email</span>
                  <input value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"
                    className="auth-input mt-1 border-b border-white/15 pb-1" />
                </label>

                {error && <div className="text-red-300/90 text-xs mb-3">{error}</div>}

                <motion.button
                  onClick={submit}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-amber-500 text-black font-medium hover:bg-amber-400 transition-colors"
                >
                  Reserve my place <ArrowRight className="w-4 h-4" />
                </motion.button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
