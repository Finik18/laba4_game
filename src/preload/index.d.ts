import { ElectronAPI } from '@electron-toolkit/preload'

export interface UserProfile {
  id: string
  username: string
  bestScore: number
}

export interface LeaderboardEntry {
  rank: number
  id: string
  username: string
  bestScore: number
}

export interface AuthResponse {
  ok: boolean
  user?: UserProfile
  error?: string
}

export interface LeaderboardResponse {
  ok: boolean
  top20: LeaderboardEntry[]
  currentUserRank: LeaderboardEntry | null
}

export interface SubmitScoreResponse extends LeaderboardResponse {
  isNewRecord?: boolean
  bestScore?: number
  error?: string
}

export interface CustomAPI {
  register: (username: string, password: string) => Promise<AuthResponse>
  login: (username: string, password: string) => Promise<AuthResponse>
  submitScore: (userId: string, score: number) => Promise<SubmitScoreResponse>
  getLeaderboard: (currentUserId?: string) => Promise<LeaderboardResponse>
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: CustomAPI
  }
}
