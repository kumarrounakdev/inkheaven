import { API_URL } from './config';
import { persistentStore } from './storage';
import { mockCall } from './mock';

const ENDPOINT_KEY = 'inkdesk_endpoint';
const ADMIN_KEY = 'inkdesk_admin_key';

class ApiError extends Error {
  constructor(kind, message) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind; // like auth, validation, network etc
  }
}

// get saved endpoint url
export function getEndpoint() {
  const saved = persistentStore.getItem(ENDPOINT_KEY);
  if (saved) {
    return saved.trim();
  }
  if (API_URL) {
    return API_URL.trim();
  }
  return '';
}

export function setEndpoint(url) {
  const clean = String(url || '').trim();
  if (clean) {
    persistentStore.setItem(ENDPOINT_KEY, clean);
  } else {
    persistentStore.removeItem(ENDPOINT_KEY);
  }
}

export function getAdminKey() {
  const saved = persistentStore.getItem(ADMIN_KEY);
  if (saved) {
    return saved.trim();
  }
  return '';
}

export function setAdminKey(value) {
  const clean = String(value || '').trim();
  if (clean) {
    persistentStore.setItem(ADMIN_KEY, clean);
  } else {
    persistentStore.removeItem(ADMIN_KEY);
  }
}

// if no endpoint is set then app uses demo data
export function isDemo() {
  if (getEndpoint()) {
    return false;
  }
  return true;
}

function fieldsToMessage(fields) {
  if (!fields) {
    return '';
  }
  const values = Object.values(fields);
  if (values.length > 0) {
    return values.join(' ');
  }
  return '';
}

function toApiError(res) {
  if (res.error === 'auth') {
    return new ApiError('auth', res.message || 'The webhook rejected this request.');
  }

  if (res.error === 'validation') {
    const msg = fieldsToMessage(res.fields);
    return new ApiError('validation', msg || res.message || 'Please check the form.');
  }

  return new ApiError(res.error || 'server', res.message || 'Request failed.');
}

function unwrap(res) {
  if (!res || typeof res !== 'object') {
    return res;
  }

  const hasOk = Object.prototype.hasOwnProperty.call(res, 'ok');
  const looksLikeError = !hasOk && typeof res.error === 'string' && !('data' in res);

  if (!hasOk && !looksLikeError) {
    return res;
  }

  if (res.ok === false || looksLikeError) {
    throw toApiError(res);
  }

  return res.data;
}

async function httpCall(body) {
  let res;

  try {
    const adminKey = getAdminKey();
    const headers = { 'Content-Type': 'text/plain;charset=utf-8' };

    // add admin key header if user saved one
    if (adminKey) {
      headers['x-inkdesk-key'] = adminKey;
    }

    res = await fetch(getEndpoint(), {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(body),
    });
  } catch (error) {
    throw new ApiError('network', 'Cannot reach the webhook. Check the URL in Settings, and that the n8n workflow is active and listening.');
  }

  let json;
  try {
    json = await res.json();
  } catch (error) {
    throw new ApiError('server', 'The webhook returned a non-JSON response (HTTP ' + res.status + '). Check the URL and the workflow\'s Respond to Webhook node.');
  }

  if (!res.ok && !(json && typeof json === 'object' && 'ok' in json)) {
    let msg = 'The webhook returned HTTP ' + res.status + '.';
    if (json && json.message) {
      msg = json.message;
    }
    throw new ApiError('server', msg);
  }

  return json;
}

async function call(action, params = {}) {
  const body = { action: action, ...params };

  let res;
  if (isDemo()) {
    res = await mockCall(action, params);
  } else {
    res = await httpCall(body);
  }

  return unwrap(res);
}

// api functions used by screens
export const api = {
  list: (params) => {
    return call('list', { params: params }).then((d) => d.items);
  },
  clientHistory: (q, params = {}) => {
    return call('clientHistory', { params: { ...params, q: q } });
  },
  dashboard: () => {
    return call('dashboard', {});
  },
  meta: () => {
    return call('meta', {});
  },
  updateStatus: (id, status) => {
    return call('updateStatus', { id: id, status: status });
  },
  suggestSlots: (from) => {
    return call('suggestSlots', { params: { from: from } }).then((d) => d.items);
  },
  reschedule: (id, payload) => {
    return call('reschedule', { id: id, payload: payload });
  },
  saveNotes: (id, notes) => {
    return call('saveNotes', { id: id, notes: notes });
  },
  addManual: (payload) => {
    return call('addManual', { payload: payload });
  },
  deleteAppointment: (id) => {
    return call('deleteAppointment', { id: id });
  },
  blockDate: (payload) => {
    return call('blockDate', { payload: payload });
  },
  unblockDate: (payload) => {
    return call('unblockDate', { payload: payload });
  },
  setClosedWeekdays: (closedWeekdays) => {
    return call('setClosedWeekdays', { closedWeekdays: closedWeekdays });
  },
};

// test webhook url before saving
export async function pingEndpoint(url, adminKey = getAdminKey()) {
  let res;

  try {
    const headers = { 'Content-Type': 'text/plain;charset=utf-8' };
    if (adminKey) {
      headers['x-inkdesk-key'] = adminKey;
    }

    res = await fetch(url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({ action: 'ping' }),
    });
  } catch (error) {
    throw new Error('Could not reach that URL. Check the workflow is active and that it answers with an Access-Control-Allow-Origin header.');
  }

  let json;
  try {
    json = await res.json();
  } catch (error) {
    throw new Error('The endpoint answered with a non-JSON response (HTTP ' + res.status + ').');
  }

  if (json && json.ok === false) {
    throw new Error(json.message || 'The workflow responded with an error.');
  }

  return json;
}
