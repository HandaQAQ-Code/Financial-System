import { appendAuditEvent } from './auditService'
import { ok, withLatency } from './response'
import { readSnapshot, resetStorage } from './storageAdapter'

export const systemService = {
  async resetDemo({ preserveSession = true, currentUser = null } = {}) {
    return withLatency(() => {
      const snapshot = resetStorage({ preserveSession })
      appendAuditEvent({
        receivableId: snapshot.settings.selectedReceivableId,
        actor: currentUser || { role: 'system', orgName: '系统' },
        action: '重置演示数据',
        type: 'system-reset',
        metadata: { storageVersion: snapshot.storageVersion }
      })
      return ok(readSnapshot(), '演示数据已重置')
    }, 320)
  }
}
