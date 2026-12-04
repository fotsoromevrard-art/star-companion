import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { analyseCuriosity, buildStageNote, detectThemes, stageOf, type CuriosityMessage } from "../../apps/web/src/leonardo/progression";
import { THEMES } from "../../apps/web/src/leonardo/themes";
import { TREASURES } from "../../apps/web/src/leonardo/treasures";
import { buildSettingsInput } from "../../apps/web/src/leonardo/settingsModel";

let clock = 0;
const ask = (content: string, chatId = "a", day = 1): CuriosityMessage => {
  clock += 1;
  return { id: `m${clock}`, chatId, content, createdAt: `2026-11-0${day}T10:${String(clock % 60).padStart(2, "0")}:00.000Z` };
};
const opened = (messages: CuriosityMessage[]) => analyseCuriosity(messages).discoveries.map((found) => found.treasureId);

describe("thèmes", () => {
  it("reconnaît les accents sans confondre les mots proches", () => {
    assert.deepEqual(detectThemes("Les ANGES volent-ils ?").sort(), ["anges"]);
    assert.equal(detectThemes("Quel est ton angle d'étude, étrange homme ?").includes("anges"), false);
    assert.ok(detectThemes("Parle-moi de ton cœur").includes("anatomie"));
  });
  it("a des identifiants uniques et des motifs valides", () => {
    assert.equal(new Set(THEMES.map((theme) => theme.id)).size, THEMES.length);
    assert.equal(new Set(TREASURES.map((treasure) => treasure.id)).size, TREASURES.length);
    for (const theme of THEMES) for (const word of theme.words) assert.doesNotThrow(() => new RegExp(word));
  });
});

describe("progression par la curiosité", () => {
  it("ne compte pas deux fois la même phrase", () => {
    const messages = Array.from({ length: 10 }, () => ask("Pourquoi le soleil ? Et si le soleil pensait ?"));
    assert.equal(analyseCuriosity(messages).questions, 1);
  });
  it("ouvre un trésor ou un secret dès la première question sur son sujet", () => {
    const cases: Array<[string, string]> = [
      ["Parle-moi du soleil", "soleil-immobile"], ["Que sais-tu des dragons ?", "recette-dragon"], ["Y a-t-il des anges ?", "ange-poids"],
      ["Pourquoi l'eau t'obsède ?", "eau-memoire"], ["Parle-moi d'une grotte", "caverne"], ["Quel est le sourire de la Joconde ?", "sourire"],
      ["Quel est ton plus ancien souvenir ?", "milan-berceau"], ["Comment va Salaï ?", "salai"], ["Pourquoi écris-tu en miroir ?", "miroir"],
      ["Me revoilà !", "retour"], ["Parle-moi de la création du monde", "graine-mondes"], ["Que veut dire savoir voir ?", "sept-fils"],
      ["On dirait une baguette magique !", "baguette"]
    ];
    for (const [question, id] of cases) assert.ok(opened([ask(question)]).includes(id), `${id} : ${question}`);
  });
  it("a des secrets à l'identifiant unique, avec une origine annoncée", () => {
    assert.ok(TREASURES.length >= 40);
    assert.equal(new Set(TREASURES.map((t) => t.id)).size, TREASURES.length);
    for (const t of TREASURES) assert.ok(["histoire", "mixte", "fiction"].includes(t.origin), t.id);
  });
  it("ouvre les nouveaux secrets par une simple question", () => {
    const cases: Array<[string, string]> = [
      ["Peux-tu m'expliquer le parachute ?", "s-parachute"], ["As-tu inventé une voiture ?", "s-voiture"], ["Que sais-tu de l'électricité ?", "s-lampe"],
      ["Connais-tu internet ?", "s-livre"], ["Peut-on rester sous l'eau ?", "s-sous-marin"], ["As-tu dessiné une bicyclette ?", "s-velo"],
      ["Qu'est-ce que la camera obscura ?", "s-camera"], ["Parle-moi du pont du sultan", "s-pont-corne"]
    ];
    for (const [question, id] of cases) assert.ok(opened([ask(question)]).includes(id), `${id} : ${question}`);
  });
  it("répond sur la magie avec le texte du créateur, sans doublon", () => {
    assert.equal(matchAnswer("Crois-tu à la magie ?")?.id, "magie");
    assert.match(matchAnswer("La magie existe-t-elle ?")?.answer ?? "", /je crois en la magie/);
    assert.ok(opened([ask("Crois-tu à la magie ?")]).includes("s-magie"));
  });
  it("lie une découverte à la question qui l'a provoquée", () => {
    const messages = [ask("Raconte ton enfance à Vinci"), ask("Quel est ton premier souvenir ?")];
    const found = analyseCuriosity(messages).discoveries.find((item) => item.treasureId === "milan-berceau");
    assert.equal(found?.messageId, messages[1].id);
  });
  it("n'ouvre pas la baguette pour du pain", () => {
    assert.equal(opened([ask("Aimes-tu la baguette de pain ?")]).includes("baguette"), false);
  });
  it("transmet à Léonard la découverte du moment et les souvenirs d'une autre séance", () => {
    const old = ask("Quelle machine rêves-tu de construire ?", "ancienne");
    const pending = ask("Comment va Salaï ?", "neuve", 2);
    const note = buildStageNote([old, pending], "neuve", pending.id);
    assert.match(note, /DÉCOUVERTE À RÉVÉLER MAINTENANT[^\n]*Le petit voleur/);
    assert.match(note, /Quelle machine rêves-tu de construire/);
    assert.ok(note.length < 9000);
  });
});

describe("réglages du modèle", () => {
  const base = {
    providers: [{ id: "p1", label: "OpenAI", provider: "openai", apiBaseUrl: "https://api.openai.com/v1", hasKey: true, models: [{ id: "m1", label: "x", model: "x" }] }],
    activeProviderId: "p1", activeModelId: "m1", moduleModelPreferences: {}, autoSummarizeUser: true
  } as never;

  it("conserve la clé enregistrée quand la cible ne change pas", () => {
    const input = buildSettingsInput(base, { kind: "openai-compatible", url: "https://api.openai.com/v1/", model: "y", key: "", maxTokens: 900 });
    assert.equal(input.activeProviderId, "p1");
    assert.equal(input.activeModelId, "m1");
    assert.equal(input.providers[0].models[0].model, "y");
    assert.equal("key" in input.providers[0], false);
  });
  it("n'envoie jamais une clé vers un autre fournisseur", () => {
    const input = buildSettingsInput(base, { kind: "anthropic", url: "https://api.anthropic.com/v1", model: "claude-sonnet-5-5", key: "", maxTokens: 4000 });
    assert.notEqual(input.activeProviderId, "p1");
    assert.equal(input.apiKey, "");
    const active = input.providers.find((provider) => provider.id === input.activeProviderId);
    assert.equal(active && "key" in active, false);
    assert.equal(input.providers.length, 2);
  });
});

import { fallbackAnswer, matchAnswer, mergeLibrary, type Library } from "../../apps/web/src/leonardo/library";
import bundledLibrary from "../../apps/web/src/leonardo/library.json";

describe("bibliothèque de réponses", () => {
  it("répond à chaque question d'amorce des portes", () => {
    for (const theme of THEMES) {
      if (theme.opener) assert.ok(matchAnswer(theme.opener), `Aucune réponse pour : ${theme.opener}`);
    }
  });
  it("répond à la baguette et à l'identité", () => {
    assert.equal(matchAnswer("Que fait cette baguette ?")?.id, "baguette");
    assert.equal(matchAnswer("Es-tu une IA ?")?.id, "identite");
  });
  it("laisse passer ce qu'elle ne connaît pas", () => {
    assert.equal(matchAnswer("Combien coûte un billet de train pour Lyon ?"), null);
    assert.ok(fallbackAnswer().length > 10);
  });
  it("fusionne une version en ligne : remplace par id, ajoute les nouveaux", () => {
    const base = bundledLibrary as Library;
    const merged = mergeLibrary(base, { version: 2, fallbacks: [], entries: [{ id: "baguette", words: ["baguettes?"], answer: "Nouvelle." }, { id: "neuf", words: ["pomme"], answer: "Une pomme." }] });
    assert.equal(matchAnswer("la baguette", merged)?.answer, "Nouvelle.");
    assert.equal(matchAnswer("une pomme", merged)?.id, "neuf");
    assert.equal(merged.entries.length, base.entries.length + 1);
  });
  it("tous les mots-clés sont des expressions valides", () => {
    for (const entry of (bundledLibrary as Library).entries) {
      for (const word of entry.words) assert.doesNotThrow(() => new RegExp(word), `${entry.id}: ${word}`);
    }
  });
});

describe("réponses fournies par le créateur", () => {
  const cases: Record<string, string[]> = {
    "soleil-secret": ["Professeur, quel est le secret du Soleil ?", "Pensez-vous que l'homme ait réellement compris la nature du Soleil ?", "Que représente le Soleil au-delà de la lumière qu'il nous apporte ?"],
    "joconde-secret": ["Professeur, quel secret se cache derrière le sourire de la Joconde ?", "Pourquoi avoir peint un sourire aussi mystérieux, que personne ne parvient vraiment à expliquer ?", "Que vouliez-vous transmettre à travers le regard et le sourire de cette femme ?"],
    vitruve: ["Professeur, pourquoi avez-vous représenté l'homme au centre d'un cercle et d'un carré ?", "Quel est le secret des proportions du corps humain dans l'Homme de Vitruve ?", "Pensez-vous que le corps humain soit une représentation de l'harmonie de l'univers ?"],
    dissection: ["Professeur, qu'avez-vous dû affronter au plus profond de vous-même pour oser explorer les secrets du corps humain ?", "Votre curiosité vous a-t-elle conduit à dépasser votre peur de la mort pour découvrir les mystères de la vie ?", "Pourquoi avoir osé regarder ce que tant d'hommes craignaient de voir, jusqu'à disséquer les corps humains ?"],
    "reves-realises": ["Professeur, vos rêves se sont-ils réalisés ?", "Aviez-vous imaginé le monde dans lequel nous vivons aujourd'hui ?", "Que pensez-vous des avions et des machines modernes ?", "Avez-vous déjà rêvé de voir vos inventions prendre vie ?", "Vos dessins étaient-ils destinés aux générations futures ?", "Pensez-vous que vos visions ont changé le monde ?"]
  };
  for (const [id, questions] of Object.entries(cases)) {
    for (const question of questions) {
      it(`${id} : ${question.slice(0, 50)}`, () => assert.equal(matchAnswer(question)?.id, id));
    }
  }
  it("garde les anciennes réponses pour les autres questions", () => {
    assert.equal(matchAnswer("Parle-moi du soleil")?.id, "soleil");
    assert.equal(matchAnswer("Comment peint-on une chose qui bouge, comme un sourire ?")?.id, "sourire");
    assert.equal(matchAnswer("Qu'as-tu appris en regardant les oiseaux ?")?.id, "vol");
  });
});

describe("porte Classiques : famille, voyages, rivaux", () => {
  const cases: Array<[string, string]> = [
    ["Parle-moi de ta famille", "famille"], ["Qui était ton père ?", "famille"], ["As-tu des frères et sœurs ?", "famille"],
    ["Où as-tu voyagé ?", "voyages"], ["Pourquoi es-tu parti en France ?", "voyages"], ["Es-tu allé à Rome ?", "voyages"],
    ["Qui était ton rival ?", "rivaux"], ["Que penses-tu de Michel-Ange ?", "rivaux"],
    ["Qui t'a appris à peindre ?", "formation"], ["Parle-moi de Verrocchio", "formation"],
    ["Qui était Melzi ?", "melzi"], ["Comment es-tu mort ?", "mort-amboise"], ["Où es-tu enterré ?", "mort-amboise"]
  ];
  for (const [question, id] of cases) it(`${id} : ${question}`, () => assert.equal(matchAnswer(question)?.id, id));
});

describe("portes Recherches et rêves, Profondes, Secrètes", () => {
  const cases: Array<[string, string]> = [
    ["Quelles machines as-tu inventées ?", "machines"], ["Comment voler comme un oiseau ?", "vol"], ["Combien de corps as-tu disséqués ?", "anatomie"],
    ["Pourquoi l'eau t'obsède ?", "eau"], ["D'où vient ton génie ?", "genie"], ["Crois-tu en Dieu ?", "foi"],
    ["Que se passe-t-il après la mort ?", "mort"], ["As-tu peur de la mort ?", "dissection"], ["Que penses-tu du temps qui passe ?", "temps"], ["Crois-tu à l'alchimie ?", "alchimie"],
    ["La magie existe-t-elle ?", "magie"], ["Parle-moi de ta vision du monde", "vision"], ["Y a-t-il des anges ?", "anges"], ["Les dragons existent-ils ?", "dragons"]
  ];
  for (const [question, id] of cases) it(`${id} : ${question}`, () => assert.equal(matchAnswer(question)?.id, id));
});
