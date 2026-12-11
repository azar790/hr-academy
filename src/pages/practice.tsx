import { ArrowLeft, ArrowRight, Check, Flag, RotateCcw, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '../components/ui/button'
import { Badge, Card, Modal, PageHeading, Progress, Tabs } from '../components/ui/primitives'
import { CurriculumMaterials } from '../components/curriculum-materials'

const questions = [
  { prompt: 'Sonradan oxumaq istədiyiniz materialı haradan tapa bilərsiniz?', options: ['Seçilmişlər', 'Tənzimləmələr', 'İmtahan'], correct: 0, explanation: 'Seçilmişlər bölməsi saxladığınız materialları bir yerdə göstərir.' },
  { prompt: 'Öyrənmə ardıcıllığını hansı bölmədən izləmək olar?', options: ['Audio dərslər', 'Statistikam', 'Flashcards'], correct: 1, explanation: 'Statistikam bölməsi öyrənmə fəaliyyətini və ardıcıllığını göstərir.' },
  { prompt: 'Mətn ölçüsünü hansı bölmədən dəyişmək olar?', options: ['Tənzimləmələr', 'Quiz və testlər', 'Audio dərslər'], correct: 0, explanation: 'Oxu ölçüsü Tənzimləmələr bölməsində dəyişdirilə bilər.' },
]

const quizModes = ['Maddə üzrə', 'Mövzu üzrə', 'Qarışıq', 'Praktiki situasiyalar']

export function Quiz() {
  const { pathname } = useLocation()
  const [mode, setMode] = useState(quizModes[0])
  if (pathname === '/testler/secilmis-numune') return <PracticeSession />
  return <>
    <PageHeading title="Quiz və testlər">Mövzunu seçin və öyrəndiklərinizi yoxlayın.</PageHeading>
    <Card>
      <Tabs items={quizModes} value={mode} onChange={setMode}>
        <CurriculumMaterials kind="quiz" title={mode + ' testlər əlavə edilməyib'}>Tətbiqlə bağlı nümunə ilə sual, cavab izahı və nəticə ekranlarına baxa bilərsiniz.</CurriculumMaterials>
      </Tabs>
      <Link className="button primary spaced" to="/testler/secilmis-numune">Nümunə testi aç <ArrowRight size={18} /></Link>
    </Card>
  </>
}

export function Exam() {
  const [count, setCount] = useState('3')
  const [minutes, setMinutes] = useState('2')
  const { pathname, search } = useLocation()
  return <>
    <PageHeading title="İmtahan">Suallar arasında keçid edin və cavablarınıza sonda baxın.</PageHeading>
    {pathname === '/imtahan/numune'
      ? <PracticeSession key={search} exam />
      : <Card><h2>Nümunə imtahanın parametrləri</h2>
        <p>Suallar tətbiqin istifadəsi haqqındadır. Nəticə statistikaya əlavə olunmur.</p>
        <CurriculumMaterials kind="quiz" title="Hüquqi imtahan bankı əlavə edilməyib">Hüquqi imtahanlar aktiv maddələrdən qurulacaq.</CurriculumMaterials>
        <div className="reader-toolbar">
          <label>Sual sayı <select className="control" value={count} onChange={(event) => setCount(event.target.value)}>
            <option value="2">2 sual</option><option value="3">3 sual</option>
          </select></label>
          <label>Vaxt limiti <select className="control" value={minutes} onChange={(event) => setMinutes(event.target.value)}>
            <option value="1">1 dəqiqə</option><option value="2">2 dəqiqə</option><option value="5">5 dəqiqə</option>
          </select></label>
        </div>
        <Link className="button primary" to={'/imtahan/numune?sual=' + count + '&vaxt=' + minutes}>Nümunə imtahana başla <ArrowRight size={18} /></Link>
      </Card>}
  </>
}

function PracticeSession({ exam = false }: { exam?: boolean }) {
  const { search } = useLocation()
  const params = new URLSearchParams(search)
  const sample = exam && params.get('sual') === '2' ? questions.slice(0, 2) : questions
  const minuteParam = params.get('vaxt')
  const minutes = minuteParam === '1' || minuteParam === '5' ? Number(minuteParam) : 2
  const [deadline] = useState(() => Date.now() + minutes * 60000)
  const [seconds, setSeconds] = useState(minutes * 60)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [marked, setMarked] = useState<number[]>([])
  const [checked, setChecked] = useState(false)
  const [done, setDone] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const question = sample[index]
  const selected = answers[index]
  const numAnswered = Object.keys(answers).length

  useEffect(() => {
    if (!exam || done) return
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setSeconds(remaining)
      if (remaining === 0) { setDone(true); setConfirm(false) }
    }, 250)
    return () => window.clearInterval(timer)
  }, [deadline, done, exam])

  function next() {
    if (index + 1 === sample.length) setDone(true)
    else { setIndex(index + 1); setChecked(false) }
  }

  if (done) {
    const correct = sample.filter((item, position) => answers[position] === item.correct).length
    const missed = sample.map((item, position) => ({ item, position })).filter(({ item, position }) => answers[position] !== item.correct)
    return <Card className="practice">
      <Badge>Nümunə</Badge>
      <h2>Nəticə</h2>
      <p className="result-score">{correct} / {sample.length} doğru cavab</p>
      <p>Bu nəticə öyrənmə statistikasına əlavə edilmir.</p>
      {missed.length > 0 && <section className="review"><h3>Səhv və boş cavabların izahı</h3>
        {missed.map(({ item, position }) => <details key={item.prompt}>
          <summary>{item.prompt}</summary><Feedback question={item} selected={answers[position]} />
        </details>)}
      </section>}
      <Link className="button spaced" to={exam ? '/imtahan' : '/testler'}><ArrowLeft size={18} /> Seçimə qayıt</Link>
    </Card>
  }

  return <>
    {!exam && <PageHeading title="Nümunə test">Bu suallar tətbiqin bölmələrini tanımağa kömək edir.</PageHeading>}
    <Card className="practice">
      <div className="section-heading"><Badge>Nümunə</Badge>
        {exam && <span role="timer" aria-label="Qalan vaxt">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>}
      </div>
      <div className="question-progress">
        <strong>Sual {index + 1} / {sample.length}</strong>
        {exam && <span>{numAnswered} cavablandırılıb</span>}
      </div>
      <Progress value={exam ? numAnswered : index + Number(checked)} max={sample.length} label="Test irəliləyişi" />
      {exam && <nav className="question-nav" aria-label="Suallar">
        {sample.map((_, position) => <Button key={position} aria-current={position === index ? 'step' : undefined}
          aria-label={'Sual ' + (position + 1) + (answers[position] !== undefined ? ', cavablandırılıb' : '') + (marked.includes(position) ? ', işarələnib' : '')}
          onClick={() => setIndex(position)}>
          {position + 1}{answers[position] !== undefined && <Check size={15} aria-hidden="true" />}{marked.includes(position) && <Flag size={15} aria-hidden="true" />}
        </Button>)}
      </nav>}
      <fieldset className="answers" disabled={checked}>
        <legend>{question.prompt}</legend>
        {question.options.map((option, position) => <label key={option}>
          <input type="radio" name="answer" checked={selected === position} onChange={() => setAnswers({ ...answers, [index]: position })} />
          {option}
          {checked && position === question.correct && <span className="answer-status"><Check size={17} /> Doğru</span>}
          {checked && position === selected && position !== question.correct && <span className="answer-status"><X size={17} /> Səhv</span>}
        </label>)}
      </fieldset>
      {checked && <div role="status"><Feedback question={question} selected={selected} /></div>}
      <div className="actions">
        {exam ? <>
          <Button aria-pressed={marked.includes(index)} onClick={() => setMarked(marked.includes(index) ? marked.filter((item) => item !== index) : [...marked, index])}>
            <Flag size={18} /> {marked.includes(index) ? 'İşarəni götür' : 'Sonra bax'}
          </Button>
          <Button disabled={index === 0} onClick={() => setIndex(index - 1)}>Əvvəlki</Button>
          <Button disabled={index + 1 === sample.length} onClick={() => setIndex(index + 1)}>Növbəti</Button>
          <Button className="primary" onClick={() => setConfirm(true)}>İmtahanı bitir</Button>
        </> : checked
          ? <Button className="primary" onClick={next}>{index + 1 === sample.length ? 'Nəticəyə bax' : 'Növbəti sual'} <ArrowRight size={18} /></Button>
          : <Button className="primary" disabled={selected === undefined} onClick={() => setChecked(true)}>Cavabı yoxla</Button>}
      </div>
    </Card>
    {confirm && <Modal title="İmtahanı bitir" onClose={() => setConfirm(false)}>
      <p>{numAnswered} / {sample.length} sual cavablandırılıb. Bitirdikdən sonra cavabları dəyişə bilməyəcəksiniz.</p>
      <div className="actions"><Button onClick={() => setConfirm(false)}>Davam et</Button><Button className="primary" onClick={() => { setConfirm(false); setDone(true) }}>Bitir və nəticəyə bax</Button></div>
    </Modal>}
  </>
}

function Feedback({ question, selected }: { question: typeof questions[number]; selected?: number }) {
  return <div className="feedback">
    <p><strong>Doğru cavab</strong> {question.options[question.correct]}</p>
    <p><strong>Seçdiyiniz cavab</strong> {selected === undefined ? 'Cavab verilməyib' : question.options[selected]}</p>
    <p>{question.explanation}</p>
    <p className="muted">Hüquqi əsaslandırma və maddəyə keçid hüquqi testlərdə göstəriləcək.</p>
  </div>
}

const cards = [
  ['Sonra oxumaq üçün saxladığınız materialları haradan tapırsınız?', 'Seçilmişlər bölməsindən.'],
  ['Açıq və tünd temalar arasında haradan keçid etmək olar?', 'Tənzimləmələrdə Görünüş sahəsindən.'],
  ['Gündəlik öyrənmə hədəfi harada görünür?', 'Ana səhifədə.'],
]

export function Flashcards() {
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [ratings, setRatings] = useState<string[]>([])
  const [started, setStarted] = useState(false)
  const finished = index === cards.length
  function reset() { setIndex(0); setRatings([]); setFlipped(false); setStarted(true) }
  return <>
    <PageHeading title="Flashcards">Qısa kartlarla öyrəndiklərinizi təkrar edin.</PageHeading>
    <Card className="practice">
      {!started ? <>
        <CurriculumMaterials kind="flashcards" title="Öyrənmə kartları əlavə edilməyib">Nümunə kartlar tətbiqlə tanışlıq üçündür.</CurriculumMaterials>
        <Button className="primary spaced" onClick={reset}>Nümunə kartlara bax</Button>
      </> : <>
        <Badge>Nümunə</Badge>
        <p>{finished ? 'Təkrar bitdi' : 'Kart ' + (index + 1) + ' / ' + cards.length}</p>
        <Progress max={cards.length} value={index} label="Kart irəliləyişi" />
        {finished ? <>
          <p>{ratings.filter(Boolean).length} kart qiymətləndirildi.</p>
          <Button onClick={reset}><RotateCcw size={18} /> Yenidən başla</Button>
        </> : <>
          <button type="button" className={'flash-card' + (flipped ? ' flipped' : '')} onClick={() => setFlipped(!flipped)} aria-pressed={flipped}>
            <span>{flipped ? 'Arxa tərəf' : 'Ön tərəf'}</span>
            <strong>{cards[index][Number(flipped)]}</strong>
            <small>{flipped ? 'Suala qayıt' : 'Cavabı göstər'}</small>
          </button>
          <div className="actions">
            {['Bilirəm', 'Təkrar etməliyəm', 'Çətin oldu'].map((rating) => <Button key={rating} disabled={!flipped} aria-pressed={ratings[index] === rating}
              onClick={() => setRatings(Object.assign([...ratings], { [index]: rating }))}>{rating}</Button>)}
            <Button className="primary" disabled={!ratings[index]} onClick={() => { setIndex(index + 1); setFlipped(false) }}>Növbəti kart <ArrowRight size={18} /></Button>
          </div>
        </>}
      </>}
    </Card>
  </>
}
