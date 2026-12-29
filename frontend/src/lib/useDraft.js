import { useRef, useState } from "react";

/** Form state with undo and redo. Typing in one field counts as one step. */
export function useDraft() {
  const [draft, setDraft] = useState(null);
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const lastEdit = useRef({ field: null, at: 0 });

  const edit = (changes) => {
    const field = Object.keys(changes).join();
    const now = Date.now();
    const sameStep = lastEdit.current.field === field && now - lastEdit.current.at < 800;
    lastEdit.current = { field, at: now };
    if (!sameStep) setPast((steps) => [...steps, draft]);
    setFuture([]);
    setDraft({ ...draft, ...changes });
  };

  const move = (from, setFrom, setTo) => {
    if (!from.length) return;
    lastEdit.current = { field: null, at: 0 };
    setFrom(from.slice(0, -1));
    setTo((steps) => [...steps, draft]);
    setDraft(from[from.length - 1]);
  };

  return {
    draft,
    setDraft,
    edit,
    undo: () => move(past, setPast, setFuture),
    redo: () => move(future, setFuture, setPast),
    canUndo: past.length > 0,
    canRedo: future.length > 0,
  };
}
