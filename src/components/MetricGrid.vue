<script setup>
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const { visibleLedger, totalAmount, financedAmount, pledgedCount, warningCount, currency } = useFinanceSimulation()
</script>

<template>
  <section class="metric-grid">
    <article class="metric-card">
      <span>链上应收账款</span>
      <strong>{{ currency(totalAmount) }}</strong>
      <small>{{ visibleLedger.length }} 笔 Token 化资产</small>
    </article>
    <article class="metric-card">
      <span>已融资金额</span>
      <strong>{{ currency(financedAmount) }}</strong>
      <small>按银行授信比例模拟</small>
    </article>
    <article class="metric-card">
      <span>质押中资产</span>
      <strong>{{ pledgedCount }}</strong>
      <small>自动防重复质押</small>
    </article>
    <article class="metric-card alert">
      <span>风险信号</span>
      <strong>{{ warningCount }}</strong>
      <small>同步监管视图</small>
    </article>
  </section>
</template>
