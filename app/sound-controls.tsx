"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { DEFAULT_SOUND, sound, SOUND_KEY } from "./sound";

export default function SoundControls() {
  const menu = useRef<HTMLDetailsElement>(null);
  const prefs = useSyncExternalStore(sound.subscribe, sound.snapshot, () => DEFAULT_SOUND);
  useEffect(() => {
    sound.load();
    const dismiss = (e: PointerEvent) => {
      if (e.target instanceof Node && !menu.current?.contains(e.target) && menu.current) menu.current.open = false;
    };
    document.addEventListener("pointerdown", dismiss);
    const hide = () => { if (document.hidden) sound.background(); };
    const storage = (e: StorageEvent) => { if (e.key === SOUND_KEY || e.key === null) { sound.stop(); sound.load(); } };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", sound.background);
    window.addEventListener("storage", storage);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      sound.background();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", sound.background);
      window.removeEventListener("storage", storage);
    };
  }, []);
  const audible = prefs.enabled && prefs.volume > 0;
  return <details className="sound-controls" ref={menu} onKeyDown={e => {
    if (e.key === "Escape" && menu.current?.open) {
      e.stopPropagation();
      menu.current.open = false;
      menu.current.querySelector("summary")?.focus();
    }
  }}>
    <summary aria-label="Réglages des bruitages" title="Bruitages et volume">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M11 4 5 9H2v6h3l6 5Z" />
        {audible ? <><path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" /></> : <path d="m16 9 6 6m0-6-6 6" />}
      </svg><span>Son</span>
    </summary>
    <div className="sound-settings">
      <button type="button" aria-pressed={prefs.enabled} onClick={() => {
        sound.set({ enabled: !prefs.enabled });
        if (!prefs.enabled) sound.play("correct");
      }}>{prefs.enabled ? "Couper les bruitages" : "Activer les bruitages"}</button>
      <label>Volume · {Math.round(prefs.volume * 100)} %
        <input aria-label="Volume des bruitages" type="range" min="0" max="100" step="5"
          value={Math.round(prefs.volume * 100)} onChange={e => sound.set({ volume: Number(e.target.value) / 100 })} />
      </label>
      <button type="button" disabled={!audible} onClick={() => sound.play("build")}>Écouter un exemple</button>
      <p role="status">{prefs.unavailable ? "Son indisponible. Réessayez avec l’exemple ; le jeu reste jouable." : "Pas de musique. Production automatique silencieuse."}</p>
    </div>
  </details>;
}
