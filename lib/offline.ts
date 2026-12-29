import { entry, type Entry } from "./data";
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("sathi-v1", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("queue");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function operation<T>(fn: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction("queue", "readwrite");
    const req = fn(tx.objectStore("queue"));
    tx.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    tx.onabort = () => reject(tx.error);
  });
}
async function key(owner: string) {
  const existing = await operation((s) => s.get(owner));
  if (existing) return existing as CryptoKey;
  const k = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  try {
    await operation((s) => s.add(k, owner));
    return k;
  } catch {
    return (await operation((s) => s.get(owner))) as CryptoKey;
  }
}
const enc = new TextEncoder();
export async function enqueue(owner: string, rows: Entry[]) {
  const k = await key(owner);
  for (const row of rows) {
    const iv = crypto.getRandomValues(new Uint8Array(12)),
      id = owner + "/" + row.id;
    const data = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: enc.encode(id) },
      k,
      enc.encode(JSON.stringify(entry.parse(row))),
    );
    await operation((s) => s.put({ iv, data }, id));
  }
}
async function ids(owner: string) {
  return (await operation((s) => s.getAllKeys()))
    .map(String)
    .filter((x) => x.startsWith(owner + "/"));
}
export async function flush(
  owner: string,
  send: (rows: Entry[]) => Promise<unknown>,
) {
  const list = await ids(owner);
  if (!list.length) return;
  const k = await key(owner);
  for (const id of list) {
    const row = await operation((s) => s.get(id));
    if (!row) continue;
    const text = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: row.iv, additionalData: enc.encode(id) },
      k,
      row.data,
    );
    await send([entry.parse(JSON.parse(new TextDecoder().decode(text)))]);
    await operation((s) => s.delete(id));
  }
}
export async function clearDevice(owner: string) {
  for (const id of [owner, ...(await ids(owner))])
    await operation((s) => s.delete(id));
}
