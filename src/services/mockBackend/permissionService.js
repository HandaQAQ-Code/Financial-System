export const roleEntryRoutes = {
  supplier: 'receivables',
  core: 'receivables',
  bank: 'financing',
  regulator: 'supervision'
}

export const roleModuleRoutes = {
  supplier: ['receivables', 'financing', 'ai-risk'],
  core: ['receivables', 'supervision'],
  bank: ['financing', 'dashboard', 'ai-risk'],
  regulator: ['supervision', 'dashboard', 'ai-risk']
}

const actionPermissions = {
  create: ['supplier'],
  confirm: ['core'],
  transfer: ['supplier'],
  pledge: ['supplier'],
  finance: ['bank'],
  approve: ['bank'],
  reject: ['bank'],
  repay: ['core'],
  default: ['bank'],
  exportEvidence: ['regulator'],
  aiReport: ['bank', 'regulator', 'supplier']
}

export function canAccessModule(user, routeName) {
  if (!routeName || routeName === 'workspace-home') return true
  return Boolean(user && roleModuleRoutes[user.role]?.includes(routeName))
}

export function canPerform(user, action, asset = null) {
  if (!user) return false
  if (!actionPermissions[action]?.includes(user.role)) return false
  if (!asset) return true

  if (user.role === 'supplier') return asset.supplier === user.orgName
  if (user.role === 'core') return asset.debtor === user.orgName || asset.coreEnterprise === user.orgName
  if (user.role === 'bank') return asset.bank === user.orgName
  if (user.role === 'regulator') return true
  return false
}

export function canSeeReceivable(user, asset) {
  if (!user || !asset) return false
  if (user.role === 'supplier') return asset.supplier === user.orgName
  if (user.role === 'core') return asset.debtor === user.orgName || asset.coreEnterprise === user.orgName
  if (user.role === 'bank') {
    return asset.bank === user.orgName && ['confirmed', 'transferred', 'pledged', 'financed', 'repaid', 'defaulted'].includes(asset.status)
  }
  if (user.role === 'regulator') return true
  return false
}

export function canSeeAuditEvent(user, event, asset) {
  if (!user) return false
  if (user.role === 'regulator') return true
  return canSeeReceivable(user, asset) || event.actorOrg === user.orgName
}

export function denyMessage(action = '该操作') {
  return `当前身份无权执行${action}`
}
