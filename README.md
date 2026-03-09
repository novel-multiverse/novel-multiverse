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
- `agent-core-service` accepts a real branch continuation contract
- migration bridge notes point back to `novel-copilot`

## First Commands

```bash
pnpm install
pnpm typecheck
pnpm dev:story
pnpm dev:agent-core
```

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
- lightweight agent trace

## Reference Docs

- `docs/plans/2026-03-09-novel-multiverse-implementation-plan.md`
- `../novel-copilot/docs/plans/2026-03-09-novel-multiverse-design.md`
