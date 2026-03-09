import { Hono } from 'hono';
import {
  ContinueBranchRequestSchema,
  ContinueBranchResponseSchema,
} from '@novel-multiverse/agent-protocol';
import { BranchRunSchema } from '@novel-multiverse/domain-schema';
import { createId, nowIso } from '@novel-multiverse/runtime-kit';

const runs = new Map<string, ReturnType<typeof BranchRunSchema.parse>>();
const agentCoreBaseUrl = process.env.AGENT_CORE_BASE_URL || 'http://127.0.0.1:4101';

export const agentLoopApp = new Hono();

agentLoopApp.get('/health', (c) => c.json({ service: 'agent-loop-service', ok: true }));

agentLoopApp.post('/branch-runs', async (c) => {
  const payload = ContinueBranchRequestSchema.parse(await c.req.json());
  const now = nowIso();
  const runId = createId('run');
  const pendingRun = BranchRunSchema.parse({
    id: runId,
    branchId: payload.branchId,
    sourceNodeId: payload.context.sourceNodeId,
    status: 'pending',
    outputNodeId: null,
    traceId: null,
    task: null,
    outputPreview: '',
    promptPreview: '',
    plannedTools: [],
    generatedTitle: '',
    generatedContent: '',
    trace: null,
    createdAt: now,
    updatedAt: now,
  });

  runs.set(pendingRun.id, pendingRun);

  try {
    const response = await fetch(`${agentCoreBaseUrl}/tasks/continue-branch`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`agent-core-service returned ${response.status}`);
    }

    const continuation = ContinueBranchResponseSchema.parse(await response.json());
    const runningRun = BranchRunSchema.parse({
      ...pendingRun,
      status: continuation.status,
      traceId: continuation.runId,
      task: continuation.task,
      outputPreview: continuation.outputPreview,
      promptPreview: continuation.promptPreview,
      plannedTools: continuation.plannedTools,
      generatedTitle: continuation.generatedTitle,
      generatedContent: continuation.generatedContent,
      trace: continuation.trace,
      updatedAt: nowIso(),
    });

    runs.set(runningRun.id, runningRun);
    return c.json(runningRun, 202);
  } catch (error) {
    const failedRun = BranchRunSchema.parse({
      ...pendingRun,
      status: 'failed',
      outputPreview: (error as Error).message,
      updatedAt: nowIso(),
    });

    runs.set(failedRun.id, failedRun);
    return c.json(failedRun, 502);
  }
});

agentLoopApp.get('/branch-runs/:runId', (c) => {
  const run = runs.get(c.req.param('runId'));
  if (!run) {
    return c.json({ error: 'Run not found' }, 404);
  }
  return c.json(run);
});
