import { createContext, lazy, Suspense, useContext } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { usePresentation } from './usePresentation';
import { DialogPresentationControl } from '../ui/Primitives';
const Classroom = lazy(() => import('./Classroom'));
const Presentation = createContext<ReturnType<typeof usePresentation> | null>(null);
export function useClassPresentation() {
  const p = useContext(Presentation);
  if (!p) throw Error('Classroom shell required');
  return p;
}
export function FullscreenButton() {
  const p = useClassPresentation();
  return (
    <button
      type="button"
      className="icon-btn fullscreen-btn"
      aria-pressed={p.mode === 'native'}
      aria-label={p.label}
      title={`${p.label} · Sur l’ordinateur de classe`}
      onClick={(e) => void p.toggle(e.nativeEvent.isTrusted)}
    >
      {p.mode === 'window' ? <Maximize /> : <Minimize />}
    </button>
  );
}
export default function ClassroomShell() {
  const p = usePresentation();
  return (
    <Presentation.Provider value={p}>
      <DialogPresentationControl.Provider value={<FullscreenButton />}>
        <div className="classroom-shell">
          <Suspense
            fallback={
              <div className="shell-loading">
                <span role="status">Ouverture du monde de Ludo…</span>
                <FullscreenButton />
                {p.message && <p>{p.message}</p>}
              </div>
            }
          >
            <Classroom />
          </Suspense>
        </div>
      </DialogPresentationControl.Provider>
    </Presentation.Provider>
  );
}
