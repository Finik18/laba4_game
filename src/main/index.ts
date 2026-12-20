import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { createHash, randomUUID } from 'crypto'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'

interface DbUser {
  id: string
  username: string
  passwordHash: string
  bestScore: number
  updatedAt: string
}

interface DatabaseSchema {
  users: DbUser[]
}

function getDbPath(): string {
  // В режиме разработки пишем в корень проекта, в собранном .exe — в userData
  return is.dev ? join(process.cwd(), 'db.json') : join(app.getPath('userData'), 'db.json')
}

function readDb(): DatabaseSchema {
  const dbPath = getDbPath()
  if (!existsSync(dbPath)) {
    const initial: DatabaseSchema = { users: [] }
    writeFileSync(dbPath, JSON.stringify(initial, null, 2), 'utf-8')
    return initial
  }
  try {
    const raw = readFileSync(dbPath, 'utf-8')
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>
    return { users: Array.isArray(parsed.users) ? parsed.users : [] }
  } catch {
    return { users: [] }
  }
}

function writeDb(data: DatabaseSchema): void {
  writeFileSync(getDbPath(), JSON.stringify(data, null, 2), 'utf-8')
}

function hashPassword(password: string): string {
  return createHash('sha256').update(password).digest('hex')
}

function buildLeaderboard(users: DbUser[], currentUserId?: string) {
  const sorted = [...users].sort((a, b) => {
    if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore
    return a.updatedAt.localeCompare(b.updatedAt)
  })

  const top20 = sorted.slice(0, 20).map((u, index) => ({
    rank: index + 1,
    id: u.id,
    username: u.username,
    bestScore: u.bestScore
  }))

  let currentUserRank: { rank: number; id: string; username: string; bestScore: number } | null = null
  if (currentUserId) {
    const idx = sorted.findIndex((u) => u.id === currentUserId)
    if (idx !== -1) {
      const u = sorted[idx]
      currentUserRank = {
        rank: idx + 1,
        id: u.id,
        username: u.username,
        bestScore: u.bestScore
      }
    }
  }

  return { top20, currentUserRank }
}

function registerBackendIpc(): void {
  // Регистрация
  ipcMain.handle('auth:register', (_event, payload: { username: string; password: string }) => {
    const username = payload.username?.trim()
    const password = payload.password ?? ''

    if (!username || username.length < 3) {
      return { ok: false, error: 'Никнейм должен содержать минимум 3 символа' }
    }
    if (password.length < 4) {
      return { ok: false, error: 'Пароль должен содержать минимум 4 символа' }
    }

    const db = readDb()
    const exists = db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())
    if (exists) {
      return { ok: false, error: 'Игрок с таким ником уже зарегистрирован' }
    }

    const newUser: DbUser = {
      id: randomUUID(),
      username,
      passwordHash: hashPassword(password),
      bestScore: 0,
      updatedAt: new Date().toISOString()
    }

    db.users.push(newUser)
    writeDb(db)

    return {
      ok: true,
      user: { id: newUser.id, username: newUser.username, bestScore: newUser.bestScore }
    }
  })

  // Вход
  ipcMain.handle('auth:login', (_event, payload: { username: string; password: string }) => {
    const username = payload.username?.trim()
    const password = payload.password ?? ''

    const db = readDb()
    const user = db.users.find((u) => u.username.toLowerCase() === username?.toLowerCase())

    if (!user || user.passwordHash !== hashPassword(password)) {
      return { ok: false, error: 'Неверный никнейм или пароль' }
    }

    return {
      ok: true,
      user: { id: user.id, username: user.username, bestScore: user.bestScore }
    }
  })

  // Сохранение результата (перезапись ТОЛЬКО если новый результат больше лучшего)
  ipcMain.handle('score:submit', (_event, payload: { userId: string; score: number }) => {
    const db = readDb()
    const user = db.users.find((u) => u.id === payload.userId)
    if (!user) {
      return { ok: false, error: 'Пользователь не найден' }
    }

    const cleanScore = Math.max(0, Math.floor(Number(payload.score) || 0))
    let isNewRecord = false

    if (cleanScore > user.bestScore) {
      user.bestScore = cleanScore
      user.updatedAt = new Date().toISOString()
      isNewRecord = true
      writeDb(db)
    }

    const leaderboard = buildLeaderboard(db.users, user.id)
    return {
      ok: true,
      isNewRecord,
      bestScore: user.bestScore,
      ...leaderboard
    }
  })

  // Получение Топ-20 + места текущего игрока
  ipcMain.handle('leaderboard:get', (_event, currentUserId?: string) => {
    const db = readDb()
    return {
      ok: true,
      ...buildLeaderboard(db.users, currentUserId)
    }
  })
}

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.trashrush.game')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  registerBackendIpc()
  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
