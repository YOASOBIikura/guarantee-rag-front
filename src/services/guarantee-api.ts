export type SearchMode = 'local' | 'web' | 'hybrid'

export type HealthResponse = {
  status: string
}

export type DocumentItem = {
  id: number
  file_name: string
  file_path: string
  doc_type: string
  version: string
  uploaded_at: string
  status: string
  chunk_count: number
  parsed_snapshot: string
  last_error: string
  created_at: string
  updated_at: string
}

export type DocumentListResponse = {
  document_count: number
  documents: DocumentItem[]
}

export type QASource = {
  title: string
  url: string
  snippet: string
}

export type QARequest = {
  question: string
  top_k: number
  search_mode: SearchMode
  web_top_k: number
}

export type QAResponse = {
  question: string
  search_mode: SearchMode
  answer: string
  context: string
  sources: QASource[]
}

const DEFAULT_API_BASE_URL = '/api'
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
const API_BASE_URL = rawBaseUrl.endsWith('/') ? rawBaseUrl.slice(0, -1) : rawBaseUrl

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
    ...init,
  })

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}`

    try {
      const errorBody = await response.json()

      if (typeof errorBody?.detail === 'string' && errorBody.detail) {
        detail = errorBody.detail
      }
    } catch {
      // Ignore JSON parsing failure and use the fallback message.
    }

    throw new Error(detail)
  }

  return response.json() as Promise<T>
}

export function checkHealth() {
  return request<HealthResponse>('/health')
}

export function listDocuments() {
  return request<DocumentListResponse>('/documents')
}

export function askQuestion(payload: QARequest) {
  return request<QAResponse>('/qa', {
    body: JSON.stringify(payload),
    method: 'POST',
  })
}
