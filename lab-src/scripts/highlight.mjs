// Colours the script at build time, so no highlighter is sent to the browser.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHighlighter } from 'shiki';

const root = new URL('../', import.meta.url);
const read = async (p) => JSON.parse(await readFile(new URL(p, root), 'utf8'));
const grammar = await read('grammars/agentscript.tmLanguage.json');

const theme = {
  name: 'lab', type: 'light', colors: { 'editor.foreground': '#2A2D31', 'editor.background': '#FFFFFF' },
  settings: [
    { settings: { foreground: '#2A2D31' } },
    { scope: 'comment', settings: { foreground: '#62666D' } },
    { scope: ['keyword.control', 'keyword.pipe', 'storage'], settings: { foreground: '#2449C2', fontStyle: 'bold' } },
    { scope: 'entity.name.block', settings: { foreground: '#141619', fontStyle: 'bold' } },
    { scope: ['variable.reference', 'entity.name.function'], settings: { foreground: '#3A4FA8' } },
    { scope: 'string.prompt', settings: { foreground: '#0B6B52' } },
    { scope: ['string.quoted', 'string.template', 'constant.language'], settings: { foreground: '#8A5A12' } },
  ],
};

const highlighter = await createHighlighter({ langs: [grammar, 'javascript'], themes: [theme] });
await mkdir(new URL('src/generated/', root), { recursive: true });

for (const [name, lang] of [['registration', 'agentscript'], ['queue', 'javascript']]) {
  const lines = await read(`src/scenarios/${name}.script.json`);
  const { tokens } = highlighter.codeToTokens(lines.map((l) => l.text).join('\n'), { lang, theme: 'lab' });
  const out = lines.map((l, i) => ({
    id: l.id, note: l.note, indent: l.text.search(/\S|$/) * (lang === 'javascript' ? 2 : 1),
    tokens: tokens[i].map((t) => [t.content, t.color, t.fontStyle === 2 ? 1 : 0]),
  }));
  // The indent is rendered with CSS so long lines can wrap under themselves.
  for (const line of out) if (line.tokens[0]) line.tokens[0][0] = line.tokens[0][0].trimStart();
  await writeFile(new URL(`src/generated/${name}.json`, root), JSON.stringify(out));
  console.log(`highlighted ${name}: ${out.length} lines`);
}
