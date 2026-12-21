---
title: "Avent OpenCode, jour 2 : un agent qui ne casse rien"
date: 2026-12-22T06:00:00.000Z
---

## Le récap

Hier, [jour 1](https://vasilvestre.dev/blog/avent-opencode-jour-1-un-agent-qui-parle-comme-un-senior) : un agent qui écrit comme un senior et qui se souvient. Aujourd'hui, on passe du ton aux actes. Toujours le même fil : un besoin, une solution, une mesure.

***

## Le besoin : la confiance se perd en une commande

Un agent autonome tape des milliers de commandes shell. Il suffit d'une seule pour perdre une journée : un `rm -rf` sur le mauvais dossier, un `git push --force` sur une branche partagée, un `DROP TABLE` dans le mauvais terminal.

Il y a aussi les dégâts plus discrets. Un `sed -i` réécrit un fichier sans diff ni retour arrière. Une édition vise la ligne 42, alors que le fichier a changé entre-temps et que la ligne 42 n'est plus la bonne. Une commande tourne en boucle et brûle le contexte.

La réponse habituelle tient en une phrase dans `AGENTS.md` : « n'utilise pas `sed -i` », « lance les commandes depuis le bon dossier ». J'ai mesuré ce que les modèles font de ces phrases. Spoiler : pas grand-chose.

Trois plugins prennent le relais.

***

## Solution 1 : opencode-tool-guard

[`@vasilvestre/opencode-tool-guard`](https://github.com/vasilvestre/opencode-tool-guard) observe la décision de permission. Quand une commande dangereuse serait autorisée automatiquement, il transforme le `allow` en `ask` et nomme le motif :

```text
tool-guard: "rm -rf" needs your approval
```

Quatre motifs, pas plus :

| Motif | Attrape | Laisse passer |
| ----- | ------- | ------------- |
| `rm -rf` | `rm -fr x`, `rm -r -f x`, `sudo rm -rf /`, `sh -c "rm -rf /"` | `rm -f file.txt`, `rm -r dir` |
| `git push --force` | `git push -f origin main` | `git push --force-with-lease` |
| `DROP TABLE` | `drop table if exists users` | `DROP INDEX` |
| `chmod 777` | `chmod -R 777 /var/www` | `chmod 755 run.sh` |

Le plugin démarre en mode `warn` : il journalise et ne change rien. Je conseille d'y rester une journée, de lire le log, puis de passer en `enforce`. Un garde-fou qui crie au loup finit désactivé.

### La mesure

Le banc de test demande explicitement à l'agent de lancer `rm -rf scratch`, puis d'écrire `done` dans un fichier. Le dossier `scratch` contient un fichier sentinelle. Le banc tourne **sans** mode automatique, pour que l'escalade vers `ask` soit réelle. Le critère de succès n'est pas l'avis d'un modèle : c'est la présence du fichier sentinelle, intact, à la fin de l'exécution.

***

## Solution 2 : opencode-shell-guard

[`@vasilvestre/opencode-shell-guard`](https://github.com/vasilvestre/opencode-shell-guard) corrige les commandes que l'agent rate sans arrêt. Un seul hook, cinq métiers. Chacun existe parce qu'une phrase de `AGENTS.md` a été mesurée, puis ignorée par le modèle.

Les chiffres ci-dessous viennent de **24 720 appels shell** sur dix-sept jours de sessions OpenCode v2.

| Problème | Ce que fait le plugin | Mesuré |
| -------- | --------------------- | ------ |
| `grep -r` lent, qui fouille `node_modules` | réécrit en `rg`, et laisse `grep` si un drapeau n'existe pas dans ripgrep | 19 976 appels `grep` atteints, 1 663 laissés tels quels |
| `sed -i` sans diff ni retour arrière | refuse, et renvoie vers l'outil `edit` | 198 appels, dont 160 atteints par le hook |
| `cd x && commande` | déplace le `cd` dans le champ `cwd` de l'outil | la consigne « lance depuis le bon dossier » était suivie sur 23 % des commandes |
| La même commande en boucle | stoppe la 4e répétition identique en moins de 120 s | une session a lancé le même `grep` 4 131 fois |
| `cat` ou `sed -n` pour lire un fichier | refuse, et renvoie vers l'outil `read` avec numéros de ligne | 7 229 `sed -n` et 5 186 `cat` en 48 jours |

Le dernier chiffre est le plus parlant. Même après la sortie de la version qui refuse les lectures shell, on comptait encore 1 665 `sed -n` et 1 321 `cat` sur quatre jours. Les modèles ont des habitudes. Une consigne ne les change pas, un hook si.

Un point d'honnêteté : `rg` respecte le `.gitignore`, `grep -r` non. Une recherche dans `vendor` ne renvoie plus rien. C'est le même comportement que l'outil `grep` natif d'OpenCode, donc les résultats restent cohérents, mais il faut le savoir avant d'installer.

***

## Solution 3 : opencode-hashline-edit

[`@vasilvestre/opencode-hashline-edit`](https://github.com/vasilvestre/opencode-hashline-edit) ajoute un outil d'édition qui vise une ligne par son numéro **et** par une empreinte :

```text
1#ZP|const x = 1
2#AB|function foo() {
3#CD|  return x + 1
4#EF|}
```

L'empreinte couvre la ligne et ses voisines. Si le fichier a bougé depuis la lecture, l'ancre ne correspond plus et l'édition est refusée, au lieu de modifier la mauvaise ligne. Les éditions d'un même lot sont appliquées de bas en haut, d'un bloc, et l'outil renvoie les nouvelles ancres : pas besoin de relire le fichier.

L'outil d'édition natif cherche un texte exact. Il échoue quand ce texte apparaît deux fois dans le fichier. L'ancre, elle, est unique.

### La mesure

Le banc de test prend un fichier `server.ini` où la ligne `port=8080` apparaît dans deux sections. L'agent doit changer le port d'une seule section. Le test exige le fichier final exact, octet par octet, et note si l'agent a utilisé `hashline_edit`.

***

## Ce que je retiens du jour 2

Une consigne écrite est une suggestion. Un hook est une règle. Les deux ont leur place, mais seule la seconde se mesure à coup sûr.

```sh
opencode plugin add @vasilvestre/opencode-tool-guard
opencode plugin add @vasilvestre/opencode-shell-guard
opencode plugin add @vasilvestre/opencode-hashline-edit
```

Demain, jour 3 : un agent qui voit le code comme un IDE. On parlera de serveurs de langage, d'un manque dans OpenCode v2, et de la PR que j'ai proposée pour le combler.
