import { z } from 'zod';
import { BranchRunStatusSchema } from '@novel-multiverse/domain-schema';

export const AgentTaskSchema = z.enum([
  'plan_story_node',
  'continue_branch_from_node',
  'repair_branch_consistency',
]);

export const ContinueBranchRequestSchema = z.object({
  branchId: z.string(),
  sourceNodeId: z.string(),
  branchIntent: z.string(),
  maxNewNodes: z.number().int().positive().default(1),
});

export const ContinueBranchResponseSchema = z.object({
  runId: z.string(),
  task: AgentTaskSchema,
  status: BranchRunStatusSchema,
  outputPreview: z.string(),
});

export const BranchRunEventSchema = z.object({
  runId: z.string(),
  status: BranchRunStatusSchema,
  detail: z.string(),
  timestamp: z.string(),
});

export type AgentTask = z.infer<typeof AgentTaskSchema>;
export type ContinueBranchRequest = z.infer<typeof ContinueBranchRequestSchema>;
export type ContinueBranchResponse = z.infer<typeof ContinueBranchResponseSchema>;
export type BranchRunEvent = z.infer<typeof BranchRunEventSchema>;

