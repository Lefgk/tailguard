import { useEffect, useState } from 'react';

export interface Route {
  page: 'preflight' | 'token' | 'wallet' | 'scout';
  arg: string | null;
  params: URLSearchParams;
}

function parse(): Route {
  const h = window.location.hash.replace(/^#\/?/, '');
  const [path, qs = ''] = h.split('?');
  const [page, arg] = path.split('/');
  const p = (['preflight', 'token', 'wallet', 'scout'] as const).find((x) => x === page) ?? 'preflight';
  return { page: p, arg: arg ? safeDecode(arg) : null, params: new URLSearchParams(qs) };
}

/** A hand-edited hash like `#/token/%E0` must not crash the whole console. */
function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

export function useRoute(): Route {
  const [r, setR] = useState(parse);
  useEffect(() => {
    const on = () => setR(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return r;
}

export const go = (hash: string) => {
  window.location.hash = hash;
};
