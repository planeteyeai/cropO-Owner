import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { ApiError } from '../../api/ownerApi';
import {
  clearOfferMedia,
  listOffers,
  updateOffer,
  uploadOfferMedia,
} from '../../api/marketingApi';
import type { MarketingOffer } from '../../types/marketing';

export function MarketingOffersPage() {
  const [offers, setOffers] = useState<MarketingOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<MarketingOffer | null>(null);
  const [saving, setSaving] = useState(false);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      setOffers(await listOffers());
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError('Could not load offers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const openEdit = useCallback((offer: MarketingOffer) => {
    setEditing({ ...offer });
    setMediaFile(null);
    setNotice(null);
    setError(null);
  }, []);

  const onSave = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      if (!editing) return;
      setSaving(true);
      setError(null);
      setNotice(null);
      try {
        let updated = await updateOffer(editing.id, {
          title: editing.title,
          description: editing.description,
          share_text: editing.share_text ?? '',
          share_url: editing.share_url ?? '',
          is_active: editing.is_active,
        });
        if (mediaFile) {
          updated = await uploadOfferMedia(editing.id, mediaFile);
        }
        setOffers((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
        setEditing(updated);
        setMediaFile(null);
        setNotice('Saved');
      } catch (err) {
        if (err instanceof ApiError) setError(err.message);
        else setError('Could not save.');
      } finally {
        setSaving(false);
      }
    },
    [editing, mediaFile],
  );

  const onToggleActive = useCallback(
    async (offer: MarketingOffer) => {
      setError(null);
      try {
        const updated = await updateOffer(offer.id, { is_active: !offer.is_active });
        setOffers((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
        if (editing?.id === updated.id) setEditing(updated);
      } catch (err) {
        if (err instanceof ApiError) setError(err.message);
        else setError('Could not update status.');
      }
    },
    [editing?.id],
  );

  const onClearMedia = useCallback(async () => {
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await clearOfferMedia(editing.id);
      setOffers((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setEditing(updated);
      setNotice('Image removed');
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError('Could not remove image.');
    } finally {
      setSaving(false);
    }
  }, [editing]);

  const onFile = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    setMediaFile(e.target.files?.[0] ?? null);
  }, []);

  return (
    <div className="page fade-in marketing-page">
      <header className="marketing-hero marketing-hero-row">
        <div>
          <p className="dash-eyebrow">Offers</p>
          <h1>Manage offers</h1>
          <p>Edit content and image for each offer.</p>
        </div>
        <button type="button" className="btn btn-secondary btn-compact" onClick={() => void refresh()}>
          Refresh
        </button>
      </header>

      {error ? (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="alert alert-success" role="status">
          {notice}
        </div>
      ) : null}

      <div className="marketing-split">
        <div className="marketing-offer-list">
          {loading ? (
            <p className="muted">Loading…</p>
          ) : offers.length === 0 ? (
            <p className="muted">No offers yet.</p>
          ) : (
            offers.map((o) => (
              <button
                key={o.id}
                type="button"
                className={`marketing-offer-chip ${editing?.id === o.id ? 'active' : ''}`}
                onClick={() => openEdit(o)}
              >
                <span className="marketing-offer-chip-title">{o.title}</span>
                <span className={`marketing-offer-chip-status ${o.is_active ? 'on' : 'off'}`}>
                  {o.is_active ? 'Active' : 'Off'}
                </span>
              </button>
            ))
          )}
        </div>

        {editing ? (
          <form className="panel-surface marketing-form marketing-form-focus" onSubmit={onSave}>
            <h2>{editing.title || 'Edit offer'}</h2>
            <label className="field">
              <span>Title</span>
              <input
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                required
              />
            </label>
            <label className="field">
              <span>Description</span>
              <textarea
                rows={3}
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Share text</span>
              <textarea
                rows={2}
                value={editing.share_text || ''}
                onChange={(e) => setEditing({ ...editing, share_text: e.target.value })}
              />
            </label>
            <label className="field field-inline">
              <input
                type="checkbox"
                checked={editing.is_active}
                onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
              />
              <span>Show to farmers</span>
            </label>
            <label className="field">
              <span>Image / GIF</span>
              <input type="file" accept="image/*,.gif" onChange={onFile} />
            </label>

            <div className="marketing-form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={saving}
                onClick={() => void onToggleActive(editing)}
              >
                {editing.is_active ? 'Turn off' : 'Turn on'}
              </button>
              {editing.image_url ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={saving}
                  onClick={() => void onClearMedia()}
                >
                  Remove image
                </button>
              ) : null}
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>
                Close
              </button>
            </div>
          </form>
        ) : (
          <div className="panel-surface marketing-empty-panel">
            Pick an offer to edit.
          </div>
        )}
      </div>
    </div>
  );
}
