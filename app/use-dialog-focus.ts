import { useEffect, useEffectEvent } from "react";

export function useDialogFocus(name: string | null, dismiss: () => void) {
  const close = useEffectEvent(dismiss);
  useEffect(() => {
    if (!name) return;
    const modal = document.querySelector<HTMLElement>(".modal-backdrop [role=dialog]");
    if (!modal) return;
    const opener = document.activeElement as HTMLElement | null;
    const background = Array.from(document.querySelectorAll<HTMLElement>(".app-shell > :not(.modal-backdrop):not([inert])"));
    background.forEach(el => { el.inert = true; });
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const title = document.getElementById(modal.getAttribute("aria-labelledby") ?? "") ?? modal;
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    const keydown = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab") return;
      const controls = Array.from(modal.querySelectorAll<HTMLElement>("button:enabled, input:enabled, a[href], [tabindex='0']"))
        .filter(el => el.getClientRects().length);
      const current = controls.indexOf(document.activeElement as HTMLElement);
      if (current === -1 || (e.shiftKey ? current === 0 : current === controls.length - 1)) {
        e.preventDefault();
        controls.at(e.shiftKey ? -1 : 0)?.focus();
      }
    };
    document.addEventListener("keydown", keydown);
    return () => {
      document.removeEventListener("keydown", keydown);
      background.forEach(el => { el.inert = false; });
      document.body.style.overflow = overflow;
      const target = opener?.getClientRects().length && !opener.matches(":disabled,body")
        ? opener : document.querySelector<HTMLElement>('[role=tab][aria-selected=true]');
      target?.focus({ preventScroll: true });
    };
  }, [name]);
}
