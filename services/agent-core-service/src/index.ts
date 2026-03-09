import { serve } from '@hono/node-server';
import { agentCoreApp } from './app.js';

const port = Number(process.env.PORT || 4101);

serve({
  fetch: agentCoreApp.fetch,
  port,
});

console.log(`agent-core-service listening on http://localhost:${port}`);

