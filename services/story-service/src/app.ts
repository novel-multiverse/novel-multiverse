import { Hono } from 'hono';
import { z } from 'zod';
import { ContinueBranchRequestSchema } from '@novel-multiverse/agent-protocol';
import {
  BranchSchema,
  BranchRunSchema,
  StoryGraphSchema,
  StoryNodeSchema,
  StorySchema,
  type Branch,
  type BranchRun,
  type Story,
  type StoryNode,
} from '@novel-multiverse/domain-schema';
import { createId, nowIso } from '@novel-multiverse/runtime-kit';

const CreateStoryInputSchema = z.object({
  universeId: z.string().optional(),
  title: z.string().min(1),
  summary: z.string().optional(),
});

const CreateNodeInputSchema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
  parentNodeId: z.string().nullable().optional(),
  nodeType: z.enum(['canonical', 'branch']).default('canonical'),
  worldStateSnapshot: z.record(z.any()).optional(),
  characterStateSnapshot: z.record(z.any()).optional(),
  timelineSnapshot: z.record(z.any()).optional(),
  openLoops: z.array(z.string()).optional(),
  promptContextDigest: z.string().optional(),
});

const CreateForkInputSchema = z.object({
  intent: z.string().min(1),
});

const stories = new Map<string, Story>();
const nodes = new Map<string, StoryNode>();
const branches = new Map<string, Branch>();
const branchRuns = new Map<string, BranchRun>();
const agentLoopBaseUrl = process.env.AGENT_LOOP_BASE_URL || 'http://127.0.0.1:4102';

export const storyApp = new Hono();

storyApp.get('/health', (c) => c.json({ service: 'story-service', ok: true }));

storyApp.post('/stories', async (c) => {
  const payload = CreateStoryInputSchema.parse(await c.req.json());
  const story = StorySchema.parse({
    id: createId('story'),
    universeId: payload.universeId ?? null,
    title: payload.title,
    summary: payload.summary ?? '',
    createdAt: nowIso(),
  });

  stories.set(story.id, story);
  return c.json(story, 201);
});

storyApp.post('/stories/:storyId/nodes', async (c) => {
  const storyId = c.req.param('storyId');
  if (!stories.has(storyId)) {
    return c.json({ error: 'Story not found' }, 404);
  }

  const payload = CreateNodeInputSchema.parse(await c.req.json());
  const node = StoryNodeSchema.parse({
    id: createId('node'),
    storyId,
    parentNodeId: payload.parentNodeId ?? null,
    nodeType: payload.nodeType,
    title: payload.title,
    content: payload.content,
    worldStateSnapshot: payload.worldStateSnapshot ?? {},
    characterStateSnapshot: payload.characterStateSnapshot ?? {},
    timelineSnapshot: payload.timelineSnapshot ?? {},
    openLoops: payload.openLoops ?? [],
    promptContextDigest: payload.promptContextDigest ?? '',
    createdAt: nowIso(),
  });

  nodes.set(node.id, node);
  return c.json(node, 201);
});

storyApp.post('/nodes/:nodeId/forks', async (c) => {
  const sourceNodeId = c.req.param('nodeId');
  const sourceNode = nodes.get(sourceNodeId);
  if (!sourceNode) {
    return c.json({ error: 'Source node not found' }, 404);
  }

  const payload = CreateForkInputSchema.parse(await c.req.json());
  const branch = BranchSchema.parse({
    id: createId('branch'),
    storyId: sourceNode.storyId,
    sourceNodeId,
    currentNodeId: sourceNodeId,
    intent: payload.intent,
    status: 'draft',
    createdAt: nowIso(),
  });

  branches.set(branch.id, branch);
  return c.json(branch, 201);
});

storyApp.get('/branches/:branchId', (c) => {
  const branch = branches.get(c.req.param('branchId'));
  if (!branch) {
    return c.json({ error: 'Branch not found' }, 404);
  }
  return c.json(branch);
});

storyApp.get('/stories/:storyId/graph', (c) => {
  const story = stories.get(c.req.param('storyId'));
  if (!story) {
    return c.json({ error: 'Story not found' }, 404);
  }

  const storyBranches = Array.from(branches.values()).filter((branch) => branch.storyId === story.id);
  const storyBranchIds = new Set(storyBranches.map((branch) => branch.id));

  const graph = StoryGraphSchema.parse({
    story,
    nodes: Array.from(nodes.values()).filter((node) => node.storyId === story.id),
    branches: storyBranches,
    branchRuns: Array.from(branchRuns.values()).filter((run) => storyBranchIds.has(run.branchId)),
  });

  return c.json(graph);
});

storyApp.post('/branches/:branchId/runs', async (c) => {
  const branchId = c.req.param('branchId');
  const branch = branches.get(branchId);
  if (!branch) {
    return c.json({ error: 'Branch not found' }, 404);
  }

  const sourceNode = nodes.get(branch.currentNodeId);
  if (!sourceNode) {
    return c.json({ error: 'Source node not found' }, 404);
  }

  const payload = z.object({
    maxNewNodes: z.number().int().positive().optional(),
    continuityNotes: z.array(z.string()).optional(),
  }).parse(await c.req.json().catch(() => ({})));

  const request = ContinueBranchRequestSchema.parse({
    branchId: branch.id,
    branchIntent: branch.intent,
    maxNewNodes: payload.maxNewNodes ?? 1,
    context: {
      storyId: sourceNode.storyId,
      sourceNodeId: sourceNode.id,
      sourceNodeTitle: sourceNode.title,
      sourceNodeContent: sourceNode.content,
      worldStateSnapshot: sourceNode.worldStateSnapshot,
      characterStateSnapshot: sourceNode.characterStateSnapshot,
      timelineSnapshot: sourceNode.timelineSnapshot,
      openLoops: sourceNode.openLoops,
      promptContextDigest: sourceNode.promptContextDigest,
      continuityNotes: payload.continuityNotes ?? [],
    },
  });

  const response = await fetch(`${agentLoopBaseUrl}/branch-runs`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  const responseBody = await response.json();
  if (!response.ok) {
    return c.json(responseBody, response.status as 400 | 401 | 403 | 404 | 500 | 502);
  }

  const run = BranchRunSchema.parse(responseBody);
  let persistedRun = run;

  if (run.status === 'completed' && run.generatedContent.trim()) {
    const outputNode = StoryNodeSchema.parse({
      id: createId('node'),
      storyId: sourceNode.storyId,
      parentNodeId: sourceNode.id,
      nodeType: 'branch',
      title: run.generatedTitle || `${sourceNode.title} / Branch`,
      content: run.generatedContent,
      worldStateSnapshot: sourceNode.worldStateSnapshot,
      characterStateSnapshot: sourceNode.characterStateSnapshot,
      timelineSnapshot: sourceNode.timelineSnapshot,
      openLoops: sourceNode.openLoops,
      promptContextDigest: `${sourceNode.promptContextDigest || 'branch'}:${run.id}`,
      createdAt: nowIso(),
    });

    nodes.set(outputNode.id, outputNode);
    persistedRun = BranchRunSchema.parse({
      ...run,
      outputNodeId: outputNode.id,
      updatedAt: nowIso(),
    });

    branches.set(branch.id, {
      ...branch,
      currentNodeId: outputNode.id,
      status: 'active',
    });
  } else {
    branches.set(branch.id, {
      ...branch,
      status: 'active',
    });
  }

  branchRuns.set(persistedRun.id, persistedRun);

  return c.json(persistedRun, 202);
});

storyApp.get('/runs/:runId', (c) => {
  const run = branchRuns.get(c.req.param('runId'));
  if (!run) {
    return c.json({ error: 'Run not found' }, 404);
  }
  return c.json(run);
});
