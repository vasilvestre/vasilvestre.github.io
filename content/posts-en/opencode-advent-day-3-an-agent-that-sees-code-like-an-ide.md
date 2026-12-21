---
title: "OpenCode Advent, day 3: an agent that sees code like an IDE"
translationOf: avent-opencode-jour-3-un-agent-qui-voit-le-code-comme-un-ide
date: 2026-12-23T06:00:00.000Z
---

## Recap

[Day 1](https://vasilvestre.dev/en/blog/opencode-advent-day-1-an-agent-that-writes-like-a-senior): write like a senior. [Day 2](https://vasilvestre.dev/en/blog/opencode-advent-day-2-an-agent-that-breaks-nothing): break nothing. Today, the topic I care about most, because it touches OpenCode itself.

***

## The need: an agent that codes blind

Open a Symfony project in PhpStorm. Before you run anything, the IDE underlines a route that expects a missing parameter, a Twig template that does not exist, a misspelled method.

An agent does not have those eyes. It writes, then finds the error when the tests run, or worse, in review. On a Sylius pull request, that means a CI round trip for a mistake a language server would have caught in one second.

OpenCode v1 started language servers. **OpenCode v2 starts none**, and exposes no `lsp_*` tool to the model. This is tracked in [anomalyco/opencode#38528](https://github.com/anomalyco/opencode/issues/38528). In the meantime, the agent codes blind.

Two plugins fill this gap, and a pull request proposes to fill it upstream.

***

## Solution 1: opencode-lsp

[`@vasilvestre/opencode-lsp`](https://github.com/vasilvestre/opencode-lsp) starts a real language server and gives its answers to the agent as tools:

| Tool | Server | Answers |
| ---- | ------ | ------- |
| `php_diagnostics` | Symfony Language Tools, else intelephense | errors and warnings for one PHP or Twig file |
| `php_definition` | intelephense | where this symbol is declared |
| `php_references` | intelephense | every use of this symbol in the project |
| `php_hover` | intelephense | signature and docblock of the symbol |
| `lsp_diagnostics` | pyright, rust-analyzer, gopls, typescript-language-server | errors for one Python, Rust, Go or TypeScript file |

Here is real output, from a client project:

```text
php_diagnostics   templates/Admin/Page/_treeWithButtons.html.twig
templates/Admin/Page/_treeWithButtons.html.twig:5:21 error [symfony]: Route "app_page" requires parameter "slug".
```

intelephense cannot see this error: it depends on the routes the application declares. When a `.symfony-lsp.json` file is present, the plugin switches to `symfony-lsp`, which boots the application (in Docker if needed) and reads routes, services and Twig templates at runtime. A route with a missing parameter, a template that does not exist, a deprecated config key: the agent knows before it pushes.

Another language is one option away, with no code change:

```jsonc
{ "servers": { "java": { "command": ["jdtls"], "extensions": [".java"], "markers": ["pom.xml"] } } }
```

***

## Solution 2: opencode-lsp-suggest

[`@vasilvestre/opencode-lsp-suggest`](https://github.com/vasilvestre/opencode-lsp-suggest) handles the case where the server is not installed. When the agent reads or edits a file whose server is missing, the plugin puts a short message at the top of the tool output:

```text
LSP server 'rust' for .rs is NOT INSTALLED.
Command not found: rust-analyzer

To install:
  rustup component add rust-analyzer

ACTION REQUIRED: ASK THE USER whether to install this LSP server.
If the user declines, proceed without LSP and do not ask again.
```

The agent asks you. Nothing is installed, nothing is blocked, and the message shows once per session and per server. The plugin stays quiet when OpenCode already runs the server: it is built to disappear the day the gap is filled.

***

## Solution 3: fix it upstream

A plugin that fills a gap in the product is a patch. The real fix belongs in OpenCode.

So I proposed [anomalyco/opencode#71661](https://github.com/anomalyco/opencode/pull/71661): expose language servers and their diagnostics to plugins, drop the hard-coded server list, and harden the LSP client (workspace isolation). About 1,150 lines, with tests and documentation for the plugin API.

If it is accepted, `opencode-lsp` becomes a thin configuration layer on top of the core, and `opencode-lsp-suggest` can be removed. That is the goal: every plugin in this series names the condition that will make it useless.

***

## The measure

The benchmark gives the agent a Python file with a wrong type annotation, and asks it to fix it and change nothing else. In the arm without the plugin, the agent has no `lsp_diagnostics` tool. The test demands the exact fixed source, and records whether the tool was called.

A variant hides two type errors across three modules, with no effect on the runtime result: the tests would pass anyway. The test passes only if pyright reports nothing on the project **and** the program still prints the same total.

The measure that matters most to me is the daily one: on a Symfony project, a broken route in a Twig template is now seen by the agent before the commit, not by CI after it.

***

## What I take from day 3

An agent without a language server is a developer without an IDE. It works, but you pay for it in round trips. And when a plugin reveals a gap in the product, the right next step is an upstream pull request, not one more plugin.

```sh
opencode plugin add @vasilvestre/opencode-lsp
opencode plugin add @vasilvestre/opencode-lsp-suggest
npm install -g intelephense
```

Tomorrow, day 4: an agent that wastes neither context nor patience. Lazy MCP servers, rate limits, models per agent, and a session that does not fall asleep with open tasks.
