import { useState, type FormEvent } from 'react';
import { useLocation, Link } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, BookmarkPlus, Check } from 'lucide-react';
import {
  getGetCatalogCategoriesQueryKey,
  getGetCatalogItemQueryKey,
  getGetCatalogItemsQueryKey,
  getGetCatalogSummaryQueryKey,
  getGetCatalogTagsQueryKey,
  useCreateCatalogItem,
  useGetCatalogCategories,
  useGetCatalogTags,
} from '@workspace/api-client-react';
import type { CatalogItemInput } from '@workspace/api-client-react';
import { TagPicker } from '@/components/catalog-tags';

type FormValues = {
  title: string;
  sourceUrl: string;
  category: string;
  imageUrl: string;
  description: string;
  contributor: string;
};

const blankValues: FormValues = { title: '', sourceUrl: '', category: '', imageUrl: '', description: '', contributor: '' };

export default function ContributePage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createMutation = useCreateCatalogItem();
  const categoriesQuery = useGetCatalogCategories();
  const tagsQuery = useGetCatalogTags();
  const [values, setValues] = useState<FormValues>(blankValues);
  const [tags, setTags] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const updateField = (field: keyof FormValues, value: string) => setValues((current) => ({ ...current, [field]: value }));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!values.title.trim() || !values.category.trim() || !/^https?:\/\//i.test(values.sourceUrl.trim())) {
      setError('Add a title, a category, and a valid http(s) archive link.');
      return;
    }
    setError('');
    const data: CatalogItemInput = {
      title: values.title.trim(),
      sourceUrl: values.sourceUrl.trim(),
      category: values.category.trim(),
      ...(tags.length ? { tags } : {}),
      imageUrl: values.imageUrl.trim() || null,
      description: values.description.trim() || null,
      contributor: values.contributor.trim() || null,
    };
    createMutation.mutate({ data }, {
      onSuccess: async (item) => {
        queryClient.setQueryData(getGetCatalogItemQueryKey(item.id), item);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetCatalogItemsQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogCategoriesQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogSummaryQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogTagsQueryKey() }),
        ]);
        setSubmitted(true);
        setLocation(`/items/${item.id}`);
      },
      onError: () => setError('The archive could not be added just now. Please try again.'),
    });
  };

  return (
    <main className="form-page">
      <Link href="/" className="back-link" data-testid="link-back-from-contribute"><ArrowLeft size={14} /> Back to the shelves</Link>
      <div className="form-heading">
        <div className="eyebrow">An open invitation to share</div>
        <h1>Add a good find.</h1>
        <p>Know a remarkable archive, a curious collection, a corner of graphic history we should see? Leave it here for the next person to discover.</p>
      </div>
      {submitted && <div className="toast-note" role="status"><Check size={15} /> Your entry is on the shelves.</div>}
      <div className="form-layout">
        <form className="catalog-form" onSubmit={submit} data-testid="form-contribute">
          <div className="form-field">
            <label htmlFor="title">What should we call it? *</label>
            <input id="title" value={values.title} onChange={(e) => updateField('title', e.target.value)} required maxLength={180} placeholder="e.g. The Printed Ephemera Archive" data-testid="input-title" />
          </div>
          <div className="form-field">
            <label htmlFor="source-url">Link to the archive *</label>
            <input id="source-url" type="url" value={values.sourceUrl} onChange={(e) => updateField('sourceUrl', e.target.value)} required placeholder="https://…" data-testid="input-source-url" />
            <span className="field-hint">A direct link to the collection or source page.</span>
          </div>
          <div className="form-field">
            <label htmlFor="category">Category *</label>
            <input id="category" list="category-options" value={values.category} onChange={(e) => updateField('category', e.target.value)} required maxLength={80} placeholder="Choose a shelf or name a new one" data-testid="input-category" />
            <datalist id="category-options">{(categoriesQuery.data ?? []).map((category) => <option value={category.name} key={category.name} />)}</datalist>
            <span className="field-hint">For paper fragments and small printed artifacts, use “Ephemera”.</span>
          </div>
          <div className="form-field tag-form-field">
            <label>Tags <span className="label-optional">Optional</span></label>
            <TagPicker selected={tags} suggestions={tagsQuery.data ?? []} onChange={setTags} idPrefix="contribute" />
            {tagsQuery.isError && <span className="field-hint" role="status" data-testid="status-tag-suggestions">Existing tag suggestions are unavailable; you can still add your own.</span>}
          </div>
          <div className="form-field">
            <label htmlFor="image-url">Thumbnail image URL</label>
            <input id="image-url" type="url" value={values.imageUrl} onChange={(e) => updateField('imageUrl', e.target.value)} placeholder="Optional — a cover image helps it find its shelf" data-testid="input-image-url" />
          </div>
          <div className="form-field">
            <label htmlFor="description">A note about it</label>
            <textarea id="description" value={values.description} onChange={(e) => updateField('description', e.target.value)} maxLength={1000} placeholder="What makes this one worth a visit?" data-testid="input-description" />
            <span className="field-hint">{values.description.length}/1000</span>
          </div>
          <div className="form-field">
            <label htmlFor="contributor">Your name</label>
            <input id="contributor" value={values.contributor} onChange={(e) => updateField('contributor', e.target.value)} maxLength={100} placeholder="Optional credit" data-testid="input-contributor" />
          </div>
          {error && <p className="form-error" role="alert" data-testid="text-submit-error">{error}</p>}
          <button className="button" type="submit" disabled={createMutation.isPending} data-testid="button-submit-contribution">
            {createMutation.isPending ? 'Adding to the shelves…' : 'Add to the collection'} <ArrowUpRight size={14} />
          </button>
        </form>
        <aside className="form-aside">
          <BookmarkPlus size={21} color="#c45c3f" strokeWidth={1.5} />
          <h2>Good shelves are shared.</h2>
          <p>This is a library assembled by curious people. Leave a little context, choose the closest category, and let the archive speak for itself.</p>
          <ul>
            <li>Archives of graphic and visual history</li>
            <li>Collections of printed objects</li>
            <li>Ephemera: the small things worth keeping</li>
            <li>Odd, useful, beautiful rabbit holes</li>
          </ul>
          <p className="mono">Existing shelves: {(categoriesQuery.data ?? []).length || '…'}</p>
        </aside>
      </div>
    </main>
  );
}
