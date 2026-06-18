export const STORAGE_VERSION = 2

export const users = [
  {
    id: 'user-supplier-001',
    role: 'supplier',
    name: '供应商操作员',
    orgName: '星河电材',
    permissions: ['receivable:create', 'receivable:transfer', 'receivable:pledge', 'financing:submit', 'ai:report']
  },
  {
    id: 'user-supplier-002',
    role: 'supplier',
    name: '供应商财务专员',
    orgName: '青禾包装',
    permissions: ['receivable:create', 'receivable:transfer', 'receivable:pledge', 'financing:submit', 'ai:report']
  },
  {
    id: 'user-supplier-003',
    role: 'supplier',
    name: '供应商融资专员',
    orgName: '明曜设备',
    permissions: ['receivable:create', 'receivable:transfer', 'receivable:pledge', 'financing:submit', 'ai:report']
  },
  {
    id: 'user-core-001',
    role: 'core',
    name: '核心企业审核员',
    orgName: '华东新能源集团',
    permissions: ['receivable:confirm', 'receivable:repay', 'audit:list']
  },
  {
    id: 'user-core-002',
    role: 'core',
    name: '核心企业财务经理',
    orgName: '北辰智造',
    permissions: ['receivable:confirm', 'receivable:repay', 'audit:list']
  },
  {
    id: 'user-bank-001',
    role: 'bank',
    name: '银行授信经理',
    orgName: '海城商业银行',
    permissions: ['financing:approve', 'financing:reject', 'financing:disburse', 'financing:default', 'ai:report']
  },
  {
    id: 'user-bank-002',
    role: 'bank',
    name: '银行风控经理',
    orgName: '远桥银行',
    permissions: ['financing:approve', 'financing:reject', 'financing:disburse', 'financing:default', 'ai:report']
  },
  {
    id: 'user-regulator-001',
    role: 'regulator',
    name: '监管审计员',
    orgName: '监管方',
    permissions: ['audit:list:all', 'audit:export', 'ai:report']
  },
  {
    id: 'user-regulator-002',
    role: 'regulator',
    name: '产业金融监管员',
    orgName: '地方金融监管局',
    permissions: ['audit:list:all', 'audit:export', 'ai:report']
  }
]

export const receivables = [
  {
    id: 'AR-2026-001',
    tokenId: 'NFT-AR-8842',
    supplier: '星河电材',
    debtor: '华东新能源集团',
    coreEnterprise: '华东新能源集团',
    bank: '海城商业银行',
    amount: 860000,
    dueDays: 72,
    dueDate: '2026-08-28',
    status: 'financed',
    financeRatio: 0.72,
    riskScore: 88,
    pledgeStatus: 'pledged',
    owner: '海城商业银行',
    hash: '0x83a9...c41f',
    warnings: [],
    documents: ['采购合同', '增值税发票', '物流签收单'],
    createdAt: '2026-06-17T09:10:00.000Z',
    updatedAt: '2026-06-17T10:31:00.000Z'
  },
  {
    id: 'AR-2026-002',
    tokenId: 'NFT-AR-2351',
    supplier: '青禾包装',
    debtor: '华东新能源集团',
    coreEnterprise: '华东新能源集团',
    bank: '海城商业银行',
    amount: 420000,
    dueDays: 38,
    dueDate: '2026-07-25',
    status: 'confirmed',
    financeRatio: 0.66,
    riskScore: 81,
    pledgeStatus: 'none',
    owner: '青禾包装',
    hash: '0x51fb...11a8',
    warnings: [],
    documents: ['订单', '发票', '入库单'],
    createdAt: '2026-06-17T11:05:00.000Z',
    updatedAt: '2026-06-17T11:18:00.000Z'
  },
  {
    id: 'AR-2026-003',
    tokenId: 'NFT-AR-6907',
    supplier: '明曜设备',
    debtor: '北辰智造',
    coreEnterprise: '北辰智造',
    bank: '远桥银行',
    amount: 1280000,
    dueDays: 96,
    dueDate: '2026-09-21',
    status: 'pledged',
    financeRatio: 0.58,
    riskScore: 64,
    pledgeStatus: 'pledged',
    owner: '远桥银行',
    hash: '0x96de...f5d2',
    warnings: ['历史回款延迟', '融资比例需复核'],
    documents: ['采购合同', '验收单'],
    createdAt: '2026-06-17T14:12:00.000Z',
    updatedAt: '2026-06-17T15:04:00.000Z'
  }
]

export const financingApplications = [
  {
    id: 'FIN-2026-001',
    receivableId: 'AR-2026-001',
    applicant: '星河电材',
    bank: '海城商业银行',
    applyAmount: 619200,
    financingRate: 0.72,
    status: 'disbursed',
    riskScore: 88,
    suggestion: '建议通过，放款比例不超过 72%。',
    createdAt: '2026-06-17T10:02:00.000Z',
    approvedAt: '2026-06-17T10:31:00.000Z'
  },
  {
    id: 'FIN-2026-002',
    receivableId: 'AR-2026-003',
    applicant: '明曜设备',
    bank: '远桥银行',
    applyAmount: 742400,
    financingRate: 0.58,
    status: 'reviewing',
    riskScore: 64,
    suggestion: '建议人工复核，关注历史回款延迟。',
    createdAt: '2026-06-17T15:04:00.000Z',
    approvedAt: ''
  }
]

export const auditEvents = [
  {
    id: 'EVT-2026-001',
    receivableId: 'AR-2026-001',
    actorRole: 'supplier',
    actorOrg: '星河电材',
    action: '创建应收账款凭证',
    type: 'create',
    txHash: '0x83a9...c41f',
    blockHeight: 10241,
    createdAt: '2026-06-17T09:10:00.000Z',
    metadata: { nextStatus: 'draft' }
  },
  {
    id: 'EVT-2026-002',
    receivableId: 'AR-2026-001',
    actorRole: 'core',
    actorOrg: '华东新能源集团',
    action: '完成贸易真实性确权',
    type: 'confirm',
    txHash: '0x83a9...c41f',
    blockHeight: 10245,
    createdAt: '2026-06-17T09:24:00.000Z',
    metadata: { previousStatus: 'draft', nextStatus: 'confirmed' }
  },
  {
    id: 'EVT-2026-003',
    receivableId: 'AR-2026-001',
    actorRole: 'supplier',
    actorOrg: '星河电材',
    action: '提交质押融资申请',
    type: 'pledge',
    txHash: '0x83a9...c41f',
    blockHeight: 10253,
    createdAt: '2026-06-17T10:02:00.000Z',
    metadata: { previousStatus: 'confirmed', nextStatus: 'pledged' }
  },
  {
    id: 'EVT-2026-004',
    receivableId: 'AR-2026-001',
    actorRole: 'bank',
    actorOrg: '海城商业银行',
    action: '按 72% 融资比例放款',
    type: 'finance',
    txHash: '0x83a9...c41f',
    blockHeight: 10261,
    createdAt: '2026-06-17T10:31:00.000Z',
    metadata: { previousStatus: 'pledged', nextStatus: 'financed', disbursedAmount: 619200 }
  },
  {
    id: 'EVT-2026-005',
    receivableId: 'AR-2026-002',
    actorRole: 'supplier',
    actorOrg: '青禾包装',
    action: '上传合同、发票与物流凭证',
    type: 'create',
    txHash: '0x51fb...11a8',
    blockHeight: 10270,
    createdAt: '2026-06-17T11:05:00.000Z',
    metadata: { nextStatus: 'draft' }
  },
  {
    id: 'EVT-2026-006',
    receivableId: 'AR-2026-002',
    actorRole: 'core',
    actorOrg: '华东新能源集团',
    action: '确认付款义务',
    type: 'confirm',
    txHash: '0x51fb...11a8',
    blockHeight: 10276,
    createdAt: '2026-06-17T11:18:00.000Z',
    metadata: { previousStatus: 'draft', nextStatus: 'confirmed' }
  },
  {
    id: 'EVT-2026-007',
    receivableId: 'AR-2026-003',
    actorRole: 'supplier',
    actorOrg: '明曜设备',
    action: '创建应收账款凭证',
    type: 'create',
    txHash: '0x96de...f5d2',
    blockHeight: 10302,
    createdAt: '2026-06-17T14:12:00.000Z',
    metadata: { nextStatus: 'draft' }
  },
  {
    id: 'EVT-2026-008',
    receivableId: 'AR-2026-003',
    actorRole: 'core',
    actorOrg: '北辰智造',
    action: '完成确权',
    type: 'confirm',
    txHash: '0x96de...f5d2',
    blockHeight: 10308,
    createdAt: '2026-06-17T14:29:00.000Z',
    metadata: { previousStatus: 'draft', nextStatus: 'confirmed' }
  },
  {
    id: 'EVT-2026-009',
    receivableId: 'AR-2026-003',
    actorRole: 'supplier',
    actorOrg: '明曜设备',
    action: '转让给保理通道后质押',
    type: 'pledge',
    txHash: '0x96de...f5d2',
    blockHeight: 10317,
    createdAt: '2026-06-17T15:04:00.000Z',
    metadata: { previousStatus: 'confirmed', nextStatus: 'pledged' }
  }
]

export const aiReports = [
  {
    id: 'AIR-2026-001',
    receivableId: 'AR-2026-001',
    role: 'bank',
    orgName: '海城商业银行',
    model: 'deepseek-chat',
    prompt: '请基于当前资产生成授信建议。',
    resultMarkdown: '## 授信建议\n- 核心企业已确权，贸易真实性风险较低。\n- 建议维持 72% 放款比例，并持续监控回款节点。',
    source: 'mock',
    createdAt: '2026-06-17T10:35:00.000Z'
  }
]

export function createSeedState() {
  return {
    storageVersion: STORAGE_VERSION,
    session: null,
    settings: {
      storageVersion: STORAGE_VERSION,
      selectedReceivableId: receivables[0].id,
      initializedAt: '2026-06-17T09:00:00.000Z',
      lastResetAt: ''
    },
    users,
    receivables,
    financingApplications,
    auditEvents,
    aiReports
  }
}
