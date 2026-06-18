import { readStore, writeStore } from './storageAdapter'
import { fail, ok, withLatency } from './response'

function publicUser(user) {
  if (!user) return null
  return { ...user }
}

export function getCurrentUserSync() {
  const session = readStore('session', null)
  if (!session?.userId) return null
  return publicUser(readStore('users', []).find((user) => user.id === session.userId) || null)
}

export const authService = {
  async listUsers(role = '') {
    return withLatency(() => {
      const users = readStore('users', [])
      const visibleUsers = role ? users.filter((user) => user.role === role) : users
      return ok(visibleUsers.map(publicUser), '登录身份已加载')
    }, 120)
  },

  async login(identity) {
    return withLatency(() => {
      const users = readStore('users', [])
      const user = users.find((item) => item.id === identity) || users.find((item) => item.role === identity)
      if (!user) return fail('USER_NOT_FOUND', '未找到该身份')

      writeStore('session', {
        userId: user.id,
        role: user.role,
        name: user.name,
        orgName: user.orgName,
        loggedInAt: new Date().toISOString()
      })

      return ok(publicUser(user), '登录成功')
    })
  },

  async logout() {
    return withLatency(() => {
      writeStore('session', null)
      return ok(null, '已退出登录')
    }, 160)
  },

  async getCurrentUser() {
    return withLatency(() => ok(getCurrentUserSync(), '当前身份已恢复'), 120)
  }
}
