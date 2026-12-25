---
title: "OpenCode Advent, day 5: the gift, put it all together and measure it"
translationOf: avent-opencode-jour-5-tout-assembler-et-le-mesurer
date: 2026-12-25T06:00:00.000Z
updatedAt: 2026-12-25T10:30:00.000Z
---

## Recap

In four days, twelve plugins:

* [Day 1](https://vasilvestre.dev/en/blog/opencode-advent-day-1-an-agent-that-writes-like-a-senior): write like a senior and remember (plain-style, comment-checker, dream-memory).
* [Day 2](https://vasilvestre.dev/en/blog/opencode-advent-day-2-an-agent-that-breaks-nothing): break nothing (tool-guard, shell-guard, hashline-edit).
* [Day 3](https://vasilvestre.dev/en/blog/opencode-advent-day-3-an-agent-that-sees-code-like-an-ide): see code like an IDE (opencode-lsp, lsp-suggest).
* [Day 4](https://vasilvestre.dev/en/blog/opencode-advent-day-4-an-agent-that-wastes-nothing): waste neither context nor patience (mcp-lazy, provider-tuning, agent-presets, todo-enforcer).

Merry Christmas. The last day answers three questions: how to install everything at once, how to know whether the whole set really helps, and how to repeat a task without explaining it again.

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

**[pearl](https://github.com/vasilvestre/pearl)** answers the hardest question: does the harness help on real tasks, not only on my home-made tests? It runs [Harbor](https://pypi.org/project/harbor/) tasks, such as Terminal-Bench ones, with OpenCode, and compares several arms side by side: for example no plugin against the full harness.

```sh
pearl run bench.json --tasks short --arms bare,harness --name first
pearl view
```

What matters for an honest measure:

* **A provider outage is not an agent error.** It is named `provider`, tried again, and never scored. After six provider failures in a row, the run stops instead of piling up failures.
* **Arms share one queue.** A slow hour hits every arm, not only the one that happened to run then.
* **The comparison says whether the gap is more than luck.** For each task: tests passed, time, tokens, cost and tool calls, arm against arm.
* **Every run is traceable.** Model, OpenCode version, images, and a hash of the configuration: pearl refuses to resume a run when one of them changed.

It also costs less waiting: 16.1 seconds for one trial against 140.5 with `harbor run`, median of five. To be honest about it: the gain comes mostly from the image prepared once per task, and the model in that test answers instantly. A real agent works for minutes, and pearl does not make it work faster.

A small detail I enjoy: pearl is written in [Blood](https://github.com/anomalyco/blood), a language published by Anomaly, the team behind OpenCode.

**The harness benchmark** runs OpenCode on a fresh copy of a test repository, in three arms: no plugin, one plugin, the full harness. Each cell has its own `HOME` and its own configuration, checked before any model call. A test decides success from a file, a row in the `opencode.db` database or a plugin log. The tasks you saw this week (the sentinel file of day 2, the made-up token of day 1, the wrong annotation of day 3) all come from this benchmark.

A separate task, `overhead`, measures the fixed token cost of each plugin and each skill on a tiny, identical task. That is the one that answers "thirteen plugins, what does it cost?".

One writing rule goes with these tools, in the agent's own instructions: never claim a gain, a cost or a duration that was not measured. One run proves nothing, report the median.

***

## Solution 3: workflows instead of prompts

Some tasks come back every week: review a pull request, answer review comments, fix a red CI. Explaining them to the agent every time means one more prompt to write, and a result that changes from one run to the next.

**[opencode-awf](https://github.com/vasilvestre/opencode-awf)** bridges to [AWF](https://github.com/awf-project/cli), a workflow engine. Every installed workflow becomes a skill. The agent starts a workflow from the conversation, and each agent step runs in a dedicated subagent while the main session waits for the result. Shell steps run as usual: the agent writes text, the shell acts. The plugin also records work that looked like a workflow without triggering one, as a proposal: that is how I spot the next workflow to write.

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
