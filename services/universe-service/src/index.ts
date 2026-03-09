import { serve } from '@hono/node-server';
import { universeApp } from './app.js';

const port = Number(process.env.PORT || 4104);

serve({
  fetch: universeApp.fetch,
  port,
});

console.log(`universe-service listening on http://localhost:${port}`);

