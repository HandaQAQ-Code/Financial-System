import { readStore, updateStore } from './storageAdapter'
import { fail, ok, withLatency } from './response'
import { canSeeAuditEvent } from './permissionService'

function compactTime(iso) {
  return new Date(iso).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

export function randomHash() {
  const left = Math.random().toString(16).slice(2, 6)
  const right = Math.random().toString(16).slice(2, 6)
  return `0x${left}...${right}`
}

function nextEventId(events) {
  return `EVT-${new Date().getFullYear()}-${String(events.length + 1).padStart(3, '0')}`
}

function nextBlockHeight(events) {
  return Math.max(10240, ...events.map((event) => Number(event.blockHeight) || 0)) + 1
}

export function appendAuditEvent({ receivableId, actor, action, type, txHash, metadata = {} }) {
  return updateStore(
    'auditEvents',
    (events) => [
      ...events,
      {
        id: nextEventId(events),
        receivableId,
        actorRole: actor?.role || 'system',
        actorOrg: actor?.orgName || '系统',
        action,
        type,
        txHash: txHash || randomHash(),
        blockHeight: nextBlockHeight(events),
        createdAt: new Date().toISOString(),
        metadata
      }
    ],
    []
  ).at(-1)
}

function toViewEvent(event, asset) {
  return {
    ...event,
    assetId: event.receivableId,
    tokenId: asset?.tokenId || '',
    supplier: asset?.supplier || '',
    hash: event.txHash,
    actor: event.actorOrg,
    time: compactTime(event.createdAt)
  }
}

export const auditService = {
  async list(params = {}, currentUser) {
    return withLatency(() => {
      const receivables = readStore('receivables', [])
      const events = readStore('auditEvents', [])
      const assetMap = new Map(receivables.map((asset) => [asset.id, asset]))
      let visibleEvents = events
        .map((event) => toViewEvent(event, assetMap.get(event.receivableId)))
        .filter((event) => canSeeAuditEvent(currentUser, event, assetMap.get(event.receivableId)))

      if (params.receivableId) {
        visibleEvents = visibleEvents.filter((event) => event.receivableId === params.receivableId)
      }
      if (params.actorOrg) {
        visibleEvents = visibleEvents.filter((event) => event.actorOrg.includes(params.actorOrg))
      }
      if (params.type) {
        visibleEvents = visibleEvents.filter((event) => event.type === params.type)
      }

      return ok(visibleEvents, '审计事件已加载')
    }, 220)
  },

  async exportEvidence(receivableId, currentUser) {
    return withLatency(() => {
      if (currentUser?.role !== 'regulator') {
        return fail('PERMISSION_DENIED', '仅监管方可以导出证据包')
      }

      const asset = readStore('receivables', []).find((item) => item.id === receivableId)
      if (!asset) return fail('NOT_FOUND', '资产不存在')

      const events = readStore('auditEvents', [])
        .filter((event) => event.receivableId === receivableId)
        .map((event) => toViewEvent(event, asset))

      appendAuditEvent({
        receivableId,
        actor: currentUser,
        action: '导出监管证据包',
        type: 'export',
        txHash: randomHash(),
        metadata: { eventCount: events.length }
      })

      return ok(
        {
          receivableId,
          tokenId: asset.tokenId,
          status: asset.status,
          owner: asset.owner,
          hash: asset.hash,
          events
        },
        '证据包已生成'
      )
    })
  }
}
