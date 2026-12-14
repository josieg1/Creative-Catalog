import { Link } from 'wouter';
import { SearchX } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="page">
      <div className="state-panel" style={{ marginTop: 24 }}>
        <SearchX size={32} className="state-icon" />
        <h1 className="t-title-l">Page not found</h1>
        <p>The page you’re looking for doesn’t exist or has moved.</p>
        <Link href="/" className="btn">Go to catalog</Link>
      </div>
    </main>
  );
}
