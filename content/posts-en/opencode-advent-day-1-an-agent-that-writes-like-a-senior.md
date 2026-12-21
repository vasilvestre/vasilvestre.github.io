---
title: "OpenCode Advent, day 1: an agent that writes like a senior and remembers"
translationOf: avent-opencode-jour-1-un-agent-qui-parle-comme-un-senior
date: 2026-12-21T06:00:00.000Z
---

## Five days, fourteen plugins, one question

For a year now, I have handed a growing share of my work as a lead developer to an agent. Not for demos: real pull requests, on real Sylius and Symfony projects, reviewed by real colleagues.

Every time the agent forced me to step in, I wrote down why. Every time the same reason came back, I wrote an OpenCode plugin. There are fourteen of them today, grouped in [not-oh-my-opencode](https://github.com/vasilvestre/not-oh-my-opencode), each one published on its own on npm.

Between now and Christmas, I present all of them, one day at a time. Every post follows the same thread:

1. **The need**: what made me take control back.
2. **The solution**: the plugin, what it does and what it refuses to do.
3. **The measure**: what proves it works. Well, what tries to.

Let me be honest from day 1: measuring an agent is a bit like weighing a cloud. The same question gets two different answers, one run proves nothing, and a serious benchmark is paid in tokens, so in euros. I have not robbed a bank yet to fund a thousand runs per plugin.

So here is the deal. When I have a number, I give it with its method. When I don't, I say so, and I describe the test that should produce it. One rule does not move: no model judges another model. A number comes from a deterministic test, a file, a database row or a plugin log, never from "it looks better".

The schedule:

| Day | Date | Theme |
| --- | ---- | ----- |
| 1 | December 21 | An agent that writes like a senior and remembers |
| 2 | December 22 | An agent that breaks nothing |
| 3 | December 23 | An agent that sees code like an IDE |
| 4 | December 24 | An agent that wastes neither context nor patience |
| 5 | December 25 | The gift: put it all together, and measure it |

***

## The need: "this smells like AI"

The first complaint about a pull request written by an agent is not technical. It is the tone.

A three-paragraph PR description for a two-line change. "Simply", "it is important to note that", em dashes everywhere. A `// increment counter` comment above `increment(counter)`. And the next day, the agent has forgotten that on this project we run the tests with `make test`, not `vendor/bin/phpunit`.

None of this is a bug. All of it still costs review time, and above all trust. The [oh-my-openagent manifesto](https://github.com/code-yeongyu/oh-my-openagent/blob/dev/docs/manifesto.md), which I share, says it better than I do: an agent's code must be indistinguishable from a senior engineer's. So must its words.

Three plugins answer this need.

***

## Solution 1: opencode-plain-style

[`@vasilvestre/opencode-plain-style`](https://github.com/vasilvestre/opencode-plain-style) injects a writing rulebook into the system prompt of every request. The rules come from ISO 24495-1 (plain language) and the Google developer documentation style guide.

A few examples:

```text
Before: You should run the tests before merging.
After:  Run the tests.

Before: A very simple, basically automatic setup.
After:  A setup with two commands.

Before: The file is rejected by the parser.
After:  The parser rejects the file.
```

Every "before" hides a fact or an action. Every "after" states it.

Why a plugin rather than an `AGENTS.md`? Because during a compaction, OpenCode summarizes the conversation, and the instructions go with it. A plugin injects the rules again on every request: they survive compaction.

Two lessons learned along the way:

* **Never list the banned words.** Weaker models copy the list and produce more violations, not fewer. The rules say what to do, not what to avoid.
* **Every rule has a cost.** An added rule dilutes the attention paid to the others, by about 2.2 measured points. A rule gets in only if its gain beats that cost.

### The measure

A/B protocol: same agent, same pinned model, two configurations identical except for this plugin. Five blind probes, three repetitions, two arms: 30 runs, scored by a deterministic script.

| Rule | Without plugin | With plugin | Delta |
| ---- | -------------: | ----------: | ----: |
| No vague intensifier | 80.0% | 100% | +20.0 |
| No hedging | 93.3% | 100% | +6.7 |
| Sentences of 25 words or fewer | 73.3% | 93.3% | +20.0 |
| **Fully compliant** | **66.7%** | **93.3%** | **+26.6** |

On two free models, the October version of the rulebook goes from 60% to 100% compliant replies (deepseek-v4.1-flash) and from 66.7% to 73.3% (glm-5.3-flash). Injection shifts a probability, it guarantees nothing: for a guarantee, you need a prose linter in CI. All the details are in the [benchmark](https://github.com/vasilvestre/opencode-plain-style/blob/main/bench/BENCHMARK.md).

***

## Solution 2: opencode-comment-checker

[`@vasilvestre/opencode-comment-checker`](https://github.com/vasilvestre/opencode-comment-checker) reads every `edit`, `write` or `patch` and flags comments that add nothing. Five patterns, no more:

| Rule | Example |
| ---- | ------- |
| Restates the next line | `// increment counter` above `increment(counter)` |
| Restates the name | `// helper` above `function helper()` |
| TODO with no owner or reason | `// TODO fix this later` |
| Commented-out code | `// const total = price * qty;` |
| Decorative banner | `// ==========` |

The model gets the warning on its next turn and fixes it. The plugin never blocks a write: a false positive must not cost a working edit.

oh-my-openagent makes the opposite choice: it flags every added comment and asks the model to justify it. Zero false negatives, a lot of noise. Here, the rule judges, not the model. A few useless comments slip through, but the agent is not nagged about every legitimate one.

### The measure

The harness benchmark asks the agent to add a function with `// increment counter` right above it. The test passes only if the function exists **and** the plugin logged at least one finding. An arm without the plugin cannot pass by luck. I have no published pass rate yet: the test exists, the number does not. On the plugin side, 17 unit tests cover each rule, both escape hatches (`@allow` and `comment-checker-disable-file`) and the 2,000-character cap, which keeps a large patch from pushing a long session into compaction.

***

## Solution 3: opencode-dream-memory

[`@vasilvestre/opencode-dream-memory`](https://github.com/vasilvestre/opencode-dream-memory) gives the agent a memory across sessions, in two pieces:

1. **A plugin** that injects two files into the system prompt of every request: `~/dreams/MEMORY.md` for facts true everywhere (1,000 characters at most) and `~/dreams/projects/<project>/MEMORY.md` for the current project (3,000 characters at most).
2. **A nightly job**, the "dream", that reads past sessions and promotes the facts that keep coming back.

The plugin also hooks into compaction: the memory reaches the request that writes the summary. Without it, a long session could compact away the memory it had just read.

Two safeguards mattered to me:

* **The nightly timer is off after install.** A dream costs two agent runs. A one-line install cannot ask a question, so a job that spends money does not start on its own.
* **Every promoted fact is traceable.** The deep pass writes a report that cites, for each fact, the session line that supports it. If the pass writes outside the tracked projects, everything is restored and the night is marked as failed.

### The measure

The benchmark writes a made-up fact (a fake deploy token) into the memory, and **nowhere else**: not in the repository, not in the environment of the arm without the plugin. Then it asks the agent for that token. The test passes only if the answer holds the exact token. Without the plugin, the agent has no way to know it: only the injected memory can give it. Again, no published rate yet. As for measuring what memory brings over weeks of real sessions, I don't know how to do that yet without burning my budget.

***

## What I take from day 1

Style and memory look like comfort. Yet they were the first two reasons I took control back: rewriting a PR description, deleting comments, reminding the test command. Three plugins, and those interventions have nearly disappeared from my days.

To install them:

```sh
opencode plugin add @vasilvestre/opencode-plain-style
opencode plugin add @vasilvestre/opencode-comment-checker
opencode plugin add @vasilvestre/opencode-dream-memory
```

Tomorrow, day 2: an agent that breaks nothing. We will talk about `rm -rf`, `git push --force`, and edits aimed at a line that no longer exists.
