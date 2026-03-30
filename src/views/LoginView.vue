<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const router = useRouter()

const form = reactive({
  password: '',
  username: '',
})

const errorMessage = ref('')
const isSubmitting = ref(false)
const isMobile = computed(() => window.matchMedia('(max-width: 900px)').matches)

async function handleSubmit() {
  errorMessage.value = ''
  isSubmitting.value = true

  const isSuccess = authStore.login(form.username, form.password)

  if (!isSuccess) {
    errorMessage.value = '用户名或密码错误，请使用演示账号 admin / admin 登录。'
    isSubmitting.value = false
    return
  }

  await router.push('/dashboard')
}
</script>

<template>
  <main class="login-page">
    <section class="hero-panel">
      <div class="hero-overlay"></div>
      <div class="hero-content">
        <div class="hero-tag">
          <img
            class="hero-logo"
            src="https://www.cqsxdb.com/static/svg/logo-BSVXK6Ed.svg"
            alt="重庆三峡融资担保集团股份有限公司"
          />
        </div>
        <h1>普惠金融担保服务平台</h1>
        <p class="hero-copy">
          围绕担保业务数字化办理场景，构建统一入口、统一认证与统一服务视图。
        </p>

        <div class="hero-metrics">
          <article>
            <strong>7 x 24</strong>
            <span>线上服务响应</span>
          </article>
          <article>
            <strong>3 类</strong>
            <span>担保业务场景</span>
          </article>
          <article>
            <strong>100%</strong>
            <span>演示流程可回放</span>
          </article>
        </div>
      </div>

      <div class="hero-footer">
        <span>服务企业融资、普惠业务与增信保障场景</span>
        <span v-if="!isMobile">CORPORATE GUARANTEE PORTAL</span>
      </div>
    </section>

    <section class="login-panel">
      <div class="login-card">
        <div class="card-header">
          <div class="brand-mark">
            <img
              class="brand-icon"
              src="https://www.cqsxdb.com/favicon.ico"
              alt="重庆三峡融资担保集团股份有限公司图标"
            />
          </div>
          <div>
            <p class="brand-en">Guarantee RAG Front</p>
            <h2>系统登录</h2>
          </div>
        </div>

        <p class="login-intro">
          请输入账号密码进入演示系统。当前为前端假登录，用于页面联调与交互验证。
        </p>

        <form class="login-form" @submit.prevent="handleSubmit">
          <label>
            <span>用户名</span>
            <input
              v-model="form.username"
              autocomplete="username"
              name="username"
              placeholder="请输入用户名"
              type="text"
            />
          </label>

          <label>
            <span>密码</span>
            <input
              v-model="form.password"
              autocomplete="current-password"
              name="password"
              placeholder="请输入密码"
              type="password"
            />
          </label>

          <!-- <p class="login-hint">演示账号：admin / admin</p> -->
          <p v-if="errorMessage" class="login-error">{{ errorMessage }}</p>

          <button class="submit-button" :disabled="isSubmitting" type="submit">
            {{ isSubmitting ? '登录中...' : '立即登录' }}
          </button>
        </form>

        <div class="card-divider"></div>

        <!-- <div class="card-notes">
          <p>统一认证</p>
          <p>移动端适配</p>
          <p>企业官网风格</p>
        </div> -->
      </div>
    </section>
  </main>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(360px, 460px);
  background:
    radial-gradient(circle at top left, rgba(202, 170, 111, 0.28), transparent 30%),
    linear-gradient(135deg, #0a356a 0%, #124f98 50%, #edf3fa 50%, #f7f3eb 100%);
}

.hero-panel {
  position: relative;
  overflow: hidden;
  padding: 72px 64px 44px;
  color: #fff;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.hero-panel::before,
.hero-panel::after {
  content: '';
  position: absolute;
  inset: auto 0 0 0;
  height: 200px;
  background:
    linear-gradient(90deg, rgba(255, 255, 255, 0.16) 8%, transparent 8% 14%, rgba(255, 255, 255, 0.12) 14% 19%, transparent 19% 26%, rgba(255, 255, 255, 0.08) 26% 32%, transparent 32% 38%, rgba(255, 255, 255, 0.12) 38% 45%, transparent 45% 50%, rgba(255, 255, 255, 0.09) 50% 56%, transparent 56% 63%, rgba(255, 255, 255, 0.15) 63% 70%, transparent 70% 76%, rgba(255, 255, 255, 0.1) 76% 84%, transparent 84%);
  opacity: 0.22;
}

.hero-panel::after {
  height: 260px;
  clip-path: polygon(0 100%, 0 34%, 8% 34%, 8% 12%, 17% 12%, 17% 58%, 26% 58%, 26% 28%, 34% 28%, 34% 73%, 43% 73%, 43% 18%, 51% 18%, 51% 66%, 62% 66%, 62% 24%, 71% 24%, 71% 82%, 80% 82%, 80% 42%, 89% 42%, 89% 62%, 100% 62%, 100% 100%);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.24), rgba(255, 255, 255, 0.08));
  opacity: 0.28;
}

.hero-overlay {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(135deg, rgba(5, 26, 54, 0.78), rgba(10, 53, 106, 0.58)),
    radial-gradient(circle at 20% 20%, rgba(207, 180, 123, 0.28), transparent 20%);
}

.hero-content,
.hero-footer {
  position: relative;
  z-index: 1;
}

.hero-tag {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  border: 1px solid rgba(232, 214, 176, 0.5);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  color: #f0dfb6;
  font-size: 13px;
  letter-spacing: 0.18em;
}

.hero-logo {
  width: 110px;
  height: auto;
  display: block;
  flex-shrink: 0;
}

.hero-tag span {
  white-space: nowrap;
}

.hero-content h1 {
  max-width: 620px;
  margin-top: 28px;
  font-family: var(--font-heading);
  font-size: clamp(2.5rem, 5vw, 4.6rem);
  line-height: 1.08;
  letter-spacing: 0.06em;
}

.hero-copy {
  max-width: 560px;
  margin-top: 22px;
  color: rgba(255, 255, 255, 0.82);
  font-size: 1rem;
}

.hero-metrics {
  margin-top: 48px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.hero-metrics article {
  padding: 22px 18px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(16px);
}

.hero-metrics strong {
  display: block;
  color: #f4e4be;
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-family: var(--font-heading);
}

.hero-metrics span {
  margin-top: 8px;
  display: block;
  color: rgba(255, 255, 255, 0.8);
  font-size: 0.92rem;
}

.hero-footer {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 0.86rem;
  letter-spacing: 0.08em;
}

.login-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
}

.login-card {
  width: min(100%, 420px);
  padding: 36px 32px 28px;
  border: 1px solid rgba(11, 55, 107, 0.12);
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.88);
  box-shadow: 0 28px 60px rgba(10, 36, 71, 0.16);
  backdrop-filter: blur(20px);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 16px;
}

.brand-mark {
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
  padding: 10px;
  border-radius: 16px;
  background: #075a93;
  box-shadow: inset 0 0 0 1px rgba(240, 223, 182, 0.3);
}

.brand-icon {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: contain;
}

.brand-en {
  color: #6d7e96;
  font-size: 0.8rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.card-header h2 {
  margin-top: 4px;
  color: #0f2e56;
  font-family: var(--font-heading);
  font-size: 1.9rem;
}

.login-intro {
  margin-top: 24px;
  color: #53657c;
  font-size: 0.96rem;
}

.login-form {
  margin-top: 24px;
}

.login-form label {
  display: block;
}

.login-form label + label {
  margin-top: 18px;
}

.login-form span {
  display: block;
  margin-bottom: 8px;
  color: #18385e;
  font-size: 0.92rem;
}

.login-form input {
  width: 100%;
  height: 52px;
  padding: 0 16px;
  border: 1px solid #d2dceb;
  border-radius: 14px;
  background: rgba(247, 250, 253, 0.94);
  color: #0b2544;
  font-size: 1rem;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

.login-form input:focus {
  outline: none;
  border-color: #1f67b4;
  box-shadow: 0 0 0 4px rgba(31, 103, 180, 0.12);
  transform: translateY(-1px);
}

.login-hint,
.login-error {
  margin-top: 16px;
  font-size: 0.9rem;
}

.login-hint {
  color: #5f728b;
}

.login-error {
  color: #b03f3f;
}

.submit-button {
  width: 100%;
  height: 54px;
  margin-top: 22px;
  border: 0;
  border-radius: 16px;
  background: linear-gradient(135deg, #0a356a, #1763b5);
  color: #fff;
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    opacity 0.2s ease;
  box-shadow: 0 16px 28px rgba(20, 88, 158, 0.28);
}

.submit-button:hover {
  transform: translateY(-2px);
}

.submit-button:disabled {
  cursor: not-allowed;
  opacity: 0.8;
}

.card-divider {
  height: 1px;
  margin: 28px 0 20px;
  background: linear-gradient(90deg, transparent, rgba(10, 53, 106, 0.18), transparent);
}

.card-notes {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.card-notes p {
  padding: 7px 12px;
  border-radius: 999px;
  background: #eef4fb;
  color: #3e5b82;
  font-size: 0.83rem;
}

@media (max-width: 900px) {
  .login-page {
    grid-template-columns: 1fr;
    background:
      radial-gradient(circle at top center, rgba(202, 170, 111, 0.2), transparent 26%),
      linear-gradient(180deg, #0b3568 0%, #104a8d 34%, #edf3fa 34%, #f6f2ea 100%);
  }

  .hero-panel {
    min-height: auto;
    padding: 40px 20px 24px;
  }

  .hero-content h1 {
    max-width: none;
    font-size: clamp(2rem, 10vw, 3rem);
  }

  .hero-copy {
    max-width: none;
  }

  .hero-metrics {
    grid-template-columns: 1fr;
    margin-top: 28px;
  }

  .hero-footer {
    margin-top: 24px;
    flex-direction: column;
  }

  .hero-tag {
    width: 100%;
    justify-content: center;
    flex-wrap: wrap;
    text-align: center;
  }

  .hero-logo {
    width: 96px;
  }

  .login-panel {
    padding: 0 16px 24px;
    margin-top: -6px;
  }

  .login-card {
    width: 100%;
    padding: 28px 20px 24px;
    border-radius: 24px;
  }
}
</style>
