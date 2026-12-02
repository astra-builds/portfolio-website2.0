# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev                          # Vite dev server
npm run build                        # production build → dist/ (single self-contained index.html)
npm run preview                      # serve the built dist/
npm test                             # Vitest in watch mode (jsdom, globals enabled)
npx vitest run                       # run all tests once
npx vitest run src/agents/groq.test.ts   # single test file
npx vitest run -t "parses a kind"        # single test by name
npx tsc --noEmit                     # type-check (no separate lint script; tsconfig is strict + noUnused*)
```

## Stack

React 19 + TypeScript + Vite 7 + Tailwind v4 (via `@tailwindcss/vite`). `vite-plugin-singlefile` inlines all JS/CSS into one `dist/index.html`. Path alias `@/` → `src/`. Most styling lives in hand-written CSS in `src/index.css` (class names like `.statusbar`, `.agent-cursor`, `.built`), not Tailwind utilities.

## Architecture

Single-page personal portfolio for an Agentic AI Engineer. `App.tsx` renders the sections in order: Hero, Work, Toolbelt (skills), Lab, Research, Path (experience), Awards, Education, Manifesto, Contact. All content is static data in `src/data.ts` (`PROJECTS` with per-project `flow` pipelines, `EXPERIENCE`, `EDUCATION`, `CERTS`, `AWARDS`, `RESEARCH`, `SKILLS`, Lab `SCENARIOS`); components only render it. Each skill's `usedIn` holds ids that must exist in the derived `EVIDENCE` map (`src/sections.test.tsx` checks this). Sections use the shared `SectionHead`; full-width chapters use `.band .band-ink` / `.band-paper2` wrappers around `.wrap.section`.

Design concept: the intro shows agents *building* the page, and later sections show them *working* (project pipelines that run, a tool registry with call traces, an eval-style leaderboard, a "training run" for education). Visuals should carry real information about the person, not decoration.

### Intro "agents build the page" choreography

The signature feature spans several files and must be kept in sync:

- `src/agents/engine.ts` — `Engine` creates fake multi-colored cursors (one per `AGENTS` entry) as DOM overlays in an `.agent-layer` appended to `<body>`, and animates them "building" elements. It locates targets with `document.querySelector('[data-build="<id>"]')` and adds the `.built` class when done.
- `src/agents/plan.ts` — `PLAN` maps each agent id to a delayed queue of tasks; all queues run concurrently. Each task's `id` must match a `data-build="..."` attribute somewhere in the components; `mode` (drag/click/type/carry) picks the cursor motion and `fx` sets the reveal animation.
- `src/index.css` — while `html.intro` is set, `[data-build]:not(.built)` is hidden; `.built[data-fx="..."]` rules play the reveal animations. Reduced-motion disables them.
- `App.tsx` — owns the engine lifecycle: adds `html.intro`, runs `PLAN`, shows the status bar/log, has a 16s failsafe `skip()`, and skips immediately under `prefers-reduced-motion`. `engine.setAmbient` (Nav toggle) and `engine.gather` (Contact) drive post-intro cursor behavior; the hero orb absorbs cursors at the end.

After the intro, `engine.swarm(targets)` calls the cursors back: `Work.tsx` passes the `.sd-card` nodes of the open project's `SystemDiagram` so each agent lands on a pipeline step (timed to the CSS `--step` of `.sd.go`), then they fade out. The ambient `life()` loop yields while `engine.swarming` is true.

Global CSS class names can collide: the Lab's run button owns `.run`, which is why the diagram's running state is `.sd.go`. The Tailwind/lightningcss build also breaks CSS shorthands containing `var()` (e.g. `background:` or `animation:` with `calc(var(...))`), so use longhand properties there.

When adding/renaming a buildable element, update the `data-build` attribute, the `PLAN` entry, and (if new) any `data-fx` together — a missing target leaves the element invisible until the failsafe fires.

### Lab: Agent Forge (bring-your-own-key)

Visitors describe an agent in one sentence, tune it, and chat with it.
- `src/agents/forge.ts`: `AgentSpec`, `Dials`, the six `PRESETS`, `buildSystemPrompt` (fixed guardrails + persona + dial-driven lines; the X-ray in `AgentCard.tsx` diffs it line by line), `forgeLive` (Groq JSON mode) / `forgeOffline`, `sanitizeSpec`, and share links (`#agent=<base64url>` in the URL hash; never contains the key).
- `src/agents/tools.ts`: real browser-side tools: `about_kamrul` (keyword search over `src/data.ts`), `calculator` (safe parser, no `eval`), `clock`. The guardrail tells the model that facts about Kamrul come only from `about_kamrul`.
- `src/agents/chat.ts`: `runTurn` is the agent loop (stream → tool calls → `execTools` → stream again, max 3 tool rounds). `execTools` also implements "break a tool" (first call fails, then a retry row).
- `src/agents/demoBrain.ts`: the no-key fallback. Scripted replies per preset, but tool calls go through the same `execTools`, so traces and data are real.
- `src/agents/groq.ts`: key storage in `localStorage` (`portfolio.groq.key`) and `streamChat` (SSE, collects streamed `tool_calls`). Requests go straight from the browser to Groq; no key is bundled.
- UI: `Lab.tsx` owns the state; `Forge.tsx` (left column), `AgentCard.tsx` (fields carry `data-field` so `engine.swarm` can target them), `AgentChat.tsx`.
- The hero's looping trace (`HeroTrace` in `Trace.tsx`) still replays the scripted `SCENARIOS` in `data.ts`.

## Repo notes

- `Desktop/agentic-ai-engineer-portfolio/` is an accidentally committed, **stale** copy of the project (no `groq.ts`, older components). Do not edit it; the real source is the top-level `src/`.
- `projects.txt`, `Profile.pdf`, and `SOCIAL_LINKS_*.md` are reference material for the content in `src/data.ts`.
