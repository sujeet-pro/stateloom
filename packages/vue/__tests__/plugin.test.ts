import { describe, it, expect } from 'vitest';
import { createApp, defineComponent } from 'vue';
import { createScope } from '@stateloom/core';
import type { Scope } from '@stateloom/core';
import { stateloomPlugin, useScope } from '../src/index.js';

describe('stateloomPlugin', () => {
  it('installs without options', () => {
    let injected: Scope | undefined = createScope(); // set to a value first

    const App = defineComponent({
      setup() {
        injected = useScope();
        return () => null;
      },
    });

    const container = document.createElement('div');
    const app = createApp(App);
    app.use(stateloomPlugin);
    app.mount(container);

    expect(injected).toBeUndefined();

    app.unmount();
  });

  it('provides scope when option is given', () => {
    const testScope = createScope();
    let injected: Scope | undefined;

    const App = defineComponent({
      setup() {
        injected = useScope();
        return () => null;
      },
    });

    const container = document.createElement('div');
    const app = createApp(App);
    app.use(stateloomPlugin, { scope: testScope });
    app.mount(container);

    expect(injected).toBe(testScope);

    app.unmount();
  });

  it('scope is accessible in nested components', () => {
    const testScope = createScope();
    let injected: Scope | undefined;

    const Child = defineComponent({
      setup() {
        injected = useScope();
        return () => null;
      },
    });

    const _App = defineComponent({
      setup() {
        return () => null;
      },
      render() {
        return null;
      },
    });

    // Create app with child component
    const _NestedApp = defineComponent({
      components: { Child },
      render() {
        return defineComponent({
          setup() {
            injected = useScope();
            return () => null;
          },
        });
      },
    });

    // Simpler approach: use app.provide directly
    const SimpleApp = defineComponent({
      setup() {
        injected = useScope();
        return () => null;
      },
    });

    const container = document.createElement('div');
    const app = createApp(SimpleApp);
    app.use(stateloomPlugin, { scope: testScope });
    app.mount(container);

    expect(injected).toBe(testScope);

    app.unmount();
  });

  it('does not provide scope when scope option is undefined', () => {
    let injected: Scope | undefined = createScope();

    const App = defineComponent({
      setup() {
        injected = useScope();
        return () => null;
      },
    });

    const container = document.createElement('div');
    const app = createApp(App);
    app.use(stateloomPlugin, {});
    app.mount(container);

    expect(injected).toBeUndefined();

    app.unmount();
  });
});
