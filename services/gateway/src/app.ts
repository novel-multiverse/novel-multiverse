import { Hono } from 'hono';

export const gatewayApp = new Hono();

gatewayApp.get('/health', (c) => c.json({ service: 'gateway', ok: true }));

gatewayApp.get('/', (c) =>
  c.json({
    name: 'novel-multiverse gateway',
    services: {
      agentCore: 'http://localhost:4101',
      agentLoop: 'http://localhost:4102',
      story: 'http://localhost:4103',
      universe: 'http://localhost:4104',
    },
  }),
);

