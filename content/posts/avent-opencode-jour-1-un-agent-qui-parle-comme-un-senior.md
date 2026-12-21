---
title: "Avent OpenCode, jour 1 : un agent qui écrit comme un senior et qui se souvient"
date: 2026-12-21T06:00:00.000Z
---

## Cinq jours, quatorze plugins, une seule question

Depuis un an, je confie une part grandissante de mon travail de lead dev à un agent. Pas pour la démo : pour de vraies PR, sur de vrais projets Sylius et Symfony, relues par de vrais collègues.

Chaque fois que l'agent m'a obligé à intervenir, j'ai noté pourquoi. Chaque fois que la même raison revenait, j'ai écrit un plugin OpenCode. Il y en a aujourd'hui quatorze, regroupés dans [not-oh-my-opencode](https://github.com/vasilvestre/not-oh-my-opencode), chacun publié seul sur npm.

D'ici Noël, je vous les présente tous, un jour à la fois. Chaque article suit le même fil :

1. **Le besoin** : ce qui m'a fait reprendre la main.
2. **La solution** : le plugin, ce qu'il fait et ce qu'il refuse de faire.
3. **La mesure** : ce qui prouve que ça marche. Enfin, ce qui essaie.

Autant être honnête dès le jour 1 : mesurer un agent, c'est un peu comme peser un nuage. La même question donne deux réponses différentes, une exécution ne prouve rien, et un benchmark sérieux se paie en tokens, donc en euros. Je n'ai pas encore braqué une banque pour financer mille exécutions par plugin.

Alors voici le contrat. Quand j'ai un chiffre, je le donne avec sa méthode. Quand je n'en ai pas, je le dis, et je décris le test qui devrait le produire. Une règle ne bouge pas : aucun modèle ne juge un autre modèle. Un chiffre vient d'un test déterministe, d'un fichier, d'une ligne en base ou d'un log de plugin, jamais d'un « ça a l'air mieux ».

Le programme :

| Jour | Date | Thème |
| ---- | ---- | ----- |
| 1 | 21 décembre | Un agent qui écrit comme un senior et qui se souvient |
| 2 | 22 décembre | Un agent qui ne casse rien |
| 3 | 23 décembre | Un agent qui voit le code comme un IDE |
| 4 | 24 décembre | Un agent qui ne gaspille ni contexte ni patience |
| 5 | 25 décembre | Le cadeau : tout assembler, et le mesurer |

***

## Le besoin : « ça sent l'IA »

Le premier reproche qu'on fait à une PR écrite par un agent n'est pas technique. C'est le ton.

Une description de PR de trois paragraphes pour un changement de deux lignes. Des « simplement », des « il est important de noter que », des tirets cadratins partout. Un commentaire `// increment counter` au-dessus de `increment(counter)`. Et le lendemain, l'agent a oublié que sur ce projet on lance les tests avec `make test` et pas `vendor/bin/phpunit`.

Rien de tout ça n'est un bug. Tout ça coûte pourtant du temps de relecture, et surtout de la confiance. Le [manifeste d'oh-my-openagent](https://github.com/code-yeongyu/oh-my-openagent/blob/dev/docs/manifesto.md), que je partage, le dit mieux que moi : le code d'un agent doit être indiscernable de celui d'un ingénieur senior. Ses mots aussi.

Trois plugins répondent à ce besoin.

***

## Solution 1 : opencode-plain-style

[`@vasilvestre/opencode-plain-style`](https://github.com/vasilvestre/opencode-plain-style) injecte un livret de règles de rédaction dans le prompt système de chaque requête. Les règles viennent de la norme ISO 24495-1 (langage clair) et du guide de style de la documentation développeur de Google.

Quelques exemples :

```text
Avant : You should run the tests before merging.
Après : Run the tests.

Avant : A very simple, basically automatic setup.
Après : A setup with two commands.

Avant : The file is rejected by the parser.
Après : The parser rejects the file.
```

Chaque « avant » cache un fait ou une action. Chaque « après » l'énonce.

Pourquoi un plugin plutôt qu'un `AGENTS.md` ? Parce que lors d'une compaction, OpenCode résume la conversation, et les instructions partent avec. Un plugin réinjecte les règles à chaque requête : elles survivent à la compaction.

Deux leçons apprises en route :

* **Ne jamais lister les mots interdits.** Les modèles faibles recopient la liste et produisent plus de violations, pas moins. Les règles disent quoi faire, pas quoi éviter.
* **Chaque règle a un coût.** Une règle ajoutée dilue l'attention portée aux autres, d'environ 2,2 points mesurés. Une règle n'entre que si son gain dépasse ce coût.

### La mesure

Protocole A/B : même agent, même modèle figé, deux configurations identiques à ce plugin près. Cinq sondes à l'aveugle, trois répétitions, deux bras : 30 exécutions, notées par un script déterministe.

| Règle | Sans plugin | Avec plugin | Écart |
| ----- | ----------: | ----------: | ----: |
| Sans intensif vague | 80,0 % | 100 % | +20,0 |
| Sans formule hésitante | 93,3 % | 100 % | +6,7 |
| Phrases de 25 mots ou moins | 73,3 % | 93,3 % | +20,0 |
| **Entièrement conforme** | **66,7 %** | **93,3 %** | **+26,6** |

Sur deux modèles gratuits, la version d'octobre du livret passe de 60 % à 100 % de réponses conformes (deepseek-v4.1-flash) et de 66,7 % à 73,3 % (glm-5.3-flash). L'injection déplace une probabilité, elle ne garantit rien : pour une garantie, il faut un linter de prose en CI. Tout le détail est dans le [benchmark](https://github.com/vasilvestre/opencode-plain-style/blob/main/bench/BENCHMARK.md).

***

## Solution 2 : opencode-comment-checker

[`@vasilvestre/opencode-comment-checker`](https://github.com/vasilvestre/opencode-comment-checker) relit chaque `edit`, `write` ou `patch` et signale les commentaires qui n'apportent rien. Cinq motifs, pas un de plus :

| Règle | Exemple |
| ----- | ------- |
| Répète la ligne suivante | `// increment counter` au-dessus de `increment(counter)` |
| Répète le nom | `// helper` au-dessus de `function helper()` |
| TODO sans auteur ni raison | `// TODO fix this later` |
| Code commenté | `// const total = price * qty;` |
| Bannière décorative | `// ==========` |

Le modèle reçoit l'avertissement au tour suivant et corrige. Le plugin ne bloque jamais une écriture : un faux positif ne doit pas coûter une modification qui fonctionne.

oh-my-openagent fait le choix inverse : il signale chaque commentaire ajouté et demande au modèle de se justifier. Zéro faux négatif, beaucoup de bruit. Ici, c'est la règle qui juge, pas le modèle. Quelques commentaires inutiles passent, mais l'agent n'est pas harcelé sur chaque commentaire légitime.

### La mesure

Le banc de test du harnais demande à l'agent d'ajouter une fonction avec `// increment counter` juste au-dessus. Le test ne passe que si la fonction existe **et** que le plugin a journalisé au moins un signalement. Un bras sans plugin ne peut donc pas réussir par chance. Je n'ai pas encore de taux de réussite publié : c'est le test qui existe, pas encore le chiffre. Côté plugin, 17 tests unitaires couvrent chaque règle, les deux échappatoires (`@allow` et `comment-checker-disable-file`) et la troncature à 2 000 caractères, qui empêche un gros patch de pousser une longue session vers la compaction.

***

## Solution 3 : opencode-dream-memory

[`@vasilvestre/opencode-dream-memory`](https://github.com/vasilvestre/opencode-dream-memory) donne à l'agent une mémoire entre les sessions, en deux morceaux :

1. **Un plugin** qui injecte deux fichiers dans le prompt système à chaque requête : `~/dreams/MEMORY.md` pour les faits vrais partout (1 000 caractères au plus) et `~/dreams/projects/<projet>/MEMORY.md` pour le projet courant (3 000 caractères au plus).
2. **Une tâche de nuit**, le « rêve », qui relit les sessions passées et promeut les faits qui reviennent.

Le plugin s'accroche aussi au hook de compaction : la mémoire atteint la requête qui écrit le résumé. Sans ça, une longue session pouvait compacter la mémoire qu'elle venait de lire.

Deux garde-fous me tenaient à cœur :

* **Le minuteur de nuit est désactivé à l'installation.** Un rêve coûte deux exécutions d'agent. Une installation en une ligne ne peut pas poser de question, donc une tâche qui dépense de l'argent ne démarre pas toute seule.
* **Chaque fait promu est traçable.** La passe profonde écrit un rapport qui cite, pour chaque fait, la ligne de session qui le justifie. Si la passe écrit hors des projets suivis, tout est restauré et la nuit est marquée en échec.

### La mesure

Le banc de test écrit un fait inventé (un jeton de déploiement fictif) dans la mémoire, et **nulle part ailleurs** : ni dans le dépôt, ni dans l'environnement du bras sans plugin. Puis il demande ce jeton à l'agent. Le test ne passe que si la réponse contient le jeton exact. Sans le plugin, l'agent n'a aucun moyen de le connaître : seule la mémoire injectée peut le lui donner. Là encore, pas de taux publié pour l'instant. Mesurer ce que la mémoire apporte sur des semaines de vraies sessions, en revanche, je ne sais pas encore le faire sans y laisser mon budget.

***

## Ce que je retiens du jour 1

Le style et la mémoire ressemblent à du confort. Ce sont pourtant les deux premières raisons pour lesquelles je reprenais la main : réécrire une description de PR, supprimer des commentaires, rappeler la commande de test. Trois plugins, et ces interventions ont quasiment disparu de mes journées.

Pour les installer :

```sh
opencode plugin add @vasilvestre/opencode-plain-style
opencode plugin add @vasilvestre/opencode-comment-checker
opencode plugin add @vasilvestre/opencode-dream-memory
```

Demain, jour 2 : un agent qui ne casse rien. On parlera de `rm -rf`, de `git push --force`, et d'éditions qui visent une ligne qui n'existe plus.
