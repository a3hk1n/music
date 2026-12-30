import { STORAGE_KEY, SCHEMA_VERSION } from './utils/constants.js';
import { buildSeedData } from './seed.js';
import { generateId } from './utils/helpers.js';

let dbCache = null;

function safeLoad() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.schemaVersion) return null;
    return parsed;
  } catch (e) {
    console.error('Failed to load DB from LocalStorage:', e);
    return null;
  }
}

export const db = {
  initialize() {
    const existing = safeLoad();
    if (existing) {
      dbCache = existing;
    } else {
      dbCache = buildSeedData();
      this.persist();
    }
    return dbCache;
  },

  persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dbCache));
    } catch (e) {
      console.error('Persist failed:', e);
    }
  },

  getAll() {
    if (!dbCache) this.initialize();
    return dbCache;
  },

  getCollection(name) {
    const data = this.getAll();
    return data[name] || [];
  },

  add(collection, item) {
    const data = this.getAll();
    if (!Array.isArray(data[collection])) data[collection] = [];
    const now = new Date().toISOString();
    const record = { id: item.id || generateId(collection.slice(0, 3)), createdAt: item.createdAt || now, updatedAt: now, ...item };
    data[collection].push(record);
    this.persist();
    return record;
  },

  update(collection, id, patch) {
    const data = this.getAll();
    const list = data[collection] || [];
    const idx = list.findIndex(x => x.id === id);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
    this.persist();
    return list[idx];
  },

  updateSettings(patch) {
    const data = this.getAll();
    data.settings = { ...data.settings, ...patch };
    this.persist();
    return data.settings;
  },

  logActivity({ action, entityType, entityId, description, actorRole, actorId, metadata = {} }) {
    const entry = {
      id: generateId('log'),
      action, entityType, entityId, description,
      actorRole: actorRole || 'admin',
      actorId: actorId || 'admin_1',
      timestamp: new Date().toISOString(),
      metadata,
    };
    const data = this.getAll();
    data.activityLogs.unshift(entry);
    if (data.activityLogs.length > 200) data.activityLogs.length = 200;
    this.persist();
    return entry;
  },

  backup() {
    return JSON.stringify(this.getAll(), null, 2);
  },

  restore(jsonString) {
    const parsed = JSON.parse(jsonString);
    if (!parsed || !parsed.students || !parsed.teachers || !parsed.sessions) {
      throw new Error('ساختار فایل پشتیبان نامعتبر است.');
    }
    parsed.schemaVersion = parsed.schemaVersion || SCHEMA_VERSION;
    dbCache = parsed;
    this.persist();
    return true;
  },

  reset() {
    dbCache = buildSeedData();
    this.persist();
    return dbCache;
  },
};
