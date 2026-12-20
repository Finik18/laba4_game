import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  register: (username: string, password: string) =>
    ipcRenderer.invoke('auth:register', { username, password }),
  login: (username: string, password: string) =>
    ipcRenderer.invoke('auth:login', { username, password }),
  submitScore: (userId: string, score: number) =>
    ipcRenderer.invoke('score:submit', { userId, score }),
  getLeaderboard: (currentUserId?: string) =>
    ipcRenderer.invoke('leaderboard:get', currentUserId)
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
