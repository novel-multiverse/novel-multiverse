import { Hono } from 'hono';
import {
  ContinueBranchRequestSchema,
  ContinueBranchResponseSchema,
} from '@novel-multiverse/agent-protocol';
import { promptTasks } from '@novel-multiverse/prompt-assets';
import { createId } from '@novel-multiverse/runtime-kit';

export const agentCoreApp = new Hono();

agentCoreApp.get('/health', (c) => c.json({ service: 'agent-core-service', ok: true }));

agentCoreApp.post('/runs/continue-node', async (c) => {
  const payload = ContinueBranchRequestSchema.parse(await c.req.json());
  const response = ContinueBranchResponseSchema.parse({
    runId: createId('run'),
    task: 'continue_branch_from_node',
    status: 'pending',
    outputPreview: `${promptTasks.continueBranchFromNode.instruction} branch=${payload.branchId}`,
  });

  return c.json(response, 202);
});

