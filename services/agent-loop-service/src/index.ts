import { serve } from '@hono/node-server';
import { agentLoopApp } from './app.js';

const port = Number(process.env.PORT || 4102);

serve({
  fetch: agentLoopApp.fetch,
  port,
});

console.log(`agent-loop-service listening on http://localhost:${port}`);

