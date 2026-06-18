<script setup>
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const { activeRoleInfo, roleActions, aiLoading } = useFinanceSimulation()
</script>

<template>
  <section class="action-panel">
    <div class="section-heading">
      <span>当前角色操作</span>
      <strong>{{ activeRoleInfo.name }}</strong>
    </div>
    <div class="action-stack">
      <button
        v-for="action in roleActions"
        :key="action.label"
        class="primary-action"
        :disabled="action.disabled || aiLoading"
        @click="action.action"
      >
        <component :is="action.icon" :size="18" />
        {{ action.label }}
      </button>
    </div>
  </section>
</template>
