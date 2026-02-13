import { runInScope, serializeScope } from '@stateloom/core';
import { redisStorage } from '@stateloom/persist-redis';
import { persist } from '@stateloom/persist';
import {
  serverScope,
  pageTitle,
  visitCount,
  serverTimestamp,
  mockRedisClient,
} from '@/state/scope-setup';
import { ScopeHydrator } from '@/components/ScopeHydrator';
import { SSRContent } from './ssr-content';

/**
 * Server Component demonstrating the full SSR lifecycle:
 *
 * 1. Fork a per-request scope from the server scope
 * 2. Initialize scoped state (simulating server-side data fetching)
 * 3. Serialize scope data for client transfer
 * 4. Hydrate client scope via ScopeProvider
 *
 * Also demonstrates @stateloom/persist-redis integration with a mock client.
 */
export default async function SSRDemoPage() {
  // 1. Fork a per-request scope
  const reqScope = serverScope.fork();

  // 2. Initialize scoped state within the scope context
  runInScope(reqScope, () => {
    reqScope.set(pageTitle, 'SSR Demo Page');
    reqScope.set(visitCount, Math.floor(Math.random() * 1000));
    reqScope.set(serverTimestamp, new Date().toISOString());
  });

  // 3. Demonstrate Redis storage integration (mock)
  const redisStore = redisStorage({
    client: mockRedisClient,
    prefix: 'stateloom:ssr:',
    ttl: 3600,
  });

  // Store some data via Redis adapter (simulating server-side cache)
  const _persistMw = persist<{ cached: boolean }>({
    key: 'ssr-cache',
    storage: redisStore,
  });

  // Write a value to demonstrate the adapter works
  await redisStore.setItem(
    'ssr-cache',
    JSON.stringify({
      state: { cached: true },
      version: 0,
    }),
  );

  const cachedValue = await redisStore.getItem('ssr-cache');

  // 4. Serialize scope data for client hydration
  const scopeData = {
    title: reqScope.get(pageTitle),
    visits: reqScope.get(visitCount),
    timestamp: reqScope.get(serverTimestamp),
    serialized: serializeScope(reqScope),
    redisCachedValue: cachedValue,
    scopeId: reqScope.id,
  };

  // 5. Clean up the server scope
  serverScope.dispose(reqScope.id);

  return (
    <div>
      <p style={{ color: '#666', marginBottom: '1rem' }}>
        This page demonstrates the full SSR lifecycle: server scope creation, state initialization,
        serialization, and client-side hydration via <code>ScopeProvider</code>.
      </p>

      <section style={sectionStyle}>
        <h2>Server-Rendered Data</h2>
        <p>These values were set on the server and serialized for the client:</p>
        <ul>
          <li>
            <strong>Scope ID:</strong> {scopeData.scopeId}
          </li>
          <li>
            <strong>Title:</strong> {scopeData.title}
          </li>
          <li>
            <strong>Visit Count:</strong> {scopeData.visits}
          </li>
          <li>
            <strong>Server Timestamp:</strong> {scopeData.timestamp}
          </li>
          <li>
            <strong>Serialized Scope:</strong> <code>{JSON.stringify(scopeData.serialized)}</code>
          </li>
          <li>
            <strong>Redis Cached Value:</strong> <code>{scopeData.redisCachedValue ?? 'null'}</code>
          </li>
        </ul>
      </section>

      <ScopeHydrator scopeData={scopeData}>
        <SSRContent />
      </ScopeHydrator>
    </div>
  );
}

const sectionStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e0e0e0',
  borderRadius: '8px',
  padding: '1.5rem',
  marginBottom: '1.5rem',
};
