import { appendAuditEvent } from './auditService'
import { canPerform, canSeeReceivable } from './permissionService'
import { fail, ok, withLatency } from './response'
import { readStore, writeStore } from './storageAdapter'

function nextReportId(items) {
  return `AIR-${new Date().getFullYear()}-${String(items.length + 1).padStart(3, '0')}`
}

export const aiReportService = {
  async save(report, currentUser) {
    return withLatency(() => {
      const asset = readStore('receivables', []).find((item) => item.id === report.receivableId)
      if (!asset) return fail('NOT_FOUND', '资产不存在')
      if (!canPerform(currentUser, 'aiReport', asset) && currentUser?.role !== 'regulator') {
        return fail('PERMISSION_DENIED', '当前身份无权归档 AI 报告')
      }

      const reports = readStore('aiReports', [])
      const saved = {
        id: nextReportId(reports),
        receivableId: report.receivableId,
        role: currentUser.role,
        orgName: currentUser.orgName,
        model: report.model || 'deepseek-chat',
        prompt: report.prompt,
        resultMarkdown: report.resultMarkdown,
        source: report.source || 'mock',
        createdAt: new Date().toISOString()
      }

      writeStore('aiReports', [saved, ...reports])
      appendAuditEvent({
        receivableId: report.receivableId,
        actor: currentUser,
        action: '归档 AI 风控报告',
        type: 'ai-report',
        txHash: asset.hash,
        metadata: { reportId: saved.id, source: saved.source }
      })
      return ok(saved, 'AI 风控报告已归档')
    }, 220)
  },

  async listByReceivable(receivableId, currentUser) {
    return withLatency(() => {
      const asset = readStore('receivables', []).find((item) => item.id === receivableId)
      if (!asset) return fail('NOT_FOUND', '资产不存在')
      if (!canSeeReceivable(currentUser, asset)) return fail('PERMISSION_DENIED', '当前身份无权查看该资产报告')

      const reports = readStore('aiReports', []).filter((report) => report.receivableId === receivableId)
      return ok(reports, 'AI 报告已加载')
    }, 160)
  },

  async list(currentUser) {
    return withLatency(() => {
      const assets = readStore('receivables', [])
      const visibleIds = new Set(assets.filter((asset) => canSeeReceivable(currentUser, asset)).map((asset) => asset.id))
      const reports = readStore('aiReports', []).filter((report) => visibleIds.has(report.receivableId))
      return ok(reports, 'AI 报告已加载')
    }, 160)
  }
}
