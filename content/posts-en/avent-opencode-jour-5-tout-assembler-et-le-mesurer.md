---
title: "OpenCode Advent, day 5: the gift, put it all together and measure it"
date: 2026-12-25T06:00:00.000Z
---

## Recap

In four days, twelve plugins:

* [Day 1](https://vasilvestre.dev/en/blog/avent-opencode-jour-1-un-agent-qui-parle-comme-un-senior): write like a senior and remember (plain-style, comment-checker, dream-memory).
* [Day 2](https://vasilvestre.dev/en/blog/avent-opencode-jour-2-un-agent-qui-ne-casse-rien): break nothing (tool-guard, shell-guard, hashline-edit).
* [Day 3](https://vasilvestre.dev/en/blog/avent-opencode-jour-3-un-agent-qui-voit-le-code-comme-un-ide): see code like an IDE (opencode-lsp, lsp-suggest).
* [Day 4](https://vasilvestre.dev/en/blog/avent-opencode-jour-4-un-agent-qui-ne-gaspille-rien): waste neither context nor patience (mcp-lazy, provider-tuning, agent-presets, todo-enforcer).

Merry Christmas. The last day answers three questions: how to install everything at once, how to know whether the whole set really helps, and what to do when the agent leaves the terminal.

***

## The need: thirteen config lines, and an open question

Thirteen plugins means thirteen lines in `opencode.jsonc`, thirteen sets of options, and interactions between them. `shell-guard` and `tool-guard` both act on shell commands. `todo-enforcer` and the old `background-resumer` can resume the same session at the same moment.

Above all, one question stays open: each plugin helps on its own, but does the whole set help? Each plugin adds instructions to the prompt and tools to the context. Thirteen plugins that each cost a little can cost a lot.

***

## Solution 1: opencode-harness, one package

[`@vasilvestre/opencode-harness`](https://github.com/vasilvestre/not-oh-my-opencode/tree/main/harness) mounts the thirteen plugins from a single entry:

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

Each plugin stays an independent npm package, with its own version. The harness only assembles them, with a disable list and one place for options. Known conflicts are documented in a table, with what to do about each.

It is the opposite of oh-my-openagent's approach, which ships one large plugin, a Rust binary and a 53 MB package. Here, small bricks, each readable in one sitting. No binary, no script that rewrites your config, no telemetry.

***

## Solution 2: measuring, built in

Since day one, I have repeated the same rule: no model judges another model. Here are the tools that keep it true.

**`measure.mjs`** reads the events each plugin logs when the `log` option is on:

```sh
node measure.mjs --days 7
```

It counts events per plugin, the most frequent field combinations (`action=rewrite, kind=rtk`), and above all **the plugins that logged nothing**. A plugin that stayed silent for a week may be useless on your setup: that is as useful to know as a high count.

**The harness benchmark** runs OpenCode on a fresh copy of a test repository, in three arms: no plugin, one plugin, the full harness. Each cell has its own `HOME` and its own configuration, checked before any model call. A test decides success from a file, a row in the `opencode.db` database or a plugin log. The tasks you saw this week (the sentinel file of day 2, the made-up token of day 1, the wrong annotation of day 3) all come from this benchmark.

A separate task, `overhead`, measures the fixed token cost of each plugin and each skill on a tiny, identical task. That is the one that answers "thirteen plugins, what does it cost?".

One writing rule goes with these tools, in the agent's own instructions: never claim a gain, a cost or a duration that was not measured. One run proves nothing, report the median.

***

## Solution 3: when the agent leaves the terminal

Plugins improve a session. They don't answer another question: how do you hand the upkeep of whole repositories to agents without letting them do anything they like?

**[opencode-awf](https://github.com/vasilvestre/opencode-awf)** bridges to [AWF](https://github.com/awf-project/cli), a workflow engine. Every installed workflow becomes a skill. The agent starts a workflow from the conversation, and each agent step runs in a dedicated subagent while the main session waits for the result. The plugin also records work that looked like a workflow without triggering one, as a proposal.

**[opencode-dots](https://github.com/vasilvestre/opencode-dots)** goes further: it is a control plane that watches GitHub, turns what it finds into work items, and runs fixed workflows that review pull requests, answer review comments and fix issues. Its core principle fits in one sentence: **the agent writes text, shell steps own every side effect**. The agent does not commit, push, post or merge. A shell step does, after a gate agrees, and that gate knows how much autonomy the repository was given: `observe`, `propose`, `act` or `auto`.

Measuring is there too. One example: with three projects open, an OpenCode server uses 428 MB with the default idle timeout of 60 minutes, and 242 MB with a one-minute timeout. Hence the default for workstations: 5 minutes. Every decision like this one is recorded in an ADR.

**[opencode-settings-ui](https://github.com/vasilvestre/opencode-settings-ui)**, finally, is a local web app to edit `opencode.jsonc` and the CLI settings. Every field shows the help taken from the official schema and the v2 documentation. Handy when a thirteen-plugin configuration starts to read like a novel.

***

## What I take from these five days

Every plugin in this series was born from an intervention I no longer wanted to make. Each one says what it refuses to do, and the condition that will make it useless. Two have reached that point, or are getting close: `background-resumer`, replaced by OpenCode v2.4, and the LSP plugins, if the [upstream pull request](https://github.com/anomalyco/opencode/pull/71661) is accepted.

That is the part I like best: a plugin reveals a gap, the measure proves it matters, and the fix ends up in OpenCode, for everyone.

To try everything at once:

```sh
opencode plugin add @vasilvestre/opencode-harness
```

All the code is on [not-oh-my-opencode](https://github.com/vasilvestre/not-oh-my-opencode). Issues and pull requests are welcome, and measurements that contradict mine even more.
