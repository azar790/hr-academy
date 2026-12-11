import { ArrowLeft, ArrowRight, Bookmark, ExternalLink } from 'lucide-react'
import { createElement, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Button } from '../components/ui/button'
import { Badge, Card, EmptyState, Input, PageHeading, Skeleton } from '../components/ui/primitives'
import { loadChapter, loadLegal, useLegislation } from '../content/legislation'
import type { Article, ArticleSummary, Block, Chapter, DocumentIndex, LegalNode, Supplements } from '../content/legislation'
import { loadStudy, loadTeaching } from '../content/study'
import type { TeachingMaterial } from '../content/study'

const root = '/emek-mecellesi'
const articlePath = (number: string) => root + '/madde/' + encodeURIComponent(number)
const normal = (value: string) => value.normalize('NFC').toLocaleLowerCase('az').replace(/\s+/gu, ' ').trim()
const includes = (value: string, query: string) => normal(value).includes(query)

function Notice({ error }: { error: boolean }) {
  return error ? <EmptyState title="Məzmun yüklənmədi">Bağlantını yoxlayıb səhifəni yeniləyin.</EmptyState> : <div role="status"><span className="sr-only">Məzmun yüklənir</span><Skeleton /></div>
}

function matchesArticle(article: ArticleSummary, query: string) {
  const number = query.match(/^(?:maddə\s*)?([0-9]+(?:[-.][0-9]+)*)\.?$/u)
  return number ? article.number === number[1] : includes(article.number + ' ' + article.title, query)
}

function GroupCheck({ ids, label }: { ids: string[]; label: string }) {
  const { activeIds, toggle } = useLegislation()
  const control = useRef<HTMLInputElement>(null)
  const count = ids.filter((id) => activeIds.has(id)).length
  useEffect(() => {
    if (control.current) control.current.indeterminate = count > 0 && count < ids.length
  }, [count, ids.length])
  return <label className="group-check">
    <input ref={control} type="checkbox" checked={count === ids.length && count > 0} onChange={() => toggle(ids)} />
    <span className="sr-only">{label}</span><span aria-hidden="true">{count} / {ids.length} aktiv</span>
  </label>
}

export function Curriculum() {
  const { document, error, all, activeIds, selectAll, clear, reset, toggle } = useLegislation()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const q = normal(query)
  const filtered = Boolean(q) || filter !== 'all'
  return <>
    <Link className="text-link back-link" to="/tenzimlemeler"><ArrowLeft size={18} /> Tənzimləmələrə qayıt</Link>
    <PageHeading title="Tədris proqramı">Öyrənmək istədiyiniz fəsilləri və maddələri seçin. Seçimlər bu cihazda saxlanılır.</PageHeading>
    {!document ? <Notice error={error} /> : <>
      <Card>
        <div className="catalog-controls">
          <label>Maddə və ya fəsil axtar<Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nömrə və ya başlıq" /></label>
          <label>Vəziyyət<select className="control" value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">Hamısı</option><option value="active">Aktiv</option><option value="inactive">Passiv</option>
          </select></label>
        </div>
        <div className="actions"><Button onClick={selectAll}>Hamısını seç</Button><Button onClick={clear}>Seçimləri ləğv et</Button><Button onClick={reset}>İlkin proqramı bərpa et</Button></div>
        <p role="status">{activeIds.size} / {all.length} maddə aktiv</p>
        {filtered && <p className="muted">Qrup seçimi yalnız göstərilən maddələrə tətbiq olunur. Yuxarıdakı düymələr tam bazaya aiddir.</p>}
      </Card>
      <div className="catalog-tree spaced" key={q + '|' + filter}>
        {document.sections.map((section) => {
          const chapters = document.chapters.filter(({sectionId}) => sectionId === section.id)
            .map((chapter) => ({ ...chapter,
              fullCount: chapter.articles.length,
              fullActiveCount: chapter.articles.filter(({id}) => activeIds.has(id)).length,
              articles: chapter.articles.filter((article) =>
              (filter === 'all' || activeIds.has(article.id) === (filter === 'active')) &&
              (!q || matchesArticle(article, q) || includes(chapter.label + ' ' + chapter.title, q) || includes(section.label + ' ' + section.title, q)),
            ) })).filter(({articles}) => articles.length)
          if (!chapters.length) return null
          const ids = chapters.flatMap(({articles}) => articles.map(({id}) => id))
          return <Card key={section.id} className="tree-section">
            <div className="tree-heading"><h2>{section.label} · {section.title}</h2><GroupCheck ids={ids} label={section.label + ' üzrə seçim'} /></div>
            {chapters.map((chapter) => <div className="tree-chapter" key={chapter.id}>
              <details open={filtered || undefined}>
                <summary>{chapter.label} · {chapter.title}{filtered && <small className="block muted">Tam fəsildə {chapter.fullActiveCount} / {chapter.fullCount} aktiv</small>}</summary>
                <ul className="article-checks">
                  {chapter.articles.map((article) => <li key={article.id}>
                    <label><input type="checkbox" checked={activeIds.has(article.id)} onChange={() => toggle([article.id])} />
                      <span><strong>Maddə {article.number}</strong> · {article.title}</span>
                    </label>
                    <Link to={articlePath(article.number)} aria-label={'Maddə ' + article.number + ' mətninə bax'}><ArrowRight size={18} aria-hidden="true" /></Link>
                  </li>)}
                </ul>
              </details>
              <GroupCheck ids={chapter.articles.map(({id}) => id)} label={chapter.label + ' üzrə seçim'} />
            </div>)}
          </Card>
        })}
        <p className="catalog-no-results">Uyğun maddə tapılmadı.</p>
      </div>
    </>}
  </>
}

export function ArticleLibrary() {
  const { document, activeIds, error, reading } = useLegislation()
  const [query, setQuery] = useState('')
  const [chapterId, setChapterId] = useState('')
  const [status, setStatus] = useState('all')
  const [fullText, setFullText] = useState<Record<string, string>>({})
  const [searchError, setSearchError] = useState(false)
  const [searchReady, setSearchReady] = useState(false)
  const q = normal(query)
  const chapters = useMemo(() => document?.chapters.filter(({articles}) => articles.some(({id}) => activeIds.has(id))) ?? [], [document, activeIds])
  const needsFullText = Boolean(q) && !/^(?:maddə\s*)?\d+(?:[-.]\d+)*\.?$/u.test(q)

  useEffect(() => {
    if (!needsFullText || searchReady || !document) return
    let current = true
    void Promise.all([Promise.all(document.chapters.map(loadChapter)), loadStudy()]).then(([data, study]) => {
      if (!current) return
      setFullText(Object.fromEntries(data.flatMap(({articles}) => articles.map((article) => {
        const teaching = study[article.id]
        const explanation = teaching?.sourceChecksum === article.checksum ? teaching.explanation : ''
        return [article.id, normal(article.blocks.map(({text}) => text).join(' ') + ' ' + explanation)]
      }))))
      setSearchReady(true)
    }, () => { if (current) setSearchError(true) })
    return () => { current = false }
  }, [needsFullText, searchReady, document])

  return <>
    <PageHeading title="Əmək Məcəlləsi">Aktiv tədris proqramınızdakı maddələri axtarın və oxuyun.</PageHeading>
    <div className="actions"><Link className="button" to="/tenzimlemeler/tedris-proqrami">Tədris proqramını idarə et</Link><Link className="button" to={root + '/sened'}>Əlavələr və redaksiya qeydləri</Link></div>
    {!document ? <Notice error={error} /> : <Card>
      <div className="filter-grid">
        <label>Maddə axtar<Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nömrə, başlıq və ya mətn" /></label>
        <label>Fəsil<select className="control" value={chapterId} onChange={(event) => setChapterId(event.target.value)}>
          <option value="">Bütün aktiv fəsillər</option>
          {chapters.map((chapter) => <option value={chapter.id} key={chapter.id}>{chapter.label} · {chapter.title}</option>)}
        </select></label>
        <label>Oxu vəziyyəti<select className="control" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="all">Hamısı</option><option value="saved">Seçilmişlər</option><option value="read">Oxunmuş</option><option value="unread">Oxunmamış</option>
        </select></label>
      </div>
      {needsFullText && !searchReady && <Notice error={searchError} />}
      <div className="article-results">
        {chapters.filter(({id}) => !chapterId || id === chapterId).map((chapter) => {
          const results = chapter.articles.filter((article) => {
            const history = reading.entries[article.id]
            return activeIds.has(article.id) &&
              (status === 'all' || (status === 'saved' && history?.saved) || (status === 'read' && history?.read) || (status === 'unread' && !history?.read)) &&
              (!q || matchesArticle(article, q) || includes(chapter.label + ' ' + chapter.title, q) || (needsFullText && fullText[article.id]?.includes(q)))
          })
          if (!results.length) return null
          return <section key={chapter.id}><h2>{chapter.label} · {chapter.title}</h2>
            <div className="row-list">{results.map((article) => <ArticleLink key={article.id} article={article} />)}</div>
          </section>
        })}
        <EmptyState title={activeIds.size ? 'Uyğun maddə tapılmadı' : 'Aktiv maddə yoxdur'}>
          {activeIds.size ? 'Axtarışı və filtrləri dəyişib yenidən yoxlayın.' : 'Tədris proqramında oxumaq istədiyiniz maddələri seçin.'}
        </EmptyState>
      </div>
    </Card>}
  </>
}

function ArticleLink({ article }: { article: ArticleSummary }) {
  const { reading } = useLegislation()
  const entry = reading.entries[article.id]
  return <Link className="learning-row" to={articlePath(article.number)}>
    <span><strong>Maddə {article.number}</strong><small>{article.title}</small>{article.struck && <small>Mənbədə üstündən xətt çəkilib</small>}</span>
    {entry?.saved && <Bookmark size={16} aria-label="Seçilmiş" />}
    <Badge>{entry?.read ? 'Oxunmuş' : 'Oxunmamış'}</Badge><ArrowRight size={17} aria-hidden="true" />
  </Link>
}

const legalTags = new Set(['p', 'div', 'h3', 'b', 'strong', 'i', 'em', 'u', 's', 'del', 'sup', 'sub', 'br', 'hr', 'span', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'ol', 'ul', 'li'])
function LegalFragment({ nodes, anchors }: { nodes: LegalNode[]; anchors: DocumentIndex['anchors'] }) {
  return nodes.map((node, index) => {
    if (typeof node === 'string') return node
    const children = <LegalFragment nodes={node.children} anchors={anchors} />
    const id = node.target ? 'legal-' + node.target : undefined
    if (node.tag === 'a') {
      if (node.href?.startsWith('#')) {
        const name = node.href.slice(1)
        const destination = Object.hasOwn(anchors, name) ? anchors[name] : undefined
        if (destination?.article) {
          const query = new URLSearchParams({ istinad: name })
          return <Link key={index} id={id} to={articlePath(destination.article) + '?' + query}>{children}</Link>
        }
        if (destination?.area) {
          const query = new URLSearchParams({ qeyd: name, bolme: destination.area })
          return <Link key={index} id={id} to={root + '/sened?' + query}>{children}</Link>
        }
        return <a key={index} id={id} href={'https://e-qanun.az/framework/46943' + node.href}>{children}</a>
      }
      return <a key={index} id={id} href={/^https?:\/\//i.test(node.href ?? '') ? node.href : undefined}>{children}</a>
    }
    if (!legalTags.has(node.tag)) return <span key={index}>{children}</span>
    return createElement(node.tag, { key: index, id, colSpan: node.colspan, rowSpan: node.rowspan }, ['br', 'hr'].includes(node.tag) ? undefined : children)
  })
}

function LegalBlocks({ blocks, anchors }: { blocks: Block[]; anchors: DocumentIndex['anchors'] }) {
  return blocks.map((block, index) => <div className="legal-block" id={block.provisionId} key={index}><LegalFragment nodes={block.nodes} anchors={anchors} /></div>)
}

function useChapterArticle(chapter: Chapter | undefined, id: string | undefined) {
  const [loaded, setLoaded] = useState<Article | undefined>()
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!chapter) return
    let current = true
    void loadChapter(chapter).then(({articles}) => {
      if (current) setLoaded(articles.find((article) => article.id === id))
    }, () => { if (current) setError(true) })
    return () => { current = false }
  }, [chapter, id])
  return {article: loaded?.id === id ? loaded : undefined, error}
}

export function ArticleReader({ size, setSize }: { size: string; setSize: (size: string) => void }) {
  const { number = '' } = useParams()
  const { document, error, active, activeIds, reading, updateReading, saveReadingPosition, all } = useLegislation()
  const [params] = useSearchParams()
  const citation = params.get('istinad')
  const [focused, setFocused] = useState(false)
  const summary = all.find((article) => article.number === number)
  const chapter = document?.chapters.find(({articles}) => articles.some(({id}) => summary?.id === id))
  const result = useChapterArticle(chapter, summary?.id)
  const article = result.article
  const entry = article && reading.entries[article.id]
  const [teaching, setTeaching] = useState<TeachingMaterial>()
  const original = useRef<HTMLElement>(null)
  const update = useRef(updateReading)
  const persist = useRef(saveReadingPosition)
  const previousPosition = useRef(entry?.position ?? 0)
  useEffect(() => {
    update.current = updateReading
    persist.current = saveReadingPosition
    previousPosition.current = entry?.position ?? 0
  }, [updateReading, saveReadingPosition, entry?.position])

  const articleId = article?.id
  useEffect(() => {
    if (!article) return
    let current = true
    void loadTeaching(article).then((material) => {
      if (current) setTeaching(material)
    }, () => { if (current) setTeaching(undefined) })
    return () => { current = false }
  }, [article])
  useEffect(() => {
    if (!articleId) return
    const helper = original.current
    if (!helper) return
    const frame = requestAnimationFrame(() => {
      const citationElement = citation && window.document.getElementById('legal-' + citation)
      if (citationElement) citationElement.scrollIntoView()
      else if (previousPosition.current > 0) window.scrollTo(0, helper.getBoundingClientRect().top + window.scrollY + previousPosition.current)
      update.current(articleId, {}, true)
    })
    let timer: number | undefined
    let position = previousPosition.current
    const save = () => update.current(articleId, { position })
    const scroll = () => {
      position = Math.max(0, -helper.getBoundingClientRect().top)
      window.clearTimeout(timer)
      timer = window.setTimeout(save, 150)
    }
    window.addEventListener('scroll', scroll, {passive: true})
    const persistOnExit = () => persist.current(articleId, Math.max(0, -helper.getBoundingClientRect().top))
    window.addEventListener('pagehide', persistOnExit)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('pagehide', persistOnExit)
      if (timer !== undefined) save()
    }
  }, [articleId, citation])
  if (!document) return <Notice error={error} />
  if (!summary) return <><PageHeading title="Maddə tapılmadı">Bu nömrə sənəddə mövcud deyil.</PageHeading><Link className="button" to={root}>Maddələrə qayıt</Link></>
  if (!article || !chapter) return <Notice error={result.error} />

  const position = active.findIndex(({id}) => id === article.id)
  const isActive = position >= 0
  const refs = new Set(article.blocks.flatMap(({text}) => [...text.matchAll(/(?<![\d-])([0-9]+(?:-[0-9]+)*)-(?:ci|cı|cu|cü)\s+maddə/giu)].map((match) => match[1])))
  const related = all.filter((item) => item.id !== article.id && refs.has(item.number))
  const previous = isActive ? active[position - 1] : undefined
  const next = isActive ? active[position + 1] : undefined

  return <>
    <Link className="text-link back-link" to={root}><ArrowLeft size={18} /> Maddələrə qayıt</Link>
    <PageHeading title={'Maddə ' + article.number}>{chapter.label} · {chapter.title}</PageHeading>
    {!isActive && <Badge>Aktiv proqrama daxil deyil</Badge>}
    <div className="reader-toolbar">
      <label>Oxu ölçüsü<select className="control" value={size} onChange={(event) => setSize(event.target.value)}>
        <option value="small">Kiçik</option><option value="normal">Orta</option><option value="large">Böyük</option>
      </select></label>
      <Button aria-pressed={focused} onClick={() => setFocused(!focused)}>{focused ? 'Tam görünüş' : 'Diqqətli oxu'}</Button>
      <Button aria-pressed={Boolean(entry?.saved)} onClick={() => updateReading(article.id, {saved: !entry?.saved})}>
        <Bookmark size={18} aria-hidden="true" /> {entry?.saved ? 'Əlfəcin əlavə edilib' : 'Əlfəcin əlavə et'}
      </Button>
      <Button aria-pressed={Boolean(entry?.read)} onClick={() => updateReading(article.id, {read: !entry?.read})}>{entry?.read ? 'Oxunmuş' : 'Oxunmuş kimi işarələ'}</Button>
    </div>
    <div className="reader legal-reader">
      <section className="card legal-text" ref={original}>
        <h2>Orijinal hüquqi mətn</h2>
        {article.struck && <p className="muted">Bu maddənin mətni rəsmi sənəddə üstündən xətt çəkilmiş şəkildə verilib.</p>}
        <div className="legal-heading"><LegalFragment nodes={article.heading.nodes} anchors={document.anchors} /></div>
        <LegalBlocks blocks={article.blocks} anchors={document.anchors} />
      </section>
      {!focused && <>
        <Card className="teacher-note">
          <h2>Müəllimin izahı</h2>
          {teaching?.articleId === article.id && teaching.sourceChecksum === article.checksum ? <>
            <small className="muted">AI ilə hazırlanmış tədris materialı · Hüquqi əsas: Maddə {article.number}</small>
            <p>{teaching.explanation}</p>
            {teaching.clauses.length > 0 && <>
              <h3>Hissələr üzrə izah</h3>
              <dl>{teaching.clauses.map(({id, number, explanation}) => <div className="legal-block" key={id}>
                <dt><button className="text-link" type="button" onClick={() => window.document.getElementById(id)?.scrollIntoView()}>Hissə {number}</button></dt>
                <dd>{explanation}</dd>
              </div>)}</dl>
            </>}
            <h3>Praktiki HR nümunəsi</h3><p>{teaching.example}</p>
            <h3>Yadda saxlayın</h3><p>{teaching.takeaway}</p>
          </> : <EmptyState title="Tədris materialı hələ hazırlanmayıb">Bu redaksiya üçün uyğun izah mövcud deyil.</EmptyState>}
        </Card>
        <Card>
          <h2>Əlaqəli maddələr və mənbə</h2>
          <p>Son mənbə yoxlaması {document.verifiedAt} · Versiya {document.version}</p>
          <div className="actions">
            <a className="button" href={document.sourceUrl}>Rəsmi mənbə <ExternalLink size={16} /></a>
            <Link className="button" to={root + '/sened'}>Əlavələr və qeydlər</Link>
          </div>
          {related.map((item) => <Link className="learning-row" key={item.id} to={articlePath(item.number)}>
            <span><strong>Maddə {item.number}</strong><small>{item.title}</small></span>
            {!activeIds.has(item.id) && <Badge>Passiv</Badge>}
          </Link>)}
        </Card>
      </>}
      <nav className="actions" aria-label="Aktiv maddələr arasında keçid">
        {previous && <Link className="button" to={articlePath(previous.number)}><ArrowLeft size={18} /> Maddə {previous.number}</Link>}
        {next && <Link className="button" to={articlePath(next.number)}>Maddə {next.number} <ArrowRight size={18} /></Link>}
      </nav>
    </div>
  </>
}

export function SupplementReader() {
  const { document: catalog } = useLegislation()
  const [data, setData] = useState<Supplements>()
  const [error, setError] = useState(false)
  const [params] = useSearchParams()
  const note = params.get('qeyd')
  const area = params.get('bolme') ?? 'notes'
  useEffect(() => {
    let mount = true
    void loadLegal<Supplements>('supplements.json').then((value) => {
      if (mount) setData(value)
    }, () => { if (mount) setError(true) })
    return () => { mount = false }
  }, [])
  useEffect(() => {
    if (data && catalog && note) document.getElementById('legal-' + note)?.scrollIntoView()
  }, [data, catalog, note])
  return <>
    <Link className="text-link back-link" to={root}><ArrowLeft size={18} /> Maddələrə qayıt</Link>
    <PageHeading title="Sənədin əlavələri və qeydləri">Mənbədəki giriş, əlavələr və redaksiya qeydləri.</PageHeading>
    {!data || !catalog ? <Notice error={error} /> : <div className="reader legal-reader">
      <Card><details open={Boolean(note && area === 'preamble') || undefined}><summary>Giriş</summary><LegalBlocks blocks={data.preamble} anchors={catalog.anchors} /></details></Card>
      <Card><details open={Boolean(note && area === 'appendices') || undefined}><summary>Əlavələr</summary><LegalBlocks blocks={data.appendices} anchors={catalog.anchors} /></details></Card>
      <Card><details open={Boolean(note && area === 'notes') || undefined}><summary>Redaksiya qeydləri</summary><LegalBlocks blocks={data.notes} anchors={catalog.anchors} /></details></Card>
    </div>}
  </>
}

export function SavedArticles() {
  const { all, reading } = useLegislation()
  const saved = all.filter(({id}) => reading.entries[id]?.saved)
  return saved.length ? <div className="row-list">{saved.map((article) => <ArticleLink key={article.id} article={article} />)}</div> :
    <EmptyState title="Seçilmiş maddə yoxdur">Oxu ekranında maddəni əlfəcinlə işarələyə bilərsiniz.</EmptyState>
}
