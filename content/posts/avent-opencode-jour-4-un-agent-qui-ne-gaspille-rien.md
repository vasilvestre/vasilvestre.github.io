---
title: "Avent OpenCode, jour 4 : un agent qui ne gaspille ni contexte ni patience"
date: 2026-12-24T06:00:00.000Z
---

## Le récap

[Jour 1](https://vasilvestre.dev/blog/avent-opencode-jour-1-un-agent-qui-parle-comme-un-senior) : écrire comme un senior. [Jour 2](https://vasilvestre.dev/blog/avent-opencode-jour-2-un-agent-qui-ne-casse-rien) : ne rien casser. [Jour 3](https://vasilvestre.dev/blog/avent-opencode-jour-3-un-agent-qui-voit-le-code-comme-un-ide) : voir le code comme un IDE. Veille de Noël, on parle d'économies : de tokens, d'argent et de patience.

***

## Le besoin : chaque requête coûte, même celles qu'on ne voit pas

J'ai douze serveurs MCP configurés : domotique, supervision, navigateur, Jira… Je m'en sers rarement plus de deux dans une session. Les douze envoient pourtant leurs outils et leurs instructions **à chaque requête**.

Il y a les requêtes invisibles : un titre de session, un résumé de compaction. Chacune avec le budget de sortie complet. Il y a les limites de débit : le fournisseur répond 429, OpenCode réessaie dix fois en vingt secondes, et abandonne alors que la fenêtre de quota rouvre dans deux minutes.

Il y a enfin la patience humaine. L'agent écrit une liste de cinq tâches, en fait trois, et s'arrête. Je reviens une heure plus tard, rien n'a bougé.

Quatre plugins, quatre fuites.

***

## Solution 1 : opencode-mcp-lazy

[`@vasilvestre/opencode-mcp-lazy`](https://github.com/vasilvestre/opencode-mcp-lazy) démarre les serveurs MCP lourds **déconnectés**. Le modèle les voit par leur nom et en active un quand il en a besoin :

```text
mcp_enable({ "name": "ha-mcp" })
→ ha-mcp is connected. Its tools appear on the next request.
```

Un nom seul, c'est peu pour choisir. Après la première activation, le plugin retient les noms des outils du serveur et les affiche dans la description :

```text
avant :  Deferred: tower
après :  Deferred: tower (tools: nodes, status, containers)
```

Le modèle choisit alors le bon serveur sans demander.

### La mesure

Même prompt, même modèle, deux configurations : tout connecté, ou tout différé.

| Configuration | Tokens d'entrée, première requête |
| ------------- | --------------------------------: |
| 12 serveurs connectés | 30 565 |
| 12 serveurs différés | 28 336 |
| **Économie** | **2 229 tokens par session (7,3 %)** |

La commande pour le refaire chez vous tient en une ligne :

```sh
opencode run --standalone --format json "ok" | grep -o '"input":[0-9]*'
```

C'est aussi ce plugin qui m'a mené à une piste pour OpenCode lui-même : un mode de connexion paresseuse des serveurs MCP, directement dans le cœur.

***

## Solution 2 : opencode-provider-tuning

[`@vasilvestre/opencode-provider-tuning`](https://github.com/vasilvestre/opencode-provider-tuning) regroupe trois petits hooks indépendants, tous désactivés par défaut :

| Hook | Ce qu'il change |
| ---- | --------------- |
| `retry` | attend plus longtemps sur un 429 : 15 s, puis double à chaque essai, jusqu'à 2 min |
| `model.request` | plafonne la sortie des appels auxiliaires (titre, compaction) à 4 096 tokens |
| `title` | tire le titre de la session du premier message, sans appel au modèle |

Le hook `retry` ne lance jamais un nouvel essai. Il allonge seulement l'attente d'un essai que le cœur a déjà décidé : une erreur qui n'est pas transitoire n'est jamais réessayée. Et un hook qui plante ne fait rien. Un bug dans ce plugin ne casse jamais une session.

La mesure est directe : le mode `title: "local"` retire une requête au modèle par session, à coup sûr.

***

## Solution 3 : opencode-agent-presets

[`@vasilvestre/opencode-agent-presets`](https://github.com/vasilvestre/opencode-agent-presets) choisit le modèle de chaque sous-agent depuis un seul fichier JSON :

```json
{
  "preset": "cheap",
  "presets": {
    "cheap": {
      "explore": "opencode-go/deepseek-v4.1-flash#low",
      "librarian": "opencode-go/deepseek-v4.1-flash#low"
    }
  }
}
```

`/preset cheap` bascule tous les sous-agents d'un coup, sans éditer un fichier d'agent ni redémarrer OpenCode. L'idée de fond : le modèle appartient à la machine et à la tâche, pas au prompt. Un agent d'exploration n'a pas besoin du modèle le plus cher.

***

## Solution 4 : opencode-todo-enforcer

[`@vasilvestre/opencode-todo-enforcer`](https://github.com/vasilvestre/opencode-todo-enforcer) relance une session inactive tant que sa liste de tâches a des éléments ouverts :

```text
todo-enforcer: 2 todo(s) are still open.
- [pending] write the migration
- [in_progress] update the tests

Finish each one, or mark it cancelled with todowrite.
```

Ce qui compte, ce sont les limites. Cinq relances au plus par session. Arrêt immédiat si la liste n'a pas bougé depuis la relance précédente : l'agent n'avance plus, insister ne sert à rien. Rien pendant qu'un sous-agent tourne, rien quand `/goal` est actif. Un plugin qui relance sans fin coûte plus cher que la tâche oubliée.

Ce plugin a un cousin, `opencode-background-resumer`, qui relançait une session à la fin d'un sous-agent en arrière-plan. OpenCode v2.4 le fait nativement : je l'ai déprécié. C'est la meilleure fin possible pour un plugin.

***

## Ce que je retiens du jour 4

Le coût d'un agent se cache dans ce qu'on ne regarde pas : des outils jamais appelés, des titres, des essais abandonnés trop tôt, des sessions endormies. Chaque fuite est petite. Additionnées sur une journée de travail, elles font la différence entre un outil qu'on garde et un outil qu'on coupe à la fin du mois.

```sh
opencode plugin add @vasilvestre/opencode-mcp-lazy
opencode plugin add @vasilvestre/opencode-provider-tuning
opencode plugin add @vasilvestre/opencode-agent-presets
opencode plugin add @vasilvestre/opencode-todo-enforcer
```

Demain, jour 5, le cadeau : tout assembler en un seul paquet, mesurer l'ensemble, et passer des prompts aux workflows.
