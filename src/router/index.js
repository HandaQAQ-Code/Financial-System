import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import LoginView from '../views/LoginView.vue'
import WorkspaceLayout from '../layouts/WorkspaceLayout.vue'
import WorkspaceHomeView from '../views/WorkspaceHomeView.vue'
import DashboardView from '../views/DashboardView.vue'
import ReceivablesView from '../views/ReceivablesView.vue'
import FinancingView from '../views/FinancingView.vue'
import SupervisionView from '../views/SupervisionView.vue'
import AiRiskView from '../views/AiRiskView.vue'
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

export const routes = [
  {
    path: '/',
    name: 'home',
    component: HomeView,
    meta: { title: '平台首页' }
  },
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { title: '身份登录' }
  },
  {
    path: '/workspace',
    component: WorkspaceLayout,
    children: [
      {
        path: '',
        name: 'workspace-home',
        component: WorkspaceHomeView,
        meta: { title: '工作台首页' }
      },
      {
        path: 'dashboard',
        name: 'dashboard',
        component: DashboardView,
        meta: { title: '运营总览' }
      },
      {
        path: 'receivables',
        name: 'receivables',
        component: ReceivablesView,
        meta: { title: '应收账款台账' }
      },
      {
        path: 'financing',
        name: 'financing',
        component: FinancingView,
        meta: { title: '融资审批' }
      },
      {
        path: 'supervision',
        name: 'supervision',
        component: SupervisionView,
        meta: { title: '监管追溯' }
      },
      {
        path: 'ai-risk',
        name: 'ai-risk',
        component: AiRiskView,
        meta: { title: 'AI 风控' }
      }
    ]
  }
]

export const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach((to) => {
  if (!to.name || to.name === 'home' || to.name === 'login') return true

  const { activeRole, isAuthenticated, getRoleEntryRoute, hasModuleAccess } = useFinanceSimulation()
  if (!isAuthenticated.value) {
    return { name: 'login' }
  }

  if (!hasModuleAccess(to.name)) {
    return { name: getRoleEntryRoute(activeRole.value) }
  }

  return true
})
