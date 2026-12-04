// simple storage helper
// if localStorage does not work then use normal map

function memoryShim() {
  const m = new Map();

  return {
    getItem: function (k) {
      if (m.has(k)) {
        return m.get(k);
      }
      return null;
    },
    setItem: function (k, v) {
      m.set(k, String(v));
    },
    removeItem: function (k) {
      m.delete(k);
    },
  };
}

function probe(store) {
  try {
    const testKey = '__inkdesk_probe__';
    store.setItem(testKey, '1');
    store.removeItem(testKey);
    return store;
  } catch (error) {
    return memoryShim();
  }
}

export const persistentStore = probe(globalThis.localStorage);
