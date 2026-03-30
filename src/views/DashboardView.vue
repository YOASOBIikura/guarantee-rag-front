<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import AssistantAvatar from '@/components/AssistantAvatar.vue'
import MarkdownContent from '@/components/MarkdownContent.vue'
import { useAuthStore } from '@/stores/auth'
import {
  askQuestion,
  checkHealth,
  listDocuments,
  type QASource,
  type SearchMode,
} from '@/services/guarantee-api'

type ChatMessage = {
  id: string
  role: 'user' | 'assistant' | 'error'
  content: string
  context: string
  createdAt: string
  isLoading?: boolean
  sources: QASource[]
}

type ChatSession = {
  id: string
  title: string
  updatedAt: string
  messages: ChatMessage[]
}

type SuggestionItem = {
  id: string
  title: string
  description: string
}

const authStore = useAuthStore()
const router = useRouter()

const draft = ref('')
const isSidebarOpen = ref(false)
const isSubmitting = ref(false)
const serviceStatus = ref<'checking' | 'online' | 'offline'>('checking')
const serviceMessage = ref('正在检查本地服务...')
const documentCount = ref<number | null>(null)
const currentMode = ref<SearchMode>('local')
const topK = ref(5)
const webTopK = ref(3)
const conversationRef = ref<HTMLElement | null>(null)
const composerInputRef = ref<HTMLTextAreaElement | null>(null)

const suggestionItems: SuggestionItem[] = [
  {
    id: 's1',
    title: '梳理担保政策',
    description: '对比准入规则、业务条件和核心产品差异。',
  },
  {
    id: 's2',
    title: '检索知识库',
    description: '查看回答来源和检索上下文。',
  },
  {
    id: 's3',
    title: '提炼风险摘要',
    description: '将材料压缩为关键风险结论和后续动作。',
  },
  {
    id: 's4',
    title: '生成汇报提纲',
    description: '将事实信息整理成结构化汇报提纲。',
  },
]

const initialSession = createSession()
const sessions = ref<ChatSession[]>([initialSession])
const activeSessionId = ref(initialSession.id)

const activeSession = computed(() => {
  return sessions.value.find((session) => session.id === activeSessionId.value) ?? sessions.value[0]
})

const visibleMessages = computed(() => activeSession.value?.messages ?? [])
const hasMessages = computed(() => visibleMessages.value.length > 0)
const canSubmit = computed(() => draft.value.trim().length > 0 && !isSubmitting.value)
const showLocalTuning = computed(() => currentMode.value !== 'web')
const showWebTuning = computed(() => currentMode.value !== 'local')
const knowledgeSummary = computed(() => {
  if (documentCount.value === null) {
    return '文档数量加载中'
  }

  return `已接入 ${documentCount.value} 份文档`
})

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function formatTimestamp(date: Date) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function createSession(): ChatSession {
  return {
    id: createId('session'),
    title: '新对话',
    updatedAt: formatTimestamp(new Date()),
    messages: [],
  }
}

function syncComposerHeight() {
  const element = composerInputRef.value

  if (!element) {
    return
  }

  element.style.height = 'auto'
  element.style.height = `${Math.min(element.scrollHeight, 220)}px`
}

async function scrollConversationToBottom() {
  await nextTick()
  conversationRef.value?.scrollTo({
    top: conversationRef.value.scrollHeight,
    behavior: 'smooth',
  })
}

async function loadWorkspaceOverview() {
  const [health, documents] = await Promise.allSettled([checkHealth(), listDocuments()])

  if (health.status === 'fulfilled' && health.value.status === 'ok') {
    serviceStatus.value = 'online'
    serviceMessage.value = '本地 RAG 服务在线'
  } else {
    serviceStatus.value = 'offline'
    serviceMessage.value = '127.0.0.1:8000 服务不可用'
  }

  if (documents.status === 'fulfilled') {
    documentCount.value = documents.value.document_count
  }
}

function selectSession(sessionId: string) {
  activeSessionId.value = sessionId
  isSidebarOpen.value = false
}

function createNewChat() {
  const session = createSession()
  sessions.value.unshift(session)
  activeSessionId.value = session.id
  draft.value = ''
  isSidebarOpen.value = false
  syncComposerHeight()
}

function applySuggestion(item: SuggestionItem) {
  draft.value = item.title
  syncComposerHeight()
}

function toggleSidebar() {
  isSidebarOpen.value = !isSidebarOpen.value
}

function updateActiveSession(updater: (session: ChatSession) => void) {
  const session = sessions.value.find((item) => item.id === activeSessionId.value)

  if (session) {
    updater(session)
  }
}

async function submitQuestion() {
  const question = draft.value.trim()

  if (!question || isSubmitting.value) {
    return
  }

  const now = new Date()
  const userMessage: ChatMessage = {
    id: createId('user'),
    role: 'user',
    content: question,
    context: '',
    createdAt: formatTimestamp(now),
    sources: [],
  }
  const placeholder: ChatMessage = {
    id: createId('assistant'),
    role: 'assistant',
    content: '正在生成回答...',
    context: '',
    createdAt: formatTimestamp(now),
    isLoading: true,
    sources: [],
  }

  updateActiveSession((session) => {
    if (session.title === '新对话') {
      session.title = question.slice(0, 24)
    }

    session.updatedAt = formatTimestamp(now)
    session.messages.push(userMessage, placeholder)
  })

  draft.value = ''
  isSubmitting.value = true
  syncComposerHeight()
  await scrollConversationToBottom()

  try {
    const response = await askQuestion({
      question,
      search_mode: currentMode.value,
      top_k: topK.value,
      web_top_k: webTopK.value,
    })

    updateActiveSession((session) => {
      const target = session.messages.find((message) => message.id === placeholder.id)

      if (!target) {
        return
      }

      target.content = response.answer
      target.context = response.context
      target.sources = response.sources
      target.isLoading = false
      session.updatedAt = formatTimestamp(new Date())
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : '请求失败'

    updateActiveSession((session) => {
      const target = session.messages.find((item) => item.id === placeholder.id)

      if (!target) {
        return
      }

      target.role = 'error'
      target.content = message
      target.context = ''
      target.sources = []
      target.isLoading = false
      session.updatedAt = formatTimestamp(new Date())
    })
  } finally {
    isSubmitting.value = false
    await scrollConversationToBottom()
  }
}

function handleComposerKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    void submitQuestion()
  }
}

async function handleLogout() {
  authStore.logout()
  await router.push('/login')
}

watch(draft, () => {
  syncComposerHeight()
})

onMounted(async () => {
  syncComposerHeight()
  await loadWorkspaceOverview()
})
</script>

<template>
  <main class="ai-page">
    <aside class="sidebar" :class="{ 'sidebar-open': isSidebarOpen }">
      <div class="sidebar-top">
        <button class="ghost-button mobile-only" type="button" @click="toggleSidebar">✕</button>
        <button class="new-chat-button" type="button" @click="createNewChat">新建对话</button>
      </div>

      <section class="workspace-card">
        <p class="eyebrow">工作区</p>
        <strong>担保智能问答控制台</strong>
        <span>当前用户：{{ authStore.displayName }}</span>
        <span>{{ knowledgeSummary }}</span>
      </section>

      <section class="history">
        <p class="eyebrow">会话记录</p>
        <button
          v-for="session in sessions"
          :key="session.id"
          class="history-item"
          :class="{ active: session.id === activeSessionId }"
          type="button"
          @click="selectSession(session.id)"
        >
          <strong>{{ session.title }}</strong>
          <span>{{ session.updatedAt }}</span>
        </button>
      </section>

      <div class="sidebar-footer">
        <div class="status-card" :class="serviceStatus">
          <span class="status-dot"></span>
          <span>{{ serviceMessage }}</span>
        </div>
        <button class="ghost-button logout-button" type="button" @click="handleLogout">退出登录</button>
      </div>
    </aside>

    <div v-if="isSidebarOpen" class="sidebar-mask" @click="toggleSidebar"></div>

    <section class="chat-shell">
      <header class="chat-header">
        <div class="chat-title">
          <button class="ghost-button mobile-only" type="button" @click="toggleSidebar">☰</button>
          <div>
            <p class="eyebrow">Guarantee AI</p>
            <h1>智能问答工作台</h1>
          </div>
        </div>

        <div class="header-pills">
          <span class="pill">{{ knowledgeSummary }}</span>
          <span class="pill muted">{{ serviceMessage }}</span>
        </div>
      </header>

      <div ref="conversationRef" class="chat-content">
        <section v-if="!hasMessages" class="empty-state">
          <div class="hero-card">
            <p class="eyebrow">AI 助手工作区</p>
            <h2>你好，{{ authStore.displayName }}</h2>
          </div>

          <div class="suggestions">
            <button
              v-for="item in suggestionItems"
              :key="item.id"
              class="suggestion-card"
              type="button"
              @click="applySuggestion(item)"
            >
              <strong>{{ item.title }}</strong>
              <span>{{ item.description }}</span>
            </button>
          </div>
        </section>

        <section v-else class="messages">
          <article
            v-for="message in visibleMessages"
            :key="message.id"
            class="message-row"
            :class="message.role"
          >
            <AssistantAvatar v-if="message.role === 'assistant'" :loading="message.isLoading" />
            <!-- <div v-else class="avatar">{{ message.role === 'user' ? '你' : '!' }}</div> -->
            <div class="message-card">
              <div class="message-head">
                <strong>{{ message.role === 'user' ? '用户' : message.role === 'assistant' ? '担保智能助手' : '请求错误' }}</strong>
                <span>{{ message.createdAt }}</span>
              </div>
              <MarkdownContent
                v-if="message.role === 'assistant'"
                class="assistant-markdown"
                :content="message.content"
              />
              <p v-else class="message-copy" :class="{ loading: message.isLoading }">{{ message.content }}</p>

              <details v-if="message.role === 'assistant' && message.sources.length > 0" class="detail-panel">
                <summary>引用来源</summary>
                <a
                  v-for="source in message.sources"
                  :key="source.url"
                  class="source-item"
                  :href="source.url"
                  target="_blank"
                  rel="noreferrer"
                >
                  <strong>{{ source.title }}</strong>
                  <span>{{ source.snippet }}</span>
                </a>
              </details>

              <details v-if="message.role === 'assistant' && message.context" class="detail-panel">
                <summary>检索上下文</summary>
                <pre>{{ message.context }}</pre>
              </details>
            </div>
          </article>
        </section>
      </div>

      <footer class="composer-wrap">
        <div class="composerBefore">
        </div>
        <div class="composer">
          <div class="toolbar">
            <div class="mode-group">
              <button class="mode-button" :class="{ active: currentMode === 'local' }" type="button" @click="currentMode = 'local'">本地</button>
              <button class="mode-button" :class="{ active: currentMode === 'web' }" type="button" @click="currentMode = 'web'">联网</button>
              <button class="mode-button" :class="{ active: currentMode === 'hybrid' }" type="button" @click="currentMode = 'hybrid'">混合</button>
            </div>

            <div class="tuning-group">
              <label v-if="showLocalTuning" class="tuning-chip">
                <span class="tuning-label">本地检索数</span>
                <span class="tuning-select-wrap">
                  <select v-model="topK" class="tuning-select">
                    <option :value="3">3</option>
                    <option :value="5">5</option>
                    <option :value="8">8</option>
                    <option :value="10">10</option>
                  </select>
                </span>
              </label>
              <label v-if="showWebTuning" class="tuning-chip">
                <span class="tuning-label">网络结果数</span>
                <span class="tuning-select-wrap">
                  <select v-model="webTopK" class="tuning-select">
                    <option :value="3">3</option>
                    <option :value="5">5</option>
                    <option :value="8">8</option>
                    <option :value="10">10</option>
                  </select>
                </span>
              </label>
            </div>
          </div>

          <textarea
            ref="composerInputRef"
            v-model="draft"
            class="composer-input"
            rows="1"
            placeholder="请输入问题，Enter 发送，Shift + Enter 换行..."
            @keydown="handleComposerKeydown"
          ></textarea>

          <div class="composer-footer">
            <div class="chips">
              <span class="chip">已接入真实接口</span>
              <span class="chip">{{ currentMode }}</span>
              <span class="chip">{{ serviceStatus === 'online' ? '服务在线' : '服务离线' }}</span>
            </div>
            <button class="send-button" :disabled="!canSubmit" type="button" @click="submitQuestion">
              {{ isSubmitting ? '发送中...' : '发送' }}
            </button>
          </div>
        </div>
      </footer>

    </section>
  </main>
</template>

<style scoped>
.ai-page { height: 100vh; overflow: hidden; display: grid; grid-template-columns: 300px minmax(0, 1fr); background: linear-gradient(180deg, #fbfcff, #f4f7fb); color: #162033; }
.sidebar { min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 16px; padding: 16px; background: rgba(247, 249, 253, 0.96); border-right: 1px solid rgba(21, 40, 72, 0.08); }
.sidebar-top, .chat-title, .toolbar, .composer-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.workspace-card, .hero-card, .composer, .message-card, .suggestion-card { background: rgba(255, 255, 255, 0.94); border: 1px solid rgba(24, 49, 92, 0.08); box-shadow: 0 12px 30px rgba(18, 35, 63, 0.05); }
.workspace-card, .hero-card, .composer, .suggestion-card { border-radius: 24px; }
.workspace-card { padding: 18px; }
.eyebrow { color: #73819a; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; }
.workspace-card strong { display: block; margin-top: 8px; }
.workspace-card span { display: block; margin-top: 6px; color: #607089; font-size: 14px; }
.history { display: flex; min-height: 0; flex: 1; flex-direction: column; gap: 10px; overflow-y: auto; }
.history-item { width: 100%; padding: 14px 16px; border: 0; border-radius: 16px; background: transparent; text-align: left; cursor: pointer; }
.history-item.active, .history-item:hover { background: rgba(91, 122, 187, 0.1); }
.history-item strong { display: block; color: #1b2b45; }
.history-item span { color: #73819a; font-size: 13px; }
.sidebar-footer { display: flex; flex-direction: column; gap: 12px; }
.status-card { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: 16px; font-size: 14px; }
.status-card.checking { background: rgba(235, 239, 248, 0.9); color: #4c5d77; }
.status-card.online { background: rgba(226, 245, 234, 0.95); color: #1d6942; }
.status-card.offline { background: rgba(255, 236, 236, 0.95); color: #8c3745; }
.status-dot { width: 8px; height: 8px; border-radius: 999px; background: currentColor; }
.ghost-button, .new-chat-button, .mode-button, .send-button { border: 0; cursor: pointer; }
.ghost-button { min-width: 40px; height: 40px; border-radius: 14px; background: transparent; color: #516078; }
.new-chat-button { flex: 1; height: 46px; border-radius: 16px; background: linear-gradient(135deg, #dfe7fb, #edf2ff); color: #16345f; font-weight: 600; }
.logout-button { height: 42px; border-radius: 14px; }
.chat-shell { min-width: 0; min-height: 0; height: 100vh; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; }
.chat-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 22px 28px 12px; }
.chat-header h1 { margin-top: 4px; font-size: clamp(1.7rem, 3vw, 2.2rem); }
.header-pills, .mode-group, .tuning-group, .chips { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.pill, .chip, .mode-button, .tuning-chip { border-radius: 999px; font-size: 14px; }
.pill { padding: 10px 14px; background: #eef3ff; color: #2b4f86; }
.pill.muted { background: #f4f5f8; color: #68768f; }
.chat-content { min-height: 0; overflow-y: auto; max-width: 980px; width: 100%; margin: 0 auto; padding: 10px 28px 24px; }
.hero-card { padding: 28px; }
.hero-card h2 { margin-top: 10px; font-size: clamp(2rem, 4vw, 3rem); line-height: 1.08; background: linear-gradient(135deg, #2e58a6, #7c62f1, #1d8b8f); -webkit-background-clip: text; background-clip: text; color: transparent; }
.hero-card p:last-child { margin-top: 14px; color: #5b6c84; line-height: 1.75; }
.suggestions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 18px; }
.suggestion-card { min-height: 120px; padding: 18px; text-align: left; }
.suggestion-card strong { display: block; color: #1a2a46; }
.suggestion-card span { display: block; margin-top: 10px; color: #66758d; line-height: 1.6; }
.messages { display: flex; flex-direction: column; gap: 24px; }
.message-row { display: flex; align-items: flex-start; gap: 14px; }
.message-row.user { flex-direction: row-reverse; }
.avatar { width: 42px; height: 42px; display: grid; place-items: center; flex-shrink: 0; border-radius: 14px; background: linear-gradient(135deg, #5a6ef2, #37a5b8); color: #fff; font-size: 13px; font-weight: 700; }
.message-row.user .avatar { background: linear-gradient(135deg, #0d3b74, #1767bb); }
.message-row.error .avatar { background: linear-gradient(135deg, #d45567, #ee7b67); }
.message-card { width: min(860px, 100%); padding: 8px 0; border-radius: 0; border: 0; background: transparent; box-shadow: none; }
.message-row.assistant .message-card { padding-top: 2px; }
.message-row.user .message-card { padding: 18px 20px; border-radius: 22px; background: linear-gradient(135deg, #0e4585, #175ead); color: #fff; }
.message-row.error .message-card { padding: 18px 20px; border-radius: 22px; background: rgba(255, 240, 241, 0.96); border: 1px solid rgba(212, 85, 103, 0.18); }
.message-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 13px; color: #72829b; }
.message-row.user .message-head { color: rgba(255, 255, 255, 0.8); }
.message-row.error .message-head { color: #a34a5b; }
.message-copy { margin-top: 10px; line-height: 1.75; white-space: pre-wrap; word-break: break-word; }
.assistant-markdown { margin-top: 0.35rem; }
.message-copy.loading::after { content: ' '; display: inline-block; width: 8px; height: 8px; margin-left: 8px; border-radius: 999px; background: #5a6ef2; animation: pulse 1s infinite ease-in-out; }
.detail-panel { margin-top: 18px; border-radius: 16px; background: #f8fafc; overflow: hidden; }
.detail-panel summary { padding: 12px 14px; cursor: pointer; color: #2d4369; font-weight: 600; }
.detail-panel pre { padding: 0 14px 14px; font-family: Consolas, 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-word; }
.source-item { display: block; padding: 0 14px 14px; color: inherit; text-decoration: none; }
.source-item strong { display: block; color: #1d3356; }
.source-item span { display: block; margin-top: 6px; color: #66758d; font-size: 14px; }
.composer-wrap { padding: 0 28px 24px; position: relative;}
.composerBefore{
  position: absolute;
  width: 980px; 
  height: 40px;
  background: linear-gradient(to bottom, transparent 30%, #f6f9fc);
  top: -40px;
  left: 0;
  transform: translateX(65%);
}
.composer { 
  position: relative;
  max-width: 980px; 
  margin: 0 auto; 
  padding: 14px;
  overflow: hidden;
}
.mode-button {
  position: relative;
  overflow: hidden;
  padding: 10px 14px;
  background: #eff3fa;
  color: #5a6a82;
  transform: translateY(0) scale(1);
  box-shadow: 0 0 0 rgba(78, 103, 242, 0);
  transition:
    transform 0.18s ease,
    box-shadow 0.22s ease,
    background-color 0.22s ease,
    color 0.22s ease;
}

.mode-button::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0));
  opacity: 0;
  transition: opacity 0.22s ease;
  pointer-events: none;
}

.mode-button:hover {
  transform: translateY(-1px);
  background: #e8eef9;
  box-shadow: 0 10px 18px rgba(90, 106, 130, 0.12);
  color: #41526b;
}

.mode-button:hover::before {
  opacity: 1;
}

.mode-button:active {
  transform: translateY(1px) scale(0.98);
  box-shadow: 0 4px 10px rgba(90, 106, 130, 0.1);
}

.mode-button:focus-visible {
  outline: none;
  box-shadow:
    0 0 0 4px rgba(78, 103, 242, 0.16),
    0 10px 18px rgba(90, 106, 130, 0.08);
}

.mode-button.active {
  background: linear-gradient(135deg, #4e67f2, #4894ff);
  color: #fff;
  box-shadow: 0 12px 24px rgba(78, 103, 242, 0.24);
}

.mode-button.active:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 26px rgba(78, 103, 242, 0.3);
}

.mode-button.active:active {
  transform: translateY(1px) scale(0.98);
}

.mode-button.active::before {
  opacity: 0.22;
}
.tuning-chip {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 8px 10px 8px 12px;
  border: 1px solid rgba(24, 49, 92, 0.08);
  border-radius: 999px;
  background: rgba(244, 247, 251, 0.96);
  color: #5f6f88;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.72);
}

.tuning-label {
  white-space: nowrap;
  font-size: 13px;
}

.tuning-select-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.tuning-select-wrap::after {
  content: '';
  position: absolute;
  right: 10px;
  top: 50%;
  width: 8px;
  height: 8px;
  border-right: 1.5px solid #5f6f88;
  border-bottom: 1.5px solid #5f6f88;
  transform: translateY(-65%) rotate(45deg);
  pointer-events: none;
}

.tuning-select {
  min-width: 72px;
  padding: 8px 28px 8px 12px;
  border: 1px solid rgba(36, 57, 92, 0.1);
  border-radius: 999px;
  appearance: none;
  background: #fff;
  color: #20324f;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    background-color 0.2s ease;
}

.tuning-select:hover {
  border-color: rgba(62, 95, 168, 0.24);
  background: #fdfefe;
}

.tuning-select:focus {
  outline: none;
  border-color: rgba(78, 103, 242, 0.42);
  box-shadow: 0 0 0 4px rgba(78, 103, 242, 0.12);
}
.composer-input { width: 100%; min-height: 68px; max-height: 220px; padding: 12px 16px; border: 0; resize: none; background: transparent; color: #1a2a46; font-size: 16px; line-height: 1.7; }
.composer-input:focus { outline: none; }
.chip { padding: 8px 12px; background: #f1f4fa; color: #63728a; }
.send-button { min-width: 108px; height: 46px; border-radius: 16px; background: linear-gradient(135deg, #4e67f2, #4894ff); color: #fff; font-weight: 600; }
.send-button:disabled { cursor: not-allowed; opacity: 0.58; }
.mobile-only { display: none; }
.sidebar-mask { display: none; }
.sidebar,
.history,
.chat-content {
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.sidebar::-webkit-scrollbar,
.history::-webkit-scrollbar,
.chat-content::-webkit-scrollbar {
  width: 0;
  height: 0;
}
@keyframes pulse { 0%,100% { opacity: 0.35; transform: scale(0.9); } 50% { opacity: 1; transform: scale(1); } }
@media (max-width: 980px) {
  .ai-page { grid-template-columns: 1fr; }
  .sidebar { position: fixed; inset: 0 auto 0 0; width: min(82vw, 320px); transform: translateX(-100%); transition: transform 0.24s ease; z-index: 3; }
  .sidebar.sidebar-open { transform: translateX(0); }
  .sidebar-mask { position: fixed; inset: 0; display: block; z-index: 2; background: rgba(13, 21, 37, 0.28); }
  .mobile-only { display: inline-grid; place-items: center; }
  .chat-header { padding: 18px 18px 8px; }
  .header-pills { display: none; }
  .chat-content { padding: 10px 18px 20px; }
  .suggestions { grid-template-columns: 1fr; }
  .composer-wrap { padding: 0 18px 18px; }
  .composer-footer { flex-direction: column; align-items: stretch; }
  .send-button { width: 100%; }
}
@media (max-width: 640px) {
  .message-row, .message-row.user { flex-direction: column; }
  .message-card { width: 100%; }
}
</style>
