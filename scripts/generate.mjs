// Draws every SVG in assets/ from live GitHub + LeetCode data. No dependencies, Node 20+.
//   node scripts/generate.mjs            fetch fresh stats, then draw
//   node scripts/generate.mjs --offline  draw from data/stats.json
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const at = p => new URL(`../${p}`, import.meta.url);
const STATS = 'https://raw.githubusercontent.com/manishrao0312/manishrao0312.github.io/main/stats.json';
const GLYPHS = JSON.parse(readFileSync(new URL('./glyphs.json', import.meta.url), 'utf8')); // Unbounded ExtraBold (OFL) as outlines
mkdirSync(at('assets'), { recursive: true });

let stats = JSON.parse(readFileSync(at('data/stats.json'), 'utf8'));
if (!process.argv.includes('--offline')) {
  try {
    const r = await fetch(STATS, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const s = await r.json();
    if (!(s.days?.length >= 364 && s.lc?.lcTotal > 0 && Number.isFinite(s.ghTotal))) throw new Error('incomplete stats');
    stats = s;
    writeFileSync(at('data/stats.json'), JSON.stringify(s) + '\n');
  } catch (e) { console.warn('Using the saved stats:', e.message); }
}

/* ---------- toolkit ---------- */
const C = { bg: '#0c0610', bg2: '#150a19', ink: '#fff3ec', soft: '#dcc4c8', mute: '#a08594', coral: '#ff5a3c', peach: '#ffb08f', teal: '#2ee6c5', amber: '#ffc53d', pink: '#ff3d8b', cyan: '#6ee7f9', line: '#3a2234' };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r1 = n => Math.round(n * 10) / 10;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
let seed = 1; // seeded, so the art only changes when the data does
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Headings are drawn as outlines, so they look the same everywhere.
const headWidth = (s, size) => [...s].reduce((w, c) => w + GLYPHS[c][0], 0) * size / 1000;
function letters(s, x, y, size) { // one entry per visible character
  const out = [];
  for (const c of s) {
    const [w, d] = GLYPHS[c];
    if (d) out.push(`<path transform="translate(${r1(x)} ${r1(y)}) scale(${r1(size) / 1000})" d="${d}"/>`);
    x += w * size / 1000;
  }
  return out;
}
const head = (s, x, y, size, fill = C.ink, anchor = 'start') => {
  const w = headWidth(s, size);
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return `<g fill="${fill}">${letters(s, x0, y, size).join('')}</g>`;
};
// Mono text is pinned with textLength, so it lines up whichever system font the viewer has.
const monoWidth = (s, size) => [...s].length * size * 0.6;
const mono = (s, x, y, size = 16, fill = C.soft, o = {}) => {
  const w = monoWidth(s, size);
  const x0 = o.a === 'middle' ? x - w / 2 : o.a === 'end' ? x - w : x;
  return `<text x="${r1(x0)}" y="${y}" font-size="${size}" fill="${fill}" textLength="${r1(w)}" xml:space="preserve"${o.b ? ' font-weight="700"' : ''}${o.c ? ` class="${o.c}"` : ''}>${esc(s)}</text>`;
};
function svg(name, w, h, title, body, { css = '', defs = '', frame = true } = {}) {
  const out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>
<style>text{font-family:ui-monospace,SFMono-Regular,"JetBrains Mono",Consolas,"Liberation Mono",Menlo,monospace}
@keyframes blink{50%{opacity:0}}.cur{animation:blink 1.1s steps(1) infinite}
@keyframes pulse{50%{opacity:.35}}.pulse{animation:pulse 2s ease-in-out infinite}
@keyframes flow{to{stroke-dashoffset:-100}}.flow{fill:none;stroke-linecap:round;animation:flow 4s linear infinite}
${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<defs><clipPath id="r"><rect width="${w}" height="${h}" rx="16"/></clipPath>${defs}</defs>
${frame ? `<g clip-path="url(#r)"><rect width="${w}" height="${h}" fill="${C.bg}"/>${body}</g><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="15.5" fill="none" stroke="${C.line}"/>` : body}
</svg>
`;
  writeFileSync(at(`assets/${name}.svg`), out);
  console.log(`${name}.svg  ${(out.length / 1024).toFixed(1)} KB`);
}

/* ---------- 1. hero: the city your commits switch on ---------- */
{
  const W = 880, H = 500, GROUND = 398, P = W / 52;
  const days = stats.days.slice(-364).map(d => d[1]);
  const weeks = range(52, i => days.slice(i * 7, i * 7 + 7));
  const tot = weeks.map(w => w.reduce((a, b) => a + b, 0));
  const max = Math.max(...tot, 1);

  let city = '', dark = '';
  weeks.forEach((wk, i) => {
    const h = Math.round(52 + 96 * Math.sqrt(tot[i] / max)), x = r1(i * P), top = GROUND - h, f = (h - 8) / 7;
    city += `<rect x="${x}" y="${top}" width="${r1(P - 1.4)}" height="${h + 4}" fill="${i % 2 ? '#1a0c1d' : '#201024'}"/>`;
    if (tot[i] > max * .55) city += `<path d="M${r1(x + P / 2)} ${top}v-16" stroke="#201024" stroke-width="1.6"/><circle cx="${r1(x + P / 2)}" cy="${top - 17}" r="1.8" fill="${C.pink}" class="pulse"/>`;
    let on = '';
    wk.forEach((n, d) => {
      const rect = `<rect x="${r1(x + 2.6)}" y="${r1(GROUND - 2 - f * (d + 1))}" width="${r1(P - 6.6)}" height="${r1(f - 2.6)}" rx=".8"`;
      if (!n) { dark += `${rect}/>`; return; }
      const fill = n > 9 ? '#fff6d8' : n > 4 ? C.amber : n > 1 ? '#ff9a4d' : '#d9603a';
      on += `${rect} fill="${fill}"${rnd() < .16 ? ` class="fl" style="animation-delay:${r1(rnd() * 9)}s"` : ''}/>`;
    });
    if (on) city += `<g class="wake" style="animation-delay:${r1(1.2 + i * .045)}s">${on}</g>`;
  });

  const stars = range(110, i => { const x = rnd() * W, y = rnd() * 210; return x < 625 && y > 25 ? '' : `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(.5 + rnd())}"${i % 3 ? ' opacity=".5"' : ` class="pulse" style="animation-delay:${r1(rnd() * 4)}s"`}/>`; }).join('');
  let far = `M0 ${GROUND}`;
  for (let x = 0; x < W;) { far += `V${r1(GROUND - 70 - rnd() * 70)}`; x += 18 + rnd() * 34; far += `H${r1(x)}`; }
  far += `V${GROUND}Z`;

  // Vidhana Soudha, seen across the rooftops
  const dome = (x, y, r) => `<path d="M${x - r} ${y}a${r} ${r1(r * 1.05)} 0 0 1 ${2 * r} 0z"/><path d="M${x - 1} ${r1(y - r * 1.6)}h2v${r}h-2z"/>`;
  const soudha = `<g fill="#4a1a35">${dome(206, 250, 23)}<path d="M180 250h52v12h-52zM150 262h112v8H150zM112 270h188v90H112z"/>${dome(130, 270, 11)}${dome(282, 270, 11)}</g><g fill="#8a3850">${range(14, i => `<path d="M${119 + i * 13} 277h4v50h-4z"/>`).join('')}</g>`;
  const coach = x => `<g transform="translate(${x})"><rect width="92" height="17" rx="4" fill="#efe6f2"/><rect y="11" width="92" height="3.5" fill="#8b3fd6"/>${range(6, i => `<rect x="${r1(6 + i * 14.4)}" y="3" width="9" height="6" rx="1" fill="${C.amber}"/>`).join('')}</g>`;

  const name = letters('MANISH M', 38, 138, 560 / headWidth('MANISH M', 1));
  const ps = 'manish@blr:~$', cmd = './wake-city.sh --from=git-log', cmdX = 40 + monoWidth(ps + ' ', 16), cmdW = r1(monoWidth(cmd, 16));

  svg('hero', W, H, `Manish M, full-stack software developer in Bengaluru. An animated skyline drawn from ${stats.ghTotal} GitHub contributions in the last year.`, `
<rect width="${W}" height="${GROUND + 4}" fill="url(#sky)"/><g fill="#fff">${stars}</g>
<path class="shoot" d="M700 34l-74 30" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
<circle cx="720" cy="248" r="150" fill="url(#halo)" class="glow"/><g mask="url(#bars)"><circle cx="720" cy="248" r="84" fill="url(#sunG)"/></g>
<path d="${far}" fill="#2c1029" opacity=".85"/>${soudha}
<rect class="glow" y="${GROUND - 190}" width="${W}" height="194" fill="url(#haze)"/>
${city}<g fill="#3a1d38">${dark}</g>
<rect y="${GROUND}" width="${W}" height="${H - GROUND}" fill="#0a050d"/>
<g class="metro"><g transform="translate(0 399)">${coach(0)}${coach(95)}${coach(190)}<path d="M282 6l150-5v17l-150-5z" fill="url(#beam)"/></g></g>
<rect y="416" width="${W}" height="6" fill="#3d2340"/>${range(10, i => `<path d="M${34 + i * 90} 422h14l-3 8v22h-8v-22z" fill="#25142a"/>`).join('')}
<path d="M0 452h${W}" stroke="#3d2340"/>
<path class="cars" d="M0 459H${W}" stroke="${C.amber}" stroke-width="2.4" stroke-dasharray="26 94"/><path class="rev" d="M0 466H${W}" stroke="${C.pink}" stroke-width="2.4" stroke-dasharray="18 122"/>
${mono(ps, 40, 44, 16, C.teal, { b: 1 })}<g clip-path="url(#type)">${mono(cmd, cmdX, 44, 16, C.ink)}</g><rect class="cur" x="${r1(cmdX + cmdW + 5)}" y="31" width="9" height="17" fill="${C.ink}"/>
<g fill="url(#nameG)">${name.map((l, i) => `<g class="rise" style="animation-delay:${r1(.4 + i * .08)}s">${l}</g>`).join('')}</g>
<g clip-path="url(#nameClip)"><path class="glint" d="M-120 50h50l-40 100h-50z" fill="#fff" opacity=".75"/></g>
${mono('Full-stack engineer. I ship AI products end to end.', 40, 178, 17, C.ink, { c: 'late', b: 1 })}${mono('Software Developer @ Tejas Networks, Bengaluru', 40, 204, 16, C.peach, { c: 'late' })}
${mono(`${stats.ghTotal} contributions / yr`, 20, 489, 14, C.amber, { b: 1 })}${mono('building = week   floor = day   light = I pushed code', W - 20, 489, 14, C.mute, { a: 'end' })}`, {
    css: `@keyframes wake{0%{opacity:0}40%{opacity:1}55%{opacity:.25}}.wake{animation:wake .7s both}
@keyframes fl{0%,93%,97%{opacity:1}95%,99%{opacity:.15}}.fl{animation:fl 9s infinite}
@keyframes rise{from{transform:translateY(60px);opacity:0}}.rise{animation:rise .8s cubic-bezier(.2,.9,.2,1) both}
@keyframes late{from{opacity:0}}.late{animation:late 1s 1.1s both}
@keyframes type{from{width:0}}.type{animation:type 1.1s steps(${cmd.length}) both}
@keyframes metro{0%,4%{transform:translateX(-440px)}40%,54%{transform:translateX(298px)}94%,to{transform:translateX(900px)}}.metro{transform:translateX(298px);animation:metro 14s cubic-bezier(.45,0,.55,1) infinite}
@keyframes cars{to{stroke-dashoffset:-240}}.cars{animation:cars 3s linear infinite}@keyframes rev{to{stroke-dashoffset:280}}.rev{animation:rev 3.6s linear infinite}
@keyframes glint{0%,60%{transform:translateX(0)}85%,to{transform:translateX(860px)}}.glint{animation:glint 7s 2s infinite}
@keyframes shoot{0%,88%{opacity:0;transform:translate(90px,-36px)}91%{opacity:1}97%,to{opacity:0;transform:translate(-190px,77px)}}.shoot{opacity:0;animation:shoot 11s infinite}
@keyframes glow{50%{opacity:.6}}.glow{animation:glow 6s ease-in-out infinite}`,
    defs: `<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#0c0610"/><stop offset=".42" stop-color="#2b0f2a"/><stop offset=".72" stop-color="#8c2a4b"/><stop offset="1" stop-color="#ff7a4a"/></linearGradient>
<linearGradient id="sunG" x2="0" y2="1"><stop stop-color="#ffe08a"/><stop offset=".6" stop-color="#ff6a45"/><stop offset="1" stop-color="${C.pink}"/></linearGradient><radialGradient id="halo"><stop offset=".4" stop-color="#ff8a5a" stop-opacity=".5"/><stop offset="1" stop-color="#ff8a5a" stop-opacity="0"/></radialGradient>
<linearGradient id="haze" x2="0" y2="1"><stop stop-color="#ff7a4a" stop-opacity="0"/><stop offset="1" stop-color="#ff7a4a" stop-opacity=".45"/></linearGradient><linearGradient id="beam"><stop stop-color="#ffe9b0" stop-opacity=".7"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></linearGradient>
<linearGradient id="nameG" x2="0" y2="1"><stop stop-color="#fff3ec"/><stop offset=".5" stop-color="#ffd0b0"/><stop offset="1" stop-color="#ff8a5a"/></linearGradient>
<mask id="bars"><rect x="620" y="150" width="200" height="200" fill="#fff"/>${range(5, i => `<rect x="620" y="${240 + i * 18}" width="200" height="${r1(3 + i * 1.6)}" fill="#000"/>`).join('')}</mask>
<clipPath id="nameClip">${name.join('')}</clipPath><clipPath id="type"><rect class="type" x="${r1(cmdX)}" y="26" width="${cmdW}" height="26"/></clipPath>`,
  });
}

/* ---------- 2. about: neofetch, with a rubber duck ---------- */
{
  const W = 880, H = 372, X = 330;
  const rows = [['role', 'Software Developer, full-stack'], ['work', 'Tejas Networks, Bengaluru (NDA)'], ['before', 'Data Analysis & AI Intern, Incanto Dynamics'], ['school', 'B.E. CSE, SMVITM Udupi, CGPA 7.99'], ['ships', 'React, FastAPI, Node.js, Gemini'], ['grinds', `LeetCode, ${stats.lc.lcTotal} solved and counting`], ['runs on', 'filter coffee']];
  const duck = ['....yyyy....', '...yyyyyy...', '...yykyyy...', 'ooyyyyyyy...', '.oyyyyyyy..y', '...yyyyy..yy', '..yyyyyyyyyy', '.yyyyddddyyy', '.yyyddddyyyy', '.yyyyyyyyyy.', '..yyyyyyyy..'];
  const col = { y: C.amber, o: C.coral, d: '#e09a1e', k: C.amber }, px = 11;
  let art = '';
  duck.forEach((r, j) => [...r].forEach((c, i) => {
    if (col[c]) art += `<path d="M${i * px} ${j * px}h${px}v${px}h-${px}z" fill="${col[c]}" stroke="${col[c]}"/>`;
    if (c === 'k') art += `<path class="eye" d="M${i * px} ${j * px}h${px}v${px}h-${px}z" fill="${C.bg}"/>`;
  }));
  const lines = [['git blame bug.ts', 'me, at 2 AM. again.'], ['ask duck "why is prod down?"', 'quack. (read the stack trace)'], ['ping manish', 'reply in < 1 filter coffee']];
  const slot = 5, dur = lines.length * slot, pc = s => r1(s / dur * 100);
  const say = lines.map(([q, a], i) => {
    const w = r1(monoWidth(q, 16)), ax = 47 + w + 14, d = `animation-delay:${i ? i * slot - dur : 0}s`;
    return `<g class="say" style="${d}${i ? ';opacity:0' : ''}">${mono('$', 28, 349, 16, C.teal, { b: 1 })}<clipPath id="q${i}"><rect class="ty${i}" style="${d}" x="47" y="330" width="${w}" height="28"/></clipPath><g clip-path="url(#q${i})">${mono(q, 47, 349, 16, C.ink)}</g><g class="ans" style="${d}">${mono('-> ' + a, ax, 349, 16, C.amber)}<rect class="cur" x="${r1(ax + monoWidth('-> ' + a, 16) + 6)}" y="336" width="9" height="17" fill="${C.ink}"/></g></g>`;
  }).join('');
  svg('about', W, H, 'Terminal window introducing Manish: full-stack software developer at Tejas Networks, Bengaluru, with a rubber duck for debugging.', `
<rect width="${W}" height="36" fill="${C.bg2}"/><path d="M0 36h${W}" stroke="${C.line}"/>${[C.coral, C.amber, C.teal].map((c, i) => `<circle cx="${22 + i * 20}" cy="18" r="6" fill="${c}"/>`).join('')}${mono('manish@blr: ~/about', W / 2, 23, 14, C.mute, { a: 'middle' })}
<circle cx="160" cy="180" r="130" fill="url(#dg)"/>
<g class="bob"><g transform="translate(94 112)">${art}</g></g>
<g fill="none" stroke="${C.cyan}" stroke-width="3" stroke-linecap="round"><path class="wave" d="M64 244q16-10 32 0t32 0 32 0 32 0 32 0 32 0"/><path class="wave" style="animation-delay:-1.5s" opacity=".5" d="M84 258q16-10 32 0t32 0 32 0 32 0 32 0"/></g>
${mono('debugging partner', 160, 292, 14, C.mute, { a: 'middle' })}
${mono('manish', X, 78, 18, C.coral, { b: 1 })}${mono('@', X + 64.8, 78, 18, C.mute)}${mono('bengaluru', X + 75.6, 78, 18, C.coral, { b: 1 })}<path d="M${X} 91h172" stroke="${C.line}" stroke-width="2"/>
${rows.map(([k, v], i) => mono(k, X, 120 + i * 27, 16, C.teal, { b: 1 }) + mono(v, X + 92, 120 + i * 27, 16, C.ink)).join('')}
<path d="M0 314h${W}" stroke="${C.line}"/>${say}`, {
    css: `@keyframes bob{50%{transform:translateY(-9px) rotate(-3deg)}}.bob{transform-origin:160px 220px;animation:bob 3s ease-in-out infinite}
@keyframes eye{0%,94%,to{transform:scaleY(1)}97%{transform:scaleY(.1)}}.eye{transform-box:fill-box;transform-origin:center;animation:eye 4s infinite}
@keyframes wave{50%{transform:translateX(-12px)}}.wave{animation:wave 3s ease-in-out infinite}
@keyframes say{0%,${pc(slot - .05)}%{opacity:1}${pc(slot)}%,to{opacity:0}}.say{animation:say ${dur}s infinite}
@keyframes ans{0%,${pc(1.6)}%{opacity:0}${pc(1.8)}%,to{opacity:1}}.ans{animation:ans ${dur}s infinite}
${lines.map(([q], i) => `@keyframes ty${i}{0%{width:0;animation-timing-function:steps(${q.length})}${pc(1.3)}%,to{width:${r1(monoWidth(q, 16))}px}}.ty${i}{animation:ty${i} ${dur}s infinite}`).join('')}`,
    defs: `<radialGradient id="dg"><stop stop-color="${C.amber}" stop-opacity=".2"/><stop offset="1" stop-color="${C.amber}" stop-opacity="0"/></radialGradient>`,
  });
}

/* ---------- 3. career as a Namma Metro line ---------- */
{
  const W = 880, H = 236, Y = 122, xs = [110, 330, 550, 770];
  const st = [['SMVITM Udupi', 'B.E. CSE', 'graduated 2026', C.ink], ['Incanto Dynamics', 'Data & AI Intern', 'Feb - May 2026', C.ink], ['Tejas Networks', 'Software Developer', '2026 - now', C.teal], ['Your team?', 'platform open', 'mind the gap', C.amber]];
  const kf = [[0, -190], [3, -190], [13, xs[0] - 60], [21, xs[0] - 60], [31, xs[1] - 60], [39, xs[1] - 60], [49, xs[2] - 60], [76, xs[2] - 60], [92, W + 20], [100, W + 20]];
  svg('journey', W, H, 'Career as a metro line: SMVITM Udupi, then Incanto Dynamics, then Tejas Networks (current station). The next stop could be your team.', `
${head('The career line', 32, 46, 21)}${mono('Namma Metro, purple line', W - 32, 44, 14, C.mute, { a: 'end' })}
<path d="M0 ${Y}H${xs[2]}" stroke="#8b3fd6" stroke-width="9"/><path class="dash" d="M${xs[2]} ${Y}H${W}" stroke="#8b3fd6" stroke-width="9" stroke-dasharray="14 10" opacity=".55"/>
<circle class="ring" cx="${xs[2]}" cy="${Y}" r="14" fill="none" stroke="${C.teal}" stroke-width="3"/>
${xs.map((x, i) => { const [a, b, c, k] = st[i]; return `<circle cx="${x}" cy="${Y}" r="11" fill="${C.bg}" stroke="${k}" stroke-width="5"/>${mono(a, x, 163, 17, k, { a: 'middle', b: 1 })}${mono(b, x, 187, 15, C.soft, { a: 'middle' })}${mono(c, x, 209, 14, C.mute, { a: 'middle' })}`; }).join('')}
<g class="tr"><g transform="translate(0 ${Y - 40})"><path d="M0 6a6 6 0 0 1 6-6h96q12 0 18 26H0z" fill="#efe6f2"/><path d="M0 17h117l2 6H0z" fill="#8b3fd6"/>${[8, 30, 52, 74].map(x => `<rect x="${x}" y="5" width="15" height="9" rx="1.5" fill="${C.amber}"/>`).join('')}<path d="M97 5h5q6 0 9 9H97z" fill="#39203f"/></g></g>`, {
    css: `@keyframes tr{${kf.map(([p, x]) => `${p}%{transform:translateX(${x}px)}`).join('')}}.tr{transform:translateX(${xs[2] - 60}px);animation:tr 16s cubic-bezier(.45,0,.3,1) infinite}
@keyframes ring{to{transform:scale(2.1);opacity:0}}.ring{transform-origin:${xs[2]}px ${Y}px;animation:ring 1.8s ease-out infinite}@keyframes dash{to{stroke-dashoffset:-48}}.dash{animation:dash 2s linear infinite}`,
  });
}

/* ---------- 4. project cards ---------- */
// Dots and comets are short dashes with round caps, sliding along a path.
const runner = (d, color, width, dash, secs, extra = '', delay = 0) => `<path d="${d}" pathLength="100" class="flow" style="animation-duration:${secs}s;animation-delay:${delay}s" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"${extra}/>`;
function card(name, { title, lines, tags, tone, label }, scene, { css = '', defs = '' } = {}) {
  const W = 880, H = 222;
  let x = 32;
  const chips = tags.map(t => {
    const w = r1(monoWidth(t, 14) + 20), x0 = x;
    x = r1(x + w + 8);
    return `<rect x="${x0}" y="172" width="${w}" height="27" rx="13.5" fill="${tone}" fill-opacity=".12" stroke="${tone}" stroke-opacity=".5"/>${mono(t, x0 + 10, 190, 14, C.ink)}`;
  }).join('');
  svg(name, W, H, label, `<rect width="${W}" height="${H}" fill="url(#cg)"/>${scene}
<circle class="pulse" cx="38" cy="33" r="5" fill="${C.teal}"/>${mono('1/1 running', 52, 38, 14, C.teal)}
${head(title, 32, 80, 24)}${lines.map((l, i) => mono(l, 32, 109 + i * 23, 15.5, C.soft)).join('')}${chips}`, { css, defs: `<linearGradient id="cg"><stop stop-color="${C.bg2}"/><stop offset="1" stop-color="${C.bg}"/></linearGradient>${defs}` });
}
{
  const track = 'M590 150C560 140 566 108 596 102C640 94 628 60 664 42C700 24 724 56 752 46C792 30 838 44 836 82C834 112 796 102 776 118C754 136 800 154 762 166C716 180 640 168 590 150Z';
  const tel = 'M570 208l14-6 10 4 12-14 16 2 10 10 14-12 18 0 10 12 16-2 12-12 20 1 10 12 12-8 16-4 18 0 8 12 16-10 18 1 12 10 18-6';
  card('project-f1', {
    title: 'F1 Strategy AI', tone: C.coral, tags: ['FastF1', 'scikit-learn', 'FastAPI', 'Gemini', 'React'],
    lines: ['10k+ telemetry points a session go in, a race', 'engineer report comes out. K-Means sorts drivers', 'into aggressive, balanced and conservative.'],
    label: 'F1 Telemetry and Strategy AI: turns Formula 1 telemetry into driver clusters and Gemini race engineer reports.',
  }, `<path d="${track}" fill="none" stroke="#3a2234" stroke-width="13" stroke-linejoin="round"/><path d="${track}" fill="none" stroke="#6a4360" stroke-width="1.5" stroke-dasharray="5 7"/>
${runner(track, C.coral, 4, '9 91', 5, ' opacity=".7"')}${runner(track, C.ink, 10, '.01 99.99', 5, '', -.45)}${runner(track, C.teal, 10, '.01 99.99', 5.6, '', -2)}${runner(track, C.amber, 10, '.01 99.99', 6.1, '', -4)}
<path d="${tel}" fill="none" stroke="#54304a" stroke-width="2"/>${runner(tel, C.pink, 2.6, '26 74', 3)}`);

  const up = 'M610 82C660 26 760 26 810 82', dn = 'M810 114C760 170 660 170 610 114';
  const face = (x, c) => `<circle cx="${x}" cy="98" r="38" fill="${C.bg2}" stroke="${c}" stroke-width="3"/><circle cx="${x}" cy="89" r="11" fill="${c}"/><path d="M${x - 20} 121a20 18 0 0 1 40 0z" fill="${c}"/>`;
  card('project-skillswap', {
    title: 'SkillSwap', tone: C.teal, tags: ['React', 'Node.js', 'WebRTC', 'Postgres', 'Redis'],
    lines: ['Trade skills, not money. Gemini scores the match,', 'Socket.io carries the chat, and WebRTC puts you', 'both on a peer-to-peer video call.'],
    label: 'SkillSwap: peer-to-peer skill bartering with AI matching, live chat and WebRTC video.',
  }, `<path d="${up}" fill="none" stroke="#54304a" stroke-width="2"/><path d="${dn}" fill="none" stroke="#54304a" stroke-width="2"/>
${runner(up, C.teal, 9, '.01 24.99', 7)}${runner(dn, C.pink, 9, '.01 24.99', 7)}
${face(598, C.teal)}${face(816, C.pink)}<g class="beat"><rect x="663" y="82" width="88" height="32" rx="16" fill="${C.amber}"/>${mono('match', 707, 103, 16, C.bg, { a: 'middle', b: 1 })}</g>
${mono('teaches React', 598, 163, 14, C.teal, { a: 'middle' })}${mono('teaches guitar', 806, 163, 14, C.pink, { a: 'middle' })}`, { css: '@keyframes beat{0%,60%,to{transform:scale(1)}70%{transform:scale(1.14)}80%{transform:scale(.97)}}.beat{transform-origin:707px 98px;animation:beat 2s infinite}' });

  const shirt = 'M684 78l-30 14-14 34 18 8 8-16v66h88v-66l8 16 18-8-14-34-30-14q-26 18-52 0z';
  card('project-tryon', {
    title: 'AI Virtual Try-On', tone: C.pink, tags: ['YOLOv8', 'Gemini 2.0', 'FastAPI', 'React'],
    lines: ['Your photo plus any outfit. YOLOv8 checks the', 'shot, Gemini dresses you and ranks the looks.', 'Validation cut failed AI requests by 40%.'],
    label: 'AI Virtual Try-On and Stylist: generative outfit placement with YOLOv8 validation and Gemini.',
  }, `<g fill="#7a5068"><circle cx="710" cy="48" r="20"/><path d="M702 62h16v26h-16zM644 124l-8 40 13 3 12-36zM776 124l8 40-13 3-12-36z"/></g>
<path d="${shirt}" fill="${C.coral}"/><g class="fit f1"><path d="${shirt}" fill="${C.teal}"/><g clip-path="url(#sh)" stroke="#0f6f62" stroke-width="7">${[98, 118, 138, 158, 178].map(y => `<path d="M630 ${y}h160"/>`).join('')}</g></g><g class="fit f2"><path d="${shirt}" fill="${C.amber}"/><g clip-path="url(#sh)" fill="${C.pink}">${range(35, i => `<circle cx="${640 + (i % 7) * 23 + (Math.floor(i / 7) % 2) * 11}" cy="${94 + Math.floor(i / 7) * 22}" r="5"/>`).join('')}</g></g>
<path d="M614 46V22h24M782 22h24v24M806 176v24h-24M638 200h-24v-24" fill="none" stroke="${C.cyan}" stroke-width="3"/>${mono('person', 816, 34, 14, C.cyan)}
<g class="scan"><rect x="614" y="22" width="192" height="26" fill="url(#sg)"/><path d="M614 48h192" stroke="${C.cyan}" stroke-width="2.5"/></g>`, {
    css: `@keyframes scan{0%,to{transform:translateY(-24px)}50%{transform:translateY(150px)}}.scan{animation:scan 4s ease-in-out infinite}
@keyframes fit{0%,30%{opacity:0}35%,64%{opacity:1}69%,to{opacity:0}}@keyframes fit2{0%,62%{opacity:0}66%,96%{opacity:1}to{opacity:0}}.fit{opacity:0}.f1{animation:fit 12s infinite}.f2{animation:fit2 12s infinite}`,
    defs: `<clipPath id="sh"><path d="${shirt}"/></clipPath><linearGradient id="sg" x2="0" y2="1"><stop stop-color="${C.cyan}" stop-opacity="0"/><stop offset="1" stop-color="${C.cyan}" stop-opacity=".4"/></linearGradient>`,
  });
}

/* ---------- 5. stack: follow one request ---------- */
{
  const W = 880, H = 330;
  const node = (x, y, w, t, sub, c) => `<rect x="${x}" y="${y}" width="${w}" height="58" rx="12" fill="${C.bg2}" stroke="${c}" stroke-width="2"/>${mono(t, x + w / 2, y + 25, 16.5, C.ink, { a: 'middle', b: 1 })}${mono(sub, x + w / 2, y + 46, 14, C.mute, { a: 'middle' })}`;
  const wire = (d, c, t, back) => `<path d="${d}" fill="none" stroke="#54304a" stroke-width="2"/><path d="${d}" pathLength="100" class="flow${back ? ' back' : ''}" style="animation-duration:${t}s" stroke="${c}" stroke-width="8" stroke-dasharray=".01 49.99"/>`;
  const log = [['200 OK', 'offer.json sent', C.teal], ['HIT', 'redis: cache warm, database asleep', C.amber], ['SHIP', 'docker build, git push, deployed', C.pink]];
  svg('stack', W, H, 'Tech stack as a live request: React and TypeScript, to FastAPI and Node.js, to Redis, PostgreSQL and MongoDB, and Gemini with scikit-learn. Also Java, JavaScript and SQL.', `
${head('Follow one request', 32, 46, 21)}${mono('GET /hire/manish', W - 32, 44, 15, C.amber, { a: 'end' })}
${wire('M226 151H326', C.coral, 3)}${wire('M226 171H326', C.teal, 3, 1)}
${wire('M562 150C602 150 596 99 636 99', C.amber, 2.8)}${wire('M562 163H636', C.cyan, 3.6)}${wire('M562 176C602 176 596 235 636 235', C.pink, 4.4)}
${node(32, 132, 194, 'React', 'TypeScript, Tailwind', C.coral)}${node(326, 132, 236, 'FastAPI / Node.js', 'Python, Express, sockets', C.teal)}
${node(636, 68, 212, 'Redis', 'cache, sessions', C.amber)}${node(636, 134, 212, 'Postgres / MongoDB', 'the source of truth', C.cyan)}${node(636, 200, 212, 'Gemini / sklearn', 'YOLOv8, Pandas', C.pink)}
${mono('also fluent in', 32, 236, 14, C.mute)}${mono('Java, JavaScript, SQL, Docker', 32, 259, 16, C.ink)}
<rect y="288" width="${W}" height="42" fill="${C.bg2}"/><path d="M0 288h${W}" stroke="${C.line}"/>
<svg y="289" width="${W}" height="41" viewBox="0 0 ${W} 41"><g class="log">${[...log, log[0]].map(([a, b, c], i) => mono(a, 32, 26 + i * 42, 16, c, { b: 1 }) + mono(b, 112, 26 + i * 42, 16, C.soft)).join('')}</g></svg>`, {
    css: '.back{animation-direction:reverse}@keyframes log{0%,28%{transform:translateY(0)}33%,61%{transform:translateY(-42px)}66%,95%{transform:translateY(-84px)}to{transform:translateY(-126px)}}.log{animation:log 9s infinite}',
  });
}

/* ---------- 6. stats ---------- */
{
  const W = 880, H = 236, L = stats.lc, N = 40;
  const end = new Date(stats.days.at(-1)[0] + 'T00:00:00Z');
  const weeks = Array(N).fill(0);
  for (const [d, n] of Object.entries(stats.lcCal || {})) {
    const ago = Math.floor((end - new Date(d + 'T00:00:00Z')) / 6048e5);
    if (ago >= 0 && ago < N) weeks[N - 1 - ago] += n;
  }
  const mx = Math.max(...weeks, 1), R = 66, cx = 112, cy = 136, len = 2 * Math.PI * R;
  const split = [['Easy', L.lcE, C.teal], ['Medium', L.lcM, C.amber], ['Hard', L.lcH, C.pink]];
  let off = 0;
  const arcs = split.map(([, v, c]) => {
    const a = v / L.lcTotal * len;
    const s = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${c}" stroke-width="15" stroke-dasharray="${r1(Math.max(a - 4, 1))} ${r1(len)}" stroke-dashoffset="${r1(-off)}"/>`;
    off += a; return s;
  }).join('');
  svg('stats', W, H, `LeetCode: ${L.lcTotal} solved (${L.lcE} easy, ${L.lcM} medium, ${L.lcH} hard), best streak ${L.lcStreak} days. GitHub: ${stats.ghTotal} contributions in the last year, ${stats.ghRepos} public repositories.`, `
${head('Daily reps', 32, 42, 21)}
<g transform="rotate(-90 ${cx} ${cy})">${arcs}</g><g class="spin"><circle cx="${cx}" cy="${cy}" r="${R + 14}" fill="none" stroke="${C.coral}" stroke-width="2.5" stroke-dasharray="46 ${r1(2 * Math.PI * (R + 14) - 46)}" stroke-linecap="round"/></g>
${head(String(L.lcTotal), cx, cy + 8, 30, C.ink, 'middle')}${mono('solved', cx, cy + 29, 14, C.mute, { a: 'middle' })}
${split.map(([k, v, c], i) => `<circle cx="222" cy="${105 + i * 32}" r="5" fill="${c}"/>${mono(k, 236, 110 + i * 32, 16, C.soft)}${mono(String(v), 336, 110 + i * 32, 16, C.ink, { a: 'end', b: 1 })}`).join('')}
${mono('LeetCode submissions per week, last 40 weeks', W - 32, 42, 14, C.mute, { a: 'end' })}
${weeks.map((n, i) => { const h = n ? Math.max(5, 88 * Math.sqrt(n / mx)) : 2; return `<rect${n ? ` class="bar" style="animation-delay:${r1(i * .07)}s"` : ''} x="${r1(376 + i * 11.9)}" y="${r1(150 - h)}" width="8.4" height="${r1(h)}" rx="2" fill="${n ? 'url(#bg1)' : C.line}"/>`; }).join('')}
${[[L.lcStreak, 'day best streak', C.coral], [stats.ghTotal, 'contributions / yr', C.teal], [stats.ghRepos, 'public repos', C.amber]].map(([v, k, c], i) => head(String(v), 376 + i * 182, 192, 23, c) + mono(k, 376 + i * 182, 214, 14, C.mute)).join('')}`, {
    css: `@keyframes spin{to{transform:rotate(360deg)}}.spin{transform-origin:${cx}px ${cy}px;animation:spin 5s linear infinite}@keyframes bar{0%,12%,to{opacity:1}6%{opacity:.3}}.bar{animation:bar 5s infinite}`,
    defs: `<linearGradient id="bg1" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="62" y2="150"><stop stop-color="${C.amber}"/><stop offset="1" stop-color="${C.coral}"/></linearGradient>`,
  });
}

/* ---------- 7. link buttons ---------- */
[['portfolio', 'Portfolio', C.coral], ['resume', 'Resume', C.amber], ['linkedin', 'LinkedIn', C.cyan], ['email', 'Email me', C.teal], ['leetcode', 'LeetCode', C.pink]].forEach(([id, label, c], i) => svg(`btn-${id}`, 160, 46, label, `<rect x="1.5" y="1.5" width="157" height="43" rx="12" fill="${C.bg2}" stroke="${c}" stroke-width="2"/><g clip-path="url(#b)"><path class="sh" d="M-60 0h26l-18 46h-26z" fill="${c}" opacity=".45"/></g>${mono(label, 80, 29, 17, C.ink, { a: 'middle', b: 1 })}`, {
  frame: false,
  css: `@keyframes sh{0%,55%{transform:translateX(0)}85%,to{transform:translateX(280px)}}.sh{animation:sh 5s ${r1(i * .25)}s infinite}`,
  defs: '<clipPath id="b"><rect x="2.5" y="2.5" width="155" height="41" rx="11"/></clipPath>',
}));
