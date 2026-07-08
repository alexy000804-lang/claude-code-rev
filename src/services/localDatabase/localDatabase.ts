import initSqlJs from 'sql.js'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'

const DB_PATH = join(process.env.HOME || '/tmp', '.claude', 'agent.db')
const SQL_DIR = join(process.env.HOME || '/tmp', '.claude')

let dbInstance: unknown = null
let DatabaseClass: new (data?: Uint8Array) => unknown | null = null

interface SqlJsStatement {
  get: (params?: unknown[]) => unknown[] | undefined
  run: (params?: unknown[]) => { lastInsertRowid?: number }
  bind: (params: unknown[]) => void
  step: () => boolean
  reset: () => void
  free: () => void
  getColumnNames: () => string[]
}

interface SqlJsDatabase {
  run: (sql: string, params?: unknown[]) => { lastInsertRowid?: number }
  exec: (sql: string) => Array<{ columns: string[]; values: unknown[][] }>
  prepare: (sql: string) => SqlJsStatement
  export: () => Uint8Array
}

async function getDatabase(): Promise<SqlJsDatabase> {
  if (DatabaseClass === null) {
    const sqlModule = await initSqlJs()
    DatabaseClass = sqlModule.Database as new (data?: Uint8Array) => unknown
  }
  
  if (dbInstance === null) {
    if (!existsSync(SQL_DIR)) {
      mkdirSync(SQL_DIR, { recursive: true })
    }
    
    if (existsSync(DB_PATH)) {
      const buffer = readFileSync(DB_PATH)
      dbInstance = new DatabaseClass(new Uint8Array(buffer))
    } else {
      dbInstance = new DatabaseClass()
    }
    
    initializeDatabase(dbInstance as SqlJsDatabase)
  }
  return dbInstance as SqlJsDatabase
}

function initializeDatabase(db: SqlJsDatabase): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS kv_store (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT NOT NULL UNIQUE,
      value TEXT NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
    );
  `)
  
  db.run(`
    CREATE TABLE IF NOT EXISTS skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      content TEXT NOT NULL,
      source TEXT DEFAULT 'local',
      allowed_tools TEXT,
      when_to_use TEXT,
      argument_hint TEXT,
      arguments TEXT,
      context TEXT,
      version TEXT,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
    );
  `)
  
  db.run(`
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL UNIQUE,
      metadata TEXT,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
      updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
    );
  `)
  
  db.run(`
    CREATE TABLE IF NOT EXISTS chat_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      message TEXT NOT NULL,
      role TEXT NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
    );
  `)
  
  saveDatabase(db)
}

function saveDatabase(db: SqlJsDatabase): void {
  const data = db.export()
  writeFileSync(DB_PATH, Buffer.from(data))
}

function queryAll(stmt: SqlJsStatement, params?: unknown[]): unknown[][] {
  const results: unknown[][] = []
  if (params && params.length > 0) {
    stmt.bind(params)
  }
  while (stmt.step()) {
    const row = stmt.get()
    if (row) {
      results.push(row)
    }
  }
  stmt.reset()
  stmt.free()
  return results
}

async function setKeyValue(key: string, value: string): Promise<void> {
  const db = await getDatabase()
  db.run(`
    INSERT OR REPLACE INTO kv_store (key, value, updated_at)
    VALUES (?, ?, strftime('%s', 'now'))
  `, [key, value])
  saveDatabase(db)
}

async function getKeyValue(key: string): Promise<string | null> {
  const db = await getDatabase()
  const stmt = db.prepare('SELECT value FROM kv_store WHERE key = ?')
  const result = stmt.get([key])
  stmt.free()
  return result && result.length > 0 ? (result[0] as string) : null
}

async function deleteKeyValue(key: string): Promise<void> {
  const db = await getDatabase()
  db.run('DELETE FROM kv_store WHERE key = ?', [key])
  saveDatabase(db)
}

async function listKeys(): Promise<string[]> {
  const db = await getDatabase()
  const stmt = db.prepare('SELECT key FROM kv_store')
  const results = queryAll(stmt)
  return results.map(r => r[0] as string)
}

export interface Skill {
  name: string
  description?: string
  content: string
  source?: string
  allowed_tools?: string[]
  when_to_use?: string
  argument_hint?: string
  arguments?: string[]
  context?: string
  version?: string
}

async function saveSkill(skill: Skill): Promise<number> {
  const db = await getDatabase()
  const result = db.run(`
    INSERT OR REPLACE INTO skills (
      name, description, content, source, allowed_tools, when_to_use,
      argument_hint, arguments, context, version, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, strftime('%s', 'now'))
  `, [
    skill.name,
    skill.description || null,
    skill.content,
    skill.source || 'local',
    skill.allowed_tools ? JSON.stringify(skill.allowed_tools) : null,
    skill.when_to_use || null,
    skill.argument_hint || null,
    skill.arguments ? JSON.stringify(skill.arguments) : null,
    skill.context || null,
    skill.version || null,
  ])
  saveDatabase(db)
  return result.lastInsertRowid || 0
}

async function getSkill(name: string): Promise<Skill | null> {
  const db = await getDatabase()
  const stmt = db.prepare('SELECT name, description, content, source, allowed_tools, when_to_use, argument_hint, arguments, context, version FROM skills WHERE name = ?')
  const result = stmt.get([name])
  stmt.free()
  if (!result || result.length === 0) return null
  
  return {
    name: result[0] as string,
    description: result[1] ? (result[1] as string) : undefined,
    content: result[2] as string,
    source: result[3] ? (result[3] as string) : undefined,
    allowed_tools: result[4] ? JSON.parse(result[4] as string) : undefined,
    when_to_use: result[5] ? (result[5] as string) : undefined,
    argument_hint: result[6] ? (result[6] as string) : undefined,
    arguments: result[7] ? JSON.parse(result[7] as string) : undefined,
    context: result[8] ? (result[8] as string) : undefined,
    version: result[9] ? (result[9] as string) : undefined,
  }
}

async function listSkills(): Promise<Skill[]> {
  const db = await getDatabase()
  const stmt = db.prepare('SELECT name, description, content, source, allowed_tools, when_to_use, argument_hint, arguments, context, version FROM skills')
  const results = queryAll(stmt)
  
  return results.map(row => ({
    name: row[0] as string,
    description: row[1] ? (row[1] as string) : undefined,
    content: row[2] as string,
    source: row[3] ? (row[3] as string) : undefined,
    allowed_tools: row[4] ? JSON.parse(row[4] as string) : undefined,
    when_to_use: row[5] ? (row[5] as string) : undefined,
    argument_hint: row[6] ? (row[6] as string) : undefined,
    arguments: row[7] ? JSON.parse(row[7] as string) : undefined,
    context: row[8] ? (row[8] as string) : undefined,
    version: row[9] ? (row[9] as string) : undefined,
  }))
}

async function deleteSkill(name: string): Promise<void> {
  const db = await getDatabase()
  db.run('DELETE FROM skills WHERE name = ?', [name])
  saveDatabase(db)
}

async function saveSession(sessionId: string, metadata: Record<string, unknown>): Promise<void> {
  const db = await getDatabase()
  db.run(`
    INSERT OR REPLACE INTO sessions (session_id, metadata, updated_at)
    VALUES (?, ?, strftime('%s', 'now'))
  `, [sessionId, JSON.stringify(metadata)])
  saveDatabase(db)
}

async function getSession(sessionId: string): Promise<Record<string, unknown> | null> {
  const db = await getDatabase()
  const stmt = db.prepare('SELECT metadata FROM sessions WHERE session_id = ?')
  const result = stmt.get([sessionId])
  stmt.free()
  if (!result || result.length === 0) return null
  return JSON.parse(result[0] as string)
}

async function saveChatMessage(sessionId: string, message: string, role: string): Promise<void> {
  const db = await getDatabase()
  db.run('INSERT INTO chat_history (session_id, message, role, created_at) VALUES (?, ?, ?, strftime("%s", "now"))', [sessionId, message, role])
  saveDatabase(db)
}

async function getChatHistory(sessionId: string): Promise<Array<{ message: string; role: string; created_at: number }>> {
  const db = await getDatabase()
  const stmt = db.prepare('SELECT message, role, created_at FROM chat_history WHERE session_id = ? ORDER BY created_at ASC')
  const results = queryAll(stmt, [sessionId])
  return results.map(row => ({
    message: row[0] as string,
    role: row[1] as string,
    created_at: row[2] as number,
  }))
}

async function executeSQL(sql: string, params: unknown[] = []): Promise<unknown[]> {
  const db = await getDatabase()
  if (sql.trim().toUpperCase().startsWith('SELECT')) {
    const stmt = db.prepare(sql)
    return queryAll(stmt, params) as unknown[]
  } else {
    db.run(sql, params)
    saveDatabase(db)
    return []
  }
}

export {
  getDatabase,
  initializeDatabase,
  setKeyValue,
  getKeyValue,
  deleteKeyValue,
  listKeys,
  saveSkill,
  getSkill,
  listSkills,
  deleteSkill,
  saveSession,
  getSession,
  saveChatMessage,
  getChatHistory,
  executeSQL,
}