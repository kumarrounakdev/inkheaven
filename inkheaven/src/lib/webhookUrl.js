// this file is for saving and reading the webhook url from localStorage

const STORAGE_KEY = 'inkheaven:webhook-url'

export function getWebhookUrl() {
  try {
    const savedUrl = window.localStorage.getItem(STORAGE_KEY)
    if (savedUrl) {
      return savedUrl
    }
    return ''
  } catch (error) {
    // if localStorage is not available just return empty string
    return ''
  }
}

export function setWebhookUrl(value) {
  const next = String(value).trim()

  try {
    if (next) {
      window.localStorage.setItem(STORAGE_KEY, next)
    } else {
      window.localStorage.removeItem(STORAGE_KEY)
    }
  } catch (error) {
    // ignore storage errors
  }
}

export function isValidWebhookUrl(value) {
  const raw = String(value).trim()
  if (!raw) {
    return false
  }

  try {
    const url = new URL(raw)
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      return true
    }
    return false
  } catch (error) {
    return false
  }
}
