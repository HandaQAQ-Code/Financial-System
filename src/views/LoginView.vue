<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const router = useRouter()
const {
  Icons,
  roles,
  navItems,
  activeRole,
  currentUser,
  loginUsers,
  busyAction,
  operationError,
  getRoleEntryRoute,
  refreshLoginUsers,
  setActiveRole
} = useFinanceSimulation()
const selectedRole = ref(activeRole.value)
const selectedUserId = ref(currentUser.value?.id || '')

const selectedRoleInfo = computed(() => roles.find((role) => role.key === selectedRole.value) || roles[0])
const roleUsers = computed(() => loginUsers.value.filter((user) => user.role === selectedRole.value))
const selectedUser = computed(() => roleUsers.value.find((user) => user.id === selectedUserId.value) || roleUsers.value[0])
const selectedEntryNav = computed(() => {
  const routeName = getRoleEntryRoute(selectedRole.value)
  return navItems.find((item) => item.route === routeName) || navItems[0]
})

watch(
  roleUsers,
  (users) => {
    if (!users.some((user) => user.id === selectedUserId.value)) {
      selectedUserId.value = users[0]?.id || ''
    }
  },
  { immediate: true }
)

refreshLoginUsers()

async function login() {
  const passed = await setActiveRole(selectedRole.value, selectedUser.value?.id)
  if (passed) {
    router.push({ name: getRoleEntryRoute(selectedRole.value) })
  }
}
</script>

<template>
  <main class="login-page">
    <section class="login-panel">
      <RouterLink class="landing-brand" :to="{ name: 'home' }">
        <span class="brand-mark">
          <Icons.Blocks :size="22" />
        </span>
        <strong>双倍杠杆</strong>
      </RouterLink>

      <div class="login-copy">
        <span>身份登录</span>
        <h1>选择角色和企业身份进入工作台</h1>
        <p>先选择业务角色，再选择具体企业账号。进入系统后工作台会按该企业身份过滤资产、融资申请和审计事件。</p>
      </div>

      <div class="login-section-title">
        <strong>1. 选择业务角色</strong>
        <span>决定可访问模块和可执行动作</span>
      </div>
      <div class="identity-grid">
        <button
          v-for="role in roles"
          :key="role.key"
          class="identity-card"
          :class="{ active: selectedRole === role.key }"
          @click="selectedRole = role.key"
        >
          <component :is="role.icon" :size="22" />
          <strong>{{ role.name }}</strong>
          <span>{{ role.subtitle }}</span>
        </button>
      </div>

      <div class="login-section-title">
        <strong>2. 选择企业账号</strong>
        <span>模拟真实系统中不同企业、机构和岗位登录</span>
      </div>
      <div class="enterprise-grid">
        <button
          v-for="user in roleUsers"
          :key="user.id"
          class="enterprise-card"
          :class="{ active: selectedUser?.id === user.id }"
          @click="selectedUserId = user.id"
        >
          <span>{{ selectedRoleInfo.name }}</span>
          <strong>{{ user.orgName }}</strong>
          <small>{{ user.name }}</small>
        </button>
      </div>

      <div class="login-summary">
        <span>
          将以 {{ selectedRoleInfo.name }} · {{ selectedUser?.orgName || '未选择企业' }}
          进入 {{ selectedEntryNav.label }}
        </span>
        <button class="landing-primary" :disabled="busyAction === 'login'" @click="login">
          {{ busyAction === 'login' ? '登录中' : '进入工作台' }}
        </button>
      </div>
      <p v-if="operationError" class="ai-error">{{ operationError }}</p>
    </section>
  </main>
</template>
