<script setup>
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const { selectedAsset, workflow, statusText, currency, isWorkflowStepDone } = useFinanceSimulation()
</script>

<template>
  <div class="detail-panel">
    <div class="token-strip">
      <div>
        <span>Token ID</span>
        <strong>{{ selectedAsset.tokenId }}</strong>
      </div>
      <div>
        <span>链上哈希</span>
        <strong>{{ selectedAsset.hash }}</strong>
      </div>
      <div>
        <span>当前持有人</span>
        <strong>{{ selectedAsset.owner }}</strong>
      </div>
    </div>

    <div class="info-grid">
      <div>
        <span>核心企业</span>
        <strong>{{ selectedAsset.debtor }}</strong>
      </div>
      <div>
        <span>融资银行</span>
        <strong>{{ selectedAsset.bank }}</strong>
      </div>
      <div>
        <span>账期</span>
        <strong>{{ selectedAsset.dueDays }} 天</strong>
      </div>
      <div>
        <span>预计放款</span>
        <strong>{{ currency(selectedAsset.amount * selectedAsset.financeRatio) }}</strong>
      </div>
      <div>
        <span>当前状态</span>
        <strong>{{ statusText[selectedAsset.status] }}</strong>
      </div>
      <div>
        <span>风控评分</span>
        <strong>{{ selectedAsset.riskScore }}</strong>
      </div>
    </div>

    <div class="risk-line">
      <div class="risk-score">
        <span>风控评分</span>
        <strong>{{ selectedAsset.riskScore }}</strong>
      </div>
      <div class="risk-bar" aria-label="风控评分">
        <span :style="{ width: `${selectedAsset.riskScore}%` }"></span>
      </div>
      <div class="warning-list">
        <span v-if="!selectedAsset.warnings?.length">未触发预警</span>
        <span v-for="warning in selectedAsset.warnings || []" :key="warning">{{ warning }}</span>
      </div>
    </div>

    <div class="workflow-line">
      <div
        v-for="step in workflow"
        :key="step.key"
        class="workflow-step"
        :class="{ done: isWorkflowStepDone(step.key) }"
      >
        <span>
          <component :is="step.icon" :size="16" />
        </span>
        <small>{{ step.name }}</small>
      </div>
    </div>

    <div class="timeline">
      <div class="section-heading compact">
        <span>链上事件</span>
        <strong>{{ selectedAsset.events?.length || 0 }} 条记录</strong>
      </div>
      <div v-for="event in selectedAsset.events || []" :key="`${event.time}-${event.action}`" class="event-row">
        <span class="event-dot"></span>
        <time>{{ event.time }}</time>
        <strong>{{ event.actor }}</strong>
        <p>{{ event.action }}</p>
      </div>
    </div>
  </div>
</template>
