<script setup>
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const { Icons, newReceivable, currentOrganization, busyAction, operationError, addReceivable } = useFinanceSimulation()
</script>

<template>
  <section class="composer-panel">
    <div class="section-heading">
      <span>新增资产</span>
      <strong>应收账款上链</strong>
    </div>
    <label>
      供应商
      <input :value="currentOrganization" readonly />
    </label>
    <label>
      核心企业
      <input v-model="newReceivable.debtor" />
    </label>
    <label>
      银行
      <input v-model="newReceivable.bank" />
    </label>
    <div class="two-column">
      <label>
        金额
        <input v-model.number="newReceivable.amount" type="number" min="10000" step="10000" />
      </label>
      <label>
        账期
        <input v-model.number="newReceivable.dueDays" type="number" min="1" />
      </label>
    </div>
    <label>
      融资比例 {{ Math.round(newReceivable.financeRatio * 100) }}%
      <input v-model.number="newReceivable.financeRatio" type="range" min="0.4" max="0.85" step="0.01" />
    </label>
    <button class="primary-action full" :disabled="busyAction === 'add'" @click="addReceivable">
      <Icons.ClipboardCheck :size="18" />
      {{ busyAction === 'add' ? '登记中' : '登记上链' }}
    </button>
    <p v-if="operationError" class="ai-error">{{ operationError }}</p>
  </section>
</template>
