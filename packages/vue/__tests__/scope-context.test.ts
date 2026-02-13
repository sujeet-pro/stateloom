import { describe, it, expect } from 'vitest';
import { createApp, defineComponent, h } from 'vue';
import { createScope } from '@stateloom/core';
import type { Scope } from '@stateloom/core';
import { provideScope, useScope, ScopeProvider, SCOPE_KEY } from '../src/scope-context.js';

describe('provideScope / useScope', () => {
  it('provides and injects a scope', () => {
    const testScope = createScope();
    let injected: Scope | undefined;

    const Child = defineComponent({
      setup() {
        injected = useScope();
        return () => null;
      },
    });

    const Parent = defineComponent({
      setup() {
        provideScope(testScope);
        return () => h(Child);
      },
    });

    const container = document.createElement('div');
    const app = createApp(Parent);
    app.mount(container);

    expect(injected).toBe(testScope);

    app.unmount();
  });

  it('returns undefined when no scope is provided', () => {
    let injected: Scope | undefined = createScope(); // set to a value first

    const Child = defineComponent({
      setup() {
        injected = useScope();
        return () => null;
      },
    });

    const container = document.createElement('div');
    const app = createApp(Child);
    app.mount(container);

    expect(injected).toBeUndefined();

    app.unmount();
  });

  it('child scope overrides parent scope', () => {
    const parentScope = createScope();
    const childScope = createScope();
    let injectedInChild: Scope | undefined;

    const GrandChild = defineComponent({
      setup() {
        injectedInChild = useScope();
        return () => null;
      },
    });

    const Child = defineComponent({
      setup() {
        provideScope(childScope);
        return () => h(GrandChild);
      },
    });

    const Parent = defineComponent({
      setup() {
        provideScope(parentScope);
        return () => h(Child);
      },
    });

    const container = document.createElement('div');
    const app = createApp(Parent);
    app.mount(container);

    expect(injectedInChild).toBe(childScope);

    app.unmount();
  });
});

describe('ScopeProvider', () => {
  it('provides scope to children', () => {
    const testScope = createScope();
    let injected: Scope | undefined;

    const Child = defineComponent({
      setup() {
        injected = useScope();
        return () => null;
      },
    });

    const App = defineComponent({
      setup() {
        return () => h(ScopeProvider, { scope: testScope }, () => h(Child));
      },
    });

    const container = document.createElement('div');
    const app = createApp(App);
    app.mount(container);

    expect(injected).toBe(testScope);

    app.unmount();
  });

  it('renders slot content', () => {
    const testScope = createScope();

    const App = defineComponent({
      setup() {
        return () =>
          h(ScopeProvider, { scope: testScope }, () => h('div', { id: 'child' }, 'Hello'));
      },
    });

    const container = document.createElement('div');
    const app = createApp(App);
    app.mount(container);

    expect(container.querySelector('#child')?.textContent).toBe('Hello');

    app.unmount();
  });

  it('renders nothing when no slot is provided', () => {
    const testScope = createScope();

    const App = defineComponent({
      setup() {
        return () => h(ScopeProvider, { scope: testScope });
      },
    });

    const container = document.createElement('div');
    const app = createApp(App);
    app.mount(container);

    // Should mount without errors
    expect(container.innerHTML).toBe('<!---->');

    app.unmount();
  });

  it('SCOPE_KEY is a symbol', () => {
    expect(typeof SCOPE_KEY).toBe('symbol');
  });
});
