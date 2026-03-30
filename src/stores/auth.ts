import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

const AUTH_STORAGE_KEY = 'guarantee-rag-auth'
const USER_STORAGE_KEY = 'guarantee-rag-user'
const DEMO_USERNAME = 'admin'
const DEMO_PASSWORD = 'admin'

function hasWindow() {
  return typeof window !== 'undefined'
}

function readAuthState() {
  return hasWindow() && window.localStorage.getItem(AUTH_STORAGE_KEY) === '1'
}

function readUsername() {
  if (!hasWindow()) {
    return ''
  }

  return window.localStorage.getItem(USER_STORAGE_KEY) ?? ''
}

function persistAuthState(isAuthenticated: boolean, username: string) {
  if (!hasWindow()) {
    return
  }

  if (isAuthenticated) {
    window.localStorage.setItem(AUTH_STORAGE_KEY, '1')
    window.localStorage.setItem(USER_STORAGE_KEY, username)
    return
  }

  window.localStorage.removeItem(AUTH_STORAGE_KEY)
  window.localStorage.removeItem(USER_STORAGE_KEY)
}

export function isAuthenticatedPersisted() {
  return readAuthState()
}

export const useAuthStore = defineStore('auth', () => {
  const isAuthenticated = ref(readAuthState())
  const username = ref(readUsername())
  const displayName = computed(() => username.value || 'guest')

  function login(user: string, password: string) {
    const normalizedUser = user.trim()
    const success = normalizedUser === DEMO_USERNAME && password === DEMO_PASSWORD

    isAuthenticated.value = success
    username.value = success ? normalizedUser : ''
    persistAuthState(success, username.value)

    return success
  }

  function logout() {
    isAuthenticated.value = false
    username.value = ''
    persistAuthState(false, '')
  }

  return {
    displayName,
    isAuthenticated,
    login,
    logout,
    username,
  }
})
