---
title: "Avent OpenCode, jour 3 : un agent qui voit le code comme un IDE"
date: 2026-12-23T06:00:00.000Z
---

## Le récap

[Jour 1](https://vasilvestre.dev/blog/avent-opencode-jour-1-un-agent-qui-parle-comme-un-senior) : écrire comme un senior. [Jour 2](https://vasilvestre.dev/blog/avent-opencode-jour-2-un-agent-qui-ne-casse-rien) : ne rien casser. Aujourd'hui, le sujet qui me tient le plus à cœur, parce qu'il touche directement OpenCode lui-même.

***

## Le besoin : un agent qui code à l'aveugle

Ouvrez un projet Symfony dans PhpStorm. Avant même de lancer quoi que ce soit, l'IDE souligne une route qui attend un paramètre absent, un template Twig qui n'existe pas, une méthode mal nommée.

Un agent n'a pas ces yeux-là. Il écrit, puis il découvre l'erreur au moment des tests, ou pire, en revue. Sur une PR Sylius, ça veut dire un aller-retour de CI pour une faute qu'un serveur de langage aurait vue en une seconde.

OpenCode v1 lançait des serveurs de langage. **OpenCode v2 n'en lance aucun**, et n'expose aucun outil `lsp_*` au modèle. C'est suivi dans l'issue [anomalyco/opencode#38528](https://github.com/anomalyco/opencode/issues/38528). En attendant, l'agent code à l'aveugle.

Deux plugins comblent ce manque, et une PR propose de le combler en amont.

***

## Solution 1 : opencode-lsp

[`@vasilvestre/opencode-lsp`](https://github.com/vasilvestre/opencode-lsp) démarre un vrai serveur de langage et donne ses réponses à l'agent sous forme d'outils :

| Outil | Serveur | Répond à |
| ----- | ------- | -------- |
| `php_diagnostics` | Symfony Language Tools, sinon intelephense | erreurs et avertissements d'un fichier PHP ou Twig |
| `php_definition` | intelephense | où ce symbole est déclaré |
| `php_references` | intelephense | tous les usages de ce symbole dans le projet |
| `php_hover` | intelephense | signature et docblock du symbole |
| `lsp_diagnostics` | pyright, rust-analyzer, gopls, typescript-language-server | erreurs d'un fichier Python, Rust, Go ou TypeScript |

Voici une vraie sortie, sur un projet client :

```text
php_diagnostics   templates/Admin/Page/_treeWithButtons.html.twig
templates/Admin/Page/_treeWithButtons.html.twig:5:21 error [symfony]: Route "app_page" requires parameter "slug".
```

Cette erreur, intelephense ne peut pas la voir : elle dépend des routes déclarées dans l'application. Quand un fichier `.symfony-lsp.json` est présent, le plugin bascule sur `symfony-lsp`, qui démarre l'application (dans Docker si besoin) et lit les routes, les services et les templates Twig à l'exécution. Route sans paramètre, template inexistant, clé de configuration dépréciée : l'agent le sait avant de pousser.

Un autre langage s'ajoute par une option, sans toucher au code :

```jsonc
{ "servers": { "java": { "command": ["jdtls"], "extensions": [".java"], "markers": ["pom.xml"] } } }
```

***

## Solution 2 : opencode-lsp-suggest

[`@vasilvestre/opencode-lsp-suggest`](https://github.com/vasilvestre/opencode-lsp-suggest) traite le cas où le serveur n'est pas installé. Quand l'agent lit ou édite un fichier dont le serveur manque, le plugin ajoute un court message en tête de la sortie de l'outil :

```text
LSP server 'rust' for .rs is NOT INSTALLED.
Command not found: rust-analyzer

To install:
  rustup component add rust-analyzer

ACTION REQUIRED: ASK THE USER whether to install this LSP server.
If the user declines, proceed without LSP and do not ask again.
```

L'agent vous pose la question. Rien n'est installé, rien n'est bloqué, et le message n'apparaît qu'une fois par session et par serveur. Le plugin se tait quand OpenCode fait déjà tourner le serveur : il est fait pour disparaître le jour où le manque sera comblé.

***

## Solution 3 : la corriger en amont

Un plugin qui comble un manque du produit est une rustine. La vraie solution est dans OpenCode.

J'ai donc proposé [anomalyco/opencode#71661](https://github.com/anomalyco/opencode/pull/71661) : exposer les serveurs de langage et leurs diagnostics aux plugins, retirer la liste de serveurs codée en dur, et durcir le client LSP (isolation par espace de travail). Environ 1 150 lignes, avec les tests et la documentation de l'API plugin.

Si elle est acceptée, `opencode-lsp` devient une fine couche de configuration au-dessus du cœur, et `opencode-lsp-suggest` peut être supprimé. C'est le but : chaque plugin de cette série indique la condition qui le rendra inutile.

***

## La mesure

Le banc de test donne à l'agent un fichier Python avec une annotation de type fausse, et lui demande de la corriger sans rien changer d'autre. Dans le bras sans plugin, l'agent n'a aucun outil `lsp_diagnostics`. Le test exige le code source corrigé exact, et note si l'outil a été appelé.

Une variante cache deux erreurs de type dans trois modules, sans effet sur le résultat à l'exécution : les tests passeraient quand même. Le test ne valide que si pyright ne signale plus rien sur le projet **et** que le programme affiche toujours le même total.

La mesure qui compte le plus pour moi reste celle du quotidien : sur un projet Symfony, une route cassée dans un template Twig est désormais vue par l'agent avant le commit, pas par la CI après.

***

## Ce que je retiens du jour 3

Un agent sans serveur de langage, c'est un développeur sans IDE. Ça marche, mais on le paie en allers-retours. Et quand un plugin révèle un manque du produit, la bonne suite est une PR en amont, pas un plugin de plus.

```sh
opencode plugin add @vasilvestre/opencode-lsp
opencode plugin add @vasilvestre/opencode-lsp-suggest
npm install -g intelephense
```

Demain, jour 4 : un agent qui ne gaspille ni contexte ni patience. Serveurs MCP paresseux, limites de débit, modèles par agent, et une session qui ne s'endort pas avec des tâches ouvertes.
