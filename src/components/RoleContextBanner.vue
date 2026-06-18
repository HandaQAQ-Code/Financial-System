<script setup>
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const { activeRoleInfo, currentOrganization, visibleNavItems } = useFinanceSimulation()
</script>

<template>
  <section class="role-context-banner">
    <div class="role-context-icon">
      <component :is="activeRoleInfo.icon" :size="22" />
    </div>
    <div>
      <span>当前业务权限</span>
      <strong>{{ activeRoleInfo.name }} · {{ currentOrganization }}</strong>
      <p>可访问 {{ visibleNavItems.length - 1 }} 个业务模块，系统已隐藏其他身份菜单和数据。</p>
    </div>
  </section>
</template>
