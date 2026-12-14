import type { HistoryEntry } from '../shared/types.js';

/**
 * 历史记录存储。
 *
 * 为什么不用 chrome.storage.local：它的配额是 10MB 级别，而一条记录带
 * stats + 引用会有几 KB，几十条就顶到天花板；IndexedDB 没有这个问题，
 * 还能按 topicId 建索引做增量查询。
 */

export interface HistoryStore {
  put(entry: HistoryEntry): Promise<void>;
  get(topicId: string): Promise<HistoryEntry | null>;
  list(limit?: number): Promise<HistoryEntry[]>;
  remove(topicId: string): Promise<void>;
  clear(): Promise<void>;
  count(): Promise<number>;
}

const DB_NAME = 'douban-ai-analyzer';
const DB_VERSION = 1;
const STORE = 'history';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'topicId' });
        store.createIndex('analyzedAt', 'analyzedAt');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('打开 IndexedDB 失败'));
  });
}

function tx<T>(db: IDBDatabase, mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = run(transaction.objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB 操作失败'));
  });
}

export class IdbHistoryStore implements HistoryStore {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private db(): Promise<IDBDatabase> {
    this.dbPromise ??= openDb();
    return this.dbPromise;
  }

  async put(entry: HistoryEntry): Promise<void> {
    const db = await this.db();
    await tx(db, 'readwrite', (store) => store.put(entry));
  }

  async get(topicId: string): Promise<HistoryEntry | null> {
    const db = await this.db();
    const found = await tx<HistoryEntry | undefined>(db, 'readonly', (store) => store.get(topicId));
    return found ?? null;
  }

  async list(limit = 50): Promise<HistoryEntry[]> {
    const db = await this.db();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readonly');
      const store = transaction.objectStore(STORE);
      if (store.indexNames.contains('analyzedAt')) {
        // 走 analyzedAt 倒序游标：只反序列化前 limit 条，不再全库 getAll()
        const out: HistoryEntry[] = [];
        const req = store.index('analyzedAt').openCursor(null, 'prev');
        req.onsuccess = () => {
          const cursor = req.result;
          if (!cursor || out.length >= limit) {
            resolve(out);
            return;
          }
          out.push(cursor.value as HistoryEntry);
          cursor.continue();
        };
        req.onerror = () => reject(req.error ?? new Error('读取 IndexedDB 游标失败'));
        return;
      }
      const req = store.getAll();
      req.onsuccess = () => {
        const all = (req.result as HistoryEntry[]) ?? [];
        resolve(all.sort((a, b) => b.analyzedAt - a.analyzedAt).slice(0, limit));
      };
      req.onerror = () => reject(req.error ?? new Error('读取 IndexedDB 失败'));
    });
  }

  async remove(topicId: string): Promise<void> {
    const db = await this.db();
    await tx(db, 'readwrite', (store) => store.delete(topicId));
  }

  async clear(): Promise<void> {
    const db = await this.db();
    await tx(db, 'readwrite', (store) => store.clear());
  }

  async count(): Promise<number> {
    const db = await this.db();
    return tx<number>(db, 'readonly', (store) => store.count());
  }
}

/** 测试 / 无 IndexedDB 环境下的替身 */
export function memoryHistoryStore(seed: HistoryEntry[] = []): HistoryStore {
  const map = new Map<string, HistoryEntry>(seed.map((e) => [e.topicId, e]));
  return {
    async put(entry) {
      map.set(entry.topicId, entry);
    },
    async get(topicId) {
      return map.get(topicId) ?? null;
    },
    async list(limit = 50) {
      return [...map.values()].sort((a, b) => b.analyzedAt - a.analyzedAt).slice(0, limit);
    },
    async remove(topicId) {
      map.delete(topicId);
    },
    async clear() {
      map.clear();
    },
    async count() {
      return map.size;
    },
  };
}
