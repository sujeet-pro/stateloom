import { UserProfile } from '../components/UserProfile';
import { CodeBlock } from '../components/CodeBlock';
import stateCode from '../stores/user-atoms.ts?raw';
import componentCode from '../components/UserProfile.tsx?raw';

export function ProfilePage() {
  return (
    <div>
      <div class="sl-page-header">
        <h1>Atom (Jotai-style)</h1>
        <p>
          Bottom-up atoms with derived computations. Each piece of state is independent and
          composable without a central store.
        </p>
        <div class="sl-badges">
          <span class="sl-badge">@stateloom/atom</span>
          <span class="sl-badge">@stateloom/solid</span>
        </div>
      </div>

      <div class="sl-demo-card">
        <UserProfile />
      </div>

      <CodeBlock title="State Definition — stores/user-atoms.ts" code={stateCode} />
      <CodeBlock title="Component — UserProfile.tsx" code={componentCode} />

      <div class="sl-info-box">
        <h3>How it works</h3>
        <ul>
          <li>
            <code>atom(initialValue)</code> creates an independent reactive atom.
          </li>
          <li>
            <code>derived(fn)</code> computes a value from one or more atoms, updating
            automatically.
          </li>
          <li>
            <code>useSignal(atom)</code> bridges each atom to Solid's reactivity via the
            Subscribable interface.
          </li>
        </ul>
      </div>
    </div>
  );
}
