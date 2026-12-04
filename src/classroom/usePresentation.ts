import { useCallback, useEffect, useRef, useState } from 'react';

// Native state belongs to the browser. Viewport mode is explicitly not OS fullscreen.
type WebKitDocument = Document & {
  webkitFullscreenElement?: Element;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => void;
};
const doc = document as WebKitDocument;
const root = () => doc.getElementById('root');
const current = () => !!root() && (doc.fullscreenElement || doc.webkitFullscreenElement) === root();
const leaveNative = () =>
  doc.fullscreenElement && typeof doc.exitFullscreen === 'function'
    ? doc.exitFullscreen()
    : doc.webkitExitFullscreen?.();
export function usePresentation() {
  const [native, setNative] = useState(current);
  const [viewport, setViewport] = useState(false);
  const [message, setMessage] = useState('');
  const pending = useRef(false);
  const requested = useRef(false); // prefixed implementations may return void before reporting failure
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
      requested.current = false;
      setNative(current());
      setViewport(false);
      setMessage('');
      pending.current = false;
    };
    const denied = () => {
      if (!requested.current) return;
      requested.current = false;
      pending.current = false;
      fallback('Le navigateur a refusé le plein écran.');
    };
    const key = (e: KeyboardEvent) => {
      if (
        e.key !== 'Escape' ||
        e.defaultPrevented ||
        document.querySelector('dialog[open], [role="alertdialog"]')
      )
        return;
      if (current()) {
        void Promise.resolve(leaveNative()).catch(() =>
          setMessage('Utilisez Échap sur l’ordinateur pour quitter le plein écran.'),
        );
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
        await leaveNative();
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
    const el = root() as (HTMLElement & { webkitRequestFullscreen?: () => void }) | null;
    if (!trusted || (navigator.userActivation && !navigator.userActivation.isActive))
      return fallback('Le plein écran demande un clic sur l’ordinateur de classe.');
    if (
      !el ||
      (typeof el.requestFullscreen === 'function'
        ? doc.fullscreenEnabled
        : doc.webkitFullscreenEnabled) === false ||
      (!el.requestFullscreen && !el.webkitRequestFullscreen)
    )
      return fallback('Le plein écran natif est indisponible dans cette fenêtre.');
    pending.current = true;
    requested.current = true;
    try {
      // No await, socket, timer, or effect before the local gesture is consumed.
      if (el.requestFullscreen) await el.requestFullscreen();
      else el.webkitRequestFullscreen!();
      setNative(current());
    } catch {
      requested.current = false;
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
