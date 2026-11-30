import { useState } from 'react';
import Modal from './Modal';
import { getAdminKey, getEndpoint, pingEndpoint, setAdminKey, setEndpoint } from '../lib/api';

export default function SettingsModal({ onClose, onEndpointChanged }) {
  const [url, setUrl] = useState(getEndpoint());
  const [adminKey, setAdminKeyValue] = useState(getAdminKey());
  const [state, setState] = useState({ testing: false, result: null });

  async function test() {
    const value = url.trim();
    if (!value) {
      setState({ testing: false, result: { ok: false, msg: 'Paste the webhook URL first.' } });
      return;
    }
    setState({ testing: true, result: null });
    try {
      await pingEndpoint(value, adminKey.trim());
      setState({ testing: false, result: { ok: true, msg: 'Connected — the webhook responded.' } });
    } catch (err) {
      setState({
        testing: false,
        result: { ok: false, msg: err.message || 'Could not reach that URL. Make sure the workflow is active and published, and that it returns CORS headers.' },
      });
    }
  }

  function save(e) {
    e.preventDefault();
    setEndpoint(url);
    setAdminKey(adminKey);
    onClose();
    onEndpointChanged?.();
  }

  function clear() {
    setUrl('');
    setAdminKeyValue('');
    setEndpoint('');
    setAdminKey('');
    setState({ testing: false, result: null });
    onEndpointChanged?.();
  }

  return (
    <Modal title="Settings" onClose={onClose} wide>
      <form className="form" onSubmit={save}>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.7 }}>
          Paste the <strong>Production URL</strong> of your n8n webhook node here. The same
          URL is used by both the Inkheaven website and this app — one workflow handles
          everything.
        </p>

        <label className="field">
          <span className="field__label">n8n Webhook URL</span>
          <input
            className="input"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://your-n8n.app/webhook/inkdesk-booking"
            autoComplete="off"
            spellCheck={false}
          />
        </label>

        <label className="field">
          <span className="field__label">Admin key (optional)</span>
          <input
            className="input"
            type="password"
            value={adminKey}
            onChange={(e) => setAdminKeyValue(e.target.value)}
            placeholder="Matches INKDESK_ADMIN_KEY on n8n"
            autoComplete="off"
            spellCheck={false}
          />
          <span style={{ color: 'var(--text-muted)', fontSize: 12, lineHeight: 1.6 }}>
            If you set <code>INKDESK_ADMIN_KEY</code> in n8n, enter the same value here. It is sent only to the configured webhook.
          </span>
        </label>

        {state.result && (
          <div className={`banner ${state.result.ok ? 'banner--ok' : 'banner--err'}`} role="status">
            {state.result.msg}
          </div>
        )}

        <div className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={clear}>
            Use demo data
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={test}
            disabled={state.testing}
          >
            {state.testing ? 'Testing…' : 'Test connection'}
          </button>
          <button type="submit" className="btn btn--solid">Save</button>
        </div>

        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 12, lineHeight: 1.7 }}>
          Leaving the URL empty keeps the app in <strong>demo mode</strong> (sample data, nothing
          is saved). Settings are stored only in this browser.
        </p>
      </form>
    </Modal>
  );
}
