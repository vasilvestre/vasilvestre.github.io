---
title: "Avent OpenCode, jour 5 : le cadeau, tout assembler et le mesurer"
date: 2026-12-25T06:00:00.000Z
---

## Le récap

En quatre jours, douze plugins :

* [Jour 1](https://vasilvestre.dev/blog/avent-opencode-jour-1-un-agent-qui-parle-comme-un-senior) : écrire comme un senior et se souvenir (plain-style, comment-checker, dream-memory).
* [Jour 2](https://vasilvestre.dev/blog/avent-opencode-jour-2-un-agent-qui-ne-casse-rien) : ne rien casser (tool-guard, shell-guard, hashline-edit).
* [Jour 3](https://vasilvestre.dev/blog/avent-opencode-jour-3-un-agent-qui-voit-le-code-comme-un-ide) : voir le code comme un IDE (opencode-lsp, lsp-suggest).
* [Jour 4](https://vasilvestre.dev/blog/avent-opencode-jour-4-un-agent-qui-ne-gaspille-rien) : ne gaspiller ni contexte ni patience (mcp-lazy, provider-tuning, agent-presets, todo-enforcer).

Joyeux Noël. Le dernier jour répond à trois questions : comment tout installer d'un coup, comment savoir si l'ensemble aide vraiment, et que faire quand l'agent sort du terminal.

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

**`measure.mjs`** lit les événements que chaque plugin journalise quand l'option `log` est active :

```sh
node measure.mjs --days 7
```

Il compte les événements par plugin, les combinaisons de champs les plus fréquentes (`action=rewrite, kind=rtk`), et surtout **les plugins qui n'ont rien journalisé**. Un plugin silencieux pendant une semaine ne sert peut-être à rien chez vous : c'est une information aussi utile qu'un compteur élevé.

**Le banc de test du harnais** lance OpenCode sur une copie fraîche d'un dépôt de test, dans trois bras : sans plugin, avec un seul plugin, avec le harnais complet. Chaque cellule a son propre `HOME` et sa propre configuration, vérifiés avant tout appel au modèle. Un test décide du succès à partir d'un fichier, d'une ligne de la base `opencode.db` ou d'un log de plugin. Les tâches que vous avez vues cette semaine (le fichier sentinelle du jour 2, le jeton inventé du jour 1, l'annotation fausse du jour 3) viennent toutes de ce banc.

Une tâche à part, `overhead`, mesure le coût fixe en tokens de chaque plugin et de chaque skill sur une tâche minuscule et identique. C'est elle qui répond à la question « treize plugins, combien ça coûte ? ».

Une règle d'écriture accompagne ces outils, dans les instructions de l'agent lui-même : ne jamais annoncer un gain, un coût ou une durée qui n'a pas été mesuré. Une seule exécution ne prouve rien, on rapporte la médiane.

***

## Solution 3 : quand l'agent sort du terminal

Les plugins améliorent une session. Ils ne répondent pas à une autre question : comment confier à des agents l'entretien de dépôts entiers, sans les laisser faire n'importe quoi ?

**[opencode-awf](https://github.com/vasilvestre/opencode-awf)** fait le pont avec [AWF](https://github.com/awf-project/cli), un moteur de workflows. Chaque workflow installé devient un skill. L'agent lance un workflow depuis la conversation, et chaque étape d'agent tourne dans un sous-agent dédié pendant que la session principale attend le résultat. Le plugin note aussi le travail qui ressemblait à un workflow sans en déclencher un, sous forme de proposition.

**[opencode-dots](https://github.com/vasilvestre/opencode-dots)** va plus loin : c'est un plan de contrôle qui surveille GitHub, transforme ce qu'il trouve en tâches, et lance des workflows fixes pour relire des PR, répondre aux commentaires de revue et corriger des issues. Le principe central tient en une phrase : **l'agent écrit du texte, les étapes shell portent tous les effets de bord**. L'agent ne commit pas, ne pousse pas, ne poste pas et ne fusionne pas. Une étape shell le fait, après accord d'une porte qui connaît le niveau d'autonomie donné au dépôt : `observe`, `propose`, `act` ou `auto`.

La mesure y est aussi. Un exemple : avec trois projets ouverts, un serveur OpenCode occupe 428 Mo avec le délai d'inactivité par défaut de 60 minutes, et 242 Mo avec un délai d'une minute. D'où le réglage par défaut des postes de travail : 5 minutes. Chaque décision de ce genre est consignée dans un ADR.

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
