import type { ComponentType } from 'react';

type ComponentModule = Record<string, ComponentType>;

const modules = import.meta.glob('./mockups/**/*.tsx', { eager: true }) as Record<string, ComponentModule>;
const path = window.location.hash.replace(/^#\/?/, '').replace(/\/$/, '');
const key = `./mockups/${path}.tsx`;
const exportName = path.split('/').pop() ?? '';
const component = modules[key]?.[exportName] ?? modules[key]?.default;

export default function App() {
  if (!component) {
    return (
      <main style={{ padding: 24, fontFamily: 'var(--font-text)' }}>
        <h1>Mockup not found</h1>
        <p>Open a named component using the URL hash.</p>
      </main>
    );
  }

  const Preview = component;
  return <Preview />;
}
