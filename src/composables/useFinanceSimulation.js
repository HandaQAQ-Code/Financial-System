import { computed, reactive, ref, watch } from 'vue'
import { Icons } from '../components/icons'
import { analyzeWithDeepSeek } from '../services/deepseekClient'
import { aiReportService } from '../services/mockBackend/aiReportService'
import { authService, getCurrentUserSync } from '../services/mockBackend/authService'
import { auditService } from '../services/mockBackend/auditService'
import { financingService } from '../services/mockBackend/financingService'
import { canAccessModule, canPerform, roleEntryRoutes, roleModuleRoutes } from '../services/mockBackend/permissionService'
import { receivableService } from '../services/mockBackend/receivableService'
import { readSnapshot, readStore, writeStore } from '../services/mockBackend/storageAdapter'
import { systemService } from '../services/mockBackend/systemService'

const statusText = {
  draft: '待确权',
  confirmed: '已确权',
  transferred: '已转让',
  pledged: '已质押',
  financed: '已放款',
  repaid: '已还款',
  defaulted: '违约记录'
}

const applicationStatusText = {
  draft: '草稿',
  submitted: '已提交',
  reviewing: '审核中',
  approved: '已通过',
  rejected: '已拒绝',
  disbursed: '已放款',
  overdue: '已逾期'
}

const navItems = [
  { route: 'workspace-home', label: '工作台首页', desc: '身份入口与待办', icon: Icons.Blocks },
  { route: 'dashboard', label: '运营总览', desc: '资产、融资与风险', icon: Icons.Blocks },
  { route: 'receivables', label: '应收账款台账', desc: '确权与 Token 管理', icon: Icons.FileCheck2 },
  { route: 'financing', label: '融资审批', desc: '质押与授信放款', icon: Icons.CircleDollarSign },
  { route: 'supervision', label: '监管追溯', desc: '链上事件与证据包', icon: Icons.ShieldCheck },
  { route: 'ai-risk', label: 'AI 风控', desc: '风控报告归档', icon: Icons.Bot }
]

const roles = [
  { key: 'supplier', name: '供应商', subtitle: '发起应收账款与融资申请', icon: Icons.Store },
  { key: 'core', name: '核心企业', subtitle: '贸易确权与付款承诺', icon: Icons.Building2 },
  { key: 'bank', name: '银行', subtitle: '授信、质押审查与放款', icon: Icons.Landmark },
  { key: 'regulator', name: '监管方', subtitle: '穿透式审计与风险预警', icon: Icons.ShieldCheck }
]

const workflow = [
  { key: 'draft', name: '上链登记', icon: Icons.Link2 },
  { key: 'confirmed', name: '核心企业确权', icon: Icons.FileCheck2 },
  { key: 'transferred', name: 'Token 转让', icon: Icons.ArrowRightLeft },
  { key: 'pledged', name: '质押融资', icon: Icons.LockKeyhole },
  { key: 'financed', name: '银行放款', icon: Icons.CircleDollarSign },
  { key: 'repaid', name: '到期还款', icon: Icons.CheckCircle2 }
]

const bankRules = [
  { key: 'trade', name: '贸易真实性', value: '核心企业确权后准入' },
  { key: 'pledge', name: '重复质押', value: 'Token 持有人唯一校验' },
  { key: 'ratio', name: '融资比例', value: '评分 80+ 可达 75%' },
  { key: 'monitor', name: '贷后监控', value: '到期前 15 天预警' }
]

const workflowOrder = workflow.map((item) => item.key)
const snapshot = readSnapshot()
const initialUser = getCurrentUserSync()
const initialUsers = snapshot.users

const ledger = ref([])
const financingApplications = ref([])
const auditTrail = ref([])
const aiReports = ref([])
const loginUsers = ref(initialUsers)
const activeRole = ref(initialUser?.role || 'supplier')
const currentUser = ref(initialUser)
const isAuthenticated = ref(Boolean(initialUser))
const selectedId = ref(snapshot.settings.selectedReceivableId || snapshot.receivables[0]?.id || '')
const busyAction = ref('')
const operationMessage = ref('')
const operationError = ref('')
const aiLoading = ref(false)
const aiResult = ref('')
const aiError = ref('')

const newReceivable = reactive({
  supplier: '',
  debtor: '华东新能源集团',
  bank: '海城商业银行',
  amount: 560000,
  dueDays: 60,
  financeRatio: 0.7
})

if (typeof window !== 'undefined') {
  try {
    const draft = JSON.parse(window.sessionStorage.getItem('scf:newReceivableDraft') || 'null')
    if (draft) Object.assign(newReceivable, draft)
  } catch {
    window.sessionStorage.removeItem('scf:newReceivableDraft')
  }
}

const deepseek = reactive({
  endpoint: import.meta.env.VITE_DEEPSEEK_ENDPOINT || '',
  apiKey: import.meta.env.VITE_DEEPSEEK_API_KEY || '',
  model: import.meta.env.VITE_DEEPSEEK_MODEL || 'deepseek-chat',
  prompt: '请基于应收账款状态、链上事件、融资比例和风险信号，给出授信建议、预警点和监管摘要。'
})

function fallbackAsset() {
  return normalizeAsset(readStore('receivables', [])[0] || {
    id: '',
    supplier: '',
    debtor: '',
    bank: '',
    amount: 0,
    dueDays: 0,
    status: 'draft',
    financeRatio: 0,
    riskScore: 0,
    tokenId: '',
    hash: '',
    owner: '',
    warnings: [],
    events: []
  })
}

function normalizeAsset(asset) {
  return {
    ...asset,
    warnings: asset?.warnings || [],
    documents: asset?.documents || [],
    events: asset?.events || []
  }
}

const activeRoleInfo = computed(() => roles.find((role) => role.key === activeRole.value) || roles[0])
const currentOrganization = computed(() => currentUser.value?.orgName || readStore('users', []).find((user) => user.role === activeRole.value)?.orgName || '')
const visibleNavItems = computed(() =>
  navItems.filter((item) => item.route === 'workspace-home' || roleModuleRoutes[activeRole.value]?.includes(item.route))
)
const visibleLedger = computed(() => ledger.value)
const selectedAsset = computed(
  () => visibleLedger.value.find((item) => item.id === selectedId.value) || visibleLedger.value[0] || fallbackAsset()
)
const totalAmount = computed(() => visibleLedger.value.reduce((sum, item) => sum + item.amount, 0))
const financedAmount = computed(() =>
  visibleLedger.value
    .filter((item) => ['financed', 'repaid'].includes(item.status))
    .reduce((sum, item) => sum + item.amount * item.financeRatio, 0)
)
const pledgedCount = computed(() => visibleLedger.value.filter((item) => ['pledged', 'financed'].includes(item.status)).length)
const warningCount = computed(() => visibleLedger.value.reduce((sum, item) => sum + item.warnings.length, 0))
const confirmedCount = computed(() => visibleLedger.value.filter((item) => item.status !== 'draft').length)
const financingQueue = computed(() => visibleLedger.value.filter((item) => ['confirmed', 'transferred', 'pledged'].includes(item.status)))
const highRiskAssets = computed(() => visibleLedger.value.filter((item) => item.riskScore < 75 || item.warnings.length))
const visibleAuditTrail = computed(() => auditTrail.value)
const selectedAiReports = computed(() => aiReports.value.filter((report) => report.receivableId === selectedAsset.value.id))
const activeApplication = computed(() =>
  financingApplications.value.find((app) => app.receivableId === selectedAsset.value.id) || null
)

function currency(value) {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    maximumFractionDigits: 0
  }).format(value || 0)
}

function applyResult(result, successMessage = '') {
  operationError.value = ''
  operationMessage.value = ''
  if (!result?.ok) {
    operationError.value = result?.message || '操作失败'
    return false
  }
  operationMessage.value = result.message || successMessage
  return true
}

async function refreshAll() {
  if (!currentUser.value) {
    ledger.value = []
    financingApplications.value = []
    auditTrail.value = []
    aiReports.value = []
    return
  }

  const [assetResult, financingResult, auditResult, reportResult] = await Promise.all([
    receivableService.list({}, currentUser.value),
    financingService.list({}, currentUser.value),
    auditService.list({}, currentUser.value),
    aiReportService.list(currentUser.value)
  ])

  ledger.value = assetResult.ok ? assetResult.data.map(normalizeAsset) : []
  financingApplications.value = financingResult.ok ? financingResult.data : []
  auditTrail.value = auditResult.ok ? auditResult.data : []
  aiReports.value = reportResult.ok ? reportResult.data : []

  const visibleIds = new Set(ledger.value.map((asset) => asset.id))
  if (!visibleIds.has(selectedId.value) && ledger.value.length) {
    selectedId.value = ledger.value[0].id
  }
}

async function refreshLoginUsers() {
  const result = await authService.listUsers()
  if (result.ok) {
    loginUsers.value = result.data
  }
  return result
}

async function runAction(actionKey, handler) {
  if (busyAction.value || aiLoading.value) return false
  busyAction.value = actionKey
  operationError.value = ''
  operationMessage.value = ''
  try {
    const result = await handler()
    const passed = applyResult(result)
    await refreshAll()
    return passed
  } finally {
    busyAction.value = ''
  }
}

function selectAsset(id) {
  if (!visibleLedger.value.some((asset) => asset.id === id)) return
  selectedId.value = id
  receivableService.writeSelected(id)
}

function isVisibleAsset(asset) {
  return Boolean(asset && visibleLedger.value.some((item) => item.id === asset.id))
}

function canOperate(asset, action) {
  if (action === 'add') return canPerform(currentUser.value, 'create')
  if (!asset || !isVisibleAsset(asset)) return false
  if (action === 'confirm') return canPerform(currentUser.value, 'confirm', asset) && asset.status === 'draft'
  if (action === 'repay') return canPerform(currentUser.value, 'repay', asset) && asset.status === 'financed'
  if (action === 'transfer') return canPerform(currentUser.value, 'transfer', asset) && asset.status === 'confirmed'
  if (action === 'pledge') return canPerform(currentUser.value, 'pledge', asset) && ['confirmed', 'transferred'].includes(asset.status)
  if (action === 'finance') return canPerform(currentUser.value, 'finance', asset) && asset.status === 'pledged'
  if (action === 'default') return canPerform(currentUser.value, 'default', asset) && ['pledged', 'financed'].includes(asset.status)
  return false
}

async function addReceivable() {
  const passed = await runAction('add', () => receivableService.create(newReceivable, currentUser.value))
  if (passed && typeof window !== 'undefined') {
    window.sessionStorage.removeItem('scf:newReceivableDraft')
  }
  return passed
}

async function confirmSelected() {
  return runAction('confirm', () => receivableService.confirm(selectedAsset.value.id, currentUser.value))
}

async function transferSelected() {
  return runAction('transfer', () => receivableService.transfer(selectedAsset.value.id, currentUser.value))
}

async function pledgeSelected() {
  return runAction('pledge', async () => {
    const result = await receivableService.pledge(selectedAsset.value.id, currentUser.value)
    if (result.ok) {
      await financingService.submit(result.data.id, currentUser.value)
    }
    return result
  })
}

async function financeSelected() {
  return runAction('finance', () => financingService.disburse(selectedAsset.value.id, currentUser.value))
}

async function repaySelected() {
  return runAction('repay', () => receivableService.markRepaid(selectedAsset.value.id, currentUser.value))
}

async function defaultSelected() {
  return runAction('default', () => financingService.markDefault(selectedAsset.value.id, currentUser.value))
}

async function resetDemo() {
  return runAction('reset', async () => {
    const result = await systemService.resetDemo({ preserveSession: true, currentUser: currentUser.value })
    if (result.ok) {
      selectedId.value = result.data.settings.selectedReceivableId
      aiResult.value = ''
      aiError.value = ''
    }
    return result
  })
}

function isWorkflowStepDone(stepKey) {
  if (!selectedAsset.value?.status) return false
  if (selectedAsset.value.status === 'defaulted') {
    return ['draft', 'confirmed', 'transferred', 'pledged', 'financed'].includes(stepKey)
  }
  return workflowOrder.indexOf(selectedAsset.value.status) >= workflowOrder.indexOf(stepKey)
}

function recommendedDecision(asset) {
  if (!asset) return '等待选择资产'
  if (asset.status === 'draft') return '等待核心企业确权'
  if (asset.status === 'confirmed' || asset.status === 'transferred') return '可提交质押融资'
  if (asset.status === 'pledged' && asset.riskScore >= 75) return '建议放款'
  if (asset.status === 'pledged') return '人工复核'
  if (asset.status === 'financed') return '贷后监控'
  if (asset.status === 'defaulted') return '纳入违约名单'
  return '流程完成'
}

async function runAiAnalysis() {
  if (!selectedAsset.value?.id || aiLoading.value) return
  aiLoading.value = true
  aiResult.value = ''
  aiError.value = ''
  operationError.value = ''
  operationMessage.value = ''
  try {
    const response = await analyzeWithDeepSeek({
      endpoint: deepseek.endpoint.trim(),
      apiKey: deepseek.apiKey.trim(),
      model: deepseek.model.trim(),
      prompt: deepseek.prompt.trim(),
      onDelta: (delta) => {
        aiResult.value += delta
      },
      payload: {
        ...selectedAsset.value,
        statusText: statusText[selectedAsset.value.status],
        financedAmount: selectedAsset.value.amount * selectedAsset.value.financeRatio,
        auditTrail: visibleAuditTrail.value.filter((event) => event.receivableId === selectedAsset.value.id),
        financingApplication: activeApplication.value
      }
    })
    if (!aiResult.value) {
      aiResult.value = response.content
    }
    const saved = await aiReportService.save(
      {
        receivableId: selectedAsset.value.id,
        model: deepseek.model.trim(),
        prompt: deepseek.prompt.trim(),
        resultMarkdown: aiResult.value,
        source: response.mode === 'remote' ? 'deepseek' : 'mock'
      },
      currentUser.value
    )
    applyResult(saved, 'AI 报告已归档')
    await refreshAll()
  } catch (error) {
    aiError.value = error.message
  } finally {
    aiLoading.value = false
  }
}

async function exportEvidence() {
  return runAction('export', async () => {
    const result = await auditService.exportEvidence(selectedAsset.value.id, currentUser.value)
    if (result.ok) {
      aiResult.value = [
        `监管证据包：${result.data.receivableId}`,
        `Token：${result.data.tokenId}`,
        `当前状态：${statusText[result.data.status]}`,
        `当前持有人：${result.data.owner}`,
        `链上哈希：${result.data.hash}`,
        `事件数量：${result.data.events.length}`
      ].join('\n')
    }
    return result
  })
}

function getRoleEntryRoute(roleKey) {
  return roleEntryRoutes[roleKey] || 'workspace-home'
}

function hasModuleAccess(routeName, roleKey = activeRole.value) {
  const user = currentUser.value?.role === roleKey ? currentUser.value : readStore('users', []).find((item) => item.role === roleKey)
  return canAccessModule(user, routeName)
}

async function setActiveRole(roleKey, userId = '') {
  if (!roleEntryRoutes[roleKey]) return false
  busyAction.value = 'login'
  const result = await authService.login(userId || roleKey)
  busyAction.value = ''
  if (!applyResult(result)) return false

  currentUser.value = result.data
  activeRole.value = result.data.role
  isAuthenticated.value = true
  newReceivable.supplier = result.data.orgName
  await refreshAll()
  return true
}

async function logout() {
  await authService.logout()
  currentUser.value = null
  isAuthenticated.value = false
  ledger.value = []
  financingApplications.value = []
  auditTrail.value = []
  aiReports.value = []
}

watch(selectedId, (id) => {
  if (id) receivableService.writeSelected(id)
})

watch(currentOrganization, (orgName) => {
  newReceivable.supplier = orgName
}, { immediate: true })

watch(
  newReceivable,
  (draft) => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem('scf:newReceivableDraft', JSON.stringify(draft))
    }
  },
  { deep: true }
)

if (currentUser.value) {
  refreshAll()
}

export function useFinanceSimulation() {
  const roleActions = computed(() => {
    const asset = selectedAsset.value
    return {
      supplier: [
        { label: busyAction.value === 'add' ? '登记中' : '新建应收账款', icon: Icons.ClipboardCheck, action: addReceivable, disabled: busyAction.value === 'add' },
        { label: busyAction.value === 'pledge' ? '提交中' : '提交质押融资', icon: Icons.Wallet, action: pledgeSelected, disabled: !canOperate(asset, 'pledge') || busyAction.value === 'pledge' },
        { label: busyAction.value === 'transfer' ? '转让中' : '转让 Token', icon: Icons.ArrowRightLeft, action: transferSelected, disabled: !canOperate(asset, 'transfer') || busyAction.value === 'transfer' }
      ],
      core: [
        { label: busyAction.value === 'confirm' ? '确权中' : '确认付款义务', icon: Icons.BadgeCheck, action: confirmSelected, disabled: !canOperate(asset, 'confirm') || busyAction.value === 'confirm' },
        { label: busyAction.value === 'repay' ? '登记中' : '标记到期还款', icon: Icons.Banknote, action: repaySelected, disabled: !canOperate(asset, 'repay') || busyAction.value === 'repay' }
      ],
      bank: [
        { label: busyAction.value === 'finance' ? '放款中' : '授信审查放款', icon: Icons.CircleDollarSign, action: financeSelected, disabled: !canOperate(asset, 'finance') || busyAction.value === 'finance' },
        { label: busyAction.value === 'default' ? '登记中' : '记录违约', icon: Icons.AlertTriangle, action: defaultSelected, disabled: !canOperate(asset, 'default') || busyAction.value === 'default' }
      ],
      regulator: [
        { label: aiLoading.value ? '生成中' : '生成监管摘要', icon: Icons.UserRoundSearch, action: runAiAnalysis, disabled: aiLoading.value },
        { label: busyAction.value === 'export' ? '导出中' : '导出链上证据', icon: Icons.Download, action: exportEvidence, disabled: busyAction.value === 'export' }
      ]
    }[activeRole.value] || []
  })

  return {
    Icons,
    navItems,
    visibleNavItems,
    roles,
    roleEntryRoutes,
    roleModuleRoutes,
    statusText,
    applicationStatusText,
    workflow,
    bankRules,
    ledger,
    visibleLedger,
    visibleAuditTrail,
    loginUsers,
    activeRole,
    currentUser,
    isAuthenticated,
    currentOrganization,
    selectedId,
    busyAction,
    operationMessage,
    operationError,
    aiLoading,
    aiResult,
    aiError,
    aiReports,
    selectedAiReports,
    financingApplications,
    activeApplication,
    newReceivable,
    deepseek,
    selectedAsset,
    activeRoleInfo,
    totalAmount,
    financedAmount,
    pledgedCount,
    warningCount,
    confirmedCount,
    financingQueue,
    highRiskAssets,
    auditTrail,
    roleActions,
    getRoleEntryRoute,
    hasModuleAccess,
    canOperate,
    refreshLoginUsers,
    setActiveRole,
    logout,
    currency,
    selectAsset,
    addReceivable,
    confirmSelected,
    transferSelected,
    pledgeSelected,
    financeSelected,
    repaySelected,
    defaultSelected,
    resetDemo,
    refreshAll,
    isWorkflowStepDone,
    recommendedDecision,
    runAiAnalysis,
    exportEvidence
  }
}
