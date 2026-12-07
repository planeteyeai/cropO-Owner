import { useCallback, useMemo, useState, type FormEvent } from 'react';
import { ApiError } from '../../api/ownerApi';
import {
  appendFcmHistory,
  loadFcmHistory,
  sendFcm,
} from '../../api/marketingApi';
import type {
  FcmHistoryItem,
  FcmRecipient,
  FcmSendPayload,
  FcmSendResult,
} from '../../types/marketing';

const TEST_TITLE = 'Check your farm';
const TEST_BODY = 'Open CropO and check your farm now.';

function toApiAt(localValue: string): string | undefined {
  const v = localValue.trim();
  if (!v) return undefined;
  if (v.includes('T')) return v.replace('T', ' ').slice(0, 16);
  return v;
}

function asRecipients(raw: unknown): FcmRecipient[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((row) => {
      if (!row || typeof row !== 'object') return null;
      const r = row as Record<string, unknown>;
      const id = Number(r.id);
      if (!Number.isFinite(id)) return null;
      return {
        id,
        name: String(r.name || `Farmer ${id}`),
        phone: String(r.phone || ''),
        status: r.status ? String(r.status) : undefined,
        error: r.error ? String(r.error) : undefined,
      };
    })
    .filter((x): x is FcmRecipient => x !== null);
}

function parseSendResult(raw: unknown): FcmSendResult | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const got_it = asRecipients(r.got_it);
  const did_not_get = asRecipients(r.did_not_get);
  return {
    sent: Number(r.sent) || 0,
    failed: Number(r.failed) || 0,
    removed: Number(r.removed) || 0,
    skipped: Boolean(r.skipped),
    got_it,
    did_not_get,
    got_it_count: Number(r.got_it_count ?? got_it.length) || got_it.length,
    did_not_get_count:
      Number(r.did_not_get_count ?? did_not_get.length) || did_not_get.length,
    no_device_count: Number(r.no_device_count) || 0,
  };
}

function deliverySummary(result: FcmSendResult | null, mode: string): string {
  if (mode === 'scheduled') return 'Queued — delivery counts appear after send time.';
  if (!result) return 'Sent — no delivery counts returned.';
  if (result.skipped) {
    return 'Not delivered — Firebase skipped (check credentials / tokens).';
  }
  const got = result.got_it_count ?? result.got_it?.length ?? result.sent;
  const missed = result.did_not_get_count ?? result.did_not_get?.length ?? result.failed;
  if (got === 0 && missed === 0) return 'No farmer devices found to notify.';
  if (missed === 0) return `${got} farmer${got === 1 ? '' : 's'} got it.`;
  return `${got} got it · ${missed} did not.`;
}

function statusLabel(status?: string): string {
  if (status === 'sent') return 'Got it';
  if (status === 'no_device') return 'No app device';
  if (status === 'failed') return 'Failed';
  return status || 'Did not get';
}

export function MarketingNotificationsPage() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [whenMode, setWhenMode] = useState<'now' | 'later'>('now');
  const [scheduleAt, setScheduleAt] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<FcmSendResult | null>(null);
  const [lastMode, setLastMode] = useState<string | null>(null);
  const [history, setHistory] = useState<FcmHistoryItem[]>(() => loadFcmHistory());
  const [selected, setSelected] = useState<FcmHistoryItem | null>(null);
  const [listTab, setListTab] = useState<'got' | 'missed'>('got');

  const canSubmit = useMemo(() => {
    if (title.trim().length === 0 || body.trim().length === 0 || submitting || testing) {
      return false;
    }
    if (whenMode === 'later' && !scheduleAt.trim()) return false;
    return true;
  }, [title, body, submitting, testing, whenMode, scheduleAt]);

  const runSend = useCallback(
    async (payload: FcmSendPayload, options?: { clearForm?: boolean }) => {
      setError(null);
      setSuccess(null);
      setLastResult(null);
      setLastMode(null);
      const res = await sendFcm(payload);
      const result = parseSendResult(res.result);
      const mode = res.mode || 'now';
      const detail =
        mode === 'scheduled'
          ? `Scheduled for ${res.eta ? new Date(res.eta).toLocaleString() : payload.at}`
          : deliverySummary(result, mode);
      const item: FcmHistoryItem = {
        id: `${Date.now()}`,
        title: payload.title,
        body: payload.body,
        mode,
        at: res.eta || payload.at || 'now',
        createdAt: new Date().toISOString(),
        ok: Boolean(res.ok),
        detail,
        sent: result?.sent,
        failed: result?.failed,
        removed: result?.removed,
        skipped: result?.skipped,
        got_it: result?.got_it,
        did_not_get: result?.did_not_get,
        got_it_count: result?.got_it_count,
        did_not_get_count: result?.did_not_get_count,
        no_device_count: result?.no_device_count,
      };
      setSuccess(detail);
      setLastResult(result);
      setLastMode(mode);
      setHistory(appendFcmHistory(item));
      if (mode === 'now') {
        setSelected(item);
        setListTab('got');
      }
      if (options?.clearForm) {
        setTitle('');
        setBody('');
        setScheduleAt('');
        setWhenMode('now');
      }
    },
    [],
  );

  const onSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      setSubmitting(true);
      try {
        const at = whenMode === 'later' ? toApiAt(scheduleAt) : undefined;
        await runSend(
          {
            title: title.trim(),
            body: body.trim(),
            ...(at ? { at } : {}),
          },
          { clearForm: true },
        );
      } catch (err) {
        if (err instanceof ApiError) setError(err.message);
        else if (err instanceof Error) setError(err.message);
        else setError('Could not send. Try again.');
      } finally {
        setSubmitting(false);
      }
    },
    [title, body, whenMode, scheduleAt, runSend],
  );

  const onTestSend = useCallback(async () => {
    setTesting(true);
    try {
      await runSend({ title: TEST_TITLE, body: TEST_BODY });
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else if (err instanceof Error) setError(err.message);
      else setError('Test send failed. Try again.');
    } finally {
      setTesting(false);
    }
  }, [runSend]);

  const showDelivery = lastMode === 'now' && lastResult !== null;
  const selectedGot = selected?.got_it ?? [];
  const selectedMissed = selected?.did_not_get ?? [];
  const activeList = listTab === 'got' ? selectedGot : selectedMissed;

  return (
    <div className="page fade-in marketing-page">
      <header className="marketing-hero">
        <p className="dash-eyebrow">Notifications</p>
        <h1>Send to farmers</h1>
        <p>Write a message, pick a time, or send a quick test.</p>
      </header>

      <section className="panel-surface marketing-test-card">
        <div>
          <h2>Quick test</h2>
          <p>Sends “Check your farm” now — use this to confirm delivery.</p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onTestSend}
          disabled={testing || submitting}
        >
          {testing ? 'Sending…' : 'Check your farm'}
        </button>
      </section>

      <form className="panel-surface marketing-form marketing-form-focus" onSubmit={onSubmit}>
        <label className="field">
          <span>Title</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            required
            placeholder="New offer available"
          />
        </label>
        <label className="field">
          <span>Message</span>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            required
            placeholder="Open CropO to see the latest offer."
          />
        </label>

        <fieldset className="marketing-when">
          <legend>When</legend>
          <div className="marketing-when-options">
            <label className={`marketing-when-chip ${whenMode === 'now' ? 'active' : ''}`}>
              <input
                type="radio"
                name="when"
                checked={whenMode === 'now'}
                onChange={() => setWhenMode('now')}
              />
              Send now
            </label>
            <label className={`marketing-when-chip ${whenMode === 'later' ? 'active' : ''}`}>
              <input
                type="radio"
                name="when"
                checked={whenMode === 'later'}
                onChange={() => setWhenMode('later')}
              />
              Schedule
            </label>
          </div>
          {whenMode === 'later' ? (
            <label className="field">
              <span>Date & time</span>
              <input
                type="datetime-local"
                value={scheduleAt}
                onChange={(e) => setScheduleAt(e.target.value)}
                required
              />
            </label>
          ) : null}
        </fieldset>

        {error ? (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        ) : null}
        {success ? (
          <div className="alert alert-success" role="status">
            {success}
          </div>
        ) : null}

        <button type="submit" className="btn btn-primary" disabled={!canSubmit}>
          {submitting
            ? whenMode === 'later'
              ? 'Scheduling…'
              : 'Sending…'
            : whenMode === 'later'
              ? 'Schedule'
              : 'Send now'}
        </button>
      </form>

      {showDelivery && lastResult ? (
        <section
          className={`panel-surface marketing-delivery ${
            lastResult.skipped || lastResult.sent === 0 ? 'warn' : 'ok'
          }`}
          aria-live="polite"
        >
          <h2>Delivery result</h2>
          <p className="marketing-delivery-summary">
            {deliverySummary(lastResult, lastMode || 'now')}
          </p>
          <div className="marketing-delivery-grid">
            <div>
              <strong>{lastResult.got_it_count ?? lastResult.sent}</strong>
              <span>Got it</span>
            </div>
            <div>
              <strong>{lastResult.did_not_get_count ?? lastResult.failed}</strong>
              <span>Did not get</span>
            </div>
            <div>
              <strong>{lastResult.skipped ? 'Yes' : 'No'}</strong>
              <span>Skipped</span>
            </div>
          </div>
        </section>
      ) : null}

      {history.length > 0 ? (
        <section className="marketing-history">
          <h2 className="section-title">Recent</h2>
          <p className="marketing-history-hint">Tap a send to see farmer lists.</p>
          <ul className="marketing-history-list">
            {history.slice(0, 8).map((h) => {
              const gotCount = h.got_it_count ?? h.got_it?.length ?? h.sent;
              const label =
                h.mode === 'scheduled'
                  ? 'Scheduled'
                  : h.skipped
                    ? 'Skipped'
                    : typeof gotCount === 'number'
                      ? `${gotCount} got it`
                      : 'Sent';
              return (
                <li key={h.id}>
                  <button
                    type="button"
                    className={`marketing-history-item ${selected?.id === h.id ? 'active' : ''}`}
                    onClick={() => {
                      setSelected(h);
                      setListTab('got');
                    }}
                  >
                    <div>
                      <strong>{h.title}</strong>
                      <span className="marketing-history-mode">{label}</span>
                    </div>
                    <span>{new Date(h.createdAt).toLocaleString()}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {selected ? (
        <section className="panel-surface marketing-farmer-lists">
          <div className="marketing-farmer-lists-head">
            <div>
              <h2>{selected.title}</h2>
              <p>
                {(selected.got_it_count ?? selected.got_it?.length ?? 0)} got it ·{' '}
                {(selected.did_not_get_count ?? selected.did_not_get?.length ?? 0)} did not
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setSelected(null)}
            >
              Close
            </button>
          </div>

          <div className="marketing-when-options">
            <button
              type="button"
              className={`marketing-when-chip ${listTab === 'got' ? 'active' : ''}`}
              onClick={() => setListTab('got')}
            >
              Got it ({selectedGot.length})
            </button>
            <button
              type="button"
              className={`marketing-when-chip ${listTab === 'missed' ? 'active' : ''}`}
              onClick={() => setListTab('missed')}
            >
              Did not get ({selectedMissed.length})
            </button>
          </div>

          {activeList.length === 0 ? (
            <p className="marketing-empty-panel">
              {listTab === 'got'
                ? 'No farmers received this notification.'
                : 'Everyone with a listed status got it — or lists are unavailable for older sends. Send again to refresh.'}
            </p>
          ) : (
            <ul className="marketing-farmer-rows">
              {activeList.map((f) => (
                <li key={`${selected.id}-${f.id}-${f.status || 'x'}`}>
                  <div>
                    <strong>{f.name}</strong>
                    <span>{f.phone || 'No phone'}</span>
                  </div>
                  <span
                    className={`marketing-farmer-status ${
                      f.status === 'sent' ? 'ok' : 'miss'
                    }`}
                  >
                    {statusLabel(f.status)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
