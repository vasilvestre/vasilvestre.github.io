---
title: "OpenCode Advent, day 4: an agent that wastes neither context nor patience"
translationOf: avent-opencode-jour-4-un-agent-qui-ne-gaspille-rien
date: 2026-12-24T06:00:00.000Z
---

## Recap

[Day 1](https://vasilvestre.dev/en/blog/opencode-advent-day-1-an-agent-that-writes-like-a-senior): write like a senior. [Day 2](https://vasilvestre.dev/en/blog/opencode-advent-day-2-an-agent-that-breaks-nothing): break nothing. [Day 3](https://vasilvestre.dev/en/blog/opencode-advent-day-3-an-agent-that-sees-code-like-an-ide): see code like an IDE. On Christmas Eve, we talk about savings: tokens, money and patience.

***

## The need: every request costs, even the ones you don't see

I have twelve MCP servers configured: home automation, monitoring, a browser, Jira… I rarely use more than two in a session. All twelve still send their tools and instructions **on every request**.

Then there are invisible requests: a session title, a compaction summary. Each with the full output budget. There are rate limits: the provider answers 429, OpenCode retries ten times in twenty seconds, and gives up while the quota window reopens two minutes later.

Finally, there is human patience. The agent writes a list of five tasks, does three, and stops. I come back an hour later, nothing has moved.

Four plugins, four leaks.

***

## Solution 1: opencode-mcp-lazy

[`@vasilvestre/opencode-mcp-lazy`](https://github.com/vasilvestre/opencode-mcp-lazy) starts heavy MCP servers **disconnected**. The model sees them by name and enables one when it needs it:

```text
mcp_enable({ "name": "ha-mcp" })
→ ha-mcp is connected. Its tools appear on the next request.
```

A bare name is little to choose from. After the first activation, the plugin remembers the names of the server's tools and shows them in the description:

```text
before:  Deferred: tower
after:   Deferred: tower (tools: nodes, status, containers)
```

The model then picks the right server without asking.

### The measure

Same prompt, same model, two configurations: everything connected, or everything deferred.

| Configuration | Input tokens, first request |
| ------------- | -------------------------: |
| 12 servers connected | 30,565 |
| 12 servers deferred | 28,336 |
| **Savings** | **2,229 tokens per session (7.3%)** |

The command to reproduce it on your machine fits on one line:

```sh
opencode run --standalone --format json "ok" | grep -o '"input":[0-9]*'
```

This plugin also led me to an idea for OpenCode itself: lazy connection of MCP servers, right in the core.

***

## Solution 2: opencode-provider-tuning

[`@vasilvestre/opencode-provider-tuning`](https://github.com/vasilvestre/opencode-provider-tuning) bundles three small independent hooks, all off by default:

| Hook | What it changes |
| ---- | --------------- |
| `retry` | waits longer on a 429: 15 s, then doubles on each attempt, up to 2 min |
| `model.request` | caps the output of auxiliary calls (title, compaction) at 4,096 tokens |
| `title` | takes the session title from the first message, with no model call |

The `retry` hook never starts a retry. It only lengthens the wait of a retry the core already decided: an error that is not transient is never retried. And a hook that throws does nothing. A bug in this plugin never breaks a session.

The measure is direct: `title: "local"` removes one model request per session, every time.

***

## Solution 3: opencode-agent-presets

[`@vasilvestre/opencode-agent-presets`](https://github.com/vasilvestre/opencode-agent-presets) picks the model of each subagent from a single JSON file:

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

`/preset cheap` switches every subagent at once, without editing an agent file or restarting OpenCode. The idea behind it: the model belongs to the machine and to the task, not to the prompt. An exploration agent does not need the most expensive model.

***

## Solution 4: opencode-todo-enforcer

[`@vasilvestre/opencode-todo-enforcer`](https://github.com/vasilvestre/opencode-todo-enforcer) resumes an idle session while its todo list still has open items:

```text
todo-enforcer: 2 todo(s) are still open.
- [pending] write the migration
- [in_progress] update the tests

Finish each one, or mark it cancelled with todowrite.
```

What matters are the limits. Five resumes at most per session. An immediate stop if the list has not moved since the previous resume: the agent is not progressing, insisting is pointless. Nothing while a subagent runs, nothing while `/goal` is active. A plugin that resumes forever costs more than the forgotten task.

This plugin has a cousin, `opencode-background-resumer`, which resumed a session when a background subagent finished. OpenCode v2.4 does it natively: I deprecated it. That is the best possible ending for a plugin.

***

## What I take from day 4

The cost of an agent hides in what you don't look at: tools never called, titles, retries abandoned too early, sleeping sessions. Each leak is small. Added up over a working day, they make the difference between a tool you keep and a tool you cut at the end of the month.

```sh
opencode plugin add @vasilvestre/opencode-mcp-lazy
opencode plugin add @vasilvestre/opencode-provider-tuning
opencode plugin add @vasilvestre/opencode-agent-presets
opencode plugin add @vasilvestre/opencode-todo-enforcer
```

Tomorrow, day 5, the gift: put everything in one package, measure the whole, and move from prompts to workflows.
