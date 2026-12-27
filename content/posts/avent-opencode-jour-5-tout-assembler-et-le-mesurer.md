---
title: "Avent OpenCode, jour 5 : le cadeau, tout assembler et le mesurer"
date: 2026-12-25T06:00:00.000Z
updatedAt: 2026-12-25T10:30:00.000Z
---

## Le récap

En quatre jours, douze plugins :

* [Jour 1](https://vasilvestre.dev/blog/avent-opencode-jour-1-un-agent-qui-parle-comme-un-senior) : écrire comme un senior et se souvenir (plain-style, comment-checker, dream-memory).
* [Jour 2](https://vasilvestre.dev/blog/avent-opencode-jour-2-un-agent-qui-ne-casse-rien) : ne rien casser (tool-guard, shell-guard, hashline-edit).
* [Jour 3](https://vasilvestre.dev/blog/avent-opencode-jour-3-un-agent-qui-voit-le-code-comme-un-ide) : voir le code comme un IDE (opencode-lsp, lsp-suggest).
* [Jour 4](https://vasilvestre.dev/blog/avent-opencode-jour-4-un-agent-qui-ne-gaspille-rien) : ne gaspiller ni contexte ni patience (mcp-lazy, provider-tuning, agent-presets, todo-enforcer).

Joyeux Noël. Le dernier jour répond à trois questions : comment tout installer d'un coup, comment savoir si l'ensemble aide vraiment, et comment répéter une tâche sans la réexpliquer.

***

## Le besoin : treize lignes de config, et une question sans réponse

Treize plugins, c'est treize lignes dans `opencode.jsonc`, treize jeux d'options, et des interactions entre eux. `shell-guard` et `tool-guard` agissent tous les deux sur les commandes shell. `todo-enforcer` et l'ancien `background-resumer` peuvent relancer la même session au même moment.

Surtout, une question reste ouverte : chaque plugin aide seul, mais l'ensemble aide-t-il ? Chaque plugin ajoute des instructions au prompt et des outils au contexte. Treize plugins qui coûtent chacun un peu peuvent coûter beaucoup.

***

## Solution 1 : opencode-harness, un seul paquet

[`@vasilvestre/opencode-harness`](https://github.com/vasilvestre/not-oh-my-opencode/tree/main/harness) monte les treize plugins depuis une seule entrée :

```jsonc
{
  "plugins": [
    {
      "package": "@vasilvestre/opencode-harness",
      "options": {
        "log": true,
        "disabled": ["lsp-suggest"],
        "plugins": {
          "mcp-lazy": { "defer": "all" },
          "tool-guard": { "mode": "enforce" }
        }
      }
    }
  ]
}
```

Chaque plugin reste un paquet npm indépendant, avec sa propre version. Le harnais ne fait que les assembler, avec une liste de désactivation et un seul endroit pour les options. Les conflits connus sont documentés dans un tableau, avec ce qu'il faut faire pour chacun.

C'est l'inverse de l'approche d'oh-my-openagent, qui livre un gros plugin, un binaire Rust et un paquet de 53 Mo. Ici, de petites briques, chacune lisible d'une traite. Pas de binaire, pas de script qui réécrit votre config, pas de télémétrie.

***

## Solution 2 : la mesure, intégrée

Depuis le premier jour, je répète la même règle : aucun modèle ne juge un autre modèle. Voici les outils qui la font tenir.

**[pearl](https://github.com/vasilvestre/pearl)** répond à la question la plus difficile : le harnais aide-t-il sur de vraies tâches, et pas seulement sur mes tests maison ? Il lance des tâches [Harbor](https://pypi.org/project/harbor/), comme celles de Terminal-Bench, avec OpenCode, et compare plusieurs bras côte à côte : par exemple sans plugin et avec le harnais.

```sh
pearl run bench.json --tasks short --arms bare,harness --name first
pearl view
```

Ce qui compte pour une mesure honnête :

* **Une panne du fournisseur n'est pas une erreur de l'agent.** Elle est nommée `provider`, retentée, et jamais comptée dans le score. Après six pannes d'affilée, le run s'arrête au lieu d'enchaîner les échecs.
* **Les bras tournent dans la même file.** Une heure lente pénalise tout le monde, pas seulement le bras qui passait à ce moment-là.
* **La comparaison dit si l'écart dépasse la chance.** Pour chaque tâche : tests réussis, temps, tokens, coût et appels d'outils, bras contre bras.
* **Chaque run est traçable.** Modèle, version d'OpenCode, images, et une empreinte de la configuration : pearl refuse de reprendre un run dont un de ces éléments a changé.

Et il coûte moins cher en attente : 16,1 secondes pour un essai contre 140,5 avec `harbor run`, en médiane sur cinq. Avec une précision honnête : ce gain vient surtout de l'image préparée une fois par tâche, et le modèle de ce test répond instantanément. Un vrai agent travaille des minutes, et pearl ne le fait pas travailler plus vite.

Petit détail qui me fait plaisir : pearl est écrit en [Blood](https://github.com/anomalyco/blood), un langage publié par Anomaly, l'équipe derrière OpenCode.

**Le banc de test du harnais** lance OpenCode sur une copie fraîche d'un dépôt de test, dans trois bras : sans plugin, avec un seul plugin, avec le harnais complet. Chaque cellule a son propre `HOME` et sa propre configuration, vérifiés avant tout appel au modèle. Un test décide du succès à partir d'un fichier, d'une ligne de la base `opencode.db` ou d'un log de plugin. Les tâches que vous avez vues cette semaine (le fichier sentinelle du jour 2, le jeton inventé du jour 1, l'annotation fausse du jour 3) viennent toutes de ce banc.

Une tâche à part, `overhead`, mesure le coût fixe en tokens de chaque plugin et de chaque skill sur une tâche minuscule et identique. C'est elle qui répond à la question « treize plugins, combien ça coûte ? ».

Une règle d'écriture accompagne ces outils, dans les instructions de l'agent lui-même : ne jamais annoncer un gain, un coût ou une durée qui n'a pas été mesuré. Une seule exécution ne prouve rien, on rapporte la médiane.

***

## Solution 3 : des workflows plutôt que des prompts

Certaines tâches reviennent chaque semaine : relire une PR, répondre aux commentaires de revue, corriger une CI rouge. Les réexpliquer à l'agent à chaque fois, c'est un prompt de plus à écrire, et un résultat qui change d'une fois sur l'autre.

**[opencode-awf](https://github.com/vasilvestre/opencode-awf)** fait le pont avec [AWF](https://github.com/awf-project/cli), un moteur de workflows. Chaque workflow installé devient un skill. L'agent lance un workflow depuis la conversation, et chaque étape d'agent tourne dans un sous-agent dédié pendant que la session principale attend le résultat. Les étapes shell, elles, tournent normalement : l'agent écrit du texte, le shell agit. Le plugin note aussi le travail qui ressemblait à un workflow sans en déclencher un, sous forme de proposition : c'est comme ça que je repère le prochain workflow à écrire.

**[opencode-settings-ui](https://github.com/vasilvestre/opencode-settings-ui)**, enfin, est une application web locale pour éditer `opencode.jsonc` et les réglages du CLI. Chaque champ affiche l'aide tirée du schéma officiel et de la documentation v2. Utile quand une configuration de treize plugins commence à ressembler à un roman.

***

## Ce que je retiens de ces cinq jours

Chaque plugin de cette série est né d'une intervention que je ne voulais plus faire. Chacun dit ce qu'il refuse de faire, et la condition qui le rendra inutile. Deux ont déjà atteint ce stade, ou s'en approchent : `background-resumer`, remplacé par OpenCode v2.4, et les plugins LSP, si la [PR en amont](https://github.com/anomalyco/opencode/pull/71661) est acceptée.

C'est la partie que je préfère : un plugin révèle un manque, la mesure prouve qu'il compte, et la correction finit dans OpenCode, pour tout le monde.

Pour tout essayer d'un coup :

```sh
opencode plugin add @vasilvestre/opencode-harness
```

Tout le code est sur [not-oh-my-opencode](https://github.com/vasilvestre/not-oh-my-opencode). Les issues et les PR sont les bienvenues, et les mesures qui contredisent les miennes encore plus.
