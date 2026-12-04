/** Réglages : Léonard répond avec sa bibliothèque, il n'y a plus de fournisseur ni de clé à renseigner. */
import { Icon } from "./icons";

export function SettingsScreen({ onBack, onAdvanced }: { onBack: () => void; onAdvanced: () => void }) {
  return (
    <div className="leo-page-screen">
      <header>
        <button type="button" className="leo-icon" onClick={onBack} aria-label="Retour"><Icon name="close" /></button>
        <h1>Réglages</h1>
      </header>
      <div className="leo-form">
        <p className="leo-hint">Léonard répond avec ses propres réponses, écrites à l'avance : aucune clé, aucun compte et aucun service d'intelligence artificielle ne sont nécessaires.</p>
        <p className="leo-hint">Quand l'application est connectée à Internet, elle met à jour ces réponses au démarrage.</p>
        <button type="button" className="leo-link" onClick={onAdvanced}>Sauvegardes et options avancées (en anglais)</button>
        <p className="leo-hint">Basé sur le projet libre Star Companion, sous licence AGPL-3.0-or-later. Le code source modifié doit rester disponible aux utilisateurs.</p>
      </div>
    </div>
  );
}
