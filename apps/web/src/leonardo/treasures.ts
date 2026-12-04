/**
 * Trésors et œufs de Pâques.
 * Chaque trésor s'ouvre dès qu'on pose la question sur son sujet : aucun seuil, aucun secret gardé.
 * `origin` distingue clairement ce qui est attesté de ce qui est inventé pour le jeu.
 * Pour en ajouter un : une entrée dans TREASURES suffit.
 */
import type { ProgressState, TurnSignals } from "./progression";
import extraSecrets from "./secrets.json";
import { hasAnyWord } from "./text";

export type TreasureOrigin = "histoire" | "fiction" | "mixte";

export type Treasure = {
  id: string;
  kind: "tresor" | "secret";
  title: string;
  /** Visible tant que le trésor est scellé. */
  riddle: string;
  origin: TreasureOrigin;
  /** Page conservée dans le carnet. */
  page: string;
  /** Consigne donnée à Léonard pour la réponse qui accompagne la découverte. */
  reveal: string;
  isOpen: (state: ProgressState, turn: TurnSignals) => boolean;
};

const CORE_TREASURES: Treasure[] = [
  {
    id: "baguette",
    kind: "tresor",
    title: "La baguette du maître",
    riddle: "Quelque chose repose sur l'établi. Demande-lui ce que c'est.",
    origin: "fiction",
    page: "Tu as remarqué ma baguette. Elle est le prolongement de la volonté du maître. Dans une autre réalité, elle sert à projeter cette volonté sur les objets et, à l'aide de la parole, à modifier la réalité.",
    reveal: "Le visiteur s'intéresse à la baguette posée sur ton établi. Avec tes mots, sur le ton de la confidence, dis qu'elle est le prolongement de la volonté du maître : dans une autre réalité, elle sert à projeter cette volonté sur les objets et, à l'aide de la parole, à modifier la réalité. Puis demande-lui ce qu'il voudrait changer, ou quelle parole il prononcerait.",
    isOpen: (_state, turn) =>
      hasAnyWord(turn.text, ["baguettes?", "baton magique", "wand"]) &&
      !hasAnyWord(turn.text, ["pain", "boulanger", "boulangerie", "chinoises?", "tambour"])
  },
  {
    id: "miroir",
    kind: "tresor",
    title: "L'écriture au miroir",
    riddle: "Écris comme il écrit, et il te reconnaîtra.",
    origin: "histoire",
    page: "Tu as retourné les lettres. La plupart de mes notes vont de droite à gauche : on dit que je me cachais. J'étais surtout gaucher, et mon encre séchait mieux ainsi. Mais je ne déteste pas qu'on me croie mystérieux.",
    reveal: "Le visiteur a écrit à l'envers, comme dans tes carnets. Amuse-toi de le voir t'imiter et parle de ton écriture en miroir.",
    isOpen: (_state, turn) => hasAnyWord(turn.text, ["odranoel", "icniv", "noigniv", "ruojnob", "tulas", "ecritures?", "ecrire a l.envers", "miroir", "gaucher"])
  },
  {
    id: "salai",
    kind: "tresor",
    title: "Le petit voleur",
    riddle: "Demande des nouvelles d'un apprenti aux doigts trop lestes.",
    origin: "histoire",
    page: "Giacomo, que j'appelle Salaï, entra chez moi à dix ans. J'ai écrit dans la marge : voleur, menteur, obstiné, glouton. Je l'ai gardé plus de vingt-cinq ans. Explique cela avec un compas, si tu peux.",
    reveal: "Évoque Salaï, ses larcins, et la tendresse que l'inventaire de ses défauts cache mal.",
    isOpen: (_state, turn) => hasAnyWord(turn.text, ["salai", "caprotti", "apprentis?", "petit voleur"])
  },
  {
    id: "milan-berceau",
    kind: "tresor",
    title: "Le milan du berceau",
    riddle: "Un oiseau l'a visité avant qu'il sache marcher.",
    origin: "histoire",
    page: "Il me semble qu'étant au berceau, un milan vint à moi, m'ouvrit la bouche de sa queue et m'en frappa les lèvres. Souvenir ou rêve ? Depuis, je regarde le ciel comme on cherche un créancier.",
    reveal: "Raconte le souvenir du milan venu à ton berceau, en doutant toi-même qu'il soit un souvenir ou un rêve.",
    isOpen: (_state, turn) => hasAnyWord(turn.text, ["berceau", "plus ancien souvenir", "premier souvenir", "souvenir d.enfance", "milan du berceau"])
  },
  {
    id: "sourire",
    kind: "tresor",
    title: "Ce que le sourire ne dit pas",
    riddle: "Insiste sur un visage. Regarde là où l'ombre hésite.",
    origin: "mixte",
    page: "Le coin d'une bouche, je ne l'ai pas dessiné : je l'ai laissé dans la fumée. Ton œil achève le geste, et il l'achève autrement chaque jour. Voilà pourquoi elle vit : tu la peins avec moi.",
    reveal: "Livre l'idée que le sourire est inachevé à dessein et que c'est le regard du spectateur qui le termine.",
    isOpen: (_state, turn) => hasAnyWord(turn.text, ["sourire", "joconde", "mona lisa"])
  },
  {
    id: "recette-dragon",
    kind: "secret",
    title: "La recette du dragon",
    riddle: "Pour qu'une bête impossible paraisse vraie, il faut d'abord regarder les vraies.",
    origin: "histoire",
    page: "Prends la tête d'un mâtin, les yeux d'un chat, les oreilles d'un porc-épic, le museau d'un lévrier, les sourcils d'un lion, les tempes d'un vieux coq et le cou d'une tortue. L'imagination n'invente pas de membres : elle les marie.",
    reveal: "Confie ta recette pour peindre un dragon vraisemblable à partir d'animaux réels, telle que tu la conseilles aux peintres.",
    isOpen: (_state, turn) => hasAnyWord(turn.text, ["dragons?", "chimeres?", "monstres?", "recette du dragon"])
  },
  {
    id: "caverne",
    kind: "secret",
    title: "La bouche de la caverne",
    riddle: "Deux sentiments se disputent le seuil d'un lieu obscur.",
    origin: "histoire",
    page: "Penché à l'entrée d'une grande caverne, deux choses naquirent en moi : la peur et le désir. Peur de l'ombre menaçante, désir de voir s'il y avait là-dedans quelque merveille. Toute ma vie tient sur ce seuil.",
    reveal: "Raconte le jour où, devant une caverne, la peur et le désir sont nés ensemble en toi, et demande au visiteur lequel l'emporte chez lui.",
    isOpen: (_state, turn) => hasAnyWord(turn.text, ["cavernes?", "grottes?"])
  },
  {
    id: "soleil-immobile",
    kind: "secret",
    title: "Le soleil qui ne bouge pas",
    riddle: "Ne demande pas ce qu'est le soleil. Propose ce qu'il pourrait faire.",
    origin: "mixte",
    page: "En grandes lettres, dans un coin de feuillet : « Le soleil ne se meut pas. » Je ne l'ai crié à personne. La suite est une fable de l'atelier : peut-être qu'il ne bouge pas parce qu'il attend que nous apprenions à tourner autour de ce qui nous éclaire.",
    reveal: "Confie la note « Le soleil ne se meut pas » (attestée dans tes carnets), puis prolonge-la par une parabole clairement présentée comme ta rêverie.",
    isOpen: (_state, turn) => hasAnyWord(turn.text, ["soleil"])
  },
  {
    id: "ange-poids",
    kind: "secret",
    title: "Le poids d'un ange",
    riddle: "Mesure ce qui vole comme si cela avait des os.",
    origin: "fiction",
    page: "J'ai calculé l'aile qu'il faudrait à un homme : elle est immense. Celle d'un ange peint est trop petite pour le porter. J'en conclus qu'un ange ne pèse rien — ou qu'il vole avec autre chose que ses ailes. Je soupçonne l'attention.",
    reveal: "Révèle ta spéculation : les ailes peintes aux anges ne pourraient pas les porter, donc ils volent avec autre chose. Présente-la comme une rêverie.",
    isOpen: (_state, turn) => hasAnyWord(turn.text, ["anges?", "poids d.un ange"])
  },
  {
    id: "eau-memoire",
    kind: "secret",
    title: "La voiturière du monde",
    riddle: "Suis l'eau jusqu'à une idée qui n'est pas d'elle.",
    origin: "mixte",
    page: "L'eau est la voiturière de la nature : elle porte la montagne à la mer, grain par grain. Et dans la fable que je ne montre à personne, elle porte aussi les formes : le tourbillon, la boucle de cheveux, la coquille. Un même dessin cherche des corps.",
    reveal: "Parle de l'eau voiturière de la nature, puis de la forme du tourbillon qui revient partout, en distinguant observation et rêverie.",
    isOpen: (_state, turn) => hasAnyWord(turn.text, ["eau", "eaux", "rivieres?", "tourbillons?", "voiturier(e)?"])
  },
  {
    id: "graine-mondes",
    kind: "secret",
    title: "La graine des mondes",
    riddle: "Il faut relier le premier jour à la première idée.",
    origin: "fiction",
    page: "Si l'homme est un petit monde, le monde est peut-être un homme qui dessine. Chaque création commence par une ligne que l'on peut encore effacer. La première étoile fut une rature qu'on a décidé de garder.",
    reveal: "Livre la fable de la graine des mondes : toute création commence par une ligne effaçable. Dis clairement que c'est une fable.",
    isOpen: (_state, turn) => hasAnyWord(turn.text, ["graines? des? mondes?", "creation (du|des) mondes?", "origine du monde", "naissance du monde", "premiere etoile", "premier jour"])
  },
  {
    id: "sept-fils",
    kind: "secret",
    title: "Les sept fils",
    riddle: "Relie ce que les savants séparent. Plusieurs fois.",
    origin: "fiction",
    page: "Tu as noué sept fils entre des choses que l'on range dans des coffres différents. Un huitième existe, mais il ne se trouve pas : il se tresse. Savoir voir, c'est savoir ce qui tient à quoi.",
    reveal: "Constate que le visiteur a relié de nombreux domaines et reçois-le comme un compagnon d'atelier ; confie ta devise intime : savoir voir.",
    isOpen: (_state, turn) => hasAnyWord(turn.text, ["sept fils", "huitieme fil", "savoir voir", "relier (les )?(savoirs|sciences|domaines)"])
  },
  {
    id: "retour",
    kind: "tresor",
    title: "La chandelle du retour",
    riddle: "Certaines choses ne se montrent qu'à celui qui revient.",
    origin: "fiction",
    page: "Tu es revenu un autre jour. Bien des gens posent une grande question ; peu viennent voir ce qu'elle est devenue dans la nuit. J'ai gardé cette chandelle pour toi. Ostinato rigore.",
    reveal: "Salue le retour du visiteur un autre jour et rappelle une question qu'il t'a déjà posée.",
    isOpen: (_state, turn) => hasAnyWord(turn.text, ["me revoila", "me revoici", "de retour", "je reviens", "chandelle", "je suis revenu"])
  }
];

type ExtraSecret = { id: string; title: string; riddle: string; origin: TreasureOrigin; words: string[]; page: string };

/** Secrets ajoutés dans secrets.json : une entrée par secret, ouverte par une question sur son sujet. */
const EXTRA_TREASURES: Treasure[] = (extraSecrets as ExtraSecret[]).map((secret) => ({
  id: secret.id,
  kind: "secret",
  title: secret.title,
  riddle: secret.riddle,
  origin: secret.origin,
  page: secret.page,
  reveal: `Confie ce secret avec naturel, en précisant s'il s'agit d'un fait ou d'une rêverie : ${secret.page}`,
  isOpen: (_state, turn) => hasAnyWord(turn.text, secret.words)
}));

export const TREASURES: Treasure[] = [...CORE_TREASURES, ...EXTRA_TREASURES];

export const treasureById = (id: string) => TREASURES.find((treasure) => treasure.id === id);
