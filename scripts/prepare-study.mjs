import { readFile, writeFile } from 'node:fs/promises'

const directory = new URL('../public/legislation/', import.meta.url)
const read = async (name) => JSON.parse(await readFile(new URL(name, directory), 'utf8'))
const drafts = JSON.parse(await readFile(new URL('../src/content/teacher-drafts.json', import.meta.url), 'utf8'))
const guides = JSON.parse(await readFile(new URL('../src/content/clause-guides.json', import.meta.url), 'utf8'))
const defaults = JSON.parse(await readFile(new URL('../src/content/default-curriculum.json', import.meta.url), 'utf8'))
const { chapters } = await read('index.json')
const narrationText = (node) => typeof node === 'string' ? node :
  ['s', 'del'].includes(node.tag) ? '' : node.children.map(narrationText).join('')
const study = {}
for (const chapter of chapters) {
  const rule = defaults[chapter.id]
  if (!rule) continue
  const { articles } = await read(chapter.file)
  for (const article of articles.filter(({number}) => rule === true || rule.includes(number))) {
    const draft = drafts[article.number]
    if (!draft || draft.length !== 3) throw new Error('Missing teaching draft for article ' + article.number)
    const [explanation, example, takeaway] = draft
    const original = [article.heading.text, ...article.blocks.map(({text}) => text)].join('\n\n')
    const clauses = Object.entries(guides[article.number] ?? {}).map(([number, explanation]) => {
      const clause = article.blocks.find(({provision}) => provision === number)
      if (!clause?.provisionId) throw new Error('Teaching guide refers to an unknown clause: ' + article.id + '/' + number)
      return { id: clause.provisionId, number, explanation }
    })
    study[article.id] = {
      articleId: article.id,
      sourceChecksum: article.checksum,
      explanation,
      example,
      takeaway,
      clauses,
      transcripts: {
        original,
        originalReadAloud: [article.heading, ...article.blocks].map(({nodes}) => nodes.map(narrationText).join('').replace(/\s+/gu, ' ').trim()).filter(Boolean).join('\n\n'),
        teacher: 'Bu dərsdə ' + article.number + ' nömrəli maddənin tətbiqinə baxırıq. ' + explanation +
          clauses.map((clause) => ' ' + clause.number + '-ci hissəyə baxaq. ' + clause.explanation).join('') +
          ' Bir iş nümunəsi düşünək. ' + example + ' Yadda saxlayaq. ' + takeaway,
      },
    }
  }
}
if (Object.keys(study).length !== Object.keys(drafts).length) throw new Error('Unused or missing teaching draft')
await writeFile(new URL('../.content-staging/study.json', import.meta.url), JSON.stringify(study) + '\n')
console.log(Object.keys(study).length + ' explanations and ' + Object.keys(study).length * 2 + ' transcripts staged for review')
