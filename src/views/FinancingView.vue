<script setup>
import { computed } from 'vue'
import RoleContextBanner from '../components/RoleContextBanner.vue'
import RoleActionPanel from '../components/RoleActionPanel.vue'
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const {
  visibleLedger,
  financingQueue,
  bankRules,
  selectedAsset,
  statusText,
  currency,
  activeRole,
  busyAction,
  financingApplications,
  applicationStatusText,
  canOperate,
  selectAsset,
  financeSelected,
  defaultSelected,
  recommendedDecision
} = useFinanceSimulation()

const financingAssets = computed(() => (activeRole.value === 'supplier' ? visibleLedger.value : financingQueue.value))
const financingTitle = computed(() => (activeRole.value === 'supplier' ? '融资申请跟踪' : '融资审批队列'))
const financingSubtitle = computed(() => (activeRole.value === 'supplier' ? '查看本企业资产融资进度' : '银行待处理授信申请'))
const applicationMap = computed(() => new Map(financingApplications.value.map((app) => [app.receivableId, app])))
</script>

<template>
  <section class="page-grid">
    <RoleContextBanner class="full-span" />

    <section class="main-panel">
      <div class="section-heading">
        <span>{{ financingTitle }}</span>
        <strong>{{ financingAssets.length }} 笔</strong>
      </div>
      <div class="permission-hint">{{ financingSubtitle }}</div>
      <div class="data-table">
        <div class="table-head financing">
          <span>资产编号</span>
          <span>申请企业</span>
          <span>融资金额</span>
          <span>评分</span>
          <span>状态</span>
          <span>建议</span>
        </div>
        <div
          v-for="asset in financingAssets"
          :key="asset.id"
          class="table-row financing"
          :class="{ active: selectedAsset.id === asset.id }"
          role="button"
          tabindex="0"
          @click="selectAsset(asset.id)"
          @keyup.enter="selectAsset(asset.id)"
        >
          <span>{{ asset.id }}</span>
          <span>{{ asset.supplier }}</span>
          <span>{{ currency(asset.amount * asset.financeRatio) }}</span>
          <span>{{ asset.riskScore }}</span>
          <span>
            <i class="status-pill" :class="asset.status">
              {{ applicationStatusText[applicationMap.get(asset.id)?.status] || statusText[asset.status] }}
            </i>
          </span>
          <span>{{ recommendedDecision(asset) }}</span>
        </div>
        <div v-if="!financingAssets.length" class="empty-state">
          <strong>暂无待处理融资资产</strong>
          <span>当前身份下没有可查看的融资申请。</span>
        </div>
      </div>
    </section>

    <aside class="right-panel">
      <section class="action-panel">
        <div class="section-heading">
          <span>审批动作</span>
          <strong>{{ selectedAsset.id }}</strong>
        </div>
        <div class="approval-summary">
          <span>申请融资</span>
          <strong>{{ currency(selectedAsset.amount * selectedAsset.financeRatio) }}</strong>
          <small>融资比例 {{ Math.round(selectedAsset.financeRatio * 100) }}% · 风控评分 {{ selectedAsset.riskScore }}</small>
        </div>
        <div class="action-stack">
          <button v-if="activeRole === 'bank'" class="primary-action" :disabled="!canOperate(selectedAsset, 'finance') || busyAction === 'finance'" @click="financeSelected">
            {{ busyAction === 'finance' ? '放款中' : '审批通过并放款' }}
          </button>
          <button v-if="activeRole === 'bank'" class="primary-action danger" :disabled="!canOperate(selectedAsset, 'default') || busyAction === 'default'" @click="defaultSelected">
            {{ busyAction === 'default' ? '登记中' : '登记违约记录' }}
          </button>
          <button v-if="activeRole === 'supplier'" class="primary-action" disabled>
            等待银行审批
          </button>
        </div>
      </section>
      <RoleActionPanel />
    </aside>

    <section class="main-panel full-span">
      <div class="section-heading">
        <span>银行授信规则</span>
        <strong>防假贸易、防重复质押</strong>
      </div>
      <div class="rule-grid">
        <div v-for="rule in bankRules" :key="rule.key" class="rule-card">
          <span>{{ rule.name }}</span>
          <strong>{{ rule.value }}</strong>
        </div>
      </div>
    </section>
  </section>
</template>
