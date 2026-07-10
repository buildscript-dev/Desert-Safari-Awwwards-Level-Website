// React bindings for the localStorage store.
'use client';
import { useSyncExternalStore } from 'react';
import { subscribe, getVersion } from './store';

// Re-render the calling component whenever the store changes.
export function useStoreTick(): number {
  return useSyncExternalStore(
    (cb) => subscribe(cb),
    () => getVersion(),
    () => 0,
  );
}
