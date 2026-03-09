import { z } from 'zod';

export const NodeTypeSchema = z.enum(['canonical', 'branch']);
export const BranchStatusSchema = z.enum(['draft', 'active', 'archived']);
export const BranchRunStatusSchema = z.enum(['pending', 'running', 'failed', 'completed', 'canceled']);

export const UniverseSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  createdAt: z.string(),
});

export const StorySchema = z.object({
  id: z.string(),
  universeId: z.string().nullable(),
  title: z.string(),
  summary: z.string().default(''),
  createdAt: z.string(),
});

export const StoryNodeSchema = z.object({
  id: z.string(),
  storyId: z.string(),
  parentNodeId: z.string().nullable(),
  nodeType: NodeTypeSchema,
  title: z.string(),
  content: z.string(),
  worldStateSnapshot: z.record(z.any()).default({}),
  characterStateSnapshot: z.record(z.any()).default({}),
  timelineSnapshot: z.record(z.any()).default({}),
  openLoops: z.array(z.string()).default([]),
  promptContextDigest: z.string().default(''),
  createdAt: z.string(),
});

export const BranchSchema = z.object({
  id: z.string(),
  storyId: z.string(),
  sourceNodeId: z.string(),
  currentNodeId: z.string(),
  intent: z.string(),
  status: BranchStatusSchema.default('draft'),
  createdAt: z.string(),
});

export const BranchRunSchema = z.object({
  id: z.string(),
  branchId: z.string(),
  sourceNodeId: z.string(),
  status: BranchRunStatusSchema,
  outputNodeId: z.string().nullable(),
  traceId: z.string().nullable(),
  task: z.string().nullable().default(null),
  outputPreview: z.string().default(''),
  promptPreview: z.string().default(''),
  plannedTools: z.array(z.string()).default([]),
  generatedTitle: z.string().default(''),
  generatedContent: z.string().default(''),
  trace: z.unknown().nullable().default(null),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const StoryGraphSchema = z.object({
  story: StorySchema,
  nodes: z.array(StoryNodeSchema),
  branches: z.array(BranchSchema),
  branchRuns: z.array(BranchRunSchema),
});

export type Universe = z.infer<typeof UniverseSchema>;
export type Story = z.infer<typeof StorySchema>;
export type StoryNode = z.infer<typeof StoryNodeSchema>;
export type Branch = z.infer<typeof BranchSchema>;
export type BranchRun = z.infer<typeof BranchRunSchema>;
export type StoryGraph = z.infer<typeof StoryGraphSchema>;
