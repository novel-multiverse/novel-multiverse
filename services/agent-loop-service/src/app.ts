import { Hono } from 'hono';
import { z } from 'zod';
import { BranchRunSchema } from '@novel-multiverse/domain-schema';
import { createId, nowIso } from '@novel-multiverse/runtime-kit';

const StartRunInputSchema = z.object({
  branchId: z.string(),
  sourceNodeId: z.string(),
});

const runs = new Map<string, ReturnType<typeof BranchRunSchema.parse>>();

export const agentLoopApp = new Hono();

agentLoopApp.get('/health', (c) => c.json({ service: 'agent-loop-service', ok: true }));

agentLoopApp.post('/branch-runs', async (c) => {
  const payload = StartRunInputSchema.parse(await c.req.json());
  const now = nowIso();
  const run = BranchRunSchema.parse({
    id: createId('run'),
    branchId: payload.branchId,
    sourceNodeId: payload.sourceNodeId,
    status: 'pending',
    outputNodeId: null,
    traceId: null,
    createdAt: now,
    updatedAt: now,
  });

  runs.set(run.id, run);
  return c.json(run, 202);
});

agentLoopApp.get('/branch-runs/:runId', (c) => {
  const run = runs.get(c.req.param('runId'));
  if (!run) {
    return c.json({ error: 'Run not found' }, 404);
  }
  return c.json(run);
});

