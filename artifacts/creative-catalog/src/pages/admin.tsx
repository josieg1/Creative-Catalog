import { useState, type FormEvent } from 'react';
import { Link } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { PixelIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon';
import {
  getGetCatalogCategoriesQueryKey,
  getGetCatalogItemQueryKey,
  getGetCatalogItemsQueryKey,
  getGetCatalogSummaryQueryKey,
  getGetCatalogTagsQueryKey,
  getGetOwnerSessionQueryKey,
  getGetOwnerSubmissionsQueryKey,
  useApproveOwnerSubmission,
  useDeclineOwnerSubmission,
  useGetOwnerSession,
  useGetOwnerSubmissions,
  useLoginOwner,
  useLogoutOwner,
} from '@workspace/api-client-react';
import type { AdminCatalogSubmission } from '@workspace/api-client-react';

function apiErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object') {
    const candidate = error as { status?: number; message?: string; data?: { message?: string } };
    if (candidate.status === 401 || candidate.status === 403) return 'Your owner session has expired. Sign in again to continue.';
    if (candidate.data?.message) return candidate.data.message;
    if (candidate.message && candidate.message !== 'Request failed') return candidate.message;
  }
  return fallback;
}

function SubmissionCard({ item, onApprove, onDecline, busy }: {
  item: AdminCatalogSubmission;
  onApprove: (id: number) => void;
  onDecline: (id: number) => void;
  busy: boolean;
}) {
  return (
    <article className="form-surface review-card" data-testid={`submission-${item.id}`}>
      {item.imageUrl && (
        <div className="review-image">
          <img src={item.imageUrl} alt="" onError={(event) => { event.currentTarget.style.visibility = 'hidden'; }} />
        </div>
      )}
      <div className="review-card-heading">
        <div>
          <p className="detail-overline">Pending submission #{item.id}</p>
          <h2 className="t-title-l" data-testid={`text-submission-title-${item.id}`}>{item.title}</h2>
        </div>
        <span className="tile-badge">Pending</span>
      </div>
      <dl className="info-list review-details">
        <div className="info-row"><dt>Category</dt><dd>{item.category}{item.extraCategories.length ? `; also on ${item.extraCategories.join(', ')}` : ''}</dd></div>
        <div className="info-row"><dt>Contributor</dt><dd>{item.contributor || 'Name not provided'}</dd></div>
        <div className="info-row"><dt>Source</dt><dd><a className="text-link" href={item.sourceUrl} target="_blank" rel="noreferrer" data-testid={`link-submission-source-${item.id}`}>{item.sourceUrl}</a></dd></div>
        <div className="info-row"><dt>Submitted</dt><dd>{new Date(item.createdAt).toLocaleString()}</dd></div>
        {item.description && <div className="info-row"><dt>Description</dt><dd>{item.description}</dd></div>}
        {(item.topics.length || item.mediums.length || item.formats.length || item.periods.length || item.places.length || item.creators.length) > 0 && (
          <div className="info-row"><dt>Catalog details</dt><dd>{[
            item.topics.length ? `Topics: ${item.topics.join(', ')}` : '',
            item.mediums.length ? `Mediums: ${item.mediums.join(', ')}` : '',
            item.formats.length ? `Formats: ${item.formats.join(', ')}` : '',
            item.periods.length ? `Periods: ${item.periods.join(', ')}` : '',
            item.places.length ? `Places: ${item.places.join(', ')}` : '',
            item.creators.length ? `Creators: ${item.creators.join(', ')}` : '',
          ].filter(Boolean).join('; ')}</dd></div>
        )}
        {(item.dateStart != null || item.dateEnd != null) && <div className="info-row"><dt>Date range</dt><dd>{item.dateStart ?? '—'} to {item.dateEnd ?? '—'}</dd></div>}
        {item.sourceType && <div className="info-row"><dt>Source type</dt><dd>{item.sourceType}</dd></div>}
        {item.collectionType && <div className="info-row"><dt>Collection type</dt><dd>{item.collectionType}</dd></div>}
      </dl>
      {item.tags.length > 0 && <p className="review-tags"><span className="field-label">Tags</span> {item.tags.join(', ')}</p>}
      <div className="form-actions split">
        <button type="button" className="btn btn-danger" onClick={() => onDecline(item.id)} disabled={busy} data-testid={`button-decline-${item.id}`}>Decline</button>
        <button type="button" className="btn" onClick={() => onApprove(item.id)} disabled={busy} data-testid={`button-approve-${item.id}`}>Approve and publish</button>
      </div>
    </article>
  );
}

export default function AdminPage() {
  const queryClient = useQueryClient();
  const sessionQuery = useGetOwnerSession({ query: { queryKey: getGetOwnerSessionQueryKey() } });
  const inboxQuery = useGetOwnerSubmissions({
    query: { enabled: sessionQuery.data?.authenticated === true, queryKey: getGetOwnerSubmissionsQueryKey() },
  });
  const loginMutation = useLoginOwner();
  const logoutMutation = useLogoutOwner();
  const approveMutation = useApproveOwnerSubmission();
  const declineMutation = useDeclineOwnerSubmission();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const owner = sessionQuery.data?.authenticated === true;
  const busy = approveMutation.isPending || declineMutation.isPending;

  const submitLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError('');
    const input = { data: { email: email.trim(), password } };
    loginMutation.mutate(input, {
      onSuccess: async (session) => {
        queryClient.setQueryData(getGetOwnerSessionQueryKey(), session);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetOwnerSessionQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetOwnerSubmissionsQueryKey() }),
        ]);
        setPassword('');
      },
      onError: (error) => {
        const status = error && typeof error === 'object' ? (error as { status?: number }).status : undefined;
        setLoginError(status === 401
          ? 'Email or password was not accepted. Check both fields and try again.'
          : apiErrorMessage(error, 'Sign-in failed. Check your email and password, then try again.'));
      },
    });
  };

  const logout = () => {
    setActionError('');
    logoutMutation.mutate(undefined, {
      onSuccess: async (session) => {
        queryClient.setQueryData(getGetOwnerSessionQueryKey(), session);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetOwnerSessionQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetOwnerSubmissionsQueryKey() }),
        ]);
      },
      onError: (error) => setActionError(apiErrorMessage(error, 'Could not sign out. Try again.')),
    });
  };

  const approve = (id: number) => {
    setActionError('');
    setNotice('');
    approveMutation.mutate({ id }, {
      onSuccess: async (item) => {
        queryClient.setQueryData(getGetCatalogItemQueryKey(item.id), item);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetOwnerSubmissionsQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetOwnerSessionQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogItemsQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogCategoriesQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogSummaryQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogTagsQueryKey() }),
        ]);
        setNotice(`“${item.title}” is now published in the catalog.`);
      },
      onError: (error) => {
        setActionError(apiErrorMessage(error, 'This submission could not be approved. It is still pending; try again.'));
        void queryClient.invalidateQueries({ queryKey: getGetOwnerSessionQueryKey() });
      },
    });
  };

  const decline = (id: number) => {
    setActionError('');
    setNotice('');
    declineMutation.mutate({ id }, {
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetOwnerSubmissionsQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetOwnerSessionQueryKey() }),
        ]);
        setNotice('Submission declined. It was not added to the public catalog.');
      },
      onError: (error) => {
        setActionError(apiErrorMessage(error, 'This submission could not be declined. It is still pending; try again.'));
        void queryClient.invalidateQueries({ queryKey: getGetOwnerSessionQueryKey() });
      },
    });
  };

  return (
    <main className="page admin-page" data-testid="page-admin">
      <div className="page-top">
        <Link href="/" className="btn btn-text" data-testid="link-back-from-admin"><PixelIcon name="arrowLeft" /> Back to catalog</Link>
      </div>
      {sessionQuery.isLoading && (
        <section className="admin-loading" role="status" aria-live="polite" data-testid="status-admin-loading">
          <span className="skeleton skeleton-nav" />
          <span className="skeleton admin-skeleton-wide" />
          <span className="skeleton admin-skeleton-short" />
          <span className="field-hint">Checking owner session…</span>
        </section>
      )}
      {sessionQuery.isError && (
        <section className="state-panel error" role="alert" data-testid="status-session-error">
          <h1>Owner session unavailable</h1>
          <p>The review area could not check your sign-in status.</p>
          <button type="button" className="btn btn-outlined" onClick={() => sessionQuery.refetch()} data-testid="button-retry-session">Retry</button>
        </section>
      )}

      {!sessionQuery.isLoading && !sessionQuery.isError && !owner && (
        <section className="admin-login">
          <div className="form-intro">
            <h1 className="t-headline-m">Owner sign-in</h1>
            <p className="t-body-l">Sign in to review pending catalog suggestions.</p>
          </div>
          <form className="form-surface" onSubmit={submitLogin} data-testid="form-owner-login">
            <div className="form-field">
              <label htmlFor="owner-email">Email</label>
              <input id="owner-email" type="email" autoComplete="username" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} data-testid="input-owner-email" />
            </div>
            <div className="form-field">
              <label htmlFor="owner-password">Password</label>
              <input id="owner-password" type="password" autoComplete="current-password" required maxLength={1024} value={password} onChange={(event) => setPassword(event.target.value)} data-testid="input-owner-password" />
            </div>
            {loginError && <p className="form-error" role="alert" data-testid="status-login-error">{loginError}</p>}
            <div className="form-actions">
              <button type="submit" className="btn" disabled={loginMutation.isPending} data-testid="button-owner-login">
                {loginMutation.isPending ? 'Signing in…' : 'Sign in'}
              </button>
            </div>
          </form>
        </section>
      )}

      {!sessionQuery.isLoading && !sessionQuery.isError && owner && (
        <section aria-labelledby="admin-title">
          <div className="admin-heading">
            <div className="form-intro">
              <h1 id="admin-title" className="t-headline-m">Pending submissions</h1>
              <p className="t-body-l">Review suggestions before deciding whether to publish them to the shared catalog.</p>
            </div>
            <button type="button" className="btn btn-outlined" onClick={logout} disabled={logoutMutation.isPending} data-testid="button-owner-logout">
              {logoutMutation.isPending ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
          {actionError && <p className="form-error" role="alert" data-testid="status-admin-action-error">{actionError}</p>}
          {notice && <p className="field-hint admin-notice" role="status" aria-live="polite" data-testid="status-admin-notice">{notice}</p>}
          {inboxQuery.isLoading && (
            <div className="review-list-loading" role="status" aria-live="polite" data-testid="status-inbox-loading">
              <div className="skeleton review-skeleton-image" />
              <div className="skeleton review-skeleton-line" />
              <div className="skeleton review-skeleton-line short" />
            </div>
          )}
          {inboxQuery.isError && (
            <div className="state-panel error" role="alert" data-testid="status-inbox-error">
              <h2>Submissions could not be loaded</h2>
              <p>{apiErrorMessage(inboxQuery.error, 'The pending inbox is unavailable right now.')}</p>
              <button type="button" className="btn btn-outlined" onClick={() => inboxQuery.refetch()} data-testid="button-retry-inbox">Retry</button>
            </div>
          )}
          {!inboxQuery.isLoading && !inboxQuery.isError && (inboxQuery.data ?? []).length === 0 && (
            <div className="state-panel" data-testid="status-inbox-empty">
              <h2>No pending submissions</h2>
              <p>New guest suggestions will appear here for review.</p>
            </div>
          )}
          {!inboxQuery.isLoading && !inboxQuery.isError && (inboxQuery.data ?? []).length > 0 && (
            <div className="review-list" data-testid="list-pending-submissions">
              {(inboxQuery.data ?? []).map((item) => (
                <SubmissionCard key={item.id} item={item} onApprove={approve} onDecline={decline} busy={busy} />
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
