<script lang="ts">
  const EXAMPLES = [
    { title: 'Signals & Computed', to: '/counter', packages: ['@stateloom/core', '@stateloom/svelte'], description: 'Reactive primitives with signal(), computed().' },
    { title: 'Store', to: '/todos', packages: ['@stateloom/store', '@stateloom/svelte'], description: 'Zustand-like single-object store with middleware.' },
    { title: 'Atom', to: '/profile', packages: ['@stateloom/atom', '@stateloom/svelte'], description: 'Jotai-like bottom-up atoms with derived computations.' },
    { title: 'Proxy', to: '/settings', packages: ['@stateloom/proxy', '@stateloom/svelte'], description: 'Valtio-like mutable proxy with automatic tracking.' },
  ];
</script>

<div>
  <div class="sl-page-header">
    <h1>StateLoom + Svelte Examples</h1>
    <p>Interactive examples demonstrating every paradigm with Svelte's store contract.</p>
  </div>
  <div class="sl-home-grid">
    {#each EXAMPLES as ex}
      <a href="#{ex.to}" class="sl-home-card">
        <h3>{ex.title}</h3>
        <p>{ex.description}</p>
        <div class="sl-badges">
          {#each ex.packages as pkg}
            <span class="sl-badge">{pkg}</span>
          {/each}
        </div>
      </a>
    {/each}
  </div>
</div>
