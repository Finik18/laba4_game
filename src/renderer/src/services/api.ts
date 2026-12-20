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

export interface LeaderboardData {
  top20: LeaderboardEntry[]
  currentUserRank: LeaderboardEntry | null
}

const SESSION_KEY = 'trash_rush_current_user'

export const apiService = {
  getCurrentUser(): UserProfile | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY)
      return raw ? (JSON.parse(raw) as UserProfile) : null
    } catch {
      return null
    }
  },

  logout(): void {
    localStorage.removeItem(SESSION_KEY)
  },

  async register(username: string, password: string): Promise<UserProfile> {
    const res = await window.api.register(username, password)
    if (!res.ok || !res.user) {
      throw new Error(res.error || 'Ошибка регистрации')
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(res.user))
    return res.user
  },

  async login(username: string, password: string): Promise<UserProfile> {
    const res = await window.api.login(username, password)
    if (!res.ok || !res.user) {
      throw new Error(res.error || 'Ошибка входа')
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(res.user))
    return res.user
  },

  async submitScore(score: number): Promise<{
    isNewRecord: boolean
    bestScore: number
    top20: LeaderboardEntry[]
    currentUserRank: LeaderboardEntry | null
  }> {
    const user = this.getCurrentUser()
    if (!user) {
      const lb = await this.getLeaderboard()
      return { isNewRecord: false, bestScore: 0, ...lb }
    }

    const res = await window.api.submitScore(user.id, score)
    if (!res.ok) {
      throw new Error(res.error || 'Не удалось сохранить рекорд')
    }

    if (typeof res.bestScore === 'number') {
      user.bestScore = res.bestScore
      localStorage.setItem(SESSION_KEY, JSON.stringify(user))
    }

    return {
      isNewRecord: Boolean(res.isNewRecord),
      bestScore: res.bestScore ?? user.bestScore,
      top20: res.top20,
      currentUserRank: res.currentUserRank
    }
  },

  async getLeaderboard(): Promise<LeaderboardData> {
    const user = this.getCurrentUser()
    const res = await window.api.getLeaderboard(user?.id)
    return {
      top20: res.top20,
      currentUserRank: res.currentUserRank
    }
  }
}
