<script setup>
import { RouterLink } from 'vue-router'
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const { Icons } = useFinanceSimulation()

const highlights = [
  { title: '应收账款 Token 化', text: '每笔应收账款生成唯一 Token ID，记录持有人与链上哈希。' },
  { title: '确权后融资', text: '核心企业确认贸易真实性后，供应商才能进入质押融资流程。' },
  { title: '防重复质押', text: 'Token 持有人唯一，银行可检查资产是否已经质押。' },
  { title: '监管可追溯', text: '登记、确权、转让、质押、放款、还款全流程留痕。' }
]

const metrics = [
  { label: '融资闭环', value: '6 步' },
  { label: '业务角色', value: '4 类' },
  { label: '链上资产', value: '3 笔' },
  { label: 'AI 风控', value: '已预留' }
]

const painPoints = [
  '假贸易难识别',
  '重复质押难防范',
  '银行授信信息不足',
  '监管事后追溯成本高'
]

const steps = ['登记应收账款', '核心企业确权', 'Token 转让', '银行质押融资', '放款与还款', '监管追溯']
</script>

<template>
  <main class="landing-page">
    <header class="landing-header">
      <RouterLink class="landing-brand" :to="{ name: 'home' }">
        <span class="brand-mark">
          <Icons.Blocks :size="22" />
        </span>
        <strong>双倍杠杆</strong>
      </RouterLink>
      <nav class="landing-nav">
        <a href="#value">平台价值</a>
        <a href="#process">业务流程</a>
        <RouterLink :to="{ name: 'login' }">登录演示</RouterLink>
      </nav>
    </header>

    <section class="landing-hero">
      <div class="hero-copy">
        <span class="hero-kicker">区块链供应链金融演示平台</span>
        <h1>双倍杠杆</h1>
        <h2>基于区块链的供应链金融应收账款融资平台</h2>
        <p>
          面向供应商、核心企业、银行和监管方，模拟基于区块链的应收账款上链、确权、转让、质押融资、
          放款、还款和违约追踪的完整闭环。
        </p>
        <div class="hero-actions">
          <RouterLink class="landing-primary" :to="{ name: 'login' }">进入身份登录</RouterLink>
            </div>
        <div class="hero-metrics">
          <div v-for="item in metrics" :key="item.label">
            <strong>{{ item.value }}</strong>
            <span>{{ item.label }}</span>
          </div>
        </div>
      </div>

      <div class="hero-console" aria-label="平台数据预览">
        <div class="console-top">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <div class="console-line">
          <span>链上资产</span>
          <strong>3 笔</strong>
        </div>
        <div class="console-line">
          <span>已融资金额</span>
          <strong>￥619,200</strong>
        </div>
        <div class="console-line warning">
          <span>风险预警</span>
          <strong>2 条</strong>
        </div>
        <div class="console-flow">
          <span v-for="step in steps.slice(0, 4)" :key="step">{{ step }}</span>
        </div>
      </div>
    </section>

    <section class="landing-strip" aria-label="供应链金融痛点">
      <span v-for="point in painPoints" :key="point">{{ point }}</span>
    </section>

    <section id="value" class="landing-section">
      <div class="landing-section-head">
        <span>平台价值</span>
        <h2>用区块链提升供应链金融可信度</h2>
      </div>
      <div class="landing-card-grid">
        <article v-for="item in highlights" :key="item.title" class="landing-card">
          <strong>{{ item.title }}</strong>
          <p>{{ item.text }}</p>
        </article>
      </div>
    </section>

    <section class="landing-section role-entry-section">
      <div class="landing-section-head">
        <span>角色协作</span>
        <h2>四类身份共同完成融资闭环</h2>
      </div>
      <div class="role-entry-grid">
        <RouterLink class="role-entry-card" :to="{ name: 'login' }">
          <Icons.Store :size="24" />
          <strong>供应商</strong>
          <p>登记应收账款，提交融资申请。</p>
        </RouterLink>
        <RouterLink class="role-entry-card" :to="{ name: 'login' }">
          <Icons.Building2 :size="24" />
          <strong>核心企业</strong>
          <p>确认贸易真实性和付款义务。</p>
        </RouterLink>
        <RouterLink class="role-entry-card" :to="{ name: 'login' }">
          <Icons.Landmark :size="24" />
          <strong>银行</strong>
          <p>审查质押资产，完成授信放款。</p>
        </RouterLink>
        <RouterLink class="role-entry-card" :to="{ name: 'login' }">
          <Icons.ShieldCheck :size="24" />
          <strong>监管方</strong>
          <p>追踪链上证据，查看风险预警。</p>
        </RouterLink>
      </div>
    </section>

    <section id="process" class="landing-section process-section">
      <div class="landing-section-head">
        <span>业务流程</span>
        <h2>从确权到融资再到监管追溯</h2>
      </div>
      <div class="landing-process">
        <div v-for="(step, index) in steps" :key="step">
          <span>{{ index + 1 }}</span>
          <strong>{{ step }}</strong>
        </div>
      </div>
    </section>

    <section class="landing-cta">
      <div>
        <span>开始演示</span>
        <h2>先选择身份，再进入对应工作台</h2>
      </div>
      <RouterLink class="landing-primary" :to="{ name: 'login' }">进入身份登录</RouterLink>
    </section>
  </main>
</template>
