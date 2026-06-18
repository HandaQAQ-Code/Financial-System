<script setup>
import MetricGrid from '../components/MetricGrid.vue'
import RoleContextBanner from '../components/RoleContextBanner.vue'
import RoleActionPanel from '../components/RoleActionPanel.vue'
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const {
  visibleLedger,
  visibleAuditTrail,
  highRiskAssets,
  statusText,
  currency,
  recommendedDecision
} = useFinanceSimulation()
</script>

<template>
  <MetricGrid />

  <section class="dashboard-grid">
    <RoleContextBanner class="full-span" />

    <section class="main-panel">
      <div class="section-heading">
        <span>业务概览</span>
        <strong>应收账款融资闭环</strong>
      </div>
      <div class="process-board">
        <div class="process-card">
          <span>确权中</span>
          <strong>{{ visibleLedger.filter((item) => item.status === 'draft').length }}</strong>
          <small>等待核心企业确认贸易真实性</small>
        </div>
        <div class="process-card">
          <span>可融资</span>
          <strong>{{ visibleLedger.filter((item) => ['confirmed', 'transferred', 'pledged'].includes(item.status)).length }}</strong>
          <small>可进入质押与授信审批</small>
        </div>
        <div class="process-card">
          <span>贷后中</span>
          <strong>{{ visibleLedger.filter((item) => item.status === 'financed').length }}</strong>
          <small>银行放款后持续监控</small>
        </div>
        <div class="process-card">
          <span>风险资产</span>
          <strong>{{ highRiskAssets.length }}</strong>
          <small>评分偏低或存在预警信号</small>
        </div>
      </div>
    </section>

    <section class="main-panel">
      <div class="section-heading">
        <span>重点资产</span>
        <strong>准入建议</strong>
      </div>
      <div class="compact-table">
        <div class="table-head four">
          <span>资产编号</span>
          <span>金额</span>
          <span>状态</span>
          <span>建议</span>
        </div>
        <div
          v-for="asset in visibleLedger"
          :key="asset.id"
          class="table-row four"
        >
          <span>{{ asset.id }}</span>
          <span>{{ currency(asset.amount) }}</span>
          <span><i class="status-pill" :class="asset.status">{{ statusText[asset.status] }}</i></span>
          <span>{{ recommendedDecision(asset) }}</span>
        </div>
      </div>
    </section>

    <aside class="right-panel">
      <RoleActionPanel />
      <section class="action-panel">
        <div class="section-heading">
          <span>最新链上事件</span>
          <strong>{{ visibleAuditTrail.length }} 条</strong>
        </div>
        <div class="mini-timeline">
          <div v-for="event in visibleAuditTrail.slice(-5).reverse()" :key="`${event.assetId}-${event.time}-${event.action}`">
            <span>{{ event.time }}</span>
            <strong>{{ event.assetId }}</strong>
            <p>{{ event.action }}</p>
          </div>
        </div>
      </section>
    </aside>
  </section>
</template>
