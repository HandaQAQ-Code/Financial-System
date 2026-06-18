# 前端优化方案：浏览器缓存模拟后端

## 1. 优化目标

本方案用于优化“基于区块链的供应链金融应收账款融资平台”的前端结构，使系统在没有真实后端的情况下，也能模拟较完整的业务服务能力。

核心目标：

- 用浏览器缓存模拟后端数据库，保证刷新页面后业务数据不丢失。
- 把业务逻辑从页面组件中拆出来，形成类似后端接口的服务层。
- 按供应商、核心企业、银行、监管方四类角色隔离数据和操作权限。
- 支持应收账款登记、确权、转让、质押、放款、还款、违约、审计追溯和 AI 风控报告持久化。
- 保持纯前端可运行，适合课程展示、答辩演示和本地部署。

## 2. 当前前端存在的问题

当前系统已经具备多页面路由、角色登录、工作台布局、资产选择和 AI 风控展示，但如果继续扩展功能，会遇到以下问题：

| 问题 | 表现 | 优化方向 |
|---|---|---|
| 数据只在内存中流转 | 刷新页面后业务状态容易恢复为初始数据 | 使用 localStorage 或 IndexedDB 持久化 |
| 组件和业务逻辑耦合 | 页面直接调用业务动作，后续维护困难 | 抽离 mock backend 服务层 |
| 权限校验分散 | 页面隐藏按钮不等于真正阻止非法操作 | 在服务层统一做角色权限校验 |
| 审计事件不完整 | 有些操作只是改变状态，没有形成完整事件链 | 所有写操作都生成审计事件 |
| 模拟感不足 | 操作立即完成，不像真实系统接口调用 | 增加 Promise、延迟、加载态和错误态 |
| AI 结果不可复查 | 生成结果只显示当前内容 | 将 AI 报告保存到缓存并关联资产 |

## 3. 总体优化思路

前端不直接把浏览器缓存当成全局变量使用，而是在缓存之上封装一层“模拟后端”。

推荐结构：

```text
src/
  services/
    mockBackend/
      storageAdapter.js          # 浏览器缓存读写适配器
      seedData.js                # 初始演示数据
      authService.js             # 登录、退出、当前角色
      receivableService.js       # 应收账款业务接口
      financingService.js        # 融资审批业务接口
      auditService.js            # 链上事件与监管追溯
      aiReportService.js         # AI 风控报告持久化
      permissionService.js       # 角色权限校验
  composables/
    useSession.js                # 当前登录身份
    useReceivables.js            # 应收账款数据与动作
    useFinancing.js              # 融资审批数据与动作
    useAuditTrail.js             # 审计事件数据
    useAiReports.js              # AI 报告数据
```

页面组件只负责展示和交互，不直接读写 localStorage。所有数据读写都通过 service 完成，模拟真实后端 API。

## 4. 浏览器缓存选型

### 4.1 localStorage

适合保存少量结构化数据，使用简单，适合当前课程原型。

建议保存：

- 当前登录身份。
- 当前选中资产 ID。
- 演示数据快照。
- 用户界面偏好。
- 简短 AI 报告结果。

优点：

- 实现成本低。
- 刷新页面后数据仍在。
- 便于演示“本地模拟后端”。

限制：

- 容量有限。
- 只能同步读写。
- 不适合大量附件、图片和复杂查询。

### 4.2 IndexedDB

适合模拟更接近真实数据库的后端能力。

建议后续升级时使用：

- 应收账款资产表。
- 融资申请表。
- 链上事件表。
- AI 风控报告表。
- 用户与组织表。
- 附件元数据表。

优点：

- 容量更大。
- 支持异步读写。
- 更像真实数据库。

建议路线：

- 第一阶段用 localStorage 快速完成持久化。
- 第二阶段将业务数据迁移到 IndexedDB。
- 保留统一 storageAdapter，让上层业务服务无需关心底层存储变化。

### 4.3 sessionStorage

适合保存会话级临时状态。

建议保存：

- 临时筛选条件。
- 页面折叠状态。
- 未提交表单草稿。

不建议保存核心业务数据，因为关闭标签页后会丢失。

## 5. 模拟后端数据表设计

### 5.1 用户与组织表 users

```js
{
  id: 'user-supplier-001',
  role: 'supplier',
  name: '供应商操作员',
  orgName: '星河电材',
  permissions: ['receivable:create', 'financing:apply']
}
```

用途：

- 登录时选择身份。
- 判断可访问模块。
- 写入审计事件时记录操作主体。

### 5.2 应收账款表 receivables

```js
{
  id: 'AR20260617001',
  tokenId: 'NFT-AR-001',
  supplier: '星河电材',
  coreEnterprise: '华东新能源集团',
  amount: 1280000,
  dueDate: '2026-09-30',
  status: 'confirmed',
  owner: '星河电材',
  bank: '',
  riskScore: 82,
  pledgeStatus: 'none',
  createdAt: '2026-06-17T09:00:00.000Z',
  updatedAt: '2026-06-17T09:00:00.000Z'
}
```

状态建议：

| 状态 | 含义 |
|---|---|
| pending | 待核心企业确权 |
| confirmed | 已确权，可进入融资流程 |
| transferred | Token 已转让 |
| pledged | 已质押给银行 |
| financed | 银行已放款 |
| repaid | 已还款，融资闭环完成 |
| defaulted | 已登记违约 |

### 5.3 融资申请表 financingApplications

```js
{
  id: 'FIN20260617001',
  receivableId: 'AR20260617001',
  applicant: '星河电材',
  bank: '海城商业银行',
  applyAmount: 960000,
  financingRate: 0.75,
  status: 'reviewing',
  riskScore: 82,
  suggestion: '建议通过，放款比例不超过 75%',
  createdAt: '2026-06-17T10:00:00.000Z',
  approvedAt: ''
}
```

状态建议：

| 状态 | 含义 |
|---|---|
| draft | 草稿 |
| submitted | 已提交 |
| reviewing | 银行审核中 |
| approved | 已审批通过 |
| rejected | 已拒绝 |
| disbursed | 已放款 |
| overdue | 已逾期 |

### 5.4 审计事件表 auditEvents

```js
{
  id: 'EVT20260617001',
  receivableId: 'AR20260617001',
  actorRole: 'core',
  actorOrg: '华东新能源集团',
  action: '核心企业确权',
  txHash: '0x8f3a...21c9',
  blockHeight: 10245,
  createdAt: '2026-06-17T10:15:00.000Z',
  metadata: {
    previousStatus: 'pending',
    nextStatus: 'confirmed'
  }
}
```

所有会改变业务状态的动作都必须写入审计事件，包括：

- 创建应收账款。
- 核心企业确权。
- Token 转让。
- 质押融资申请。
- 银行审批放款。
- 核心企业还款。
- 银行登记违约。
- 监管方导出证据包。

### 5.5 AI 风控报告表 aiReports

```js
{
  id: 'AIR20260617001',
  receivableId: 'AR20260617001',
  role: 'bank',
  orgName: '海城商业银行',
  model: 'deepseek-chat',
  prompt: '请基于当前资产生成授信建议',
  resultMarkdown: '## 授信建议\n建议通过...',
  source: 'deepseek',
  createdAt: '2026-06-17T10:30:00.000Z'
}
```

用途：

- 页面刷新后仍能查看历史 AI 分析。
- 银行和监管方可以复查分析依据。
- 演示“AI 风控报告归档”能力。

### 5.6 系统设置表 settings

```js
{
  storageVersion: 1,
  selectedReceivableId: 'AR20260617001',
  initializedAt: '2026-06-17T09:00:00.000Z',
  lastResetAt: ''
}
```

用途：

- 判断是否需要初始化演示数据。
- 支持版本迁移。
- 支持一键重置演示环境。

## 6. 模拟后端接口设计

### 6.1 接口风格

所有 service 方法都返回 Promise，模拟真实后端请求。

```js
const result = await receivableService.confirm(receivableId, currentUser)
```

返回结构建议统一：

```js
{
  ok: true,
  data: {},
  message: '操作成功'
}
```

失败时：

```js
{
  ok: false,
  code: 'PERMISSION_DENIED',
  message: '当前身份无权执行该操作'
}
```

### 6.2 模拟网络延迟

为提升真实感，每个写操作可以加入 300ms 到 800ms 的延迟。

```js
function delay(ms = 500) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
```

页面需要显示加载态，例如：

- 按钮 loading。
- 表格 skeleton。
- 操作完成 toast。
- 失败时错误提示。

### 6.3 模拟接口清单

| 服务 | 方法 | 说明 |
|---|---|---|
| authService | login(role) | 按身份登录 |
| authService | logout() | 退出登录 |
| authService | getCurrentUser() | 获取当前用户 |
| receivableService | list(params) | 按角色获取可见资产 |
| receivableService | create(payload) | 新建应收账款 |
| receivableService | confirm(id) | 核心企业确权 |
| receivableService | transfer(id) | Token 转让 |
| receivableService | pledge(id) | 质押给银行 |
| financingService | submit(receivableId) | 提交融资申请 |
| financingService | approve(applicationId) | 银行审批通过 |
| financingService | reject(applicationId) | 银行拒绝 |
| financingService | markDefault(receivableId) | 登记违约 |
| auditService | list(params) | 查询审计事件 |
| auditService | exportEvidence(id) | 导出证据包 |
| aiReportService | save(report) | 保存 AI 报告 |
| aiReportService | listByReceivable(id) | 查询资产关联报告 |
| systemService | resetDemo() | 重置演示数据 |

## 7. 权限控制方案

前端页面隐藏模块只是体验层控制，真正的模拟权限应写在 service 层。

### 7.1 角色可见模块

| 角色 | 可见模块 |
|---|---|
| 供应商 | 工作台、应收账款台账、融资申请、AI 风控 |
| 核心企业 | 工作台、应收账款确权、还款管理、监管追溯摘要 |
| 银行 | 工作台、融资审批、运营总览、AI 风控 |
| 监管方 | 工作台、监管追溯、运营总览、AI 风控 |

### 7.2 角色可执行动作

| 动作 | 供应商 | 核心企业 | 银行 | 监管方 |
|---|---|---|---|---|
| 新建应收账款 | 是 | 否 | 否 | 否 |
| 确权 | 否 | 是 | 否 | 否 |
| Token 转让 | 是 | 否 | 否 | 否 |
| 提交融资 | 是 | 否 | 否 | 否 |
| 审批放款 | 否 | 否 | 是 | 否 |
| 登记违约 | 否 | 否 | 是 | 否 |
| 到期还款 | 否 | 是 | 否 | 否 |
| 查看审计 | 部分 | 部分 | 部分 | 全部 |
| 导出证据包 | 否 | 否 | 否 | 是 |

### 7.3 数据可见性

不同角色看到的数据应不同：

- 供应商只能看到自己企业相关的应收账款。
- 核心企业只能看到自己作为债务人的应收账款。
- 银行只能看到提交到本行或进入融资池的资产。
- 监管方可以查看全部资产和事件。

这部分逻辑应放在 `receivableService.list()` 中，而不是放在各个页面里重复过滤。

## 8. 页面优化方案

### 8.1 首页

优化方向：

- 强化平台商业价值展示。
- 明确“供应商、核心企业、银行、监管方”四类入口。
- 首页只负责宣传和进入登录页，不承载复杂业务。
- 使用更清晰的流程动效展示“登记、确权、融资、追溯”。

### 8.2 登录页

优化方向：

- 分身份登录，每个身份展示可访问功能。
- 登录后根据角色进入对应工作台。
- 登录状态写入浏览器缓存。
- 退出后清除会话，但不清除业务数据。

### 8.3 工作台

优化方向：

- 工作台内不允许切换角色。
- 侧边栏只显示当前角色可用模块。
- 顶栏统一显示当前选中资产。
- 页面内部不重复放资产选择器。
- 工作台首页根据角色展示不同统计和快捷动作。

### 8.4 应收账款台账页

优化方向：

- 表格从 `receivableService.list()` 获取数据。
- 新建、确权、转让、质押操作都调用 service。
- 每次操作后刷新缓存数据和审计事件。
- 资产卡片点击后只改变顶栏选中资产。

### 8.5 融资审批页

优化方向：

- 银行视角展示审批队列。
- 供应商视角展示自己的融资申请状态。
- 不同角色看到不同按钮和说明。
- 审批、拒绝、放款、违约都写入审计事件。

### 8.6 监管追溯页

优化方向：

- 使用审计事件表作为主要数据来源。
- 支持按资产、主体、动作和时间筛选。
- 监管方可导出证据包。
- 普通角色只能查看与自己相关的事件。

### 8.7 AI 风控页

优化方向：

- AI 分析结果单独成栏，使用 Markdown 渲染。
- 生成完成后保存到 `aiReports`。
- 显示当前资产历史报告。
- Endpoint、模型和 API Key 不在页面展示。
- 未配置 DeepSeek 时使用模拟流式输出。

## 9. 状态管理优化

当前可以继续使用 Vue Composition API，不强制引入 Pinia。

建议拆分：

| composable | 负责内容 |
|---|---|
| useSession | 当前登录用户、退出登录、角色信息 |
| useSelectedAsset | 顶栏当前选中资产 |
| useReceivables | 资产列表、当前资产、资产操作 |
| useFinancing | 申请列表、审批动作 |
| useAuditTrail | 审计事件查询 |
| useAiReports | AI 报告列表、保存和查询 |
| useMetrics | 运营指标计算 |

原则：

- 页面组件不直接改业务数组。
- 写操作必须走 service。
- 派生数据用 computed。
- 跨页面共享状态统一从缓存恢复。

## 10. 数据初始化与重置方案

### 10.1 初始化

首次进入系统时：

1. 检查 `settings.storageVersion`。
2. 如果不存在，写入 seedData。
3. 初始化用户、资产、事件和系统设置。
4. 默认不登录，用户需要从登录页选择身份。

### 10.2 重置演示数据

提供“重置演示数据”按钮：

- 清除业务数据。
- 重新写入 seedData。
- 保留或清除登录状态可由弹窗确认。
- 生成一条系统初始化事件。

### 10.3 版本迁移

当数据结构升级时：

- 提高 `storageVersion`。
- 执行迁移函数。
- 补充新增字段默认值。
- 避免用户旧缓存导致页面报错。

## 11. 浏览器缓存 key 规划

推荐统一命名，避免污染其他项目。

```text
scf:storageVersion
scf:session
scf:settings
scf:users
scf:receivables
scf:financingApplications
scf:auditEvents
scf:aiReports
```

其中 `scf` 表示 supply chain finance。

## 12. 交互体验优化

### 12.1 加载与反馈

所有模拟后端操作都应提供反馈：

- 提交中：按钮变为 loading。
- 成功：显示成功提示并刷新数据。
- 失败：显示原因，例如权限不足、状态不允许、资产不存在。
- 空状态：说明当前角色为什么没有数据。

### 12.2 动画

推荐保留轻量动画：

- 路由切换淡入淡出。
- 列表项进入动画。
- 审计事件追加时高亮。
- AI 流式输出时显示生成状态。

动画应服务于理解业务流程，不应影响阅读效率。

### 12.3 表单体验

新建应收账款表单建议优化：

- 金额、日期、核心企业必填。
- 自动生成资产编号和 Token ID。
- 表单提交前进行字段校验。
- 未提交内容可临时保存到 sessionStorage。

## 13. 性能优化

| 优化项 | 说明 |
|---|---|
| 路由懒加载 | 工作台子页面按需加载 |
| Markdown 渲染拆分 | AI 报告组件独立，避免影响其他页面 |
| 指标缓存 | 大盘指标从资产数据计算后缓存，数据变化再刷新 |
| 审计列表分页 | 审计事件增多后按页展示 |
| 防抖搜索 | 资产搜索、事件筛选使用 debounce |
| 避免深层 watch | 尽量通过 service 返回新数据，减少复杂监听 |

## 14. 安全与边界说明

浏览器缓存模拟后端只适合课程原型和本地演示，不适合真实生产环境。

需要明确说明：

- localStorage 数据可被用户查看和修改，不能作为真实安全边界。
- 前端权限校验只能模拟后端权限，不能替代真实后端鉴权。
- DeepSeek API Key 不应在真实生产项目中放到前端。
- 链上哈希和交易编号在原型中可模拟生成，真实环境需要由区块链节点返回。
- 涉及合同、发票、融资和企业信用信息时，真实系统必须进行加密、脱敏和合规授权。

## 15. 分阶段实施计划

### 第一阶段：localStorage 持久化

目标：

- 所有资产、事件和登录状态刷新后不丢失。
- 业务动作全部走 service。
- 支持一键重置演示数据。

主要任务：

- 新增 storageAdapter。
- 新增 seedData。
- 拆分 authService、receivableService、auditService。
- 将现有内存数据迁移到浏览器缓存。

### 第二阶段：权限与业务闭环完善

目标：

- 不同角色看到不同数据。
- 所有写操作都有权限校验。
- 所有状态变化都有审计事件。

主要任务：

- 新增 permissionService。
- 完善融资申请表。
- 完善放款、还款、违约流程。
- 监管页改为基于 auditEvents 渲染。

### 第三阶段：AI 报告归档

目标：

- AI 分析结果持久化。
- 支持查看当前资产历史报告。
- 支持模拟流式输出和真实 DeepSeek 接口。

主要任务：

- 新增 aiReportService。
- AI 结果生成完成后保存。
- 页面展示历史报告列表。
- 报告内容用 MarkdownRenderer 渲染。

### 第四阶段：IndexedDB 升级

目标：

- 支持更多数据和更复杂查询。
- 结构更接近真实后端数据库。

主要任务：

- storageAdapter 支持 IndexedDB。
- 迁移 localStorage 旧数据。
- 审计事件分页查询。
- 支持导入导出演示数据快照。

## 16. 推荐落地顺序

建议按以下顺序改造，风险最低：

1. 新增 `mockBackend` 目录和 storageAdapter。
2. 把初始资产、角色、事件搬到 seedData。
3. 用 authService 接管登录与退出。
4. 用 receivableService 接管资产列表和资产动作。
5. 用 auditService 接管链上事件。
6. 用 financingService 接管银行审批流程。
7. 用 aiReportService 保存 AI 分析结果。
8. 最后优化页面加载态、空状态和错误提示。

## 17. 预期效果

优化完成后，平台将从“前端静态仿真”升级为“前端本地业务系统仿真”。

表现为：

- 页面刷新后数据仍保持最新状态。
- 用户操作更像真实系统接口调用。
- 角色权限更清楚，页面逻辑更稳定。
- 监管追溯链条更完整。
- AI 风控报告可以保存和复查。
- 后续接入真实后端时，只需要把 service 层替换为 HTTP API，页面组件改动较小。

一句话总结：用浏览器缓存模拟后端的关键，不是让组件到处读写 localStorage，而是把缓存封装成一套稳定的“本地后端接口”，让前端页面像调用真实后端一样调用它。
