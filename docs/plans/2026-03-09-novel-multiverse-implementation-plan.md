# Novel Multiverse Implementation Plan

## Objective

Turn the approved launch design into a working Phase 1 scaffold that can evolve into a real forkable narrative platform.

## Milestone Order

1. Bootstrap monorepo and shared package boundaries
2. Stabilize schemas for story graph and branch runs
3. Build service skeletons for `story`, `agent-core`, `agent-loop`, `gateway`, and `universe`
4. Extract provider and agent execution logic from `novel-copilot`
5. Replace in-memory service state with persistent storage
6. Add thin `studio-web` and `reader-web` flows
7. Demo canonical node -> fork branch -> AI continuation

## Week 1 Deliverables

- root workspace config
- package manifests
- shared TypeScript base config
- initial schemas
- service health endpoints
- implementation notes for extraction from `novel-copilot`

## Next Engineering Tasks

### Extraction

- move provider abstraction into `packages/provider-adapters`
- move retry, fallback, and tracing primitives into `packages/runtime-kit`
- extract agent contracts from `src/agent/*.ts`

### Story Graph

- replace in-memory maps in `story-service` with persistent tables
- define graph query DTOs for canonical and branch paths
- validate stable `StoryNode` snapshot completeness

### Agent Runtime

- wire `agent-loop-service` to call `agent-core-service`
- introduce real run persistence and async state updates
- convert chapter-specific tasks into `continue_branch_from_node` style contracts

### Product Surface

- build `studio-web` for story and node creation
- build `reader-web` for graph view and branch actions
- expose fork and branch-run actions through `gateway`

