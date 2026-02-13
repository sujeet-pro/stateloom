# Skill: /write-tests

Write or expand test coverage for `@stateloom/*` packages.

## When to Use

- Adding tests for uncovered code
- Expanding test coverage for edge cases
- Writing tests for a new feature
- Achieving the 95% coverage target
- Command: `/write-tests <package-or-file>`

## Required Reading (MUST read before starting)

1. `docs/contributing/testing-guidelines.md` — Testing standards, coverage targets, patterns
2. The target package's source code (all files in `src/`)
3. The target package's existing tests (all files in `__tests__/`)

## Workflow

### 1. Assess current coverage

```bash
pnpm turbo run test --filter=@stateloom/<package> -- --coverage
```

Identify:

- Files with less than 95% coverage
- Uncovered branches and edge cases
- Missing test files

### 2. Read the source code

Before writing any tests:

- Read every source file in the package
- Understand the public API and internal logic
- Identify edge cases, error paths, and boundary conditions
- Map dependencies between modules

### 3. Plan test coverage

For each uncovered area, plan tests in these categories:

| Category                 | What to Test                                                   |
| ------------------------ | -------------------------------------------------------------- |
| **Happy path**           | Basic usage, common patterns, expected inputs                  |
| **Edge cases**           | Empty inputs, boundary values, max sizes, null/undefined       |
| **Error conditions**     | Invalid arguments, missing dependencies, type mismatches       |
| **Reactivity**           | Subscription notification order, batching, glitch-free updates |
| **Diamond dependencies** | A→B, A→C, B+C→D — D should update once, not twice              |
| **Cleanup/Memory**       | Unsubscribe removes listeners, GC of unused atoms, scope reset |
| **Async**                | Promise resolution, rejection, cancellation, race conditions   |
| **SSR/Scope**            | Scope isolation, serialization, hydration, cross-scope safety  |
| **TypeScript types**     | Type inference, generic constraints, conditional types         |
| **Integration**          | Cross-module interactions within the package                   |

### 4. Write tests

#### Test File Structure

```typescript
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('<module-name>', () => {
  describe('<function-name>', () => {
    it('returns initial value', () => {
      // Arrange
      const s = signal(42);
      // Act
      const value = s.get();
      // Assert
      expect(value).toBe(42);
    });

    it('handles edge case: empty input', () => {
      /* ... */
    });
    it('throws on invalid argument', () => {
      /* ... */
    });
  });
});
```

#### Test Naming

- Use descriptive `it` strings that read as sentences
- Format: `it('<verb>s <what> when <condition>')` or `it('<verb>s <what>')`
- Examples:
  - `it('returns initial value')`
  - `it('notifies subscribers when value changes')`
  - `it('does not notify when value is equal via Object.is')`
  - `it('throws TypeError when called without arguments')`

#### Mocking

```typescript
// Mock functions
const listener = vi.fn();
signal.subscribe(listener);
expect(listener).toHaveBeenCalledTimes(1);
expect(listener).toHaveBeenCalledWith(expectedValue);

// Mock timers (for batching/scheduling)
vi.useFakeTimers();
// ...
vi.runAllTimers();
vi.useRealTimers();

// Spy on methods
const spy = vi.spyOn(storage, 'setItem');
```

#### Reactivity Testing Patterns

```typescript
// Test subscription notification
it('notifies subscribers on set', () => {
  const s = signal(0);
  const values: number[] = [];
  s.subscribe((v) => values.push(v));
  s.set(1);
  s.set(2);
  expect(values).toEqual([1, 2]);
});

// Test computed memoization
it('does not recompute when dependencies are unchanged', () => {
  const s = signal(0);
  const computeFn = vi.fn(() => s.get() * 2);
  const c = computed(computeFn);
  c.get();
  c.get();
  expect(computeFn).toHaveBeenCalledTimes(1);
});

// Test diamond dependency (glitch-free)
it('handles diamond dependencies without glitches', () => {
  const a = signal(0);
  const b = computed(() => a.get() + 1);
  const c = computed(() => a.get() + 2);
  const d = computed(() => b.get() + c.get());

  const values: number[] = [];
  effect(() => values.push(d.get()));

  a.set(1);
  // d should see consistent state: b=2, c=3 → d=5
  // Not intermediate: b=2, c=2 → d=4
  expect(values).toEqual([3, 5]); // initial (0+1 + 0+2 = 3), then update (1+1 + 1+2 = 5)
});

// Test batching
it('coalesces notifications in batch', () => {
  const a = signal(0);
  const b = signal(0);
  const listener = vi.fn();
  effect(() => {
    listener(a.get() + b.get());
  });
  listener.mockClear();

  batch(() => {
    a.set(1);
    b.set(1);
  });

  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener).toHaveBeenCalledWith(2);
});

// Test cleanup
it('stops notifying after unsubscribe', () => {
  const s = signal(0);
  const listener = vi.fn();
  const unsub = s.subscribe(listener);
  unsub();
  s.set(1);
  expect(listener).not.toHaveBeenCalled();
});
```

#### Type Testing

```typescript
import { expectTypeOf } from 'vitest';

describe('type inference', () => {
  it('infers Signal<number> from numeric initial value', () => {
    const s = signal(42);
    expectTypeOf(s.get()).toEqualTypeOf<number>();
  });

  it('infers ReadonlySignal from computed', () => {
    const s = signal(0);
    const c = computed(() => s.get().toString());
    expectTypeOf(c.get()).toEqualTypeOf<string>();
    // @ts-expect-error — computed should not have set
    expectTypeOf(c).not.toHaveProperty('set');
  });
});
```

### 5. Run and validate

```bash
# Run tests with coverage
pnpm turbo run test --filter=@stateloom/<package> -- --coverage

# Verify coverage thresholds
# statements: 95%, branches: 95%, functions: 95%, lines: 95%
```

If coverage is below threshold:

1. Identify uncovered lines/branches
2. Write additional tests
3. Re-run until thresholds are met

### 6. Cascading test check

When a package's API changes, also check and update test cases in dependent packages that import from this package:

- Identify dependents: search `packages/*/package.json` for references to the changed package
- Run their tests: `pnpm turbo run test --filter=@stateloom/<dependent>`
- Update any test assertions that rely on changed behavior

### 7. Final check

```bash
pnpm turbo run typecheck --filter=@stateloom/<package>
pnpm turbo run lint --filter=@stateloom/<package>
```

## Output Checklist

- [ ] Test files mirror source file structure
- [ ] Happy path covered for all public API functions
- [ ] Edge cases covered (empty, null, boundary, max)
- [ ] Error conditions tested
- [ ] Reactivity tested (subscriptions, batching, diamond deps)
- [ ] Cleanup tested (unsubscribe, dispose, GC)
- [ ] Type inference tested with `expectTypeOf`
- [ ] Coverage meets 95% threshold (statements, branches, functions, lines)
- [ ] All tests pass
- [ ] Typecheck passes
- [ ] Lint passes
