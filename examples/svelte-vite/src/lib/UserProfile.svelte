<script lang="ts">
  import {
    firstName,
    lastName,
    age,
    fullName$,
    userSummary$,
  } from './stores/user-atoms';
  import { toReadable } from '@stateloom/svelte';

  const firstName$ = toReadable(firstName);
  const lastName$ = toReadable(lastName);
  const age$ = toReadable(age);
</script>

<div class="card">
  <h2>User Profile (atoms + derived)</h2>
  <div class="form-group">
    <label>
      First name:
      <input
        value={$firstName$}
        on:input={(e) => firstName.set(e.currentTarget.value)}
      />
    </label>
    <label>
      Last name:
      <input
        value={$lastName$}
        on:input={(e) => lastName.set(e.currentTarget.value)}
      />
    </label>
    <label>
      Age:
      <input
        type="number"
        value={$age$}
        on:input={(e) => age.set(Number(e.currentTarget.value))}
      />
    </label>
  </div>
  <p>Full name: <strong>{$fullName$}</strong></p>
  <p>Summary: <em>{$userSummary$}</em></p>
</div>
