import { ContinueBranchResponseSchema, type ContinueBranchRequest, type ContinueBranchResponse } from '@novel-multiverse/agent-protocol';
import { createId } from '@novel-multiverse/runtime-kit';
import { BranchAgentOrchestrator } from './orchestrator.js';
import { BranchToolExecutor } from './branchToolExecutor.js';
import { ScriptedBranchModelAdapter } from './scriptedBranchModelAdapter.js';

export async function prepareBranchContinuation(input: ContinueBranchRequest): Promise<ContinueBranchResponse> {
  const toolContext = {
    ...input.context,
    branchId: input.branchId,
    branchIntent: input.branchIntent,
    maxNewNodes: input.maxNewNodes,
  };

  const toolExecutor = new BranchToolExecutor(toolContext);
  const modelAdapter = new ScriptedBranchModelAdapter();
  const orchestrator = new BranchAgentOrchestrator(toolContext, toolExecutor, modelAdapter);
  const { draft, trace, promptPreview } = await orchestrator.run();
  const plannedTools = Array.from(new Set(
    trace.turns.flatMap((turn) => turn.toolCalls.map((toolCall) => toolCall.tool)),
  ));

  return ContinueBranchResponseSchema.parse({
    runId: createId('run'),
    task: 'continue_branch_from_node',
    status: 'completed',
    outputPreview: draft.content.slice(0, 240),
    promptPreview,
    plannedTools,
    generatedTitle: draft.title,
    generatedContent: draft.content,
    trace,
  });
}
