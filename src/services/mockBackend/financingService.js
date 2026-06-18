import { appendAuditEvent, randomHash } from './auditService'
import { canPerform, canSeeReceivable, denyMessage } from './permissionService'
import { fail, ok, withLatency } from './response'
import { receivableService } from './receivableService'
import { readStore, writeStore } from './storageAdapter'

function nextApplicationId(items) {
  return `FIN-${new Date().getFullYear()}-${String(items.length + 1).padStart(3, '0')}`
}

function suggestionFor(asset) {
  if (asset.riskScore >= 85) return `建议通过，放款比例不超过 ${Math.round(asset.financeRatio * 100)}%。`
  if (asset.riskScore >= 75) return '建议通过，放款后持续监控回款节点。'
  return '建议人工复核，关注历史回款、账期和交易真实性。'
}

function applicationForAsset(asset, applications) {
  return applications.find((item) => item.receivableId === asset.id)
}

function upsertApplication(asset, currentUser) {
  const applications = readStore('financingApplications', [])
  const existing = applicationForAsset(asset, applications)
  if (existing) return existing

  const app = {
    id: nextApplicationId(applications),
    receivableId: asset.id,
    applicant: asset.supplier,
    bank: asset.bank,
    applyAmount: Math.round(asset.amount * asset.financeRatio),
    financingRate: asset.financeRatio,
    status: 'reviewing',
    riskScore: asset.riskScore,
    suggestion: suggestionFor(asset),
    createdAt: new Date().toISOString(),
    approvedAt: ''
  }

  writeStore('financingApplications', [app, ...applications])
  appendAuditEvent({
    receivableId: asset.id,
    actor: currentUser,
    action: '生成融资申请并进入银行审批队列',
    type: 'financing-submit',
    txHash: asset.hash,
    metadata: { applicationId: app.id, applyAmount: app.applyAmount }
  })
  return app
}

function visibleApplications(currentUser) {
  const assets = readStore('receivables', [])
  const assetMap = new Map(assets.map((asset) => [asset.id, asset]))
  return readStore('financingApplications', [])
    .filter((app) => {
      const asset = assetMap.get(app.receivableId)
      return canSeeReceivable(currentUser, asset)
    })
    .map((app) => ({ ...app, asset: assetMap.get(app.receivableId) }))
}

export const financingService = {
  async list(params = {}, currentUser) {
    return withLatency(() => {
      let applications = visibleApplications(currentUser)
      if (params.status) applications = applications.filter((app) => app.status === params.status)
      return ok(applications, '融资申请已加载')
    }, 180)
  },

  async submit(receivableId, currentUser) {
    return withLatency(() => {
      const asset = readStore('receivables', []).find((item) => item.id === receivableId)
      if (!asset) return fail('NOT_FOUND', '资产不存在')
      if (!canPerform(currentUser, 'pledge', asset)) return fail('PERMISSION_DENIED', denyMessage('提交融资申请'))
      if (asset.status !== 'pledged') return fail('INVALID_STATUS', '资产完成质押后才能提交融资申请')
      return ok(upsertApplication(asset, currentUser), '融资申请已提交')
    })
  },

  async approve(applicationId, currentUser) {
    return withLatency(() => {
      const applications = readStore('financingApplications', [])
      const app = applications.find((item) => item.id === applicationId)
      if (!app) return fail('NOT_FOUND', '融资申请不存在')

      const asset = readStore('receivables', []).find((item) => item.id === app.receivableId)
      if (!asset) return fail('NOT_FOUND', '资产不存在')
      if (!canPerform(currentUser, 'approve', asset)) return fail('PERMISSION_DENIED', denyMessage('审批融资申请'))
      if (!['reviewing', 'submitted'].includes(app.status)) return fail('INVALID_STATUS', '当前申请状态不可审批')

      const next = { ...app, status: 'approved', approvedAt: new Date().toISOString() }
      writeStore(
        'financingApplications',
        applications.map((item) => (item.id === app.id ? next : item))
      )
      appendAuditEvent({
        receivableId: asset.id,
        actor: currentUser,
        action: '银行审批通过融资申请',
        type: 'approve',
        txHash: asset.hash,
        metadata: { applicationId: app.id, previousStatus: app.status, nextStatus: next.status }
      })
      return ok(next, '融资申请已审批通过')
    })
  },

  async reject(applicationId, currentUser) {
    return withLatency(() => {
      const applications = readStore('financingApplications', [])
      const app = applications.find((item) => item.id === applicationId)
      if (!app) return fail('NOT_FOUND', '融资申请不存在')

      const asset = readStore('receivables', []).find((item) => item.id === app.receivableId)
      if (!asset) return fail('NOT_FOUND', '资产不存在')
      if (!canPerform(currentUser, 'reject', asset)) return fail('PERMISSION_DENIED', denyMessage('拒绝融资申请'))

      const next = { ...app, status: 'rejected' }
      writeStore(
        'financingApplications',
        applications.map((item) => (item.id === app.id ? next : item))
      )
      appendAuditEvent({
        receivableId: asset.id,
        actor: currentUser,
        action: '银行拒绝融资申请',
        type: 'reject',
        txHash: asset.hash,
        metadata: { applicationId: app.id, previousStatus: app.status, nextStatus: next.status }
      })
      return ok(next, '融资申请已拒绝')
    })
  },

  async disburse(receivableId, currentUser) {
    return withLatency(() => {
      const asset = readStore('receivables', []).find((item) => item.id === receivableId)
      if (!asset) return fail('NOT_FOUND', '资产不存在')
      if (!canPerform(currentUser, 'finance', asset)) return fail('PERMISSION_DENIED', denyMessage('放款'))
      if (asset.status !== 'pledged') return fail('INVALID_STATUS', '仅已质押资产可以放款')

      const nextHash = randomHash()
      const updatedAsset = receivableService.updateAssetFromFinancing(receivableId, (item) => ({
        ...item,
        status: 'financed',
        pledgeStatus: 'pledged',
        owner: item.bank,
        hash: nextHash
      }))

      const applications = readStore('financingApplications', [])
      const app = applicationForAsset(asset, applications) || upsertApplication(asset, currentUser)
      const updatedApp = {
        ...app,
        status: 'disbursed',
        approvedAt: app.approvedAt || new Date().toISOString()
      }
      writeStore(
        'financingApplications',
        readStore('financingApplications', []).map((item) => (item.id === updatedApp.id ? updatedApp : item))
      )

      appendAuditEvent({
        receivableId,
        actor: currentUser,
        action: `完成授信审查并放款 ${Math.round(asset.amount * asset.financeRatio).toLocaleString('zh-CN')} 元`,
        type: 'finance',
        txHash: nextHash,
        metadata: { previousStatus: asset.status, nextStatus: 'financed', applicationId: updatedApp.id }
      })

      return ok({ application: updatedApp, asset: updatedAsset }, '银行已放款')
    })
  },

  async markDefault(receivableId, currentUser) {
    return withLatency(() => {
      const asset = readStore('receivables', []).find((item) => item.id === receivableId)
      if (!asset) return fail('NOT_FOUND', '资产不存在')
      if (!canPerform(currentUser, 'default', asset)) return fail('PERMISSION_DENIED', denyMessage('登记违约'))
      if (!['pledged', 'financed'].includes(asset.status)) return fail('INVALID_STATUS', '当前资产状态不可登记违约')

      const nextHash = randomHash()
      const updatedAsset = receivableService.updateAssetFromFinancing(receivableId, (item) => ({
        ...item,
        status: 'defaulted',
        hash: nextHash,
        warnings: item.warnings.includes('链上违约记录') ? item.warnings : [...item.warnings, '链上违约记录']
      }))

      writeStore(
        'financingApplications',
        readStore('financingApplications', []).map((app) =>
          app.receivableId === receivableId ? { ...app, status: 'overdue' } : app
        )
      )

      appendAuditEvent({
        receivableId,
        actor: currentUser,
        action: '登记逾期违约并同步监管节点',
        type: 'default',
        txHash: nextHash,
        metadata: { previousStatus: asset.status, nextStatus: 'defaulted' }
      })

      return ok(updatedAsset, '违约记录已登记')
    })
  }
}
