import { z } from 'zod';
import { BranchRunStatusSchema } from '@novel-multiverse/domain-schema';

export const AgentTaskSchema = z.enum([
  'plan_story_node',
  'continue_branch_from_node',
  'repair_branch_consistency',
]);

export const ToolDefinitionSchema = z.object({
  name: z.string(),
  description: z.string(),
  parameters: z.record(z.object({
    type: z.string(),
    description: z.string(),
    required: z.boolean().optional(),
    enum: z.array(z.string()).optional(),
  })),
});

export const ToolCallSchema = z.object({
  tool: z.string(),
  args: z.record(z.any()),
});

export const AgentTurnSchema = z.object({
  thought: z.string(),
  toolCalls: z.array(ToolCallSchema).optional(),
  finalOutput: z.string().optional(),
  metadata: z.object({
    confidence: z.number().min(0).max(1),
    phase: z.string(),
  }).optional(),
});

export const AgentTraceTurnSchema = z.object({
  turnIndex: z.number().int().nonnegative(),
  thought: z.string(),
  toolCalls: z.array(z.object({
    tool: z.string(),
    args: z.record(z.any()),
    result: z.string(),
  })),
  durationMs: z.number().nonnegative(),
});

export const AgentTraceSchema = z.object({
  turns: z.array(AgentTraceTurnSchema),
  totalTurns: z.number().int().nonnegative(),
  totalDurationMs: z.number().nonnegative(),
  totalToolCalls: z.number().int().nonnegative(),
});

export const AgentConfigSchema = z.object({
  maxTurns: z.number().int().positive().default(8),
  maxToolCallsPerTurn: z.number().int().positive().default(3),
  enableReaderSimulation: z.boolean().default(true),
  maxAICalls: z.number().int().positive().default(15),
});

export const BranchContinuationContextSchema = z.object({
  storyId: z.string(),
  sourceNodeId: z.string(),
  sourceNodeTitle: z.string(),
  sourceNodeContent: z.string(),
  worldStateSnapshot: z.record(z.any()).default({}),
  characterStateSnapshot: z.record(z.any()).default({}),
  timelineSnapshot: z.record(z.any()).default({}),
  openLoops: z.array(z.string()).default([]),
  promptContextDigest: z.string().default(''),
  continuityNotes: z.array(z.string()).default([]),
});

export const ContinueBranchRequestSchema = z.object({
  branchId: z.string(),
  branchIntent: z.string(),
  maxNewNodes: z.number().int().positive().default(1),
  context: BranchContinuationContextSchema,
});

export const ContinueBranchResponseSchema = z.object({
  runId: z.string(),
  task: AgentTaskSchema,
  status: BranchRunStatusSchema,
  outputPreview: z.string(),
  promptPreview: z.string(),
  plannedTools: z.array(z.string()),
  generatedTitle: z.string(),
  generatedContent: z.string(),
  trace: AgentTraceSchema,
});

export const BranchRunEventSchema = z.object({
  runId: z.string(),
  status: BranchRunStatusSchema,
  detail: z.string(),
  timestamp: z.string(),
});

export type AgentTask = z.infer<typeof AgentTaskSchema>;
export type ToolDefinition = z.infer<typeof ToolDefinitionSchema>;
export type ToolCall = z.infer<typeof ToolCallSchema>;
export type AgentTurn = z.infer<typeof AgentTurnSchema>;
export type AgentTrace = z.infer<typeof AgentTraceSchema>;
export type AgentConfig = z.infer<typeof AgentConfigSchema>;
export type BranchContinuationContext = z.infer<typeof BranchContinuationContextSchema>;
export type ContinueBranchRequest = z.infer<typeof ContinueBranchRequestSchema>;
export type ContinueBranchResponse = z.infer<typeof ContinueBranchResponseSchema>;
export type BranchRunEvent = z.infer<typeof BranchRunEventSchema>;
