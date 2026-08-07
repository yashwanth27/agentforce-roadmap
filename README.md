# Agentforce Developer Roadmap

An interactive roadmap and knowledge base for Salesforce **Agentforce** developers — built by following the official [Agentforce Developer Guide](https://developer.salesforce.com/docs/ai/agentforce/guide) end to end and restructuring it into something you can actually learn from.

### ▶ [Open the roadmap](https://yashwanth27.github.io/agentforce-roadmap/agentforce-roadmap.html)

No install, no build step, no dependencies. One HTML file, ~500 KB, works offline once loaded.

---

## Why this exists

The official docs are excellent reference material and difficult learning material. They're organised by product surface — one branch for the language, one for the CLI, one per API — so no single page tells you how a request actually travels through the system. You click a link, land in a new branch, and lose the thread.

This rebuilds the same knowledge around one organising idea instead:

> **Two rails run through every Agentforce agent.** One rail is deterministic logic you control (`->`). The other is language the model interprets (`|`). Almost every developer question — why did it call that action, why did it forget, why is it slow, why is it wrong — is a question about which rail the behaviour is on.

Every page is written to reinforce that distinction.

---

## What's inside

**32 topics** across six areas, **269 sections**, roughly 5 hours of reading end to end.

| # | Area | Covers |
|---|------|--------|
| 01 | Orientation | Mental model, platform architecture, Einstein Trust Layer, glossary |
| 02 | Building agents | Agent Script — anatomy, blocks, flow of control, variables, actions, tools, utils, patterns |
| 03 | Actions & extensibility | Apex `@InvocableMethod`, Lightning types, global copy, citations |
| 04 | APIs & integration | Agent API (auth, session lifecycle, streaming, errors), Models API, Prompt Builder |
| 05 | Delivery & operations | Agentforce DX, metadata & deployment, testing, observability |
| 06 | Applied | Project playbook, anti-pattern catalogue, interview questions, revision sheet |

### Three ways to navigate

- **Roadmap** — roadmap.sh-style branching map with checkboxes and a progress ring. Filter by learning path (Beginner / Intermediate / Advanced / Architect) to dim everything outside your route.
- **Tree** — expandable three-level tree: area → topic → section. Type to filter; matching branches open automatically.
- **Graph** — force-directed dependency map. Solid edges are *depends on*, dashed are *related to*. Drag, zoom, filter by area.

Plus full-text search (press <kbd>/</kbd> or <kbd>Ctrl</kbd>+<kbd>K</kbd>), dark and light themes, copy buttons on every code block, and deep links to any section.

---

## How to read it

Every claim is labelled by source, because the difference matters:

| Label | Meaning |
|---|---|
| **From the docs** | Restates something Salesforce documents. Names, limits, syntax, endpoints and behaviour are sourced from the Agentforce Developer Guide and rewritten in original wording. |
| **Explanation** | Teaching material that is *not* in the official docs — analogies, reasoning about why a feature exists, comparisons, judgement calls. Informed opinion, not documentation. |
| **Watch out** | A limit, a sharp edge, or a mistake that's easy to make and expensive to discover late. |

---

## Suggested starting points

| If you're… | Start at |
|---|---|
| Completely new | **The mental model**, then **Anatomy of an agent** |
| Already clicking around Agentforce Builder | **Flow of control** — the single highest-value page |
| Wiring an agent into your own app | **Agent API → Authentication and setup** |
| Writing your first Apex action | **Apex actions** |
| About to build something real | **Building your own project** |
| Preparing for an interview | **Revision sheet**, then **Interview questions** |

---

## Progress tracking

Tick topics off as you finish them. Progress is stored in your browser's `localStorage`, so it's per-device and private to you — nothing is uploaded anywhere. Your phone and laptop track separately.

---

## Accuracy and staleness

Agentforce ships fast. Some things that were true when this was written:

- Agent **topics** were renamed to **subagents** in April 2026 — no functional change, but the old term still appears in field names like `expectedTopic`.
- Salesforce CLI and its plugins release **weekly**.
- Multi-Agent Orchestration (`connected_subagent`) is **beta**.
- The Agentforce DX testing flow documented here is the **legacy** process; a new Testing Center is in beta.

**Always verify a limit, an API name, or a syntax detail against the official docs before relying on it in production.** Every page links to its sources under *Further reading*.

---

## Technical notes

The site is a single self-contained `.html` file — all CSS, JavaScript, content and data inlined. Deliberate choice: no broken relative paths, no missing-asset errors, works from a USB stick or an email attachment.

- No frameworks, no build tooling, no external requests except Google Fonts (degrades gracefully without them)
- Client-side hash routing (`#/t/topic-id`), so every topic is linkable and the back button works
- Responsive down to mobile; keyboard navigable; respects `prefers-reduced-motion`

---

## Credits and disclaimer

Content derived from the public [Salesforce Agentforce Developer Guide](https://developer.salesforce.com/docs/ai/agentforce/guide) and rewritten in original wording. Salesforce, Agentforce, Apex, Lightning and related marks are trademarks of Salesforce, Inc.

**This is an independent study resource. It is not affiliated with, endorsed by, or published by Salesforce.**
