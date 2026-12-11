import { ArrowDownToLine, ArrowRight, BookOpen, Expand, Headphones, Play, Repeat, RotateCcw, RotateCw, SkipBack, SkipForward } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/button'
import { Badge, Card, EmptyState, Modal, PageHeading, Progress, Tabs } from '../components/ui/primitives'
import { useLegislation } from '../content/legislation'
import { SavedArticles } from './legislation'
import { CurriculumMaterials } from '../components/curriculum-materials'

const readingSizes = { small: 'Kiçik', normal: 'Orta', large: 'Böyük' }
const speeds = ['0.75', '1', '1.25', '1.5', '2']

export function Home({ goal }: { goal: string }) {
  const { active, activeIds, reading } = useLegislation()
  const last = reading.last && activeIds.has(reading.last)
    ? active.find(({id}) => id === reading.last) : undefined
  const readCount = active.filter(({id}) => reading.entries[id]?.read).length
  return <>
    <PageHeading title="Ana səhifə">Xoş gəlmisiniz. Bu gün nə öyrənmək istərdiniz?</PageHeading>
    <div className="home-grid">
      <section className="study-cover">
        <div className="cover-copy">
          <p className="cover-label">Öyrənməyə davam et</p>
          <h2>Əmək Məcəlləsi</h2>
          <p>Maddələri oxuyun, mövzuları dinləyin və biliklərinizi testlərlə möhkəmləndirin.</p>
          <Link className="button cover-button" to="/emek-mecellesi">Maddələrə bax <ArrowRight size={18} /></Link>
        </div>
        <div className="cover-art" aria-hidden="true"><div className="book-cover"><BookOpen size={50} strokeWidth={1.25} /><span /></div></div>
      </section>
      <Card className="goal-card">
        <h2>Gündəlik hədəf</h2>
        <div className="goal-number"><strong>0</strong> / {goal} dəq</div>
        <Progress value={0} max={Number(goal)} label="Gündəlik öyrənmə hədəfi" />
        <p>Bu gün öyrənmə fəaliyyəti qeydə alınmayıb.</p>
        <Link className="text-link" to="/tenzimlemeler">Hədəfi dəyiş</Link>
      </Card>
    </div>
    <div className="home-grid lower-grid">
      <section>
        <h2>Son fəaliyyət</h2>
        <div className="row-list">
          <LearningRow icon={<BookOpen size={20} />} title="Son oxunan maddə" detail={last ? 'Maddə ' + last.number + ' · ' + last.title : 'Aktiv oxu tarixçəsi boşdur.'} to={last ? '/emek-mecellesi/madde/' + last.number : '/emek-mecellesi'} />
          <LearningRow icon={<Headphones size={20} />} title="Son dinlənilən dərs" detail="Dinləmə tarixçəsi boşdur." to="/audio" />
          <LearningRow icon={<Repeat size={20} />} title="Günün təkrarı" detail="Təkrar üçün material yoxdur." to="/flashcards" />
        </div>
      </section>
      <section>
        <h2>Öyrənmə irəliləyişi</h2>
        <div className="row-list">
          <LearningRow title="Ümumi irəliləyiş və mövzular" detail={active.length ? readCount + " / " + active.length + " aktiv maddə oxunub" : "Aktiv maddə yoxdur"} to="/statistikam" />
          <LearningRow title="Öyrənmə ardıcıllığı" detail="Ardıcıllıq hələ başlamayıb." to="/statistikam" />
          <LearningRow title="Sürətli testə başla" detail="Nümunə testlə interfeysi sına." to="/testler/secilmis-numune" />
        </div>
      </section>
    </div>
  </>
}

function LearningRow({ icon, title, detail, to }: {
  icon?: React.ReactNode; title: string; detail: string; to: string
}) {
  return <Link className="learning-row" to={to}>
    {icon && <span className="row-icon">{icon}</span>}
    <span><strong>{title}</strong><small>{detail}</small></span><ArrowRight size={17} aria-hidden="true" />
  </Link>
}

const audioViews = ['Müəllim izahı', 'Orijinal mətn']

function Player({ speed, expanded, setExpanded }: { speed: string; expanded: boolean; setExpanded: () => void }) {
  const controls = [
    [SkipBack, 'Əvvəlki dərs'], [RotateCcw, '15 saniyə geri'], [Play, 'Səsləndir'],
    [RotateCw, '15 saniyə irəli'], [SkipForward, 'Növbəti dərs'],
  ] as const
  return <div className="player">
    <div className="section-heading"><div><h3>Dərs seçilməyib</h3><p>Maddə adı və nömrəsi</p></div>
      {!expanded && <Button aria-label="Tam ekran pleyeri aç" onClick={setExpanded}><Expand size={18} /></Button>}
    </div>
    <input type="range" value={0} readOnly disabled aria-label="Dinləmə mövqeyi" />
    <div className="times"><span>—:—</span><span>—:—</span></div>
    <div className="play-controls">{controls.map(([Icon, label]) => <Button key={label} disabled aria-label={label}><Icon size={19} /></Button>)}</div>
    <div className="actions">
      <label>Sürət <select className="control" value={speed} disabled>{speeds.map((item) => <option key={item} value={item}>{item}×</option>)}</select></label>
      <Button disabled><Repeat size={18} /> Ardıcıl</Button>
      <Button disabled><ArrowDownToLine size={18} /> Offline</Button>
    </div>
    <details><summary>Yazılı mətn</summary><p>Audio dərsin yazılı mətni mövcud deyil.</p></details>
  </div>
}

export function AudioPreview({ speed, onClose }: { speed: string; onClose: () => void }) {
  return <Modal className="audio-dialog" title="Audio pleyer" onClose={onClose}><Player speed={speed} expanded setExpanded={onClose} /></Modal>
}

export function Audio({ speed, openPreview }: { speed: string; openPreview: () => void }) {
  const [view, setView] = useState(audioViews[0])
  return <>
    <PageHeading title="Audio dərslər">Maddələri dinləyin və öyrənməyə qaldığınız yerdən davam edin.</PageHeading>
    <div className="home-grid audio-grid">
      <section>
        <h2>Dinləməyə davam et</h2>
        <EmptyState title="Dinləmə tarixçəsi boşdur">Son dinlədiyiniz dərs burada görünəcək.</EmptyState>
        <h2 className="spaced">Mövzu kolleksiyaları</h2>
        <Tabs items={audioViews} value={view} onChange={setView}>
          <CurriculumMaterials kind="audio" title={view + ' dərsləri əlavə edilməyib'}>Dərsin müddəti və dinlənilmə vəziyyəti siyahıda görünəcək.</CurriculumMaterials>
        </Tabs>
      </section>
      <Card><h2>Audio pleyer</h2><Player speed={speed} expanded={false} setExpanded={openPreview} /></Card>
    </div>
  </>
}

export function Saved() {
  const [view, setView] = useState('Maddələr')
  return <>
    <PageHeading title="Seçilmişlər">Sonra qayıtmaq istədiyiniz materiallar.</PageHeading>
    <Tabs items={['Maddələr', 'Test sualları', 'Audio dərslər']} value={view} onChange={setView}>
      {view === "Maddələr" ? <SavedArticles /> : <EmptyState title="Siyahı boşdur">Bu bölmədə saxlanmış material yoxdur.</EmptyState>}
    </Tabs>
  </>
}

export function Statistics() {
  const { active, reading } = useLegislation()
  const activeRead = active.filter(({id}) => reading.entries[id]?.read).length
  const allRead = Object.values(reading.entries).filter(({read}) => read).length
  return <>
    <PageHeading title="Statistikam">Öyrənmə vərdişlərinizi zamanla izləyin.</PageHeading>
    <Card><h2>Öyrənmə icmalı</h2><p>Aktiv proqramda {activeRead} / {active.length} maddə oxunub. Tarixçə üzrə {allRead} maddə oxunmuş kimi işarələnib.</p>
      <dl className="stats-list">
        {['Öyrənilən maddələr', 'Dinlənilən dərslər', 'Dinləmə müddəti', 'Test nəticələri', 'Doğru cavab faizi', 'Öyrənmə ardıcıllığı'].map((label) =>
          <div key={label}><dt>{label}</dt><dd aria-label="Məlumat yoxdur">—</dd></div>,
        )}
      </dl>
    </Card>
    <div className="home-grid spaced">
      <Card><h2>Həftəlik aktivlik</h2><EmptyState title="Aktivlik yoxdur">Həftənin öyrənmə tarixçəsi burada görünəcək.</EmptyState></Card>
      <Card><h2>Mövzular üzrə bilik səviyyəsi</h2><EmptyState title="Mövzu nəticəsi yoxdur">Təkrar edilməli mövzular test nəticələrindən sonra görünəcək.</EmptyState></Card>
    </div>
  </>
}

function Select({ value, onChange, items }: { value: string; onChange: (value: string) => void; items: Record<string, string> }) {
  return <select className="control" value={value} onChange={(event) => onChange(event.target.value)}>
    {Object.entries(items).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
  </select>
}

interface PreferenceProps {
  theme: string; setTheme: (value: string) => void
  size: string; setSize: (value: string) => void
  goal: string; setGoal: (value: string) => void
  speed: string; setSpeed: (value: string) => void
  motion: string; setMotion: (value: string) => void
  install: (() => void) | null
}

export function Preferences(props: PreferenceProps) {
  const [instructions, setInstructions] = useState(false)
  return <>
    <PageHeading title="Tənzimləmələr">Oxu, dinləmə və gündəlik hədəfinizi fərdiləşdirin.</PageHeading>
    <div className="actions"><Link className="button primary" to="/tenzimlemeler/tedris-proqrami">Tədris proqramı <ArrowRight size={18} /></Link></div>
    <Card><h2>Öyrənmə seçimləri</h2>
      <div className="settings-list">
        <label>Görünüş<Select value={props.theme} onChange={props.setTheme} items={{ system: 'Sistemə uyğun', light: 'Açıq', dark: 'Tünd' }} /></label>
        <label>Oxu ölçüsü<Select value={props.size} onChange={props.setSize} items={readingSizes} /></label>
        <label>Gündəlik öyrənmə hədəfi<Select value={props.goal} onChange={props.setGoal} items={{ 5: '5 dəqiqə', 10: '10 dəqiqə', 15: '15 dəqiqə', 20: '20 dəqiqə', 30: '30 dəqiqə' }} /></label>
        <label>Audio sürəti<select className="control" value={props.speed} onChange={(event) => props.setSpeed(event.target.value)}>
          {speeds.map((speed) => <option key={speed} value={speed}>{speed}×</option>)}
        </select></label>
        <label>Animasiyalar<Select value={props.motion} onChange={props.setMotion} items={{ system: 'Sistemə uyğun', reduced: 'Azaldılmış' }} /></label>
      </div>
    </Card>
    <Card className="spaced"><h2>Quraşdırma və məlumatlar</h2>
      <div className="settings-list">
        <div><span>Ana ekrana əlavə et</span><Button onClick={() => {
          if (props.install) props.install()
          else setInstructions(true)
        }}>{props.install ? 'Quraşdır' : 'Təlimata bax'}</Button></div>
        <div><span>Ehtiyat nüsxə</span><Badge>Gələcək mərhələ</Badge></div>
        <div><span>Məlumatları bərpa et</span><Badge>Gələcək mərhələ</Badge></div>
      </div>
    </Card>
    {instructions && <Modal title="Tətbiqi quraşdır" onClose={() => setInstructions(false)}>
      <p>iPhone-da Safari paylaşım menyusundan <strong>Ana ekrana əlavə et</strong> seçin. Android və masaüstündə brauzer menyusunda quraşdırma seçimini axtarın.</p>
    </Modal>}
  </>
}
