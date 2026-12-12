'use client';

import { useEffect, useState } from 'react';

let cached: Promise<boolean> | null = null;

/** Whether AI features are configured on the server (fetched once per page load). */
export function useAiEnabled(): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (!cached) {
      cached = fetch('/api/ai/status')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => Boolean(d?.data?.enabled))
        .catch(() => false);
    }
    let alive = true;
    cached.then((v) => alive && setEnabled(v));
    return () => {
      alive = false;
    };
  }, []);
  return enabled;
}
