"use client";

import { useEffect, useRef, useState } from "react";

type InstallPrompt = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function workerVersion(worker: ServiceWorker) {
  return new Promise<string | null>(resolve => {
    const channel = new MessageChannel();
    const timeout = window.setTimeout(() => { channel.port1.close(); resolve(null); }, 2000);
    channel.port1.onmessage = event => {
      clearTimeout(timeout);
      channel.port1.close();
      resolve(event.data);
    };
    worker.postMessage("GET_VERSION", [channel.port2]);
  });
}

export default function AppActions({ save }: { save: () => boolean }) {
  const prompt = useRef<InstallPrompt | null>(null);
  const registration = useRef<ServiceWorkerRegistration | null>(null);
  const applying = useRef(false);
  const [installed, setInstalled] = useState(false);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const help = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const display = window.matchMedia("(display-mode: standalone)");
    const detect = () => setInstalled(display.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    const capture = (e: Event) => { e.preventDefault(); prompt.current = e as InstallPrompt; };
    const installedApp = () => { prompt.current = null; setInstalled(true); help.current?.close(); };
    detect();
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", installedApp);
    display.addEventListener("change", detect);
    return () => {
      display.removeEventListener("change", detect);
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", installedApp);
    };
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !location.pathname.startsWith("/eigenforge/")) return;
    const sw = navigator.serviceWorker;
    const version = document.querySelector<HTMLMetaElement>('meta[name="app-version"]')?.content;
    let disposed = false;
    let generation = 0;
    let timer: number;
    let candidate: ServiceWorker | null = null;
    const inspect = async () => {
      const current = ++generation;
      const worker = registration.current?.waiting ?? sw.controller;
      const other = worker && await workerVersion(worker).catch(() => null);
      if (!disposed && current === generation && other && version) {
        setReady(other !== version);
        if (other !== version) setMessage("");
      }
    };
    const found = () => {
      candidate?.removeEventListener("statechange", inspect);
      candidate = registration.current?.installing ?? null;
      candidate?.addEventListener("statechange", inspect);
    };
    const check = () => {
      if (!document.hidden) void registration.current?.update().catch(() => {});
    };
    const changed = () => {
      if (applying.current) location.reload();
      else void inspect();
    };
    sw.addEventListener("controllerchange", changed);
    const connect = async () => {
      const current = await sw.getRegistration("/eigenforge/");
      if (current?.scope === location.origin + "/eigenforge/" && current.active) {
        void current.update().catch(() => {});
        return current;
      }
      return sw.register("/eigenforge/sw.js", { scope: "/eigenforge/", updateViaCache: "none" });
    };
    void connect().then(reg => {
      if (disposed) return;
      registration.current = reg;
      reg.addEventListener("updatefound", found);
      found();
      void inspect();
      timer = window.setInterval(check, 15 * 60 * 1000);
      window.addEventListener("online", check);
      document.addEventListener("visibilitychange", check);
    }).catch(() => setMessage("Vérification indisponible."));
    return () => {
      disposed = true;
      clearInterval(timer);
      registration.current?.removeEventListener("updatefound", found);
      candidate?.removeEventListener("statechange", inspect);
      sw.removeEventListener("controllerchange", changed);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  async function update() {
    const reg = registration.current;
    if (!reg) return setMessage("Mises à jour disponibles sur la version publiée du jeu.");
    if (!ready) {
      try {
        await reg.update();
        if (!reg.waiting) setMessage(reg.installing ? "Téléchargement en cours…" : "Jeu à jour.");
      } catch { setMessage("Vérification impossible. Vérifiez votre connexion."); }
      return;
    }
    if (applying.current) return;
    if (!save()) return setMessage("Mise à jour suspendue : vérifiez la sauvegarde de votre partie.");
    if (!reg.waiting) return location.reload();
    applying.current = true;
    setMessage("Mise à jour en cours…");
    reg.waiting.postMessage("APPLY_UPDATE");
    window.setTimeout(() => {
      applying.current = false;
      setMessage("Mise à jour non confirmée. Réessayez.");
    }, 10000);
  }

  async function install() {
    const event = prompt.current;
    if (!event) return help.current?.showModal();
    prompt.current = null;
    try {
      await event.prompt();
      if ((await event.userChoice).outcome === "accepted") setInstalled(true);
    } catch { help.current?.showModal(); }
  }

  return <div className="app-actions">
    <button type="button" className={ready ? "update-ready" : ""} onClick={update}
      title={ready ? "Mettre à jour" : "Vérifier les mises à jour"}
      aria-label={ready ? "Mettre à jour le jeu" : "Vérifier les mises à jour"}>
      <span aria-hidden="true">↻</span><b>{ready ? "Mettre à jour" : "Mise à jour"}</b>
    </button>
    {!installed && <button type="button" aria-label="Installer le jeu" title="Installer le jeu" onClick={install}>
      <span aria-hidden="true">⇩</span><b>Installer</b>
    </button>}
    <span role="status" className="app-message">{message || (ready ? <span className="sr-only">Mise à jour disponible</span> : null)}</span>
    <dialog ref={help} aria-labelledby="install-title">
      <h2 id="install-title">Installer EIGENFORGE</h2>
      <p><strong>iPhone ou iPad :</strong> dans Safari, ouvrez Partager, puis « Sur l’écran d’accueil » et confirmez avec « Ajouter ».</p>
      <p><strong>Safari sur Mac :</strong> choisissez Fichier → Ajouter au Dock.</p>
      <p><strong>Chrome ou Edge :</strong> ouvrez le menu du navigateur et choisissez l’option d’installation si elle est proposée.</p>
      <p>Pour transférer une partie si elle n’apparaît pas dans l’application, utilisez l’export puis l’import de sauvegarde.</p>
      <button type="button" onClick={() => help.current?.close()}>Fermer</button>
    </dialog>
  </div>;
}
