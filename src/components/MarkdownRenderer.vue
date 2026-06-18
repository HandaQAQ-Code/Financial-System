<script setup>
import { computed } from 'vue'

const props = defineProps({
  content: {
    type: String,
    default: ''
  }
})

function parseInline(text) {
  const parts = []
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let lastIndex = 0
  let match

  while ((match = pattern.exec(text))) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', text: text.slice(lastIndex, match.index) })
    }
    const token = match[0]
    if (token.startsWith('**')) {
      parts.push({ type: 'strong', text: token.slice(2, -2) })
    } else {
      parts.push({ type: 'code', text: token.slice(1, -1) })
    }
    lastIndex = match.index + token.length
  }

  if (lastIndex < text.length) {
    parts.push({ type: 'text', text: text.slice(lastIndex) })
  }
  return parts
}

const blocks = computed(() => {
  const lines = props.content.split(/\r?\n/)
  const result = []
  let list = null
  let paragraph = []
  let codeBlock = null

  function flushParagraph() {
    if (paragraph.length) {
      result.push({ type: 'paragraph', parts: parseInline(paragraph.join(' ')) })
      paragraph = []
    }
  }

  function flushList() {
    if (list?.items.length) result.push(list)
    list = null
  }

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      flushParagraph()
      flushList()
      if (codeBlock) {
        result.push({ type: 'codeBlock', text: codeBlock.join('\n') })
        codeBlock = null
      } else {
        codeBlock = []
      }
      continue
    }

    if (codeBlock) {
      codeBlock.push(line)
      continue
    }

    if (!line.trim()) {
      flushParagraph()
      flushList()
      continue
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/)
    if (heading) {
      flushParagraph()
      flushList()
      result.push({ type: 'heading', level: heading[1].length, parts: parseInline(heading[2]) })
      continue
    }

    const bullet = line.match(/^\s*[-*]\s+(.+)$/)
    if (bullet) {
      flushParagraph()
      if (!list) list = { type: 'list', items: [] }
      list.items.push(parseInline(bullet[1]))
      continue
    }

    flushList()
    paragraph.push(line.trim())
  }

  flushParagraph()
  flushList()
  if (codeBlock) result.push({ type: 'codeBlock', text: codeBlock.join('\n') })
  return result
})
</script>

<template>
  <div class="markdown-renderer">
    <template v-for="(block, index) in blocks" :key="index">
      <component :is="`h${block.level + 3}`" v-if="block.type === 'heading'">
        <template v-for="(part, partIndex) in block.parts" :key="partIndex">
          <strong v-if="part.type === 'strong'">{{ part.text }}</strong>
          <code v-else-if="part.type === 'code'">{{ part.text }}</code>
          <template v-else>{{ part.text }}</template>
        </template>
      </component>

      <p v-else-if="block.type === 'paragraph'">
        <template v-for="(part, partIndex) in block.parts" :key="partIndex">
          <strong v-if="part.type === 'strong'">{{ part.text }}</strong>
          <code v-else-if="part.type === 'code'">{{ part.text }}</code>
          <template v-else>{{ part.text }}</template>
        </template>
      </p>

      <ul v-else-if="block.type === 'list'">
        <li v-for="(item, itemIndex) in block.items" :key="itemIndex">
          <template v-for="(part, partIndex) in item" :key="partIndex">
            <strong v-if="part.type === 'strong'">{{ part.text }}</strong>
            <code v-else-if="part.type === 'code'">{{ part.text }}</code>
            <template v-else>{{ part.text }}</template>
          </template>
        </li>
      </ul>

      <pre v-else-if="block.type === 'codeBlock'"><code>{{ block.text }}</code></pre>
    </template>
  </div>
</template>
