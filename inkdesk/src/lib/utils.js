export function fmtDate(iso) {
  if (!iso) {
    return '—';
  }

  const parts = iso.split('-');
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);

  if (!y || !m || !d) {
    return iso;
  }

  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function fmtTime(t) {
  if (!t) {
    return '—';
  }

  const timePattern = /^\d{2}:\d{2}$/;
  if (!timePattern.test(t)) {
    return t;
  }

  const parts = t.split(':');
  const h = Number(parts[0]);
  const m = Number(parts[1]);

  let suffix = 'AM';
  if (h >= 12) {
    suffix = 'PM';
  }

  let hour12 = h % 12;
  if (hour12 === 0) {
    hour12 = 12;
  }

  const minuteText = String(m).padStart(2, '0');
  return hour12 + ':' + minuteText + ' ' + suffix;
}

export function todayISO() {
  const d = new Date();
  const off = d.getTimezoneOffset();
  const localDate = new Date(d.getTime() - off * 60000);
  return localDate.toISOString().slice(0, 10);
}

export function dayISO(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const off = d.getTimezoneOffset();
  const localDate = new Date(d.getTime() - off * 60000);
  return localDate.toISOString().slice(0, 10);
}

export function initials(name) {
  const text = String(name || '');
  const words = text.split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return '?';
  }

  const firstTwo = words.slice(0, 2);
  let result = '';

  for (let i = 0; i < firstTwo.length; i++) {
    result = result + firstTwo[i][0].toUpperCase();
  }

  return result;
}
