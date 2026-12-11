import { BookOpen, GraduationCap, Headphones, Settings } from 'lucide-react'
import { useState } from 'react'
import { HashRouter, Link, NavLink, Route, Routes } from 'react-router-dom'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from './components/ui/button'

const modules = [
  { path: '/', label: 'Ana səhifə', icon: GraduationCap },
  { path: '/emek-mecellesi', label: 'Əmək Məcəlləsi', icon: BookOpen },
  { path: '/audio', label: 'Audio dərslər', icon: Headphones },
  { path: '/testler', label: 'Quiz və testlər', icon: GraduationCap },
  { path: '/tenzimlemeler', label: 'Tənzimləmələr', icon: Settings },
]

type Theme = 'system' | 'light' | 'dark'
const themeKey = 'hr-academy:theme'
const systemTheme = matchMedia('(prefers-color-scheme: dark)')
function readTheme() {
  try {
    return localStorage.getItem(themeKey)
  } catch {
    return null
  }
}

const savedTheme = readTheme()
let theme: Theme = savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'system'

function applyTheme() {
  document.documentElement.dataset.theme = theme === 'system'
    ? (systemTheme.matches ? 'dark' : 'light')
    : theme
}

applyTheme()
systemTheme.addEventListener('change', applyTheme)

function ThemeSettings() {
  const [choice, setChoice] = useState(theme)
  return (
    <>
      <h1 className="text-3xl font-semibold">Tənzimləmələr</h1>
      <label className="mt-6 flex flex-wrap items-center gap-3">
        Görünüş
        <select
          className="min-h-11 rounded-md border border-border bg-surface px-3"
          value={choice}
          onChange={(event) => {
            theme = event.currentTarget.value as Theme
            try {
              localStorage.setItem(themeKey, theme)
            } catch {
              // The current tab can still change theme when storage is unavailable.
            }
            setChoice(theme)
            applyTheme()
          }}
        >
          <option value="system">Sistemə uyğun</option>
          <option value="light">Açıq</option>
          <option value="dark">Tünd</option>
        </select>
      </label>
    </>
  )
}

function UpdateNotice() {
  const { needRefresh: [available], updateServiceWorker } = useRegisterSW()
  if (!available) return null

  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 rounded-md border border-border bg-surface p-3">
      <span role="status">Yeni versiya hazırdır.</span>
      <Button onClick={() => void updateServiceWorker(true)}>Yenilə</Button>
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <a href="#main" onClick={(event) => {
        event.preventDefault()
        document.getElementById('main')?.focus()
      }} className="sr-only focus:not-sr-only">Əsas məzmuna keç</a>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto max-w-5xl px-4 py-4 sm:px-6">
          <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-lg font-semibold">
            <BookOpen className="size-5 text-accent" aria-hidden="true" />
            HR Academy
          </Link>
          <nav aria-label="Əsas menyu" className="mt-2 flex flex-wrap gap-1">
            {modules.map(({ path, label, icon: Icon }) => (
              <NavLink key={path} to={path} end className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm text-muted hover:bg-background aria-[current=page]:bg-background aria-[current=page]:font-semibold aria-[current=page]:text-accent">
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <UpdateNotice />
        <Routes>
          <Route index element={
            <>
              <h1 className="text-3xl font-semibold">Ana səhifə</h1>
              <p className="mt-3 max-w-prose leading-relaxed text-muted">
                Əmək Məcəlləsini öyrənmək üçün tədris platforması. Dərs materialları, audio dərslər və testlər mərhələli şəkildə əlavə olunacaq.
              </p>
            </>
          } />
          {modules.slice(1, -1).map(({ path, label }) => (
            <Route key={path} path={path} element={
              <>
                <h1 className="text-3xl font-semibold">{label}</h1>
                <p className="mt-3 text-muted">Bu bölmənin materialları növbəti mərhələlərdə əlavə olunacaq.</p>
              </>
            } />
          ))}
          <Route path="/tenzimlemeler" element={<ThemeSettings />} />
          <Route path="*" element={
            <>
              <h1 className="text-3xl font-semibold">Səhifə tapılmadı</h1>
              <Link to="/" className="mt-3 inline-flex min-h-11 items-center text-accent underline">Ana səhifəyə qayıt</Link>
            </>
          } />
        </Routes>
      </main>
    </HashRouter>
  )
}
