'use client';

import { useSignal, useScopeContext } from '@stateloom/react';
import { pageTitle, visitCount, serverTimestamp } from '@/state/scope-setup';

const sectionStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e0e0e0',
  borderRadius: '8px',
  padding: '1.5rem',
  marginBottom: '1.5rem',
};

/**
 * Client component that reads hydrated scope values.
 * Demonstrates: useScopeContext, useSignal with scoped state.
 *
 * The values were set on the server, serialized, and hydrated on the client
 * via ScopeHydrator -> ScopeProvider.
 */
export function SSRContent() {
  const scope = useScopeContext();
  const title = useSignal(pageTitle);
  const visits = useSignal(visitCount);
  const timestamp = useSignal(serverTimestamp);

  return (
    <section style={sectionStyle}>
      <h2>Client-Hydrated Data</h2>
      <p>These values were hydrated from the server-rendered scope:</p>
      <ul>
        <li>
          <strong>Scope active:</strong> {scope ? 'Yes' : 'No'}
        </li>
        <li>
          <strong>Page Title:</strong> {title}
        </li>
        <li>
          <strong>Visit Count:</strong> {visits}
        </li>
        <li>
          <strong>Server Timestamp:</strong> {timestamp}
        </li>
      </ul>
      <p style={{ color: '#666', fontSize: '0.9rem' }}>
        Refresh the page to see the visit count and timestamp change (they are set randomly on the
        server with each request).
      </p>
    </section>
  );
}
