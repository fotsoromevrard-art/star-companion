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
  it("n'ouvre rien à un nouveau venu qui réclame un secret", () => {
    const messages = [ask("Donne-moi le secret du soleil")];
    assert.deepEqual(opened(messages), []);
    assert.equal(stageOf(analyseCuriosity(messages)).level, 0);
  });
  it("n'ouvre rien en répétant la même phrase", () => {
    const messages = Array.from({ length: 10 }, () => ask("Pourquoi le soleil ? Et si le soleil pensait ?"));
    assert.equal(analyseCuriosity(messages).questions, 1);
  });
  it("ouvre le secret du soleil quand on creuse et qu'on suppose, relances comprises", () => {
    const messages = [
      ask("Que sais-tu du soleil ?"),
      ask("Pourquoi ?"),
      ask("Et si le soleil restait immobile pendant que nous tournons autour ?")
    ];
    assert.ok(opened(messages).includes("soleil-immobile"));
  });
  it("lie une découverte à la question qui l'a provoquée", () => {
    const messages = [ask("Raconte ton enfance à Vinci"), ask("Et les oiseaux, tu les regardais voler ?")];
    const found = analyseCuriosity(messages).discoveries.find((item) => item.treasureId === "milan-berceau");
    assert.equal(found?.messageId, messages[1].id);
  });
  it("reconnaît les œufs de Pâques", () => {
    assert.ok(opened([ask("odranoel")]).includes("miroir"));
    assert.ok(opened([ask("Comment va Salaï ?")]).includes("salai"));
    assert.ok(opened([ask("Bonjour", "a", 1), ask("Me revoilà", "b", 2)]).includes("retour"));
  });
  it("récompense les liens entre domaines", () => {
    const rich = "Je pense que les anges volent comme les oiseaux, avec des ailes et des muscles";
    assert.ok(opened([ask("Bonjour maître"), ask("Que fais-tu aujourd'hui ?"), ask(rich)]).includes("ange-poids"));
  });
  it("révèle la baguette dès la première question à son sujet, mais pas pour du pain", () => {
    assert.ok(opened([ask("On dirait une baguette magique !")]).includes("baguette"));
    assert.equal(opened([ask("Aimes-tu la baguette de pain ?")]).includes("baguette"), false);
  });
  it("n'ouvre aucun secret avant que la conversation ait commencé", () => {
    assert.equal(opened([ask("Et si le soleil était une graine qui rêve la forme des oiseaux ?")]).includes("soleil-immobile"), false);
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
