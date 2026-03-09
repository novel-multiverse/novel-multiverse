import { serve } from '@hono/node-server';
import { gatewayApp } from './app.js';

const port = Number(process.env.PORT || 4100);

serve({
  fetch: gatewayApp.fetch,
  port,
});

console.log(`gateway listening on http://localhost:${port}`);

