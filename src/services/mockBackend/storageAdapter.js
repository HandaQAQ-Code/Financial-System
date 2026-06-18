import { createSeedState, STORAGE_VERSION } from './seedData'

const prefix = 'scf:'

export const storageKeys = {
  storageVersion: `${prefix}storageVersion`,
  session: `${prefix}session`,
  settings: `${prefix}settings`,
  users: `${prefix}users`,
  receivables: `${prefix}receivables`,
  financingApplications: `${prefix}financingApplications`,
  auditEvents: `${prefix}auditEvents`,
  aiReports: `${prefix}aiReports`
}

const memoryStore = new Map()

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function getStorage() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return {
      getItem: (key) => memoryStore.get(key) || null,
      setItem: (key, value) => memoryStore.set(key, value),
      removeItem: (key) => memoryStore.delete(key)
    }
  }
  return window.localStorage
}

function readRaw(key) {
  return getStorage().getItem(key)
}

function writeRaw(key, value) {
  getStorage().setItem(key, value)
}

export function readStore(key, fallback = null) {
  const raw = readRaw(storageKeys[key])
  if (!raw) return clone(fallback)
  try {
    return JSON.parse(raw)
  } catch {
    return clone(fallback)
  }
}

export function writeStore(key, value) {
  writeRaw(storageKeys[key], JSON.stringify(value))
  return clone(value)
}

export function updateStore(key, updater, fallback = []) {
  const current = readStore(key, fallback)
  const next = updater(clone(current))
  return writeStore(key, next)
}

export function initializeStorage({ force = false, preserveSession = false } = {}) {
  const storage = getStorage()
  const existingVersion = Number(readRaw(storageKeys.storageVersion))

  if (!force && existingVersion === STORAGE_VERSION && readRaw(storageKeys.receivables)) {
    return readSnapshot()
  }

  const previousSession = preserveSession ? readStore('session', null) : null
  const seed = createSeedState()

  Object.entries(seed).forEach(([key, value]) => {
    if (key in storageKeys) {
      writeStore(key, key === 'session' && preserveSession ? previousSession : value)
    }
  })
  storage.setItem(storageKeys.storageVersion, String(STORAGE_VERSION))

  return readSnapshot()
}

export function readSnapshot() {
  const seed = createSeedState()
  return {
    storageVersion: Number(readRaw(storageKeys.storageVersion)) || STORAGE_VERSION,
    session: readStore('session', seed.session),
    settings: readStore('settings', seed.settings),
    users: readStore('users', seed.users),
    receivables: readStore('receivables', seed.receivables),
    financingApplications: readStore('financingApplications', seed.financingApplications),
    auditEvents: readStore('auditEvents', seed.auditEvents),
    aiReports: readStore('aiReports', seed.aiReports)
  }
}

export function resetStorage({ preserveSession = false } = {}) {
  const snapshot = initializeStorage({ force: true, preserveSession })
  const settings = {
    ...snapshot.settings,
    lastResetAt: new Date().toISOString()
  }
  writeStore('settings', settings)
  return readSnapshot()
}

initializeStorage()
