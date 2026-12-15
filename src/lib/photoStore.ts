/**
 * OOTD 照片的本地缓存(IndexedDB,库名 colday-media)。
 * - `blobs`:key → Blob;`meta`:key → {used, up, bytes, type}
 * - 本地最多 MAX_LOCAL(300)张:超出时按「最早入库/下载」(LRU)淘汰**已上传**的;
 *   还没上传到 bucket 的受保护(那是唯一的副本),所以同步没开时可能暂时超过上限。
 * - 所有函数都吞掉异常(隐私模式/配额/不支持 IDB 时返回空值),照片功能降级为「只存天气」。
 */

export const MAX_LOCAL = 300;

export interface PhotoMeta {
  key: string;
  used: number; // 入库/最近下载时间,淘汰依据
  up: boolean; // 已上传到 bucket
  bytes: number;
  type: string;
}

const DB_NAME = "colday-media";
let dbp: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("no idb"));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("blobs")) db.createObjectStore("blobs");
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("idb blocked"));
  });
  dbp.catch(() => (dbp = null));
  return dbp;
}

function wrap<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => {
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}
function done(tx: IDBTransaction): Promise<void> {
  return new Promise((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error ?? new Error("abort"));
  });
}

export async function putPhoto(key: string, blob: Blob, up: boolean): Promise<boolean> {
  try {
    const db = await open();
    const tx = db.transaction(["blobs", "meta"], "readwrite");
    tx.objectStore("blobs").put(blob, key);
    tx.objectStore("meta").put({ key, used: Date.now(), up, bytes: blob.size, type: blob.type } satisfies PhotoMeta);
    await done(tx);
    return true;
  } catch {
    return false;
  }
}

export async function getPhoto(key: string): Promise<Blob | null> {
  try {
    const db = await open();
    const b = await wrap(db.transaction("blobs").objectStore("blobs").get(key));
    return b instanceof Blob ? b : null;
  } catch {
    return null;
  }
}

export async function listMeta(): Promise<PhotoMeta[]> {
  try {
    const db = await open();
    return (await wrap(db.transaction("meta").objectStore("meta").getAll())) as PhotoMeta[];
  } catch {
    return [];
  }
}

export async function markUp(key: string): Promise<void> {
  try {
    const db = await open();
    const tx = db.transaction("meta", "readwrite");
    const st = tx.objectStore("meta");
    const m = (await wrap(st.get(key))) as PhotoMeta | undefined;
    if (m) st.put({ ...m, up: true });
    await done(tx);
  } catch {
    /* ignore */
  }
}

export async function deletePhotos(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  try {
    const db = await open();
    const tx = db.transaction(["blobs", "meta"], "readwrite");
    for (const k of keys) {
      tx.objectStore("blobs").delete(k);
      tx.objectStore("meta").delete(k);
    }
    await done(tx);
  } catch {
    /* ignore */
  }
}

/** 纯函数:给定当前元数据,算出要淘汰哪些(便于单测) */
export function pickEvictions(metas: PhotoMeta[], max = MAX_LOCAL): string[] {
  const over = metas.length - max;
  if (over <= 0) return [];
  return metas
    .filter((m) => m.up)
    .sort((a, b) => a.used - b.used)
    .slice(0, over)
    .map((m) => m.key);
}

/** 返回被淘汰的 key 与「仍然超限(因为未上传受保护)」的张数 */
export async function enforceLimit(max = MAX_LOCAL): Promise<{ evicted: string[]; over: number }> {
  const metas = await listMeta();
  const evicted = pickEvictions(metas, max);
  await deletePhotos(evicted);
  return { evicted, over: Math.max(0, metas.length - evicted.length - max) };
}

/** 清理孤儿:本地有、但数据库里已无对应(或已删除)打卡的照片 */
export async function gcPhotos(valid: Set<string>): Promise<number> {
  const metas = await listMeta();
  const orphan = metas.filter((m) => !valid.has(m.key)).map((m) => m.key);
  await deletePhotos(orphan);
  return orphan.length;
}
