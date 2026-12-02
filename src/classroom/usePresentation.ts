import { useCallback, useEffect, useRef, useState } from 'react';

// Native state belongs to the browser. Viewport mode is explicitly not OS fullscreen.
type WebKitDocument = Document & {
  webkitFullscreenElement?: Element;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => void;
};
const doc = document as WebKitDocument;
const current = () => !!(doc.fullscreenElement || doc.webkitFullscreenElement);
export function usePresentation() {
  const [native, setNative] = useState(current);
  const [viewport, setViewport] = useState(false);
  const [message, setMessage] = useState('');
  const pending = useRef(false);
  const fallback = useCallback((reason: string) => {
    if (current()) return;
    setNative(false);
    setViewport(true);
    setMessage(
      `${reason} Mode immersif dans la fenêtre. Pour masquer les onglets, ouvrez la classe directement ou utilisez F11 sur l’ordinateur.`,
    );
  }, []);
  useEffect(() => {
    const sync = () => {
      setNative(current());
      setViewport(false);
      setMessage('');
      pending.current = false;
    };
    const denied = () => {
      pending.current = false;
      fallback('Le navigateur a refusé le plein écran.');
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      if (current()) {
        if (doc.exitFullscreen) void doc.exitFullscreen().catch(() => {});
        else doc.webkitExitFullscreen?.();
      } else {
        setViewport(false);
        setMessage('');
      }
    };
    for (const name of ['fullscreenchange', 'webkitfullscreenchange'])
      doc.addEventListener(name, sync);
    for (const name of ['fullscreenerror', 'webkitfullscreenerror'])
      doc.addEventListener(name, denied);
    window.addEventListener('keydown', key);
    return () => {
      for (const name of ['fullscreenchange', 'webkitfullscreenchange'])
        doc.removeEventListener(name, sync);
      for (const name of ['fullscreenerror', 'webkitfullscreenerror'])
        doc.removeEventListener(name, denied);
      window.removeEventListener('keydown', key);
    };
  }, [fallback]);
  const toggle = async (trusted: boolean) => {
    if (pending.current) return;
    if (current()) {
      try {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else doc.webkitExitFullscreen?.();
      } catch {
        setMessage('Pour quitter le plein écran, appuyez sur Échap sur l’ordinateur.');
      }
      return;
    }
    if (viewport) {
      setViewport(false);
      setMessage('');
      return;
    }
    const el = doc.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
    if (!trusted || (navigator.userActivation && !navigator.userActivation.isActive))
      return fallback('Le plein écran demande un clic sur l’ordinateur de classe.');
    if (
      !(doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled) ||
      (!el.requestFullscreen && !el.webkitRequestFullscreen)
    )
      return fallback('Le plein écran natif est indisponible dans cette fenêtre.');
    pending.current = true;
    try {
      // No await, socket, timer, or effect before the local gesture is consumed.
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
      else el.webkitRequestFullscreen!();
      setNative(current());
    } catch {
      fallback('Le navigateur a refusé le plein écran.');
    } finally {
      pending.current = false;
    }
  };
  const mode = native ? 'native' : viewport ? 'viewport' : 'window';
  return {
    mode,
    label: native
      ? 'Quitter le plein écran'
      : viewport
        ? 'Quitter le mode immersif'
        : 'Plein écran',
    toggle,
    message,
    dismiss: () => setMessage(''),
  };
}
