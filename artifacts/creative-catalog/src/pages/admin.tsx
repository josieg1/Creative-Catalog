import { useState, type FormEvent } from 'react';
import { Link } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { PixelIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon';
import { GroupBox, Sheet, SheetActions, SheetRow } from '@workspace/creative-catalog-design-system/components/ui/sheet';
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
  useGetCatalogCategories,
  useGetCatalogTags,
  useGetOwnerSession,
  useGetOwnerSubmissions,
  useLoginOwner,
  useLogoutOwner,
} from '@workspace/api-client-react';
import type {
  AdminCatalogSubmission,
  CatalogCategory,
  CatalogItemUpdate,
  CatalogTag,
} from '@workspace/api-client-react';
import CatalogFacetEditor, { type CatalogFacetFormValues } from '@/components/catalog-facet-editor';
import { TagPicker } from '@/components/catalog-tags';
import { ShelfPicker } from '@/components/shelf-picker';
import { ShelfSelector } from '@/components/shelf-selector';

type SubmissionDraft = {
  title: string;
  sourceUrl: string;
  category: string;
  imageUrl: string;
  description: string;
  contributor: string;
};

function draftFromSubmission(item: AdminCatalogSubmission): SubmissionDraft {
  return {
    title: item.title,
    sourceUrl: item.sourceUrl,
    category: item.category,
    imageUrl: item.imageUrl ?? '',
    description: item.description ?? '',
    contributor: item.contributor ?? '',
  };
}

function facetsFromSubmission(item: AdminCatalogSubmission): CatalogFacetFormValues {
  return {
    topics: item.topics ?? [],
    mediums: item.mediums ?? [],
    formats: item.formats ?? [],
    periods: item.periods ?? [],
    dateStart: item.dateStart ?? null,
    dateEnd: item.dateEnd ?? null,
    places: item.places ?? [],
    creators: item.creators ?? [],
    sourceType: item.sourceType ?? null,
    collectionType: item.collectionType ?? null,
  };
}

function apiErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object') {
    const candidate = error as { status?: number; message?: string; data?: { error?: string; message?: string } };
    if (candidate.status === 401 || candidate.status === 403) return 'Your owner session has expired. Sign in again to continue.';
    if (candidate.data?.error) return candidate.data.error;
    if (candidate.data?.message) return candidate.data.message;
    if (candidate.message && candidate.message !== 'Request failed') return candidate.message;
  }
  return fallback;
}

function SubmissionCard({
  item,
  categories,
  categoriesLoading,
  categoriesError,
  onRetryCategories,
  tagSuggestions,
  tagsError,
  onApprove,
  onDecline,
  busy,
}: {
  item: AdminCatalogSubmission;
  categories: CatalogCategory[];
  categoriesLoading: boolean;
  categoriesError: boolean;
  onRetryCategories: () => void;
  tagSuggestions: CatalogTag[];
  tagsError: boolean;
  onApprove: (id: number, edits?: CatalogItemUpdate) => void;
  onDecline: (id: number) => void;
  busy: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<SubmissionDraft>(() => draftFromSubmission(item));
  const [extraCategories, setExtraCategories] = useState<string[]>(() => item.extraCategories ?? []);
  const [tags, setTags] = useState<string[]>(() => item.tags ?? []);
  const [facets, setFacets] = useState<CatalogFacetFormValues>(() => facetsFromSubmission(item));
  const [editError, setEditError] = useState('');

  const resetDraft = () => {
    setDraft(draftFromSubmission(item));
    setExtraCategories(item.extraCategories ?? []);
    setTags(item.tags ?? []);
    setFacets(facetsFromSubmission(item));
    setEditError('');
  };

  const openEditor = () => {
    resetDraft();
    setEditing(true);
  };

  const cancelEditing = () => {
    resetDraft();
    setEditing(false);
  };

  const updateDraft = (field: keyof SubmissionDraft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const submitEditedApproval = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = draft.title.trim();
    const category = draft.category.trim();
    const sourceUrl = draft.sourceUrl.trim();
    const imageUrl = draft.imageUrl.trim();

    if (!title || !category || !/^https?:\/\/\S+$/i.test(sourceUrl)) {
      setEditError('Add a title, shelf, and a valid http(s) source link before approving.');
      return;
    }
    if (!categories.some((shelf) => shelf.name === category)) {
      setEditError('Choose an existing catalog shelf before approving this submission.');
      return;
    }
    if (imageUrl && !/^https?:\/\/\S+$/i.test(imageUrl)) {
      setEditError('Thumbnail URL must start with http:// or https://.');
      return;
    }
    if (facets.dateStart != null && facets.dateEnd != null && facets.dateStart > facets.dateEnd) {
      setEditError('The start year must be earlier than or equal to the end year.');
      return;
    }

    setEditError('');
    const edits: CatalogItemUpdate = {
      title,
      sourceUrl,
      category,
      extraCategories: extraCategories.filter((name) => name.trim().toLowerCase() !== category.toLowerCase()),
      imageUrl: imageUrl || null,
      description: draft.description.trim() || null,
      contributor: draft.contributor.trim() || null,
      tags,
      ...facets,
    };
    onApprove(item.id, edits);
  };

  const previewImageUrl = editing
    ? (/^https?:\/\/\S+$/i.test(draft.imageUrl.trim()) ? draft.imageUrl.trim() : null)
    : item.imageUrl;

  return (
    <article className="form-surface review-card" data-testid={`submission-${item.id}`}>
      {previewImageUrl && (
        <div className="review-image">
          <img
            key={previewImageUrl}
            src={previewImageUrl}
            alt=""
            onError={(event) => { event.currentTarget.style.visibility = 'hidden'; }}
          />
        </div>
      )}
      <div className="review-card-heading">
        <div>
          <p className="detail-overline">Pending submission #{item.id}</p>
          <h2 className="t-title-l" data-testid={`text-submission-title-${item.id}`}>
            {editing ? (draft.title.trim() || item.title) : item.title}
          </h2>
        </div>
        <span className="tile-badge">{editing ? 'Editing' : 'Pending'}</span>
      </div>

      {!editing ? (
        <>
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
            <div className="review-card-actions">
              <button type="button" className="btn btn-outlined" onClick={openEditor} disabled={busy} data-testid={`button-edit-submission-${item.id}`}>
                <PixelIcon name="edit" /> Edit
              </button>
              <button type="button" className="btn cc-button--framed" onClick={() => onApprove(item.id)} disabled={busy} data-testid={`button-approve-${item.id}`}>Approve and publish</button>
            </div>
          </div>
        </>
      ) : (
        <form className="review-edit-form" onSubmit={submitEditedApproval} data-density="-1" data-testid={`form-edit-submission-${item.id}`}>
          <Sheet label="Edit pending submission">
            <SheetRow label="Title" htmlFor={`submission-title-${item.id}`}>
              <input
                id={`submission-title-${item.id}`}
                className="cc-input"
                value={draft.title}
                onChange={(event) => updateDraft('title', event.target.value)}
                maxLength={180}
                required
                data-testid={`input-submission-title-${item.id}`}
              />
            </SheetRow>
            <SheetRow label="Shelf" htmlFor={`submission-${item.id}-main-shelf-select`}>
              <ShelfSelector idPrefix={`submission-${item.id}`} value={draft.category} onChange={(category) => updateDraft('category', category)} categories={categories} isLoading={categoriesLoading} isError={categoriesError} onRetry={onRetryCategories} owner />
            </SheetRow>
            <SheetRow label="Thumbnail URL" htmlFor={`submission-image-${item.id}`} hint="Optional">
              <input
                id={`submission-image-${item.id}`}
                className="cc-input"
                type="url"
                value={draft.imageUrl}
                onChange={(event) => updateDraft('imageUrl', event.target.value)}
                placeholder="https://"
                data-testid={`input-submission-image-url-${item.id}`}
              />
            </SheetRow>
            <SheetRow label="Description" htmlFor={`submission-description-${item.id}`} hint={`${draft.description.length}/1000 · Optional`}>
              <textarea
                id={`submission-description-${item.id}`}
                className="cc-textarea"
                value={draft.description}
                onChange={(event) => updateDraft('description', event.target.value)}
                maxLength={1000}
                data-testid={`input-submission-description-${item.id}`}
              />
            </SheetRow>
            <SheetRow label="Source URL" htmlFor={`submission-source-${item.id}`}>
              <input
                id={`submission-source-${item.id}`}
                className="cc-input"
                type="url"
                value={draft.sourceUrl}
                onChange={(event) => updateDraft('sourceUrl', event.target.value)}
                required
                data-testid={`input-submission-source-url-${item.id}`}
              />
            </SheetRow>
            <SheetRow label="Contributor" htmlFor={`submission-contributor-${item.id}`} hint="Optional">
              <input
                id={`submission-contributor-${item.id}`}
                className="cc-input"
                value={draft.contributor}
                onChange={(event) => updateDraft('contributor', event.target.value)}
                maxLength={100}
                data-testid={`input-submission-contributor-${item.id}`}
              />
            </SheetRow>
            <div style={{ gridColumn: '1 / -1' }} className="cc-stack" data-space="group">
              {categories.length > 0 && (
                <ShelfPicker
                  mainShelf={draft.category}
                  value={extraCategories}
                  onChange={setExtraCategories}
                  shelves={categories}
                  idPrefix={`submission-${item.id}`}
                />
              )}
              <GroupBox legend="Tags" dotted>
                <div className="tag-field">
                  <TagPicker
                    selected={tags}
                    suggestions={tagSuggestions}
                    onChange={setTags}
                    idPrefix={`submission-${item.id}`}
                  />
                </div>
                {tagsError && (
                  <span className="field-hint" role="status">
                    Existing tag suggestions are unavailable; you can still add your own.
                  </span>
                )}
              </GroupBox>
              <CatalogFacetEditor value={facets} onChange={setFacets} idPrefix={`submission-${item.id}`} />
              {editError && (
                <p className="form-error" role="alert" data-testid={`status-submission-edit-error-${item.id}`}>
                  {editError}
                </p>
              )}
            </div>
          </Sheet>
          <div className="form-actions split">
            <button type="button" className="btn btn-danger" onClick={() => onDecline(item.id)} disabled={busy} data-testid={`button-decline-${item.id}`}>Decline</button>
            <div className="review-card-actions">
              <button type="button" className="btn btn-text" onClick={cancelEditing} disabled={busy} data-testid={`button-cancel-edit-submission-${item.id}`}>Cancel</button>
              <button type="submit" className="btn cc-button--framed" disabled={busy} data-testid={`button-approve-${item.id}`}>Approve and publish</button>
            </div>
          </div>
        </form>
      )}
    </article>
  );
}

export default function AdminPage() {
  const queryClient = useQueryClient();
  const sessionQuery = useGetOwnerSession({ query: { queryKey: getGetOwnerSessionQueryKey() } });
  const owner = sessionQuery.data?.authenticated === true;
  const inboxQuery = useGetOwnerSubmissions({
    query: { enabled: owner, queryKey: getGetOwnerSubmissionsQueryKey() },
  });
  const categoriesQuery = useGetCatalogCategories({
    query: { enabled: owner, queryKey: getGetCatalogCategoriesQueryKey() },
  });
  const tagsQuery = useGetCatalogTags({
    query: { enabled: owner, queryKey: getGetCatalogTagsQueryKey() },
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

  const approve = (id: number, edits?: CatalogItemUpdate) => {
    setActionError('');
    setNotice('');
    approveMutation.mutate({ id, data: edits }, {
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
        <Link href="/" className="btn btn-outlined btn-back cc-target" data-testid="link-back-from-admin"><PixelIcon name="arrowLeft" /> Back to catalog</Link>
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
            <Sheet label="Owner sign-in">
              <SheetRow label="Email" htmlFor="owner-email">
                <input id="owner-email" className="cc-input" type="email" autoComplete="username" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} data-testid="input-owner-email" />
              </SheetRow>
              <SheetRow label="Password" htmlFor="owner-password">
                <input id="owner-password" className="cc-input" type="password" autoComplete="current-password" required maxLength={1024} value={password} onChange={(event) => setPassword(event.target.value)} data-testid="input-owner-password" />
              </SheetRow>
              {loginError && <p className="form-error" role="alert" style={{ gridColumn: '1 / -1' }} data-testid="status-login-error">{loginError}</p>}
              <SheetActions>
                <button type="submit" className="btn cc-button--framed" disabled={loginMutation.isPending} data-testid="button-owner-login">
                  {loginMutation.isPending ? 'Signing in…' : 'Sign in'}
                </button>
              </SheetActions>
            </Sheet>
          </form>
        </section>
      )}

      {!sessionQuery.isLoading && !sessionQuery.isError && owner && (
        <section aria-labelledby="admin-title">
          <div className="admin-heading">
            <div className="form-intro">
              <h1 id="admin-title" className="t-headline-m">Pending submissions</h1>
              <p className="t-body-l">Review or edit suggestions before deciding whether to publish them to the shared catalog.</p>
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
                <SubmissionCard
                  key={item.id}
                  item={item}
                  categories={categoriesQuery.data ?? []}
        categoriesLoading={categoriesQuery.isLoading}
        categoriesError={categoriesQuery.isError}
        onRetryCategories={() => { void categoriesQuery.refetch(); }}
                  tagSuggestions={tagsQuery.data ?? []}
                  tagsError={tagsQuery.isError}
                  onApprove={approve}
                  onDecline={decline}
                  busy={busy}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
