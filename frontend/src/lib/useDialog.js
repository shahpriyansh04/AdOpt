import { useEffect, useRef } from "react";

const FOCUSABLE = "a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)";

/**
 * Keyboard behaviour for a dialog: moves focus in when it opens, keeps Tab inside,
 * closes on Escape, stops the page behind it from scrolling and gives focus back.
 * Returns the ref for the dialog element, which needs tabIndex={-1}.
 */
export function useDialog(isOpen, onClose) {
  const ref = useRef(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement;
    ref.current?.focus();
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") close.current?.();
      if (e.key !== "Tab" || !ref.current) return;
      const items = [...ref.current.querySelectorAll(FOCUSABLE)].filter((el) => el.checkVisibility({ visibilityProperty: true }));
      if (!items.length) return e.preventDefault();
      const active = document.activeElement;
      const outside = !ref.current.contains(active) || active === ref.current;
      if (e.shiftKey ? outside || active === items[0] : !ref.current.contains(active) || active === items.at(-1)) {
        e.preventDefault();
        items.at(e.shiftKey ? -1 : 0).focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      opener?.focus?.();
    };
  }, [isOpen]);

  return ref;
}
