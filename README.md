# Agentforce Developer Roadmap

An interactive roadmap and knowledge base for Salesforce **Agentforce** developers built by following the official [Agentforce Developer Guide](https://developer.salesforce.com/docs/ai/agentforce/guide) end to end and restructuring it into something you can actually learn from.

### ▶ [Open the roadmap](https://yashwanth27.github.io/agentforce-roadmap/agentforce-roadmap.html)

---

## Why this exists

The official docs are excellent reference material and difficult learning material. They're organised by product surface one branch for the language, one for the CLI, one per API so no single page tells you how a request actually travels through the system. You click a link, land in a new branch, and lose the thread.

This rebuilds the same knowledge around one organising idea instead:

> **Two rails run through every Agentforce agent.** One rail is logic: `if`, `run` and `set`, which run exactly as written. The other is language the model interprets, on lines that start with `|`. (`->` opens a block that can hold both.) Almost every developer question why did it call that action, why did it forget, why is it slow, why is it wrong is a question about which rail the behaviour is on.

Every page is written to reinforce that distinction.

---

## What's inside

**51 topics**, about seven and a half hours of reading end to end, built around one real agent: WarrantyDesk, a warranty assistant for a pump manufacturer.

| # | Area | Covers |
|---|------|--------|
| 01 | Orientation | Mental model, platform architecture, Einstein Trust Layer, glossary |
| 02 | Building agents | Agent Script anatomy, blocks, flow of control, variables, actions, tools, utils, patterns |
| 03 | Actions & extensibility | Apex `@InvocableMethod`, Lightning types, global copy, citations |
| 04 | APIs & integration | Agent API (auth, session lifecycle, streaming, errors), Models API, Prompt Builder |
| 05 | Delivery & operations | Agentforce DX, metadata & deployment, testing, observability |
| 06 | Applied | Project playbook, anti-pattern catalogue, interview questions, revision sheet |

### Ways in

- **Agent**: WarrantyDesk taken apart, with its best patterns, its weak spots and suggested fixes.
- **Roadmap**: every topic on a line map. Pick a path (Beginner, Intermediate, Advanced, Architect) to see its route.
- **Tree**: area, topic, section. Type to filter.
- **Revise**: the short version of every topic, one area at a time, plus quick answers to common doubts. Mark a topic Shaky to come back to it, and keep your own notes.
- **Study**: revision cards with spaced repetition.
- **Trace**: a conversation with WarrantyDesk, and which part of Agentforce did the work at each turn.
- **[Lab](https://yashwanth27.github.io/agentforce-roadmap/lab/)**: play one message through the agent step by step, with the script, the variables, the prompt and the tools changing as it runs. Five scenarios: one that works and four that go wrong, with questions along the way. Its [architecture map](https://yashwanth27.github.io/agentforce-roadmap/lab/#/map) shows every subagent, tool, Apex class and record, and lets you follow a message across them.

There is also full-text search (press <kbd>/</kbd> or <kbd>Ctrl</kbd>+<kbd>K</kbd>), copy buttons on code blocks, and deep links to any section.

---

## The Lab

The Lab is a simulation, not a recording. Each step says where its claim comes from:

| Label | Meaning |
|---|---|
| **Documented by Salesforce** | How the platform works, with a link to the source |
| **Own design** | True for this agent or app because of how it was built |
| **Simulated** | A plausible model decision; a real run may differ |
| **Recommendation** | Advice, not a rule of the platform |

The source is in `lab-src/` (React, TypeScript, Motion, React Flow). The built files in `lab/` are committed, so GitHub Pages needs no build step.

```bash
cd lab-src && npm ci && npm run build
```

Each scenario is one data file in `lab-src/src/scenarios/`. The tests check it against the agent's real conditions, so the prompt and the tools shown at a step always match the variables.

---

## How to read it

Every claim is labelled by source, because the difference matters:

| Label | Meaning |
|---|---|
| **From the docs** | Restates something Salesforce documents. Names, limits, syntax, endpoints and behaviour are sourced from the Agentforce Developer Guide and rewritten in original wording. |
| **Explanation** | Teaching material that is *not* in the official docs analogies, reasoning about why a feature exists, comparisons, judgement calls. Informed opinion, not documentation. |
| **Watch out** | A limit, a sharp edge, or a mistake that's easy to make and expensive to discover late. |

---

## Suggested starting points

| If you're… | Start at |
|---|---|
| Completely new | **The mental model**, then **Anatomy of an agent** |
| Already clicking around Agentforce Builder | **Flow of control** the single highest-value page |
| Wiring an agent into your own app | **Agent API → Authentication and setup** |
| Writing your first Apex action | **Apex actions** |
| About to build something real | **Building your own project** |
| Preparing for an interview | **Revision sheet**, then **Interview questions** |

---

## Progress tracking

Tick topics off as you finish them. Progress is stored in your browser's `localStorage`, so it's per-device and private to you nothing is uploaded anywhere. Your phone and laptop track separately.

Your notes and Shaky marks work the same way. Clearing your browser data deletes them, so use **Revise → My notes → Download** to keep a copy.

---

## Accuracy and staleness

Agentforce ships fast. Some things that were true when this was written:

- Agent **topics** were renamed to **subagents** in April 2026 no functional change, but the old term still appears in field names like `expectedTopic`.
- Salesforce CLI and its plugins release **weekly**.
- Multi-Agent Orchestration (`connected_subagent`) is **beta**.
- The Agentforce DX testing flow documented here is the **legacy** process; a new Testing Center is in beta.

**Always verify a limit, an API name, or a syntax detail against the official docs before relying on it in production.** Every page links to its sources under *Further reading*.

---

## Credits and disclaimer

Content derived from the public [Salesforce Agentforce Developer Guide](https://developer.salesforce.com/docs/ai/agentforce/guide) and rewritten in original wording. Salesforce, Agentforce, Apex, Lightning and related marks are trademarks of Salesforce, Inc.

**This is an independent study resource. It is not affiliated with, endorsed by, or published by Salesforce.**
