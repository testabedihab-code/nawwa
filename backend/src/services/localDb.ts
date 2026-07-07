/**
 * Local file-backed Firestore shim for development.
 *
 * Implements the subset of the firebase-admin Firestore API that Nawwa Code
 * uses, so the app runs with zero external services. Data persists to
 * backend/.data/db.json. This is intended for local development only — set real
 * Firebase credentials in .env to use Firestore in production.
 *
 * Supported surface:
 *   firestore.collection(path) / .batch() / .runTransaction(fn)
 *   collection.doc(id?) / .where() / .orderBy() / .limit() / .offset() / .get()
 *   docRef.get() / .set(data, {merge}) / .update(data) / .delete()
 *            / .collection(sub) / .id / .firestore
 *   snapshot.exists / .data() / .id / .ref     (query: .docs / .empty / .size / .forEach)
 *   batch.set/update/delete/commit
 *   transaction.get/set/update/delete
 *   FieldValue.increment / serverTimestamp / arrayUnion / arrayRemove / delete
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

type DocData = Record<string, any>;
type WhereOp = '==' | '!=' | '>' | '>=' | '<' | '<=' | 'in' | 'array-contains';

const DATA_DIR = path.resolve(__dirname, '../../.data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');

// ---------------------------------------------------------------------------
// FieldValue sentinels
// ---------------------------------------------------------------------------
class FieldTransform {
  constructor(public type: string, public operand?: any) {}
}

export const LocalFieldValue = {
  increment: (n: number) => new FieldTransform('increment', n),
  serverTimestamp: () => new FieldTransform('serverTimestamp'),
  arrayUnion: (...els: any[]) => new FieldTransform('arrayUnion', els),
  arrayRemove: (...els: any[]) => new FieldTransform('arrayRemove', els),
  delete: () => new FieldTransform('delete'),
};

// ---------------------------------------------------------------------------
// (de)serialization — preserve Date across JSON persistence
// ---------------------------------------------------------------------------
function serialize(value: any): any {
  if (value instanceof Date) return { __date: value.toISOString() };
  if (Array.isArray(value)) return value.map(serialize);
  if (value && typeof value === 'object') {
    const out: DocData = {};
    for (const k of Object.keys(value)) out[k] = serialize(value[k]);
    return out;
  }
  return value;
}

function deserialize(value: any): any {
  if (value && typeof value === 'object') {
    if (typeof value.__date === 'string') return new Date(value.__date);
    if (Array.isArray(value)) return value.map(deserialize);
    const out: DocData = {};
    for (const k of Object.keys(value)) out[k] = deserialize(value[k]);
    return out;
  }
  return value;
}

function deepClone<T>(value: T): T {
  return deserialize(serialize(value));
}

// ---------------------------------------------------------------------------
// Store: flat map of "collection/path" -> (docId -> data)
// ---------------------------------------------------------------------------
class Store {
  private data: Map<string, Map<string, DocData>> = new Map();
  private saveScheduled = false;

  constructor() {
    this.load();
  }

  private load(): void {
    try {
      if (!fs.existsSync(DATA_FILE)) return;
      const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
      for (const collPath of Object.keys(raw)) {
        const docs = new Map<string, DocData>();
        for (const docId of Object.keys(raw[collPath])) {
          docs.set(docId, deserialize(raw[collPath][docId]));
        }
        this.data.set(collPath, docs);
      }
    } catch (err) {
      console.warn('[localDb] failed to load db.json, starting empty:', (err as Error).message);
    }
  }

  persist(): void {
    if (this.saveScheduled) return;
    this.saveScheduled = true;
    // Debounce bursts of writes within the same tick into one flush.
    setImmediate(() => {
      this.saveScheduled = false;
      try {
        if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
        const obj: Record<string, Record<string, any>> = {};
        for (const [collPath, docs] of this.data.entries()) {
          obj[collPath] = {};
          for (const [docId, docData] of docs.entries()) {
            obj[collPath][docId] = serialize(docData);
          }
        }
        fs.writeFileSync(DATA_FILE, JSON.stringify(obj, null, 2));
      } catch (err) {
        console.warn('[localDb] failed to persist db.json:', (err as Error).message);
      }
    });
  }

  private coll(collPath: string): Map<string, DocData> {
    let docs = this.data.get(collPath);
    if (!docs) {
      docs = new Map();
      this.data.set(collPath, docs);
    }
    return docs;
  }

  read(collPath: string, docId: string): DocData | undefined {
    const docs = this.data.get(collPath);
    const found = docs?.get(docId);
    return found ? deepClone(found) : undefined;
  }

  readAll(collPath: string): { id: string; data: DocData }[] {
    const docs = this.data.get(collPath);
    if (!docs) return [];
    return [...docs.entries()].map(([id, data]) => ({ id, data: deepClone(data) }));
  }

  write(collPath: string, docId: string, data: DocData): void {
    this.coll(collPath).set(docId, deepClone(data));
    this.persist();
  }

  remove(collPath: string, docId: string): void {
    this.data.get(collPath)?.delete(docId);
    this.persist();
  }
}

// ---------------------------------------------------------------------------
// Field-path helpers (dot notation + FieldValue transforms)
// ---------------------------------------------------------------------------
function setPath(obj: DocData, dotted: string, value: any): void {
  const parts = dotted.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (typeof cur[p] !== 'object' || cur[p] === null || Array.isArray(cur[p])) cur[p] = {};
    cur = cur[p];
  }
  cur[parts[parts.length - 1]] = value;
}

function getPath(obj: DocData, dotted: string): any {
  return dotted.split('.').reduce((acc, p) => (acc == null ? undefined : acc[p]), obj);
}

function deletePath(obj: DocData, dotted: string): void {
  const parts = dotted.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    cur = cur?.[parts[i]];
    if (cur == null) return;
  }
  delete cur[parts[parts.length - 1]];
}

function applyTransform(existing: any, t: FieldTransform): any {
  switch (t.type) {
    case 'increment':
      return (typeof existing === 'number' ? existing : 0) + t.operand;
    case 'serverTimestamp':
      return new Date();
    case 'arrayUnion': {
      const arr = Array.isArray(existing) ? [...existing] : [];
      for (const el of t.operand) if (!arr.some(x => JSON.stringify(x) === JSON.stringify(el))) arr.push(el);
      return arr;
    }
    case 'arrayRemove': {
      const arr = Array.isArray(existing) ? [...existing] : [];
      return arr.filter(x => !t.operand.some((el: any) => JSON.stringify(x) === JSON.stringify(el)));
    }
    default:
      return existing;
  }
}

/** Deep-merge `patch` into `base` (used by set({merge:true})). */
function deepMerge(base: DocData, patch: DocData): DocData {
  const out: DocData = { ...base };
  for (const k of Object.keys(patch)) {
    const v = patch[k];
    if (v instanceof FieldTransform) {
      if (v.type === 'delete') delete out[k];
      else out[k] = applyTransform(out[k], v);
    } else if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)) {
      out[k] = deepMerge(typeof out[k] === 'object' && out[k] ? out[k] : {}, v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

/** Apply an update() payload: supports dot-paths and FieldValue transforms. */
function applyUpdate(base: DocData, patch: DocData): DocData {
  const out = deepClone(base);
  for (const k of Object.keys(patch)) {
    const v = patch[k];
    if (v instanceof FieldTransform) {
      if (v.type === 'delete') deletePath(out, k);
      else setPath(out, k, applyTransform(getPath(out, k), v));
    } else {
      setPath(out, k, v instanceof Date ? v : deepClone(v));
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Snapshots
// ---------------------------------------------------------------------------
class DocumentSnapshot {
  constructor(
    public readonly id: string,
    private readonly _data: DocData | undefined,
    public readonly ref: DocumentReference
  ) {}
  get exists(): boolean {
    return this._data !== undefined;
  }
  data(): DocData | undefined {
    return this._data ? deepClone(this._data) : undefined;
  }
}

class QuerySnapshot {
  constructor(public readonly docs: DocumentSnapshot[]) {}
  get empty(): boolean {
    return this.docs.length === 0;
  }
  get size(): number {
    return this.docs.length;
  }
  forEach(cb: (doc: DocumentSnapshot) => void): void {
    this.docs.forEach(cb);
  }
}

// ---------------------------------------------------------------------------
// Query / CollectionReference
// ---------------------------------------------------------------------------
function compare(a: any, b: any): number {
  const av = a instanceof Date ? a.getTime() : a;
  const bv = b instanceof Date ? b.getTime() : b;
  if (av < bv) return -1;
  if (av > bv) return 1;
  return 0;
}

class Query {
  protected filters: { field: string; op: WhereOp; value: any }[] = [];
  protected orders: { field: string; dir: 'asc' | 'desc' }[] = [];
  protected _limit?: number;
  protected _offset = 0;

  constructor(protected store: Store, protected firestore: LocalFirestore, protected collPath: string) {}

  private clone(): Query {
    const q = new Query(this.store, this.firestore, this.collPath);
    q.filters = [...this.filters];
    q.orders = [...this.orders];
    q._limit = this._limit;
    q._offset = this._offset;
    return q;
  }

  where(field: string, op: WhereOp, value: any): Query {
    const q = this.clone();
    q.filters.push({ field, op, value });
    return q;
  }

  orderBy(field: string, dir: 'asc' | 'desc' = 'asc'): Query {
    const q = this.clone();
    q.orders.push({ field, dir });
    return q;
  }

  limit(n: number): Query {
    const q = this.clone();
    q._limit = n;
    return q;
  }

  offset(n: number): Query {
    const q = this.clone();
    q._offset = n;
    return q;
  }

  private matches(data: DocData): boolean {
    return this.filters.every(({ field, op, value }) => {
      const fv = getPath(data, field);
      switch (op) {
        case '==': return JSON.stringify(fv) === JSON.stringify(value);
        case '!=': return JSON.stringify(fv) !== JSON.stringify(value);
        case '>': return compare(fv, value) > 0;
        case '>=': return compare(fv, value) >= 0;
        case '<': return compare(fv, value) < 0;
        case '<=': return compare(fv, value) <= 0;
        case 'in': return Array.isArray(value) && value.some(v => JSON.stringify(v) === JSON.stringify(fv));
        case 'array-contains': return Array.isArray(fv) && fv.some(x => JSON.stringify(x) === JSON.stringify(value));
        default: return true;
      }
    });
  }

  async get(): Promise<QuerySnapshot> {
    let rows = this.store.readAll(this.collPath).filter(r => this.matches(r.data));

    for (const { field, dir } of [...this.orders].reverse()) {
      rows.sort((a, b) => {
        const c = compare(getPath(a.data, field), getPath(b.data, field));
        return dir === 'desc' ? -c : c;
      });
    }

    if (this._offset) rows = rows.slice(this._offset);
    if (this._limit !== undefined) rows = rows.slice(0, this._limit);

    return new QuerySnapshot(
      rows.map(r => {
        const ref = new DocumentReference(this.store, this.firestore, this.collPath, r.id);
        return new DocumentSnapshot(r.id, r.data, ref);
      })
    );
  }
}

class CollectionReference extends Query {
  doc(id?: string): DocumentReference {
    const docId = id ?? crypto.randomUUID();
    return new DocumentReference(this.store, this.firestore, this.collPath, docId);
  }

  async add(data: DocData): Promise<DocumentReference> {
    const ref = this.doc();
    await ref.set(data);
    return ref;
  }
}

// ---------------------------------------------------------------------------
// DocumentReference
// ---------------------------------------------------------------------------
class DocumentReference {
  constructor(
    private store: Store,
    public readonly firestore: LocalFirestore,
    private collPath: string,
    public readonly id: string
  ) {}

  get path(): string {
    return `${this.collPath}/${this.id}`;
  }

  collection(name: string): CollectionReference {
    return new CollectionReference(this.store, this.firestore, `${this.collPath}/${this.id}/${name}`);
  }

  async get(): Promise<DocumentSnapshot> {
    return new DocumentSnapshot(this.id, this.store.read(this.collPath, this.id), this);
  }

  async set(data: DocData, options?: { merge?: boolean }): Promise<void> {
    if (options?.merge) {
      const existing = this.store.read(this.collPath, this.id) ?? {};
      this.store.write(this.collPath, this.id, deepMerge(existing, data));
    } else {
      this.store.write(this.collPath, this.id, deepMerge({}, data));
    }
  }

  async update(data: DocData): Promise<void> {
    const existing = this.store.read(this.collPath, this.id);
    if (existing === undefined) throw new Error(`No document to update: ${this.path}`);
    this.store.write(this.collPath, this.id, applyUpdate(existing, data));
  }

  async delete(): Promise<void> {
    this.store.remove(this.collPath, this.id);
  }

  // internal helpers for batch/transaction
  _collPath(): string {
    return this.collPath;
  }
}

// ---------------------------------------------------------------------------
// Batch & Transaction
// ---------------------------------------------------------------------------
type WriteFn = () => Promise<void>;

class WriteBatch {
  private ops: WriteFn[] = [];
  set(ref: DocumentReference, data: DocData, options?: { merge?: boolean }): WriteBatch {
    this.ops.push(() => ref.set(data, options));
    return this;
  }
  update(ref: DocumentReference, data: DocData): WriteBatch {
    this.ops.push(() => ref.update(data));
    return this;
  }
  delete(ref: DocumentReference): WriteBatch {
    this.ops.push(() => ref.delete());
    return this;
  }
  async commit(): Promise<void> {
    for (const op of this.ops) await op();
    this.ops = [];
  }
}

class Transaction {
  get(ref: DocumentReference): Promise<DocumentSnapshot> {
    return ref.get();
  }
  set(ref: DocumentReference, data: DocData, options?: { merge?: boolean }): Transaction {
    void ref.set(data, options);
    return this;
  }
  update(ref: DocumentReference, data: DocData): Transaction {
    void ref.update(data);
    return this;
  }
  delete(ref: DocumentReference): Transaction {
    void ref.delete();
    return this;
  }
}

// ---------------------------------------------------------------------------
// Firestore root
// ---------------------------------------------------------------------------
export class LocalFirestore {
  private store = new Store();

  collection(path: string): CollectionReference {
    return new CollectionReference(this.store, this, path);
  }

  batch(): WriteBatch {
    return new WriteBatch();
  }

  async runTransaction<T>(fn: (t: Transaction) => Promise<T>): Promise<T> {
    // Single-threaded, no real contention: run against live store.
    return fn(new Transaction());
  }
}

export function createLocalFirestore(): LocalFirestore {
  return new LocalFirestore();
}
