// Production API client connecting Vercel Frontend -> Render Express API -> MongoDB Atlas
// Automatically caches game bundles inside browser IndexedDB for instant offline-capable replays.
window.ShadowForgeAPI = {
  baseUrl: window.SHADOWFORGE_API_URL || 'https://YOUR-RENDER-BACKEND.onrender.com',
  dbName: 'ShadowForgeCacheDB',
  async openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.dbName, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('bundles')) {
          db.createObjectStore('bundles', { keyPath: 'slug' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },
  async getCatalog() {
    const res = await fetch(`${this.baseUrl}/api/games`);
    if (!res.ok) throw new Error('Catalog fetch failed');
    return (await res.json()).games;
  },
  async getGameBundle(slug, expectedVersion) {
    const db = await this.openDB();
    const cached = await new Promise((resolve) => {
      const tx = db.transaction('bundles', 'readonly');
      const req = tx.objectStore('bundles').get(slug);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
    if (cached && (!expectedVersion || cached.version === expectedVersion)) {
      return { source: 'indexeddb-cache', ...cached };
    }
    const res = await fetch(`${this.baseUrl}/api/games/${encodeURIComponent(slug)}/bundle`);
    if (!res.ok) throw new Error('Bundle fetch failed');
    const data = await res.json();
    await new Promise((resolve) => {
      const tx = db.transaction('bundles', 'readwrite');
      tx.objectStore('bundles').put({ ...data, cachedAt: new Date().toISOString() });
      tx.oncomplete = () => resolve();
    });
    return { source: 'mongodb-network', ...data };
  },
  async recordPlay(slug) {
    fetch(`${this.baseUrl}/api/games/${encodeURIComponent(slug)}/play`, { method: 'POST' }).catch(() => {});
  }
};
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
