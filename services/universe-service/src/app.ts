import { Hono } from 'hono';
import { UniverseSchema } from '@novel-multiverse/domain-schema';
import { createId, nowIso } from '@novel-multiverse/runtime-kit';

const universes = [
  UniverseSchema.parse({
    id: createId('universe'),
    name: 'Primary Multiverse',
    slug: 'primary-multiverse',
    createdAt: nowIso(),
  }),
];

export const universeApp = new Hono();

universeApp.get('/health', (c) => c.json({ service: 'universe-service', ok: true }));
universeApp.get('/universes', (c) => c.json({ items: universes }));

