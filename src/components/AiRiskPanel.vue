<script setup>
import { useFinanceSimulation } from '../composables/useFinanceSimulation'

const { Icons, deepseek, aiLoading, aiResult, aiError, runAiAnalysis } = useFinanceSimulation()
</script>

<template>
  <section class="ai-panel">
    <div class="section-heading">
      <span>AI 风控</span>
      <strong>{{ deepseek.apiKey ? '流式分析已启用' : '模拟流式模式' }}</strong>
    </div>
    <div class="ai-config-summary">
      <div>
        <span>接口状态</span>
        <strong>{{ deepseek.apiKey ? '已从环境变量读取 DeepSeek 配置' : '未配置 API Key，使用本地模拟输出' }}</strong>
      </div>
    </div>
    <label>
      Prompt
      <textarea v-model="deepseek.prompt" rows="4"></textarea>
    </label>
    <button class="primary-action full ai" :disabled="aiLoading" @click="runAiAnalysis">
      <Icons.Bot :size="18" />
      {{ aiLoading ? '分析中' : '生成风控建议' }}
    </button>
    <p v-if="aiError" class="ai-error">{{ aiError }}</p>
  </section>
</template>
