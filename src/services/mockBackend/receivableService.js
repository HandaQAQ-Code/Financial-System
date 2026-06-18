import { appendAuditEvent, randomHash } from './auditService'
import { canPerform, canSeeReceivable, denyMessage } from './permissionService'
import { fail, ok, withLatency } from './response'
import { readStore, updateStore, writeStore } from './storageAdapter'

function nowIso() {
  return new Date().toISOString()
}

function nextReceivableId(items) {
  return `AR-${new Date().getFullYear()}-${String(items.length + 1).padStart(3, '0')}`
}

function nextTokenId() {
  return `NFT-AR-${Math.floor(1000 + Math.random() * 9000)}`
}

function dueDateFromDays(days) {
  const date = new Date()
  date.setDate(date.getDate() + Number(days || 0))
  return date.toISOString().slice(0, 10)
}

function calculateRiskScore(payload) {
  const amountPenalty = Number(payload.amount) > 1000000 ? 9 : 0
  const duePenalty = Number(payload.dueDays) > 90 ? 12 : Number(payload.dueDays) > 60 ? 5 : 0
  const ratioPenalty = Number(payload.financeRatio) > 0.75 ? 8 : 0
  return Math.max(55, 92 - amountPenalty - duePenalty - ratioPenalty)
}

function withEvents(asset) {
  const events = readStore('auditEvents', [])
    .filter((event) => event.receivableId === asset.id)
    .map((event) => ({
      actor: event.actorOrg,
      action: event.action,
      time: new Date(event.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }),
      type: event.type,
      txHash: event.txHash
    }))
  return { ...asset, events }
}

function updateSelectedAsset(id) {
  const settings = readStore('settings', {})
  writeStore('settings', { ...settings, selectedReceivableId: id })
}

function mutateAsset(id, currentUser, actionName, mutator) {
  const assets = readStore('receivables', [])
  const asset = assets.find((item) => item.id === id)
  if (!asset) return fail('NOT_FOUND', '资产不存在')
  if (!canPerform(currentUser, actionName, asset)) return fail('PERMISSION_DENIED', denyMessage('该业务动作'))

  const before = { ...asset }
  const nextHash = randomHash()
  const changedAssets = assets.map((item) => {
    if (item.id !== id) return item
    const changed = mutator({ ...item })
    return { ...changed, hash: nextHash, updatedAt: nowIso() }
  })
  writeStore('receivables', changedAssets)
  const updated = changedAssets.find((item) => item.id === id)
  return { before, updated, txHash: nextHash }
}

export const receivableService = {
  async list(params = {}, currentUser) {
    return withLatency(() => {
      let assets = readStore('receivables', []).filter((asset) => canSeeReceivable(currentUser, asset)).map(withEvents)
      if (params.status) assets = assets.filter((asset) => asset.status === params.status)
      return ok(assets, '应收账款已加载')
    }, 180)
  },

  async get(id, currentUser) {
    return withLatency(() => {
      const asset = readStore('receivables', []).find((item) => item.id === id)
      if (!asset) return fail('NOT_FOUND', '资产不存在')
      if (!canSeeReceivable(currentUser, asset)) return fail('PERMISSION_DENIED', '当前身份无权查看该资产')
      return ok(withEvents(asset), '资产详情已加载')
    }, 180)
  },

  async create(payload, currentUser) {
    return withLatency(() => {
      if (!canPerform(currentUser, 'create')) return fail('PERMISSION_DENIED', denyMessage('新建应收账款'))
      if (!payload.debtor || !payload.bank || !Number(payload.amount) || !Number(payload.dueDays)) {
        return fail('VALIDATION_ERROR', '请填写核心企业、银行、金额和账期')
      }

      const createdAt = nowIso()
      const assets = readStore('receivables', [])
      const id = nextReceivableId(assets)
      const supplier = currentUser.orgName
      const asset = {
        id,
        tokenId: nextTokenId(),
        supplier,
        debtor: payload.debtor,
        coreEnterprise: payload.debtor,
        bank: payload.bank,
        amount: Number(payload.amount),
        dueDays: Number(payload.dueDays),
        dueDate: dueDateFromDays(payload.dueDays),
        status: 'draft',
        financeRatio: Number(payload.financeRatio || 0.7),
        riskScore: calculateRiskScore(payload),
        pledgeStatus: 'none',
        owner: supplier,
        hash: randomHash(),
        warnings: Number(payload.dueDays) > 90 ? ['账期偏长'] : [],
        documents: ['合同待补充', '发票待核验'],
        createdAt,
        updatedAt: createdAt
      }

      writeStore('receivables', [asset, ...assets])
      appendAuditEvent({
        receivableId: id,
        actor: currentUser,
        action: '登记应收账款并生成 Token',
        type: 'create',
        txHash: asset.hash,
        metadata: { nextStatus: 'draft' }
      })
      updateSelectedAsset(id)
      return ok(withEvents(asset), '应收账款已上链')
    })
  },

  async confirm(id, currentUser) {
    return withLatency(() => {
      const result = mutateAsset(id, currentUser, 'confirm', (asset) => {
        if (asset.status !== 'draft') throw Object.assign(new Error('仅待确权资产可以确权'), { code: 'INVALID_STATUS' })
        return { ...asset, status: 'confirmed' }
      })
      if (!result.updated) return result
      appendAuditEvent({
        receivableId: id,
        actor: currentUser,
        action: '确认贸易真实性与付款义务',
        type: 'confirm',
        txHash: result.txHash,
        metadata: { previousStatus: result.before.status, nextStatus: result.updated.status }
      })
      return ok(withEvents(result.updated), '确权完成')
    })
  },

  async transfer(id, currentUser) {
    return withLatency(() => {
      const result = mutateAsset(id, currentUser, 'transfer', (asset) => {
        if (asset.status !== 'confirmed') throw Object.assign(new Error('仅已确权资产可以转让 Token'), { code: 'INVALID_STATUS' })
        return { ...asset, status: 'transferred', owner: '保理 SPV' }
      })
      if (!result.updated) return result
      appendAuditEvent({
        receivableId: id,
        actor: currentUser,
        action: '将应收账款 Token 转让给保理 SPV',
        type: 'transfer',
        txHash: result.txHash,
        metadata: { previousStatus: result.before.status, nextStatus: result.updated.status }
      })
      return ok(withEvents(result.updated), 'Token 已转让')
    })
  },

  async pledge(id, currentUser) {
    return withLatency(() => {
      const result = mutateAsset(id, currentUser, 'pledge', (asset) => {
        if (!['confirmed', 'transferred'].includes(asset.status)) {
          throw Object.assign(new Error('仅已确权或已转让资产可以提交质押'), { code: 'INVALID_STATUS' })
        }
        return { ...asset, status: 'pledged', pledgeStatus: 'pledged', owner: asset.bank }
      })
      if (!result.updated) return result
      appendAuditEvent({
        receivableId: id,
        actor: currentUser,
        action: '向银行提交 Token 质押融资申请',
        type: 'pledge',
        txHash: result.txHash,
        metadata: { previousStatus: result.before.status, nextStatus: result.updated.status }
      })
      return ok(withEvents(result.updated), '质押申请已提交')
    })
  },

  async markRepaid(id, currentUser) {
    return withLatency(() => {
      const result = mutateAsset(id, currentUser, 'repay', (asset) => {
        if (asset.status !== 'financed') throw Object.assign(new Error('仅已放款资产可以登记还款'), { code: 'INVALID_STATUS' })
        return { ...asset, status: 'repaid', pledgeStatus: 'released', owner: asset.supplier }
      })
      if (!result.updated) return result
      appendAuditEvent({
        receivableId: id,
        actor: currentUser,
        action: '到期还款并释放质押 Token',
        type: 'repay',
        txHash: result.txHash,
        metadata: { previousStatus: result.before.status, nextStatus: result.updated.status }
      })
      return ok(withEvents(result.updated), '还款已登记')
    })
  },

  writeSelected(id) {
    updateSelectedAsset(id)
    return ok(id, '已切换当前资产')
  },

  readSelected() {
    return readStore('settings', {}).selectedReceivableId
  },

  calculateRiskScore,

  updateAssetFromFinancing(id, updater) {
    return updateStore(
      'receivables',
      (assets) => assets.map((asset) => (asset.id === id ? { ...updater(asset), updatedAt: nowIso() } : asset)),
      []
    ).find((asset) => asset.id === id)
  }
}
