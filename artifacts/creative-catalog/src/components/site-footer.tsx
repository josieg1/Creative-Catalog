import { Link } from 'wouter';

/** Site-wide footer: who made the site on the left, source credits and links on the right. */
export function SiteFooter({ showOwnerLink }: { showOwnerLink: boolean }) {
  return (
    <footer className="site-footer" data-testid="footer-site">
      <p className="site-footer-maker">
        Site by{' '}
        <a href="https://josieglassman.design" target="_blank" rel="noreferrer" data-testid="link-maker">Josie Glassman</a>
      </p>
      <p className="site-footer-credits">
        <span>
          Icons by <a href="https://www.streamlinehq.com/icons/pixel" target="_blank" rel="noreferrer">Streamline</a>,{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>
        </span>
        <span aria-hidden="true">·</span>
        <a href={`${import.meta.env.BASE_URL}design-system/`} data-testid="link-design-system">Design system</a>
        {showOwnerLink && (
          <>
            <span aria-hidden="true">·</span>
            <span data-testid="footer-owner-access">
              <Link href="/admin" data-testid="link-owner-footnote">Owner sign-in</Link>
            </span>
          </>
        )}
      </p>
    </footer>
  );
}
