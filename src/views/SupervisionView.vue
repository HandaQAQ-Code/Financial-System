<script setup>
import AiRiskPanel from '../components/AiRiskPanel.vue'
import RoleContextBanner from '../components/RoleContextBanner.vue'
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const {
  visibleAuditTrail,
  selectedAsset,
  statusText,
  highRiskAssets,
  activeRole,
  busyAction,
  operationError,
  exportEvidence
} = useFinanceSimulation()
</script>

<template>
  <section class="page-grid">
    <RoleContextBanner class="full-span" />

    <section class="main-panel">
      <div class="section-heading">
        <span>链上审计追踪</span>
        <strong>{{ visibleAuditTrail.length }} 条事件</strong>
      </div>
      <div class="data-table">
        <div class="table-head audit">
          <span>时间</span>
          <span>资产</span>
          <span>主体</span>
          <span>事件</span>
          <span>哈希</span>
        </div>
        <div
          v-for="event in visibleAuditTrail.slice().reverse()"
          :key="`${event.assetId}-${event.time}-${event.action}`"
          class="table-row audit"
        >
          <span>{{ event.time }}</span>
          <span>{{ event.assetId }}</span>
          <span>{{ event.actor }}</span>
          <span>{{ event.action }}</span>
          <span>{{ event.hash }}</span>
        </div>
        <div v-if="!visibleAuditTrail.length" class="empty-state">
          <strong>暂无审计事件</strong>
          <span>当前身份没有可追溯的链上记录。</span>
        </div>
      </div>
    </section>

    <aside class="right-panel">
      <section class="action-panel">
        <div class="section-heading">
          <span>监管证据包</span>
          <strong>{{ selectedAsset.id }}</strong>
        </div>
        <div class="evidence-list">
          <div><span>Token</span><strong>{{ selectedAsset.tokenId }}</strong></div>
          <div><span>状态</span><strong>{{ statusText[selectedAsset.status] }}</strong></div>
          <div><span>持有人</span><strong>{{ selectedAsset.owner }}</strong></div>
          <div><span>事件数</span><strong>{{ selectedAsset.events?.length || 0 }}</strong></div>
        </div>
        <button class="primary-action full" :disabled="activeRole !== 'regulator' || busyAction === 'export'" @click="exportEvidence">
          {{ busyAction === 'export' ? '导出中' : '导出链上证据' }}
        </button>
        <div v-if="activeRole !== 'regulator'" class="permission-hint">普通角色只能查看授权范围内事件，证据包导出由监管方执行。</div>
        <p v-if="operationError" class="ai-error">{{ operationError }}</p>
      </section>
      <AiRiskPanel />
    </aside>

    <section class="main-panel full-span">
      <div class="section-heading">
        <span>监管预警</span>
        <strong>{{ highRiskAssets.length }} 笔需关注</strong>
      </div>
      <div class="risk-grid">
        <div v-for="asset in highRiskAssets" :key="asset.id" class="risk-card">
          <span>{{ asset.id }} · {{ asset.supplier }}</span>
          <strong>{{ asset.warnings.join('、') || '评分偏低' }}</strong>
          <small>评分 {{ asset.riskScore }} · 当前状态 {{ statusText[asset.status] }}</small>
        </div>
      </div>
    </section>
  </section>
</template>
