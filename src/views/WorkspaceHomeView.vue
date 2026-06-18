<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const {
  Icons,
  activeRole,
  activeRoleInfo,
  selectedAsset,
  statusText,
  visibleLedger,
  totalAmount,
  financedAmount,
  financingQueue,
  highRiskAssets,
  visibleAuditTrail,
  currency,
  visibleNavItems
} = useFinanceSimulation()

const coreRepaymentQueue = computed(() => visibleLedger.value.filter((asset) => asset.status === 'financed'))

const linkCopy = {
  receivables: { title: '管理应收账款', text: '登记、确权、Token 转让和质押申请。' },
  financing: { title: '处理融资审批', text: '查看审批队列、授信规则和放款动作。' },
  supervision: { title: '查看监管追溯', text: '审计链上事件，导出监管证据包。' },
  dashboard: { title: '查看运营总览', text: '查看资产、融资和风险的汇总指标。' },
  'ai-risk': { title: '生成 AI 风控', text: '对当前资产生成授信和风险建议。' }
}
</script>

<template>
  <section class="workspace-home">
    <div class="workspace-hero-panel">
      <div>
        <span>当前身份</span>
        <h2>{{ activeRoleInfo.name }} 工作台</h2>
        <p>{{ activeRoleInfo.subtitle }}。当前资产由顶部下拉框统一选择，页面内列表仅用于查看。</p>
      </div>
    </div>

    <div class="workspace-summary-grid">
      <article>
        <span>链上资产规模</span>
        <strong>{{ currency(totalAmount) }}</strong>
      </article>
      <article>
        <span>已融资金额</span>
        <strong>{{ currency(financedAmount) }}</strong>
      </article>
      <article>
        <span>待融资审批</span>
        <strong>{{ financingQueue.length }} 笔</strong>
      </article>
      <article>
        <span>风险预警</span>
        <strong>{{ highRiskAssets.length }} 条</strong>
      </article>
    </div>

    <section class="workspace-home-grid">
      <div class="main-panel">
        <div class="section-heading">
          <span>控制台待办</span>
          <strong>按当前身份汇总</strong>
        </div>
        <div class="console-todo-list">
          <div>
            <span>当前资产状态</span>
            <strong>{{ statusText[selectedAsset.status] }}</strong>
            <small>{{ selectedAsset.id }} · {{ selectedAsset.supplier }}</small>
          </div>
          <div>
            <span>{{ activeRole === 'core' ? '待到期还款' : '待融资处理' }}</span>
            <strong>{{ activeRole === 'core' ? coreRepaymentQueue.length : financingQueue.length }} 笔</strong>
            <small>{{ activeRole === 'core' ? '银行已放款，等待核心企业登记还款' : '已确权、已转让或已质押资产' }}</small>
          </div>
          <div>
            <span>风险关注</span>
            <strong>{{ highRiskAssets.length }} 条</strong>
            <small>低评分或已有链上预警</small>
          </div>
        </div>
      </div>

      <div class="main-panel">
        <div class="section-heading">
          <span>模块入口</span>
          <strong>进入具体业务页</strong>
        </div>
        <div class="workspace-link-grid">
          <RouterLink
            v-for="link in visibleNavItems.filter((item) => item.route !== 'workspace-home')"
            :key="link.route"
            class="workspace-link-card"
            :to="{ name: link.route }"
          >
            <component :is="link.icon" :size="21" />
            <strong>{{ linkCopy[link.route]?.title || link.label }}</strong>
            <p>{{ linkCopy[link.route]?.text || link.desc }}</p>
          </RouterLink>
        </div>
      </div>

      <div class="main-panel full-span">
        <div class="section-heading">
          <span>最近链上动态</span>
          <strong>{{ visibleAuditTrail.length }} 条记录</strong>
        </div>
        <div class="mini-timeline horizontal">
          <div v-for="event in visibleAuditTrail.slice(-4).reverse()" :key="`${event.assetId}-${event.time}-${event.action}`">
            <span>{{ event.time }} · {{ event.assetId }}</span>
            <strong>{{ event.actor }}</strong>
            <p>{{ event.action }}</p>
          </div>
        </div>
      </div>
    </section>
  </section>
</template>
