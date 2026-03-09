import type { AgentTrace, ContinueBranchRequest, ContinueBranchResponse } from '@novel-multiverse/agent-protocol';
import { ContinueBranchResponseSchema } from '@novel-multiverse/agent-protocol';
import { buildContinueBranchPrompt, promptTasks } from '@novel-multiverse/prompt-assets';
import { estimateTokenCount } from '@novel-multiverse/provider-adapters';
import { createId } from '@novel-multiverse/runtime-kit';

function buildTrace(input: ContinueBranchRequest, promptPreview: string): AgentTrace {
  const plannedTools = [
    'query_character_state',
    'query_timeline',
    'design_scene_sequence',
    'write_branch_node',
  ];

  return {
    turns: [
      {
        turnIndex: 0,
        thought: `Interpret branch intent "${input.branchIntent}" against source node state.`,
        toolCalls: [
          {
            tool: 'inspect_source_node_snapshot',
            args: {
              sourceNodeId: input.context.sourceNodeId,
              openLoopCount: input.context.openLoops.length,
            },
            result: `Prepared continuation context with ${estimateTokenCount(promptPreview)} estimated prompt tokens.`,
          },
        ],
        durationMs: 10,
      },
      {
        turnIndex: 1,
        thought: 'Plan one branch continuation beat while preserving continuity notes.',
        toolCalls: plannedTools.slice(0, 3).map((tool) => ({
          tool,
          args: { branchId: input.branchId },
          result: `Planned for branch intent: ${input.branchIntent}`,
        })),
        durationMs: 15,
      },
    ],
    totalTurns: 2,
    totalDurationMs: 25,
    totalToolCalls: 4,
  };
}

function buildOutputPreview(input: ContinueBranchRequest): string {
  const sourceSnippet = input.context.sourceNodeContent.replace(/\s+/g, ' ').slice(0, 120);
  const unresolved = input.context.openLoops[0] ?? 'the next unresolved thread';

  return [
    `Branch ${input.branchId} diverges from "${input.context.sourceNodeTitle}".`,
    `Intent: ${input.branchIntent}.`,
    `It continues from: ${sourceSnippet}${sourceSnippet.length === 120 ? '...' : ''}`,
    `First continuation target: ${unresolved}.`,
  ].join(' ');
}

export function prepareBranchContinuation(input: ContinueBranchRequest): ContinueBranchResponse {
  const promptPreview = buildContinueBranchPrompt({
    branchIntent: input.branchIntent,
    sourceNodeTitle: input.context.sourceNodeTitle,
    sourceNodeContent: input.context.sourceNodeContent,
    openLoops: input.context.openLoops,
    continuityNotes: input.context.continuityNotes,
    promptContextDigest: input.context.promptContextDigest,
  });

  const plannedTools = [
    'query_character_state',
    'query_timeline',
    'design_scene_sequence',
    'write_branch_node',
  ];

  return ContinueBranchResponseSchema.parse({
    runId: createId('run'),
    task: 'continue_branch_from_node',
    status: 'pending',
    outputPreview: buildOutputPreview(input),
    promptPreview: `${promptTasks.continueBranchFromNode.system}\n\n${promptPreview}`,
    plannedTools,
    trace: buildTrace(input, promptPreview),
  });
}

