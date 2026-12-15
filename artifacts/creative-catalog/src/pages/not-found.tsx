import { Link } from 'wouter';
import { PixelIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon';

export default function NotFound() {
  return (
    <main className="page">
      <div className="state-panel" style={{ marginTop: 24 }}>
        <PixelIcon name="notFound" className="state-icon pixel-icon--xl" />
        <h1 className="t-title-l">Page not found</h1>
        <p>The page you’re looking for doesn’t exist or has moved.</p>
        <Link href="/" className="btn">Go to catalog</Link>
      </div>
    </main>
  );
}
