<script setup>
import AssetDetail from '../components/AssetDetail.vue'
import NewReceivablePanel from '../components/NewReceivablePanel.vue'
import RoleContextBanner from '../components/RoleContextBanner.vue'
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const {
  visibleLedger,
  selectedAsset,
  statusText,
  currency,
  activeRole,
  busyAction,
  operationError,
  canOperate,
  selectAsset,
  confirmSelected,
  repaySelected,
  transferSelected,
  pledgeSelected
} = useFinanceSimulation()
</script>

<template>
  <section class="page-grid">
    <RoleContextBanner class="full-span" />

    <section class="main-panel">
      <div class="section-heading">
        <span>应收账款台账</span>
        <strong>资产确权与 Token 管理</strong>
      </div>
      <div class="data-table">
        <div class="table-head receivable">
          <span>编号</span>
          <span>供应商</span>
          <span>核心企业</span>
          <span>金额</span>
          <span>Token</span>
          <span>状态</span>
        </div>
        <div
          v-for="asset in visibleLedger"
          :key="asset.id"
          class="table-row receivable"
          :class="{ active: selectedAsset.id === asset.id }"
          role="button"
          tabindex="0"
          @click="selectAsset(asset.id)"
          @keyup.enter="selectAsset(asset.id)"
        >
          <span>{{ asset.id }}</span>
          <span>{{ asset.supplier }}</span>
          <span>{{ asset.debtor }}</span>
          <span>{{ currency(asset.amount) }}</span>
          <span>{{ asset.tokenId }}</span>
          <span><i class="status-pill" :class="asset.status">{{ statusText[asset.status] }}</i></span>
        </div>
        <div v-if="!visibleLedger.length" class="empty-state">
          <strong>暂无可查看的应收账款</strong>
          <span>当前身份只能查看授权范围内的链上资产。</span>
        </div>
        <p v-if="operationError" class="ai-error">{{ operationError }}</p>
      </div>
    </section>

    <aside class="right-panel">
      <section class="action-panel">
        <div class="section-heading">
          <span>当前资产</span>
          <strong>{{ selectedAsset.id }}</strong>
        </div>
        <div class="action-stack">
          <button v-if="activeRole === 'core'" class="primary-action" :disabled="!canOperate(selectedAsset, 'confirm') || busyAction === 'confirm'" @click="confirmSelected">
            {{ busyAction === 'confirm' ? '确权中' : '核心企业确权' }}
          </button>
          <button v-if="activeRole === 'core'" class="primary-action" :disabled="!canOperate(selectedAsset, 'repay') || busyAction === 'repay'" @click="repaySelected">
            {{ busyAction === 'repay' ? '还款登记中' : '登记到期还款' }}
          </button>
          <button v-if="activeRole === 'supplier'" class="primary-action" :disabled="!canOperate(selectedAsset, 'transfer') || busyAction === 'transfer'" @click="transferSelected">
            {{ busyAction === 'transfer' ? '转让中' : 'Token 转让' }}
          </button>
          <button v-if="activeRole === 'supplier'" class="primary-action" :disabled="!canOperate(selectedAsset, 'pledge') || busyAction === 'pledge'" @click="pledgeSelected">
            {{ busyAction === 'pledge' ? '提交中' : '提交质押融资' }}
          </button>
          <div v-if="activeRole === 'core'" class="permission-hint">核心企业仅处理付款义务确权和到期还款相关操作。</div>
          <div v-if="activeRole === 'supplier'" class="permission-hint">供应商可登记资产、转让 Token 并提交融资申请。</div>
        </div>
      </section>
      <NewReceivablePanel v-if="activeRole === 'supplier'" />
    </aside>

    <section class="main-panel full-span">
      <div class="section-heading">
        <span>资产明细</span>
        <strong>{{ selectedAsset.tokenId }}</strong>
      </div>
      <AssetDetail />
    </section>
  </section>
</template>
