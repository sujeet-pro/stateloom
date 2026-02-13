import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'StateLoom Next.js SSR Example',
  description: 'Demonstrates StateLoom with Next.js App Router and SSR scope management',
};

const navStyle: React.CSSProperties = {
  display: 'flex',
  gap: '0.5rem',
  marginBottom: '1.5rem',
};

const linkStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '0.5rem 1rem',
  borderRadius: '4px',
  textDecoration: 'none',
  color: '#333',
  background: '#e8e8e8',
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: 'system-ui, -apple-system, sans-serif',
          maxWidth: '800px',
          margin: '0 auto',
          padding: '2rem',
          color: '#1a1a1a',
          background: '#fafafa',
        }}
      >
        <h1 style={{ borderBottom: '2px solid #e0e0e0', paddingBottom: '0.5rem' }}>
          StateLoom + Next.js SSR
        </h1>
        <nav style={navStyle}>
          <a href="/" style={linkStyle}>
            Home
          </a>
          <a href="/counter" style={linkStyle}>
            Counter
          </a>
          <a href="/todos" style={linkStyle}>
            Todos
          </a>
          <a href="/ssr-demo" style={linkStyle}>
            SSR Demo
          </a>
        </nav>
        {children}
      </body>
    </html>
  );
}
