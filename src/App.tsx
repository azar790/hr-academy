import { BookOpen, Bookmark, ChartNoAxesColumn, CircleHelp, ClipboardList, Ellipsis, Headphones, House, Layers, PanelLeftClose, PanelLeftOpen, Settings, SunMoon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { HashRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from './components/ui/button'
import { Modal, PageHeading, Tooltip } from './components/ui/primitives'
import { useInstallPrompt, usePreference } from './preferences'
import { Audio, AudioPreview, Home, Preferences, Saved, Statistics } from './pages/learning'
import { ArticleLibrary, ArticleReader, Curriculum, SupplementReader } from './pages/legislation'
import { LegislationProvider } from './content/legislation'
import { Exam, Flashcards, Quiz } from './pages/practice'

const paths = {
  home: '/', library: '/emek-mecellesi', audio: '/audio', quiz: '/testler',
  exam: '/imtahan', flashcards: '/flashcards', saved: '/secilmisler',
  stats: '/statistikam', settings: '/tenzimlemeler',
}

const navigation = [
  { path: paths.home, label: 'Ana səhifə', short: 'Ana səhifə', icon: House },
  { path: paths.library, label: 'Əmək Məcəlləsi', short: 'Maddələr', icon: BookOpen },
  { path: paths.audio, label: 'Audio dərslər', short: 'Audio', icon: Headphones },
  { path: paths.quiz, label: 'Quiz və testlər', short: 'Testlər', icon: CircleHelp },
  { path: paths.exam, label: 'İmtahan', icon: ClipboardList },
  { path: paths.flashcards, label: 'Flashcards', icon: Layers },
  { path: paths.saved, label: 'Seçilmişlər', icon: Bookmark },
  { path: paths.stats, label: 'Statistikam', icon: ChartNoAxesColumn },
  { path: paths.settings, label: 'Tənzimləmələr', icon: Settings },
]

function NavigationLinks({ items, mobile = false, onClick }: {
  items: typeof navigation; mobile?: boolean; onClick?: () => void
}) {
  return items.map(({ path, label, short, icon: Icon }) =>
    <NavLink key={path} to={path} end={path === '/'} className="nav-link" onClick={onClick} title={label}>
      <Icon size={20} aria-hidden="true" /><span>{mobile ? short ?? label : label}</span>
    </NavLink>,
  )
}

function UpdateNotice() {
  const { needRefresh: [available], updateServiceWorker } = useRegisterSW()
  return available && <div className="update-notice">
    <span role="status">Yeni versiya hazırdır.</span>
    <Button onClick={() => void updateServiceWorker(true)}>Yenilə</Button>
  </div>
}

function Shell() {
  const [collapsed, setCollapsed] = useState(false)
  const [more, setMore] = useState(false)
  const [theme, setTheme] = usePreference('theme', 'system')
  const [motion, setMotion] = usePreference('motion', 'system')
  const [size, setSize] = usePreference('reading-size', 'normal')
  const [goal, setGoal] = usePreference('daily-goal', '15')
  const [speed, setSpeed] = usePreference('audio-speed', '1')
  const [audioPreview, setAudioPreview] = useState(false)
  const [playerOpen, setPlayerOpen] = useState(false)
  const install = useInstallPrompt()
  const { pathname } = useLocation()
  const previousPath = useRef(pathname)

  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      document.documentElement.dataset.theme = theme === 'dark' || (theme === 'system' && media.matches) ? 'dark' : 'light'
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])

  useEffect(() => {
    document.documentElement.dataset.motion = motion
    document.documentElement.dataset.readingSize = size
  }, [motion, size])

  useEffect(() => {
    const entry = navigation.find(({ path }) => path === pathname)
    document.title = entry?.path === '/' || !entry ? 'HR Academy' : entry.label + ' | HR Academy'
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    if (window.scrollY) window.scrollTo(0, 0)
    const frame = requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [pathname])

  const brand = <Link className="brand" to="/" aria-label="HR Academy">
    <span className="brand-mark"><BookOpen size={21} aria-hidden="true" /></span><strong>HR Academy</strong>
  </Link>
  const miniPlayer = audioPreview && <div className="mini-player">
    <div><strong>Audio pleyer</strong><small>Dərs seçilməyib</small></div>
    <Button onClick={() => setPlayerOpen(true)}>Aç</Button>
    <Button aria-label="Mini pleyeri bağla" onClick={() => setAudioPreview(false)}>Bağla</Button>
  </div>

  return <div className={'shell' + (collapsed ? ' collapsed' : '')}>
    <a className="skip-link" href="#main" onClick={(event) => {
      event.preventDefault()
      document.getElementById('main')?.focus()
    }}>Əsas məzmuna keç</a>
    <header className="mobile-header">{brand}</header>
    <aside className="sidebar">
      <div className="side-header">{brand}</div>
      <nav aria-label="Əsas menyu" className="side-nav"><NavigationLinks items={navigation.slice(0, 8)} /></nav>
      <div className="side-footer">
        <nav aria-label="Tənzimləmə menyusu"><NavigationLinks items={navigation.slice(8)} /></nav>
        <label className="nav-link theme-control" title="Tema seçimi">
          <SunMoon size={20} aria-hidden="true" />
          <select aria-label="Tema seçimi" value={theme} onChange={(event) => setTheme(event.target.value)}>
            <option value="system">Sistem teması</option><option value="light">Açıq tema</option><option value="dark">Tünd tema</option>
          </select>
        </label>
        <Tooltip label={collapsed ? 'Menyunu genişləndir' : 'Menyunu yığ'}>
          <Button className="collapse-control" aria-label={collapsed ? 'Menyunu genişləndir' : 'Menyunu yığ'} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
            <span>Menyunu yığ</span>
          </Button>
        </Tooltip>
      </div>
    </aside>
    <main id="main" tabIndex={-1}>
      <UpdateNotice />
      <div className="route-content" key={pathname}>
        <Routes>
          <Route index element={<Home goal={goal} />} />
          <Route path={paths.library} element={<ArticleLibrary />} />
          <Route path={paths.library + '/oxu'} element={<Navigate to={paths.library} replace />} />
          <Route path={paths.library + '/madde/:number'} element={<ArticleReader size={size} setSize={setSize} />} />
          <Route path={paths.library + '/sened'} element={<SupplementReader />} />
          <Route path={paths.audio} element={<Audio speed={speed} openPreview={() => {
            setAudioPreview(true)
            setPlayerOpen(true)
          }} />} />
          <Route path={paths.quiz} element={<Quiz />} />
          <Route path={paths.quiz + '/secilmis-numune'} element={<Quiz />} />
          <Route path={paths.exam} element={<Exam />} />
          <Route path={paths.exam + '/numune'} element={<Exam />} />
          <Route path={paths.flashcards} element={<Flashcards />} />
          <Route path={paths.saved} element={<Saved />} />
          <Route path={paths.stats} element={<Statistics />} />
          <Route path={paths.settings} element={<Preferences {...{ theme, setTheme, size, setSize, goal, setGoal, speed, setSpeed, motion, setMotion, install }} />} />
          <Route path={paths.settings + '/tedris-proqrami'} element={<Curriculum />} />
          <Route path="*" element={<><PageHeading title="Səhifə tapılmadı">Bu ünvan mövcud deyil.</PageHeading><Link className="button" to="/">Ana səhifəyə qayıt</Link></>} />
        </Routes>
      </div>
    </main>
    <div className="mobile-dock">
      {miniPlayer}
      <nav className="bottom-nav" aria-label="Mobil menyu">
        <NavigationLinks items={navigation.slice(0, 4)} mobile />
        <button className="nav-link" type="button" aria-haspopup="dialog" aria-expanded={more} aria-current={navigation.slice(4).some(({ path }) => pathname.startsWith(path)) ? 'true' : undefined} onClick={() => setMore(true)}>
          <Ellipsis size={20} aria-hidden="true" /><span>Daha çox</span>
        </button>
      </nav>
    </div>
    {audioPreview && <div className="desktop-mini">{miniPlayer}</div>}
    {playerOpen && <AudioPreview speed={speed} onClose={() => setPlayerOpen(false)} />}
    {more && <Modal title="Daha çox" onClose={() => setMore(false)}>
      <nav className="more-links" aria-label="Digər bölmələr"><NavigationLinks items={navigation.slice(4)} onClick={() => setMore(false)} /></nav>
    </Modal>}
  </div>
}

export default function App() {
  return <HashRouter><LegislationProvider><Shell /></LegislationProvider></HashRouter>
}
