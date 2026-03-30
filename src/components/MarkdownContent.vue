<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  content: string
}>()

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function parseInline(input: string) {
  let text = escapeHtml(input)

  text = text.replace(/`([^`]+)`/g, '<code>$1</code>')
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, label: string, url: string) => {
    return `<a href="${escapeHtml(url)}" target="_blank" rel="noreferrer">${label}</a>`
  })

  return text
}

function parseBlocks(input: string) {
  const lines = input.split('\n')
  const blocks: string[] = []
  let index = 0

  while (index < lines.length) {
    const line = (lines[index] ?? '').trim()

    if (!line) {
      index += 1
      continue
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/)
    if (headingMatch) {
      const hashes = headingMatch[1] ?? '#'
      const headingText = headingMatch[2] ?? ''
      blocks.push(`<h${hashes.length}>${parseInline(headingText)}</h${hashes.length}>`)
      index += 1
      continue
    }

    if (/^[-*+]\s+/.test(line)) {
      const items: string[] = []

      while (index < lines.length) {
        const currentLine = (lines[index] ?? '').trim()

        if (!/^[-*+]\s+/.test(currentLine)) {
          break
        }

        items.push(`<li>${parseInline(currentLine.replace(/^[-*+]\s+/, ''))}</li>`)
        index += 1
      }

      blocks.push(`<ul>${items.join('')}</ul>`)
      continue
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = []

      while (index < lines.length) {
        const currentLine = (lines[index] ?? '').trim()

        if (!/^\d+\.\s+/.test(currentLine)) {
          break
        }

        items.push(`<li>${parseInline(currentLine.replace(/^\d+\.\s+/, ''))}</li>`)
        index += 1
      }

      blocks.push(`<ol>${items.join('')}</ol>`)
      continue
    }

    const paragraphLines: string[] = []

    while (index < lines.length) {
      const currentLine = (lines[index] ?? '').trim()

      if (!currentLine) {
        break
      }

      paragraphLines.push(currentLine)
      index += 1
    }

    blocks.push(`<p>${parseInline(paragraphLines.join(' '))}</p>`)
  }

  return blocks.join('')
}

function renderMarkdown(source: string) {
  const normalized = source.replace(/\r\n/g, '\n').trim()

  if (!normalized) {
    return ''
  }

  const segments = normalized.split(/```/)
  const htmlParts: string[] = []

  segments.forEach((segment, segmentIndex) => {
    if (segmentIndex % 2 === 0) {
      htmlParts.push(parseBlocks(segment))
      return
    }

    const [firstLine = '', ...codeLines] = segment.split('\n')
    const language = firstLine.trim()
    const code = codeLines.join('\n').replace(/\n$/, '')

    htmlParts.push(
      `<div class="code-block"><div class="code-head">${escapeHtml(language || 'code')}</div><pre><code>${escapeHtml(code)}</code></pre></div>`,
    )
  })

  return htmlParts.join('')
}

const renderedHtml = computed(() => renderMarkdown(props.content))
</script>

<template>
  <div class="markdown-content" v-html="renderedHtml"></div>
</template>

<style scoped>
.markdown-content {
  color: #243247;
  font-size: 1rem;
  line-height: 1.85;
}

.markdown-content :deep(h1),
.markdown-content :deep(h2),
.markdown-content :deep(h3),
.markdown-content :deep(h4) {
  margin: 1.25rem 0 0.75rem;
  color: #162033;
  font-weight: 700;
  line-height: 1.35;
}

.markdown-content :deep(h1) {
  font-size: 1.8rem;
}

.markdown-content :deep(h2) {
  font-size: 1.45rem;
}

.markdown-content :deep(h3) {
  font-size: 1.2rem;
}

.markdown-content :deep(p) {
  margin: 0.7rem 0;
}

.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  margin: 0.75rem 0 0.75rem 1.4rem;
  padding: 0;
}

.markdown-content :deep(li) {
  margin: 0.4rem 0;
}

.markdown-content :deep(code) {
  padding: 0.15rem 0.45rem;
  border-radius: 0.55rem;
  background: #eef2f8;
  color: #475569;
  font-family: Consolas, 'Courier New', monospace;
  font-size: 0.92em;
}

.markdown-content :deep(a) {
  color: #2458c6;
  text-decoration: none;
}

.markdown-content :deep(a:hover) {
  text-decoration: underline;
}

.markdown-content :deep(.code-block) {
  margin: 1rem 0;
  overflow: hidden;
  border-radius: 1.1rem;
  background: #eef3fb;
}

.markdown-content :deep(.code-head) {
  padding: 0.85rem 1rem;
  color: #284468;
  font-size: 0.95rem;
  font-weight: 600;
  text-transform: capitalize;
}

.markdown-content :deep(pre) {
  margin: 0;
  padding: 1rem;
  overflow-x: auto;
  border-top: 1px solid rgba(36, 50, 71, 0.08);
  background: #f4f7fc;
}

.markdown-content :deep(pre code) {
  padding: 0;
  border-radius: 0;
  background: transparent;
  color: #334155;
  font-size: 0.94rem;
}
</style>
