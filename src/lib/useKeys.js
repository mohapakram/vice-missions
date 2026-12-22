import { useEffect, useRef } from 'react';

const isTyping = (el) => el.matches?.('input:not([type=checkbox]), textarea, select');

/** Binds keys to handlers, e.g. { ArrowDown: next, c: complete }. Ignored while typing or in a dialog. */
export function useKeys(handlers, enabled = true) {
  const latest = useRef(handlers);
  latest.current = handlers;

  useEffect(() => {
    if (!enabled) return undefined;
    const onKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const handler = latest.current[key];
      if (!handler) return;
      event.preventDefault();
      handler();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}
