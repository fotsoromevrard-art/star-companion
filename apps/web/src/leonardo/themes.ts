/**
 * Les quatre portes d'entrée et les thèmes qu'elles abritent.
 * Pour ajouter un thème : une entrée dans THEMES suffit (mots-clés sans accents).
 */
export type CategoryId = "classiques" | "recherches" | "profondes" | "secretes";

export type Category = { id: CategoryId; label: string; motto: string };

export type Theme = {
  id: string;
  category: CategoryId;
  label: string;
  /** Fragments d'expression régulière, appliqués à un texte sans accents et en minuscules. */
  words: string[];
  /** Question d'amorce : elle remplit le champ de saisie, le joueur reste libre de la modifier. */
  opener?: string;
};

export const CATEGORIES: Category[] = [
  { id: "classiques", label: "Classiques", motto: "Sa vie, son siècle, les choses ordinaires" },
  { id: "recherches", label: "Recherches et rêves", motto: "Ce que l'œil observe et ce que l'esprit rêve" },
  { id: "profondes", label: "Profondes", motto: "Ce qui ne se mesure pas au compas" },
  { id: "secretes", label: "Secrètes", motto: "Ces portes ne s'ouvrent pas d'un geste" }
];

export const THEMES: Theme[] = [
  { id: "enfance", category: "classiques", label: "L'enfance à Vinci", words: ["enfance", "enfant", "berceau", "caterina", "ta mere", "ton pere", "childhood"], opener: "Quel est ton plus ancien souvenir ?" },
  { id: "vie", category: "classiques", label: "Sa vie et ses voyages", words: ["ta vie", "florence", "milan", "rome", "venise", "amboise", "france", "voyages?", "verrocchio", "sforza", "borgia", "francois"], opener: "Pourquoi as-tu quitté Florence pour Milan ?" },
  { id: "epoque", category: "classiques", label: "Son siècle", words: ["epoque", "renaissance", "histoire", "medicis", "guerres?", "michel[- ]?ange", "raphael", "imprimerie"], opener: "Qui sont les hommes que tu admires, et ceux que tu supportes mal ?" },
  { id: "quotidien", category: "classiques", label: "Les choses de tous les jours", words: ["manger", "cuisine", "repas", "dormir", "sommeil", "argent", "amis?", "amour", "salai", "melzi", "musique", "journee"], opener: "À quoi ressemble une journée dans ton atelier ?" },
  { id: "peinture", category: "recherches", label: "Peinture", words: ["peinture", "peindre", "peintre", "tableaux?", "joconde", "mona lisa", "sourire", "cene", "sfumato", "couleurs?", "ombres?", "dessins?", "pinceaux?"], opener: "Comment peint-on une chose qui bouge, comme un sourire ?" },
  { id: "vol", category: "recherches", label: "Aviation", words: ["voler", "vols?", "ailes?", "oiseaux?", "aviation", "avions?", "machines? volantes?", "milans?", "plumes?", "ciel"], opener: "Qu'as-tu appris en regardant les oiseaux ?" },
  { id: "anatomie", category: "recherches", label: "Anatomie", words: ["anatomie", "corps", "c(oe)?urs?", "muscles?", "squelettes?", "dissections?", "cerveau", "yeux", "oeil", "sang"], opener: "Qu'as-tu vu à l'intérieur du corps humain qui t'a étonné ?" },
  { id: "mecanique", category: "recherches", label: "Mécanique et inventions", words: ["inventions?", "inventer", "machines?", "mecanique", "engrenages?", "leviers?", "robots?", "horloges?", "armes?", "moteurs?", "ordinateurs?", "internet", "intelligence artificielle"], opener: "Quelle machine rêves-tu encore de construire ?" },
  { id: "architecture", category: "recherches", label: "Architecture", words: ["architecture", "architecte", "batir", "villes?", "coupoles?", "dome", "ponts?", "canal", "canaux", "chateaux?", "cathedrales?"], opener: "À quoi ressemblerait ta cité idéale ?" },
  { id: "nature", category: "recherches", label: "Nature et expériences", words: ["nature", "eaux?", "rivieres?", "mers?", "plantes?", "arbres?", "fossiles?", "coquillages?", "montagnes?", "experiences?", "observer", "observation", "animaux", "tourbillons?"], opener: "Pourquoi l'eau t'obsède-t-elle autant ?" },
  { id: "genie", category: "profondes", label: "Génie et destinée", words: ["genie", "talents?", "destin", "destinee", "gloire", "echec", "reussir", "inacheves?", "creativite", "inspiration"], opener: "Le génie se reçoit-il, ou se fabrique-t-il ?" },
  { id: "foi", category: "profondes", label: "Foi", words: ["dieux?", "foi", "priere", "prier", "eglise", "divine?", "religion", "ciel et la terre", "createur", "paradis", "enfer"], opener: "Cherches-tu Dieu quand tu observes ?" },
  { id: "creation", category: "profondes", label: "Création et manifestation", words: ["creation", "creer", "manifestation", "manifester", "idees?", "imaginer", "imagination", "reves?", "rever"], opener: "Comment une idée devient-elle une chose ?" },
  { id: "conscience", category: "profondes", label: "Conscience et existence", words: ["conscience", "ame", "mort", "mourir", "existence", "exister", "temps", "sens de la vie", "pensee", "libre arbitre", "liberte"], opener: "Où loge la pensée quand le corps dort ?" },
  { id: "avenir", category: "profondes", label: "L'avenir de l'homme", words: ["avenir", "futur", "demain", "humanite", "progres", "dans cinq cents ans", "les hommes un jour"], opener: "Que feront les hommes dans cinq cents ans ?" },
  { id: "soleil", category: "secretes", label: "Les secrets du soleil", words: ["soleil", "solaires?", "lumiere", "astres?", "lune", "etoiles?"] },
  { id: "anges", category: "secretes", label: "Les anges", words: ["anges?", "angelique", "archanges?"] },
  { id: "dragons", category: "secretes", label: "Dragons et chimères", words: ["dragons?", "chimeres?", "monstres?", "licornes?", "creatures?"] },
  { id: "mondes", category: "secretes", label: "La création des mondes", words: ["mondes?", "univers", "cosmos", "origine", "planetes?", "galaxies?", "commencement"] },
  { id: "mysteres", category: "secretes", label: "Mystères et savoirs cachés", words: ["mysteres?", "mysterieux", "secrets?", "caches?", "cachee?s?", "alchimie", "magie", "enigmes?", "codes?", "prophetie", "caverne", "grotte"] }
];

export const themeById = (id: string) => THEMES.find((theme) => theme.id === id);
export const categoryOfTheme = (id: string) => themeById(id)?.category;
