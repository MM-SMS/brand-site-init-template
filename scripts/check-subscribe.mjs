#!/usr/bin/env node
/**
 * Checks the opt-in form the way a carrier reviewer sees it: the raw HTML of /subscribe, no JavaScript.
 *
 *   node scripts/check-subscribe.mjs https://brand.com --llc "Some LLC" [--pages /course,/quiz] [--local]
 *
 * --llc    legal name that must stand in the email and SMS consents
 * --pages  other pages with an embedded form: they must not be hidden and must show the same consent texts
 * --local  a missing Notion row is only a warning (no Notion token on this machine)
 * Exit code 1 when anything fails.
 */
const args = process.argv.slice(2)
const base = (args[0] ?? '').replace(/\/$/, '')
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? '' : args[i + 1] ?? '' }
if (!/^https?:\/\//.test(base)) { console.error('Usage: node scripts/check-subscribe.mjs <https://site> --llc "<LLC name>" [--pages /a,/b] [--local]'); process.exit(2) }
const llc = opt('--llc')
const local = args.includes('--local')
const pages = opt('--pages').split(',').map((s) => s.trim()).filter(Boolean)

let failed = 0
const line = (ok, text) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); if (!ok) failed++ }
const warn = (text) => console.log(`warn ${text}`)

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
const get = (path) => fetch(base + path, { headers: { 'user-agent': UA }, redirect: 'manual' })
const decode = (s) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
/** What a visitor without JavaScript reads: no scripts, no tags, one space between words. */
const textOf = (html) => decode(html.replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ')
const norm = (s) => s.replace(/\s*\*+\s*$/, '').replace(/\s+/g, ' ').trim()
const attr = (tag, name) => new RegExp(`\\s${name}(=|\\s|/|>)`, 'i').test(tag)

let config = null
try {
  const r = await get('/api/subscription/form-config')
  const body = await r.json()
  config = body.config ?? null
  const fallback = body.meta?.usedFallback === true
  if (fallback && local) warn('form config: built-in texts (no Notion row read on this machine)')
  else line(r.ok && !!config && !fallback, 'form config comes from the Notion opt-in row')
} catch (e) { line(false, `form config does not answer: ${e.message}`) }
const consents = ['cbEmail', 'cbSms', 'cbMarketing', 'cbTerms'].filter((k) => config?.[k]?.visible)

if (llc && config) {
  const has = (k) => config[k].text.toLowerCase().includes(llc.toLowerCase())
  for (const k of consents.filter((c) => c !== 'cbTerms')) line(has(k), `${k} names "${llc}"`)
} else if (!llc) warn('no --llc: the company name in the consents was not checked')

function shared(path, html) {
  line(!html.includes('BAILOUT_TO_CLIENT_SIDE_RENDERING'), `${path}: no client-only bailout (useSearchParams)`)
  line(!/<div hidden[^>]*id="S:/.test(html), `${path}: the page is not streamed into a hidden block (Suspense)`)
  const text = textOf(html)
  for (const k of consents) line(text.includes(norm(config[k].text)), `${path}: the full ${k} text is in the server HTML`)
}

{
  const r = await get('/subscribe')
  const html = await r.text()
  line(r.status === 200, `/subscribe answers 200 (${r.status})`)
  shared('/subscribe', html)
  const body = html.replace(/<script\b[\s\S]*?<\/script>/gi, '')
  const inputs = body.match(/<input\b[^>]*>/gi) ?? []
  const boxes = inputs.filter((t) => /type="checkbox"/i.test(t))
  line(boxes.length >= Math.max(consents.length, 1), `/subscribe: ${boxes.length} native checkboxes for ${consents.length} consents`)
  line(!boxes.some((t) => attr(t, 'checked')), '/subscribe: no consent is ticked in advance')
  line(!/role="checkbox"/i.test(body), '/subscribe: no drawn checkboxes (role="checkbox")')
  if (config?.email?.visible !== false) line(inputs.some((t) => /type="email"/i.test(t)), '/subscribe: email field')
  if (config?.phone?.visible !== false) line(inputs.some((t) => /type="tel"/i.test(t)), '/subscribe: phone field')
  line(/<button\b[^>]*type="submit"/i.test(body), '/subscribe: submit button')
  for (const href of ['/terms', '/privacy', '/unsubscribe']) line(body.includes(`href="${href}"`), `/subscribe: link to ${href}`)
}
for (const p of pages) {
  const r = await get(p)
  line(r.status === 200, `${p} answers 200 (${r.status})`)
  shared(p, await r.text())
}
for (const p of ['/terms', '/privacy', '/unsubscribe']) {
  const r = await get(p)
  const html = await r.text()
  line(r.status === 200 && !/<div hidden[^>]*id="S:/.test(html), `${p} answers 200 and is visible without JavaScript (${r.status})`)
}
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed')
process.exit(failed ? 1 : 0)
