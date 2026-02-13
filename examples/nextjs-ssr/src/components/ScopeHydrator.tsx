'use client';

import type { ReactNode } from 'react';
import { ScopeProvider } from '@stateloom/react';
import { createScope } from '@stateloom/core';
import { pageTitle, visitCount, serverTimestamp } from '@/state/scope-setup';

type ScopeHydratorProps = {
  readonly scopeData: {
    readonly title: string;
    readonly visits: number;
    readonly timestamp: string;
  };
  readonly children: ReactNode;
};

/**
 * Client-side hydration component.
 * Takes serialized scope data from the server and creates a client-side scope.
 * This bridges the SSR lifecycle: server scope -> serialized data -> client scope.
 */
export function ScopeHydrator({ scopeData, children }: ScopeHydratorProps) {
  const scope = createScope();

  // Hydrate the client scope with server-rendered values
  scope.set(pageTitle, scopeData.title);
  scope.set(visitCount, scopeData.visits);
  scope.set(serverTimestamp, scopeData.timestamp);

  return <ScopeProvider scope={scope}>{children}</ScopeProvider>;
}
