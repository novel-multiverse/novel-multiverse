# Novel Multiverse

`novel-multiverse` is the launch repository for the next system evolved from `novel-copilot`.

Phase 1 goal:

Build a minimal forkable narrative platform where a canonical story node can be forked into a branch and continued by AI.

## Workspace Layout

```text
apps/
  studio-web
  reader-web
services/
  gateway
  agent-core-service
  agent-loop-service
  story-service
  universe-service
packages/
  domain-schema
  agent-protocol
  provider-adapters
  runtime-kit
  prompt-assets
  copilot-bridge
infra/
docs/
```

## Current Status

This repository is the bootstrap baseline.

- monorepo structure is in place
- core service boundaries are explicit
- story graph and branch run schemas are defined
- service entrypoints are scaffolded
- `agent-core-service` runs a real ReAct-style branch continuation loop
- `story-service -> agent-loop-service -> agent-core-service` branch-run chain is wired
- completed branch runs persist a real branch node and advance the branch pointer
- `studio-web` and `reader-web` are now runnable Vite demos on top of the branch flow
- migration bridge notes point back to `novel-copilot`

## First Commands

```bash
pnpm install
pnpm typecheck
pnpm dev:story
pnpm dev:agent-loop
pnpm dev:agent-core
pnpm dev:studio
pnpm dev:reader
```

## AI Runtime Config

`agent-core-service` will use a real provider-backed adapter when these env vars are present:

```bash
NMV_AI_PROVIDER=
NMV_AI_MODEL=
NMV_AI_API_KEY=
NMV_AI_BASE_URL=
```

If they are missing, the service falls back to the built-in scripted adapter so the branch runtime remains runnable during bootstrap.

## First Working Endpoint

`agent-core-service` now exposes:

`POST /tasks/continue-branch`

Example payload:

```json
{
  "branchId": "branch_demo",
  "branchIntent": "Let the protagonist stay and investigate the truth",
  "context": {
    "storyId": "story_demo",
    "sourceNodeId": "node_1",
    "sourceNodeTitle": "Night Departure",
    "sourceNodeContent": "The protagonist stands on the platform and realizes everyone expects him to leave the city.",
    "openLoops": [
      "Who sent the anonymous letter?",
      "Why did the mentor disappear?"
    ],
    "promptContextDigest": "canon-node-1"
  }
}
```

It currently returns:

- a normalized run id
- prompt preview
- planned tool sequence
- generated branch content
- real tool-loop trace

## Wired Flow

The current minimal end-to-end flow is:

1. `POST /stories`
2. `POST /stories/:storyId/nodes`
3. `POST /nodes/:nodeId/forks`
4. `POST /branches/:branchId/runs`

The last step now triggers:

- `story-service` to assemble branch continuation context
- `agent-loop-service` to manage the run record
- `agent-core-service` to run a real orchestrator, execute tools, and generate branch content
- `story-service` to persist the generated result as a new branch node and move the branch forward

## Demo Surfaces

- `studio-web`: an industrial control-room UI for creating stories, anchoring canon nodes, forking branches, and launching runs
- `reader-web`: an editorial reading wall for inspecting canon nodes, branch nodes, branch pointers, and the latest generated output

Current note:

- the orchestrator and tool execution are real
- the provider-backed adapter is available through `NMV_AI_*` env vars, with scripted fallback when absent

## Reference Docs

- `docs/plans/2026-03-09-novel-multiverse-implementation-plan.md`
- `../novel-copilot/docs/plans/2026-03-09-novel-multiverse-design.md`
