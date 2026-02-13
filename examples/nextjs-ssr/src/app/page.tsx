const sectionStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e0e0e0',
  borderRadius: '8px',
  padding: '1.5rem',
  marginBottom: '1.5rem',
};

export default function HomePage() {
  return (
    <section style={sectionStyle}>
      <h2>StateLoom Next.js SSR Example</h2>
      <p>
        This example demonstrates how to use StateLoom with Next.js 15 App Router for both
        client-side and server-side rendering.
      </p>
      <ul>
        <li>
          <strong>/counter</strong> — Client-side signals with <code>useSignal</code>
        </li>
        <li>
          <strong>/todos</strong> — Store paradigm with <code>useStore</code> and persist middleware
        </li>
        <li>
          <strong>/ssr-demo</strong> — Full SSR lifecycle with scope creation, serialization, and
          client hydration
        </li>
      </ul>
    </section>
  );
}
