<script setup>
import AiRiskPanel from '../components/AiRiskPanel.vue'
import MarkdownRenderer from '../components/MarkdownRenderer.vue'
import RoleContextBanner from '../components/RoleContextBanner.vue'
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const {
  visibleLedger,
  selectedAsset,
  statusText,
  currency,
  aiResult,
  aiError,
  aiLoading,
  selectedAiReports,
  recommendedDecision,
  runAiAnalysis
} = useFinanceSimulation()

function showReport(report) {
  aiResult.value = report.resultMarkdown
}
</script>

<template>
  <section class="ai-risk-page">
    <RoleContextBanner class="full-span" />

    <section class="main-panel">
      <div class="section-heading">
        <span>AI 风控工作台</span>
        <strong>{{ selectedAsset.id }} · {{ recommendedDecision(selectedAsset) }}</strong>
      </div>
      <div class="risk-console">
        <div class="risk-focus">
          <span>当前分析资产</span>
          <strong>{{ selectedAsset.supplier }} → {{ selectedAsset.debtor }}</strong>
          <p>{{ currency(selectedAsset.amount) }} · {{ statusText[selectedAsset.status] }} · 风控评分 {{ selectedAsset.riskScore }}</p>
          <button class="primary-action ai" :disabled="aiLoading" @click="runAiAnalysis">
            {{ aiLoading ? '生成中' : '立即生成风控建议' }}
          </button>
        </div>
        <div class="risk-checklist">
          <div><span>贸易真实性</span><strong>{{ selectedAsset.status === 'draft' ? '待确权' : '已确权/可追溯' }}</strong></div>
          <div><span>重复质押</span><strong>{{ selectedAsset.owner === selectedAsset.bank ? '银行持有 Token' : '未进入银行质押' }}</strong></div>
          <div><span>账期风险</span><strong>{{ selectedAsset.dueDays > 90 ? '账期偏长' : '账期正常' }}</strong></div>
          <div><span>准入建议</span><strong>{{ recommendedDecision(selectedAsset) }}</strong></div>
        </div>
      </div>
    </section>

    <aside class="right-panel">
      <AiRiskPanel />
    </aside>

    <section class="main-panel ai-result-panel full-span">
      <div class="section-heading">
        <span>AI 分析结果</span>
        <strong>{{ aiLoading ? '流式生成中' : aiResult ? 'Markdown 预览' : '等待生成' }}</strong>
      </div>
      <MarkdownRenderer v-if="aiResult" :content="aiResult" />
      <div v-else class="empty-state">
        <strong>暂无分析结果</strong>
        <span>点击“生成风控建议”后，结果会在这里以 Markdown 样式展示。</span>
      </div>
      <p v-if="aiError" class="ai-error">{{ aiError }}</p>
    </section>

    <section class="main-panel full-span">
      <div class="section-heading">
        <span>历史 AI 报告</span>
        <strong>{{ selectedAiReports.length }} 份归档</strong>
      </div>
      <div v-if="selectedAiReports.length" class="report-grid">
        <button
          v-for="report in selectedAiReports"
          :key="report.id"
          class="report-card"
          @click="showReport(report)"
        >
          <span>{{ new Date(report.createdAt).toLocaleString('zh-CN') }} · {{ report.orgName }}</span>
          <strong>{{ report.source === 'deepseek' ? 'DeepSeek 报告' : '模拟报告' }}</strong>
          <small>{{ report.prompt }}</small>
        </button>
      </div>
      <div v-else class="empty-state">
        <strong>暂无历史报告</strong>
        <span>生成完成后，报告会自动归档到当前资产下。</span>
      </div>
    </section>

    <section class="main-panel full-span">
      <div class="section-heading">
        <span>待分析资产</span>
        <strong>{{ visibleLedger.length }} 笔</strong>
      </div>
      <div class="risk-grid">
        <div v-for="asset in visibleLedger" :key="asset.id" class="risk-card">
          <span>{{ asset.id }} · {{ asset.supplier }}</span>
          <strong>{{ recommendedDecision(asset) }}</strong>
          <small>{{ statusText[asset.status] }} · 评分 {{ asset.riskScore }} · {{ currency(asset.amount * asset.financeRatio) }}</small>
        </div>
      </div>
    </section>
  </section>
</template>
