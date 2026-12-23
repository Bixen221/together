"use client";
import { useEffect } from "react";

/**
 * Enregistre le service worker (page hors ligne) et empêche la bannière d'installation automatique de Chrome :
 * le site ne propose pas de lui-même de s'installer (demande de Babacar). Le menu du navigateur le permet toujours.
 */
export function EnregistrementSW() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    }
    const bloquerBanniere = (e: Event) => e.preventDefault();
    window.addEventListener("beforeinstallprompt", bloquerBanniere);
    return () => window.removeEventListener("beforeinstallprompt", bloquerBanniere);
  }, []);
  return null;
}
