<script setup>
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const { visibleLedger, selectedAsset, statusText, currency, selectAsset } = useFinanceSimulation()
</script>

<template>
  <div class="asset-ledger">
    <div
      v-for="asset in visibleLedger"
      :key="asset.id"
      class="asset-row"
      :class="{ active: selectedAsset.id === asset.id }"
      type="button"
      @click="selectAsset(asset.id)"
    >
      <span>
        <strong>{{ asset.id }}</strong>
        <small>{{ asset.supplier }} → {{ asset.debtor }}</small>
      </span>
      <span class="amount">{{ currency(asset.amount) }}</span>
      <span class="status-pill" :class="asset.status">{{ statusText[asset.status] }}</span>
    </div>
  </div>
</template>
