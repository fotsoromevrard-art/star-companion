# Léonard de Vinci — Secrets de la Création

Un jeu de conversation pour Android : un accueil, puis l'atelier, Léonard en pixel art en haut de
l'écran, et on lui demande ce qu'on veut. Construit à partir de
[Star Companion](https://github.com/C-JIAXI/star-companion) (le `README.md` d'origine reste celui du moteur).

## 1. Obtenir l'APK

L'APK est fabriqué par GitHub, gratuitement dans les limites du compte. Il faut un ordinateur.

1. Créer un compte sur github.com et installer **GitHub Desktop**.
2. Décompresser le projet.
3. Dans GitHub Desktop : *File → Add local repository*, choisir le dossier, puis *create a repository*.
   Ne rien ajouter (ni README, ni .gitignore, ni licence).
4. *Publish repository*. La branche doit s'appeler `main`.
5. Sur github.com, ouvrir le dépôt puis l'onglet **Actions** → **APK Léonard**. La fabrication démarre
   seule (sinon : *Run workflow*).
6. Quand elle est terminée, ouvrir l'exécution et télécharger **Leonard-de-Vinci-APK** (section *Artifacts*).
   Le fichier `.apk` est dans le zip téléchargé.
7. Le copier sur le téléphone, l'ouvrir et autoriser l'installation depuis cette source.

L'exécution peut finir en rouge à la dernière étape (les tests) alors que l'APK est déjà disponible.
Si elle échoue **avant**, copier le message d'erreur : c'est lui qui permettra de corriger.

> **Avant une mise à jour.** Cet APK d'essai est signé avec une clé temporaire, différente à chaque
> fabrication. Android demandera de désinstaller l'ancienne version, ce qui efface les conversations et
> le carnet. Faire d'abord une sauvegarde (*Réglages → Réglages avancés*).
> Pour des mises à jour sans perte, ou une publication, il faut une clé de signature durable
> (voir `scripts/release/` et `.github/workflows/release.yml`).

## 2. Donner une voix à Léonard

Dans l'application : **Réglages**.

| Fournisseur | À renseigner |
| --- | --- |
| Anthropic (Claude) | clé API, modèle |
| Google (Gemini) | clé API, modèle |
| OpenAI ou service compatible | adresse, clé API, modèle |

*Enregistrer et tester* confirme que la connexion fonctionne. L'usage d'une API est en général payant,
à la consommation, et distinct d'un abonnement à une application de discussion.

**Sécurité de la clé.** Aucune clé n'est dans le code ni dans l'APK : chaque joueur saisit la sienne,
qui reste sur son téléphone. Le moteur d'origine la chiffre avec un secret par défaut présent dans le
code : cela la masque, sans la protéger contre quelqu'un qui a accès aux données de l'application.
Utiliser une clé dédiée avec un plafond de dépense. Pour distribuer le jeu sans demander de clé aux
joueurs, il faudrait un serveur intermédiaire qui garde la vôtre (non fourni ici).

## 3. Changer l'image de Léonard

Le jeu utilise votre portrait, détouré (fond bleu retiré, épaule gauche prolongée de quelques pixels) :
`scripts/leonardo/portrait.png`.

- **Dans le jeu seulement :** remplacer `apps/web/public/leonardo/leonardo.png` (PNG à fond
  transparent, buste cadré au ras du bas de l'image).
- **Jeu, icône et écran de démarrage :**
  `python3 scripts/leonardo/generate-art.py --portrait mon_leonard.png` (nécessite Pillow).
  Sans option, la commande repart de `portrait.png`.

La baguette posée sur l'établi est une image à part (`apps/web/public/leonardo/baguette.png`). Ce que
Léonard en dit se trouve dans `character.ts` (« LA BAGUETTE ») et `treasures.ts`.

## 4. Modifier le jeu

Tout est dans `apps/web/src/leonardo/`.

| Pour changer | Fichier |
| --- | --- |
| Personnalité, connaissances, premières paroles | `character.ts` |
| Les quatre portes et leurs sujets | `themes.ts` |
| Trésors, secrets, œufs de Pâques (**contient les solutions**) | `treasures.ts` |
| Règles de progression et notes de mise en scène | `progression.ts` |
| Apparence | `leonardo.css`, `Scene.tsx` |

- Après une modification de `character.ts`, augmenter `CHARACTER_VERSION` pour mettre à jour les
  installations existantes.
- Un nouveau trésor = une entrée dans `TREASURES`.
- La progression se recalcule à partir des questions enregistrées : pas de points, rien à migrer.
  Aucun secret ne s'ouvre avant la troisième question ; les trésors simples peuvent s'ouvrir plus tôt.
- La reconnaissance des sujets repose sur des mots-clés français. Léonard répond dans la langue du
  joueur, mais les découvertes se déclenchent surtout en français.
- Vérification : `npm run test:leonardo`.

## 5. Ce qui vient de Star Companion

**Conservé :** moteur de conversation en flux, fournisseurs d'IA, mémoire des échanges, base locale,
voix (dictée, si le fournisseur la prend en charge), sauvegardes, moteur embarqué Android.

**Masqué :** l'ancienne interface (liste de personnages, etc.). Son code est toujours présent mais n'est
plus affiché, hormis la page des réglages avancés (en anglais), qui peut donner accès à des options du
moteur d'origine.

**Désactivé :** le déclenchement automatique de `ci.yml`, dont les tests de bout en bout visent
l'ancienne interface.

## 6. Licence

Star Companion est publié sous **AGPL-3.0-or-later** (fichier `LICENSE`) ; ce jeu en est une version
modifiée et reste sous la même licence. Si vous le distribuez ou le proposez à d'autres, vous devez leur
donner accès au code source correspondant à la version utilisée, modifications comprises, sous AGPL, et
conserver les mentions de droits d'auteur. Un dépôt GitHub public est le moyen le plus simple.

Dépendances : les licences déclarées dans les fichiers `package-lock.json` sont permissives (MIT, ISC,
BSD, Apache-2.0, BlueOak, 0BSD, Python-2.0, Unlicense, CC0, WTFPL, et MPL-2.0 ou Apache-2.0 au choix).
Les bibliothèques Android téléchargées par Gradle et le Node.js embarqué n'ont pas été vérifiés un par un.

Le décor est dessiné par `scripts/leonardo/generate-art.py` ; le portrait est l'image que vous avez fournie.
Assurez-vous d'avoir le droit de la diffuser.
