import { useEffect, useState } from 'react'

export function readPreference(key: string, fallback: string) {
  try {
    return localStorage.getItem('hr-academy:' + key) ?? fallback
  } catch {
    return fallback
  }
}

export function savePreference(key: string, value: string) {
  try {
    localStorage.setItem('hr-academy:' + key, value)
  } catch {
    // Preferences remain usable for the open session.
  }
}

export function usePreference(key: string, fallback: string) {
  const [value, setValue] = useState(() => readPreference(key, fallback))
  useEffect(() => savePreference(key, value), [key, value])
  return [value, setValue] as const
}

interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>
}

export function useInstallPrompt() {
  const [install, setInstall] = useState<InstallPrompt | null>(null)
  useEffect(() => {
    const listener = (event: Event) => {
      event.preventDefault()
      setInstall(event as InstallPrompt)
    }
    window.addEventListener('beforeinstallprompt', listener)
    return () => window.removeEventListener('beforeinstallprompt', listener)
  }, [])
  return install ? () => {
    void install.prompt()
    setInstall(null)
  } : null
}
