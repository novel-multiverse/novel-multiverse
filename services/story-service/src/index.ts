import { serve } from '@hono/node-server';
import { storyApp } from './app.js';

const port = Number(process.env.PORT || 4103);

serve({
  fetch: storyApp.fetch,
  port,
});

console.log(`story-service listening on http://localhost:${port}`);

