<script setup>
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const route = useRoute()
const router = useRouter()
const {
  Icons,
  visibleNavItems,
  statusText,
  visibleLedger,
  selectedId,
  selectedAsset,
  activeRoleInfo,
  currentOrganization,
  busyAction,
  operationMessage,
  operationError,
  logout: clearLogin,
  resetDemo
} = useFinanceSimulation()

const currentNav = computed(() => visibleNavItems.value.find((item) => item.route === route.name) || visibleNavItems.value[0])

function logout() {
  clearLogin()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="standard-layout">
    <aside class="app-sidebar">
      <div class="sidebar-brand">
        <div class="brand-mark">
          <Icons.Blocks :size="23" />
        </div>
        <div>
          <strong>双倍杠杆</strong>
          <span>Blockchain SCF</span>
        </div>
      </div>

      <nav class="sidebar-nav" aria-label="系统模块">
        <RouterLink
          v-for="item in visibleNavItems"
          :key="item.route"
          class="nav-item"
          active-class=""
          exact-active-class=""
          :class="{ active: route.name === item.route }"
          :to="{ name: item.route }"
        >
          <component :is="item.icon" :size="18" />
          <span>
            <strong>{{ item.label }}</strong>
            <small>{{ item.desc }}</small>
          </span>
        </RouterLink>
      </nav>

      <section class="sidebar-section">
        <div class="sidebar-section-title">当前登录身份</div>
        <div class="login-role-card">
          <span class="role-avatar">
            <component :is="activeRoleInfo.icon" :size="20" />
          </span>
          <span>
            <strong>{{ activeRoleInfo.name }}</strong>
            <small>{{ currentOrganization }}</small>
          </span>
        </div>
        <div class="permission-note">
          <component :is="activeRoleInfo.icon" :size="20" />
          <span>
            <strong>已按身份授权</strong>
            <small>仅显示当前角色可访问模块</small>
          </span>
        </div>
        <button class="logout-button" @click="logout">退出并切换身份</button>
      </section>

      <div class="sidebar-footer">
        <span class="node-dot"></span>
        <span>联盟链节点在线</span>
      </div>
    </aside>

    <div class="app-main">
      <header class="app-header">
        <div class="header-title">
          <span class="breadcrumb">双倍杠杆 / 区块链供应链金融原型</span>
          <h1>双倍杠杆</h1>
          <p>当前模块：{{ currentNav.label }} · 当前角色：{{ activeRoleInfo.name }}</p>
        </div>

        <div class="header-tools">
          <select v-model="selectedId" aria-label="选择应收账款资产">
            <option v-for="asset in visibleLedger" :key="asset.id" :value="asset.id">
              {{ asset.id }} / {{ asset.supplier }} / {{ statusText[asset.status] }}
            </option>
          </select>
          <span class="status-pill" :class="selectedAsset.status">{{ statusText[selectedAsset.status] }}</span>
          <button class="icon-button" title="重置演示数据" :disabled="busyAction === 'reset'" @click="resetDemo">
            <Icons.RotateCcw :size="18" />
          </button>
        </div>
      </header>

      <main class="content-shell">
        <div v-if="operationMessage || operationError" class="operation-toast" :class="{ error: operationError }">
          {{ operationError || operationMessage }}
        </div>
        <RouterView v-slot="{ Component, route }">
          <Transition name="workspace-slide" mode="out-in">
            <component :is="Component" :key="route.fullPath" />
          </Transition>
        </RouterView>
      </main>
    </div>
  </div>
</template>
