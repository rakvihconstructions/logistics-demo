'use client';

import { useEffect, useState } from 'react';

/**
 * Proof photos & signatures live in IndexedDB (shared by all tabs of this
 * browser, far larger quota than localStorage). Shipments only keep the ids.
 */

const DB_NAME = 'swiftlogix_media';
const STORE = 'photos';
const CHANGE_EVENT = 'swiftlogix-media-change';

export interface StoredMedia {
  id: string;
  dataUrl: string;
  capturedAt: string;
  kind: string;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const r = fn(t.objectStore(STORE));
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      })
  );
}

let channel: BroadcastChannel | null = null;
function notify(id: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: id }));
  try {
    channel = channel || new BroadcastChannel(DB_NAME);
    channel.postMessage(id);
  } catch {
    // BroadcastChannel unsupported – same-tab updates still work
  }
}

export async function saveMedia(id: string, dataUrl: string, kind: string): Promise<void> {
  await tx('readwrite', (s) => s.put({ id, dataUrl, kind, capturedAt: new Date().toISOString() } as StoredMedia));
  notify(id);
}

export async function getMedia(id: string): Promise<StoredMedia | undefined> {
  try {
    return await tx<StoredMedia | undefined>('readonly', (s) => s.get(id));
  } catch {
    return undefined;
  }
}

export async function clearAllMedia(): Promise<void> {
  try {
    await tx('readwrite', (s) => s.clear());
    notify('*');
  } catch {
    // ignore
  }
}

/** React hook: loads a stored photo and refreshes when it changes in any tab. */
export function useMedia(id?: string | null) {
  const [media, setMedia] = useState<StoredMedia | undefined>();
  const [loading, setLoading] = useState(!!id);

  useEffect(() => {
    let alive = true;
    if (!id) {
      setMedia(undefined);
      setLoading(false);
      return;
    }
    const load = () =>
      getMedia(id).then((m) => {
        if (alive) {
          setMedia(m);
          setLoading(false);
        }
      });
    setLoading(true);
    load();
    const onLocal = (e: Event) => {
      const changed = (e as CustomEvent<string>).detail;
      if (changed === id || changed === '*') load();
    };
    window.addEventListener(CHANGE_EVENT, onLocal);
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel(DB_NAME);
      bc.onmessage = (e) => {
        if (e.data === id || e.data === '*') load();
      };
    } catch {
      // ignore
    }
    return () => {
      alive = false;
      window.removeEventListener(CHANGE_EVENT, onLocal);
      bc?.close();
    };
  }, [id]);

  return { media, loading };
}
