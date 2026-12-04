import { useState, useRef, useCallback, useLayoutEffect } from 'react';
import { editPaper, MAX_MARKS, type Edit, type Paper } from '../../shared/paper';
import type { TemplateId } from '../../shared/templates';
import { socket } from '../lib/room';
/** Optimistic vector commits over the existing owned screen connection. Never
 * put a raster or an in-progress pointer stream into a lesson snapshot. */
export function usePaper(id: TemplateId, ready: boolean) {
  const [page, setPage] = useState<Paper | null>(null),
    [note, setNote] = useState('');
  const current = useRef<Paper | null>(null),
    generation = useRef(0);
  const publish = useCallback((p: Paper | null) => {
    current.current = p;
    setPage(p);
  }, []);
  const load = useCallback(() => {
    const token = ++generation.current;
    publish(null);
    setNote('');
    if (!ready || !socket.connected) return;
    socket.timeout(5000).emit('paper:read', id, (err, p) => {
      if (token !== generation.current) return;
      if (err || !p) setNote('La page n’est pas encore disponible.');
      else publish(p);
    });
  }, [id, ready, publish]);
  useLayoutEffect(() => {
    load();
    return () => {
      generation.current++;
      current.current = null;
    };
  }, [load]);
  const edit = useCallback(
    (op: Edit) => {
      const p = current.current;
      if (!p || !socket.connected || !ready) return;
      const next = editPaper(p, id, op);
      if (next === p) {
        if (op.kind === 'stroke' && p.cursor >= MAX_MARKS)
          setNote('Cette page est pleine. Annule un trait ou commence une autre page.');
        return;
      }
      publish(next);
      setNote('');
      const token = generation.current;
      socket.timeout(5000).emit('paper:edit', { id, rev: p.rev, edit: op }, (err, rev) => {
        if (token === generation.current && (err || rev !== next.rev)) load();
      });
    },
    [id, ready, publish, load],
  );
  return { page, edit, note, load };
}
