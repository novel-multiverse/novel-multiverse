import { Hono } from 'hono';
import {
  ContinueBranchRequestSchema,
} from '@novel-multiverse/agent-protocol';
import { prepareBranchContinuation } from './branchContinuation.js';

export const agentCoreApp = new Hono();

agentCoreApp.get('/health', (c) => c.json({ service: 'agent-core-service', ok: true }));

agentCoreApp.post('/tasks/continue-branch', async (c) => {
  const payload = ContinueBranchRequestSchema.parse(await c.req.json());
  const response = await prepareBranchContinuation(payload);
  return c.json(response, 202);
});
