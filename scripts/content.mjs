import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parse as parseHtml } from 'parse5'

const sourceUrl = 'https://e-qanun.az/framework/46943'
const htmlUrl = 'https://e-qanun.az/frameworks/46/f_46943.html'
const directory = resolve('public/legislation')
const normalized = (text) => text.replace(/\s+/gu, ' ').trim()
const hash = (text) => createHash('sha256').update(text).digest('hex')
const json = (value) => JSON.stringify(value) + '\n'
const articlePattern = /^Maddə\s+([0-9]+(?:[-.][0-9]+)*)\.\s*(.*)$/u
const sectionPattern = /^([IVXLCDM]+) bölmə$/u
const chapterPattern = /^[\p{L} ]{2,26} fəsil$/u
const paragraphNumber = /^([0-9]+(?:[-.][0-9]+)*|[a-zəğıöşüç])(?:[.)]|\))\s/iu
const allowed = new Set(['p', 'div', 'h3', 'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'del', 'sup', 'sub', 'a', 'br', 'hr', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'ol', 'ul', 'li'])
const omitted = new Set(['script', 'style', 'noscript', 'iframe', 'object', 'embed'])
const textOf = (node) => typeof node === 'string' ? node : node.children.map(textOf).join('')
const nonDeletedText = (node) => typeof node === 'string' ? node :
  ['s', 'del'].includes(node.tag) ? '' : node.children.map(nonDeletedText).join('')

function sourceNodes(html) {
  const root = parseHtml(html)
  const body = root.childNodes.find((node) => node.tagName === 'html')?.childNodes.find((node) => node.tagName === 'body')
  const blocks = body?.childNodes.filter((node) => node.tagName) ?? []
  const attr = (node, name) => node.attrs?.find((attribute) => attribute.name === name)?.value
  const mainIndex = blocks.findIndex((node) => attr(node, 'class')?.split(/\s+/u).includes('WordSection1'))
  const main = blocks[mainIndex]
  const revisions = blocks[mainIndex + 1]
  if (!main || revisions?.tagName !== 'div') throw new Error('Official document or revision block missing')
  const rawText = (node) => node.nodeName === '#text' ? node.value :
    (node.childNodes ?? []).map(rawText).join('')

  function serialize(node) {
    if (node.nodeName === '#text') return [node.value]
    if (!node.tagName || omitted.has(node.tagName)) return []
    const children = (node.childNodes ?? []).flatMap(serialize)
    const name = attr(node, 'name') || attr(node, 'id')
    const target = name && /^[_\w-]+$/.test(name) ? name : undefined
    if (!allowed.has(node.tagName) && !target) return children
    const item = { tag: node.tagName === 'strike' ? 's' : allowed.has(node.tagName) ? node.tagName : 'span', children }
    if (target) item.target = target
    if (item.tag === 'a') {
      const href = attr(node, 'href')
      if (/^#[_\w-]+$/.test(href ?? '') || /^https?:\/\//i.test(href ?? '')) item.href = href
    }
    for (const key of ['colspan', 'rowspan']) {
      const value = attr(node, key)
      if (['td', 'th'].includes(item.tag) && /^[1-9]\d?$/.test(value ?? '')) item[key] = Number(value)
    }
    return [item]
  }

  const hasStructure = (node) => typeof node !== 'string' &&
    (node.target || ['hr', 'table'].includes(node.tag) || node.children.some(hasStructure))
  const extract = (root) => root.childNodes.filter((node) => node.tagName).map((element) => {
    const nodes = serialize(element)
    const text = normalized(rawText(element))
    if (normalized(nodes.map(textOf).join('')) !== text) throw new Error('Text mismatch during sanitization')
    return { nodes, text }
  }).filter(({text, nodes}) => text || nodes.some(hasStructure))

  const articleInventory = main.childNodes.filter(({tagName}) => tagName === 'p' || tagName === 'h3')
    .map((node) => normalized(rawText(node))).filter((text) => articlePattern.test(text))
  return { blocks: extract(main), notes: extract(revisions), articleInventory }
}

function parse(html, verifiedAt) {
  const { blocks, notes, articleInventory } = sourceNodes(html)
  const sections = [], chapters = [], preamble = [], appendices = []
  let section, chapter, article
  let inAppendices = false
  let heading
  for (const block of blocks) {
    if (inAppendices || /^AZƏRBAYCAN RESPUBLİKASININ ƏMƏK MƏCƏLLƏSİNƏ ƏLAVƏLƏR/u.test(block.text)) {
      inAppendices = true
      appendices.push(block)
    } else if (heading) {
      heading.title = block.text
      heading.titleBlock = block
      heading = undefined
    } else if (sectionPattern.test(block.text)) {
      section = { id: block.text.match(sectionPattern)[1], label: block.text, title: '', marker: block, chapterIds: [] }
      sections.push(section)
      heading = section
    } else if (chapterPattern.test(block.text)) {
      if (!section) throw new Error('Chapter outside section')
      chapter = { id: block.text, sectionId: section.id, label: block.text, title: '', marker: block, articles: [] }
      chapters.push(chapter)
      section.chapterIds.push(chapter.id)
      article = undefined
      heading = chapter
    } else if (articlePattern.test(block.text)) {
      if (!chapter) throw new Error('Article outside chapter')
      const [, number, title] = block.text.match(articlePattern)
      article = { id: 'article-' + number, number, title, chapterId: chapter.id, heading: block, blocks: [], provisions: [] }
      chapter.articles.push(article)
    } else if (article) {
      const label = block.text.match(paragraphNumber)?.[1]
      if (label) block.provision = label
      article.blocks.push(block)
    } else if (!section) {
      preamble.push(block)
    } else {
      throw new Error('Unassigned legal block: ' + block.text.slice(0, 70))
    }
  }

  const all = chapters.flatMap(({articles}) => articles)
  if (json(all.map(({heading}) => heading.text)) !== json(articleInventory)) throw new Error('Ordered source inventory differs: ' + JSON.stringify(all.map(({heading}) => heading.text).filter((heading) => !articleInventory.includes(heading))))
  if (!preamble.length || !appendices.length || !notes.length) throw new Error('Preamble, appendices or notes missing')
  for (const article of all) {
    let lastNumbered
    const numbered = new Map()
    for (const [position, block] of article.blocks.entries()) {
      if (!block.provision) continue
      const id = article.id + '-p' + (position + 1)
      const provision = { id, number: block.provision, position, children: [] }
      let parent
      if (/^\d/u.test(block.provision)) {
        const segments = block.provision.split('.')
        while (segments.length > 1 && !parent) {
          segments.pop()
          parent = numbered.get(segments.join('.'))
        }
        numbered.set(block.provision, provision)
        lastNumbered = provision
      } else parent = lastNumbered
      ;(parent?.children ?? article.provisions).push(provision)
      block.provisionId = id
    }
    article.checksum = hash(json([article.heading.nodes, article.blocks.map(({nodes}) => nodes)]))
    article.struck = !normalized(article.blocks.flatMap(({nodes}) => nodes).map(nonDeletedText).join(''))
  }

  const files = new Map()
  const anchors = {}
  function collect(blocks, destination) {
    function visit(node) {
      if (typeof node === 'string') return
      if (node.target && !Object.hasOwn(anchors, node.target)) anchors[node.target] = destination
      node.children.forEach(visit)
    }
    blocks.forEach(({nodes}) => nodes.forEach(visit))
  }
  for (const article of all) collect([article.heading, ...article.blocks], { article: article.number })
  collect(preamble, { area: 'preamble' })
  collect(appendices, { area: 'appendices' })
  collect(notes, { area: 'notes' })
  const manifest = {
    schemaVersion: 1, sourceUrl, htmlUrl, verifiedAt, checksum: hash(json(blocks.map(({text}) => text).concat(notes.map(({text}) => text)))),
    version: '46943-' + verifiedAt,
    anchors,
    sections: sections.map(({ id, label, title, chapterIds }) => ({ id, label, title, chapterIds })),
    chapters: chapters.map(({marker, titleBlock, articles, ...entry}, index) => {
      const file = 'chapter-' + (index + 1) + '.json'
      files.set(file, json({ header: [marker, titleBlock], articles }))
      return { ...entry, file, articles: articles.map(({id, number, title, checksum, struck}) => ({id, number, title, checksum, struck})) }
    }),
  }
  const rebuilt = [...preamble]
  for (const section of sections) {
    rebuilt.push(section.marker, section.titleBlock)
    for (const chapter of chapters.filter(({sectionId}) => sectionId === section.id)) {
      rebuilt.push(chapter.marker, chapter.titleBlock)
      for (const article of chapter.articles) rebuilt.push(article.heading, ...article.blocks)
    }
  }
  rebuilt.push(...appendices)
  if (json(rebuilt.map(({text}) => text)) !== json(blocks.map(({text}) => text))) throw new Error('Source block text or ordering differs')

  files.set('supplements.json', json({ preamble, appendices, notes }))
  manifest.files = Object.fromEntries([...files].map(([file, data]) => [file, hash(data)]))
  files.set('index.json', json(manifest))
  return files
}

async function retrieveOfficial() {
  const { chromium } = await import('playwright')
  const browser = await chromium.launch(process.env.HR_CHROME_CHANNEL ? {channel: process.env.HR_CHROME_CHANNEL} : {})
  try {
    const page = await browser.newPage()
    const document = page.waitForResponse((response) => response.url() === htmlUrl && response.ok())
    await page.goto(sourceUrl, {waitUntil: 'domcontentloaded'})
    const response = await document
    return await response.text()
  } finally {
    await browser.close()
  }
}

function verifyInventory(catalog) {
  const ids = catalog.chapters.flatMap(({articles}) => articles.map(({id}) => id))
  if (!ids.length || new Set(ids).size !== ids.length) throw new Error('Missing or duplicate article IDs')
  if (new Set(catalog.chapters.map(({id}) => id)).size !== catalog.chapters.length) throw new Error('Duplicate chapter IDs')
  const review = curriculum
  for (const [chapterId, numbers] of Object.entries(review)) {
    const chapter = catalog.chapters.find(({id}) => id === chapterId)
    if (!chapter || (Array.isArray(numbers) && numbers.some((n) => !chapter.articles.some(({number}) => number === n)))) {
      throw new Error('Default curriculum rule does not match the official inventory: ' + chapterId)
    }
  }
}

async function verifyStudy(catalog) {
  const study = JSON.parse(await readFile(resolve(directory, 'study.json'), 'utf8'))
  const articles = new Map(catalog.chapters.flatMap((chapter) =>
    chapter.articles.map((article) => [article.id, { ...article, file: chapter.file }])))
  let current = 0
  for (const [id, entry] of Object.entries(study)) {
    if (entry.articleId !== id || !entry.sourceChecksum || !entry.explanation || !entry.example || !entry.takeaway || !entry.transcripts?.original || !entry.transcripts?.teacher) {
      throw new Error('Incomplete teaching material: ' + id)
    }
    const summary = articles.get(id)
    if (!summary || summary.checksum !== entry.sourceChecksum) continue
    const chapter = JSON.parse(await readFile(resolve(directory, summary.file), 'utf8'))
    const article = chapter.articles.find((item) => item.id === id)
    if (entry.transcripts.original !== [article.heading.text, ...article.blocks.map(({text}) => text)].join('\n\n')) {
      throw new Error('Original transcript mismatch: ' + id)
    }
    const narration = [article.heading, ...article.blocks].map(({nodes}) => normalized(nodes.map(nonDeletedText).join(''))).filter(Boolean).join('\n\n')
    if (normalized(entry.transcripts.originalReadAloud) !== normalized(narration)) throw new Error('Read-aloud transcript mismatch: ' + id)
    current++
  }
  console.log({ teachingMaterials: current, transcripts: current * 2, staleTeachingMaterials: Object.keys(study).length - current })
}

const [command, input, date] = process.argv.slice(2)
const curriculum = JSON.parse(await readFile('src/content/default-curriculum.json', 'utf8'))
if (command === 'import') {
  const html = input ? await readFile(input, 'utf8') : await retrieveOfficial()
  const verifiedAt = date ?? new Date().toLocaleDateString('sv-SE', {timeZone: 'Asia/Baku'})
  const files = parse(html, verifiedAt)
  verifyInventory(JSON.parse(files.get('index.json')))
  const output = resolve(process.env.HR_CONTENT_STAGING ?? '.content-staging')
  await mkdir(output, {recursive: true})
  await Promise.all([...files].map(([file, data]) => writeFile(resolve(output, file), data)))
  console.log('Validated official import staged in ' + output)
} else if (command === 'validate' || command === 'diff') {
  const catalog = JSON.parse(await readFile(resolve(directory, 'index.json'), 'utf8'))
  verifyInventory(catalog)
  for (const [file, checksum] of Object.entries(catalog.files)) {
    const data = await readFile(resolve(directory, file), 'utf8')
    if (hash(data) !== checksum) throw new Error('Checksum mismatch: ' + file)
    if (file === 'supplements.json') continue
    const chapter = catalog.chapters.find((entry) => entry.file === file)
    const { articles } = JSON.parse(data)
    if (!chapter || json(articles.map(({id, number, title, checksum, struck}) => ({id, number, title, checksum, struck}))) !== json(chapter.articles)) throw new Error('Chapter inventory mismatch: ' + file)
    for (const article of articles) {
      if (!article.blocks.length || !article.title || hash(json([article.heading.nodes, article.blocks.map(({nodes}) => nodes)])) !== article.checksum) throw new Error('Incomplete article or incorrect checksum: ' + article.id)
    }
  }
  if (input && command === 'validate') {
    const expected = parse(await readFile(input, 'utf8'), catalog.verifiedAt)
    for (const [file, data] of expected) {
      if (data !== await readFile(resolve(directory, file), 'utf8')) throw new Error('Official input differs: ' + file)
    }
    console.log('Official source matches all packaged blocks and IDs.')
  }
  if (command === 'validate') await verifyStudy(catalog)
  if (command === 'diff') {
    const candidate = JSON.parse(await readFile(resolve(input ?? '.content-staging', 'index.json'), 'utf8'))
    verifyInventory(candidate)
    const index = (document) => new Map(document.chapters.flatMap((chapter) => chapter.articles.map((article) => [article.id, article.checksum])))
    const before = index(catalog), after = index(candidate)
    console.log({ added: [...after.keys()].filter((id) => !before.has(id)), removed: [...before.keys()].filter((id) => !after.has(id)), changed: [...after.keys()].filter((id) => before.has(id) && before.get(id) !== after.get(id)), documentChanged: catalog.checksum !== candidate.checksum })
  }
  console.log({sections: catalog.sections.length, chapters: catalog.chapters.length, articles: catalog.chapters.reduce((count, chapter) => count + chapter.articles.length, 0), verifiedAt: catalog.verifiedAt, checksum: catalog.checksum})
} else {
  throw new Error('Specify import, validate or diff')
}
