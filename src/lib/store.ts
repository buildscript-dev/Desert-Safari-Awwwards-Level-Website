// Client-side persistence: auth, favourite chapters, journal, newsletter.
// All localStorage-based so the static site stays deployable anywhere.
'use client';

export interface User {
  name: string;
  email: string;
  createdAt: number;
}

export interface JournalEntry {
  id: string;
  sceneId: string;
  sceneTitle: string;
  note: string;
  createdAt: number;
}

const K = {
  user: 'sirocco.user',
  users: 'sirocco.users',
  favs: 'sirocco.favs',
  journal: 'sirocco.journal',
  newsletter: 'sirocco.newsletter',
  audio: 'sirocco.audio',
  bookings: 'sirocco.bookings',
};

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
}

/* ---------------- Auth ---------------- */
// NOTE: demo-grade only. Stores a lightly obfuscated password, NOT secure hash.
interface StoredUser { name: string; email: string; pass: string; createdAt: number }

export function currentUser(): User | null {
  return read<User | null>(K.user, null);
}

export function signUp(name: string, email: string, password: string): { ok: boolean; error?: string } {
  const users = read<StoredUser[]>(K.users, []);
  const exists = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (exists) return { ok: false, error: 'An account with that email already exists.' };
  const u: StoredUser = { name, email, pass: btoa(password), createdAt: Date.now() };
  users.push(u);
  write(K.users, users);
  write(K.user, { name: u.name, email: u.email, createdAt: u.createdAt });
  emit();
  return { ok: true };
}

export function logIn(email: string, password: string): { ok: boolean; error?: string } {
  const users = read<StoredUser[]>(K.users, []);
  const u = users.find(x => x.email.toLowerCase() === email.toLowerCase());
  if (!u) return { ok: false, error: 'No account found for that email.' };
  if (u.pass !== btoa(password)) return { ok: false, error: 'Incorrect password.' };
  write(K.user, { name: u.name, email: u.email, createdAt: u.createdAt });
  emit();
  return { ok: true };
}

export function logOut() {
  if (typeof window !== 'undefined') localStorage.removeItem(K.user);
  emit();
}

/* ---------------- Favourites ---------------- */
export function getFavs(): string[] {
  return read<string[]>(K.favs, []);
}
export function toggleFav(sceneId: string): string[] {
  const favs = getFavs();
  const next = favs.includes(sceneId) ? favs.filter(f => f !== sceneId) : [...favs, sceneId];
  write(K.favs, next);
  emit();
  return next;
}

/* ---------------- Journal ---------------- */
export function getJournal(): JournalEntry[] {
  return read<JournalEntry[]>(K.journal, []);
}
export function addJournal(sceneId: string, sceneTitle: string, note: string): JournalEntry[] {
  const entries = getJournal();
  const entry: JournalEntry = {
    id: Math.random().toString(36).slice(2),
    sceneId, sceneTitle, note, createdAt: Date.now(),
  };
  const next = [entry, ...entries].slice(0, 50);
  write(K.journal, next);
  emit();
  return next;
}
export function removeJournal(id: string): JournalEntry[] {
  const next = getJournal().filter(e => e.id !== id);
  write(K.journal, next);
  emit();
  return next;
}

/* ---------------- Newsletter ---------------- */
export function getNewsletter(): string[] {
  return read<string[]>(K.newsletter, []);
}
export function addNewsletter(email: string): { ok: boolean; error?: string } {
  const list = getNewsletter();
  if (list.includes(email)) return { ok: false, error: 'You are already subscribed.' };
  write(K.newsletter, [...list, email]);
  emit();
  return { ok: true };
}

/* ---------------- Expedition bookings ---------------- */
export interface Booking {
  id: string;
  route: string;
  date: string;
  travelers: number;
  name: string;
  email: string;
  createdAt: number;
}

export function getBookings(): Booking[] {
  return read<Booking[]>(K.bookings, []);
}

export function addBooking(b: Omit<Booking, 'id' | 'createdAt'>): Booking {
  const booking: Booking = {
    ...b,
    id: 'SRC-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
    createdAt: Date.now(),
  };
  write(K.bookings, [booking, ...getBookings()].slice(0, 20));
  emit();
  return booking;
}

/* ---------------- Audio ---------------- */
export function getAudioMuted(): boolean {
  return read<boolean>(K.audio, false);
}
export function setAudioMuted(muted: boolean) {
  write(K.audio, muted);
  emit();
}

/* ---------------- Change events ---------------- */
type Listener = () => void;
const listeners = new Set<Listener>();
export function subscribe(fn: Listener) { listeners.add(fn); return () => listeners.delete(fn); }
let version = 0;
export function getVersion() { return version; }
function emit() { version++; listeners.forEach(fn => fn()); }

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
