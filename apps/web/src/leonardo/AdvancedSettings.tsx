/** Les réglages complets de Star Companion restent disponibles (fournisseurs, voix, sauvegardes, budgets). */
import { useEffect } from "react";
import { SettingsPage } from "../pages/SettingsPage";
import { useAppStore } from "../store/useAppStore";
import { Icon } from "./icons";

export default function AdvancedSettings({ onBack }: { onBack: () => void }) {
  useEffect(() => { useAppStore.getState().setLanguage("en"); }, []);
  return (
    <div className="leo-advanced">
      <header>
        <button type="button" className="leo-icon" onClick={onBack} aria-label="Retour"><Icon name="close" /></button>
        <h1>Réglages avancés</h1>
      </header>
      <div className="leo-advanced-body"><SettingsPage onDirtyChange={() => undefined} /></div>
    </div>
  );
}
