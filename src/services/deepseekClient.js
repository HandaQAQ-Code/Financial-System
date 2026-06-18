const demoSignals = [
  '核心企业已完成确权，贸易真实性风险较低。',
  '未发现重复质押记录，链上状态与融资申请一致。',
  '供应商回款周期偏长，建议银行采用折扣率和保证金联动策略。',
  '监管视角可追踪确权、转让、质押、放款和还款全流程。'
]

function buildMessages(prompt, payload) {
  return [
    {
      role: 'system',
      content: '你是供应链金融和区块链风控助手，请输出简洁的授信、风险和监管建议。'
    },
    {
      role: 'user',
      content: `${prompt}\n\n业务数据：${JSON.stringify(payload, null, 2)}`
    }
  ]
}

function parseStreamLine(line) {
  if (!line.startsWith('data:')) return ''
  const payload = line.slice(5).trim()
  if (!payload || payload === '[DONE]') return ''
  try {
    const data = JSON.parse(payload)
    return data?.choices?.[0]?.delta?.content || data?.choices?.[0]?.message?.content || ''
  } catch {
    return ''
  }
}

export async function analyzeWithDeepSeek({ endpoint, apiKey, model, prompt, payload, onDelta }) {
  if (!endpoint || !apiKey) {
    const chunks = [
      '## DeepSeek 模拟风控结论\n',
      ...demoSignals.map((item) => `- ${item}\n`),
      `\n**综合评分：${payload?.riskScore ?? 86}/100。** 建议：准入，通过后持续监控到期还款。`
    ]
    let content = ''
    for (const chunk of chunks) {
      await new Promise((resolve) => setTimeout(resolve, 160))
      content += chunk
      onDelta?.(chunk)
    }
    return { mode: 'mock', content }
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {})
    },
    body: JSON.stringify({
      model,
      stream: true,
      messages: buildMessages(prompt, payload)
    })
  })

  if (!response.ok) {
    throw new Error(`DeepSeek 接口返回 ${response.status}`)
  }

  if (!response.body) {
    throw new Error('当前浏览器不支持流式响应读取')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  let content = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split(/\r?\n/)
    buffer = lines.pop() || ''

    for (const line of lines) {
      const delta = parseStreamLine(line)
      if (delta) {
        content += delta
        onDelta?.(delta)
      }
    }
  }

  const tail = parseStreamLine(buffer)
  if (tail) {
    content += tail
    onDelta?.(tail)
  }

  return { mode: 'remote', content: content || '接口已响应，但未返回文本内容。' }
}
