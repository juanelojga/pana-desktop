// Shared by the local Desktop server and the packaged-trick Playwright fixture.
import assert from 'node:assert/strict'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const exec = promisify(execFile)
export const dir = 'com.juanelojga.desktop'
export const manifest = JSON.parse(readFileSync(dir + '/manifest.json'))

export const apps = [
  ['Todo Lists', 'checkmark-circle-02'],
  ['Notepad', 'file-01'],
  ['Whiteboard', 'paint-board'],
  ['Routines', 'clock-01'],
  ['Design Showcase', 'shapes-01'],
  ['Backstage', 'wrench-01'],
  ['Calendar', 'calendar-03'],
  ['Mail', 'mail-01'],
  ['Bookmarks', 'bookmark-02'],
  ['Files', 'archive-02'],
  ['Contacts', 'user'],
  ['Settings', 'settings-01'],
].map(([name, icon], i) => ({ id: 'example.' + i, name, icon }))

export const sdk = `// Simulate the SDK stamping only dynamically inserted, same-origin media links.
new MutationObserver(()=>{
  for(const a of document.querySelectorAll('a[href^="/api/media/"]')){
    if(!a.search) a.search="?ticket="+crypto.randomUUID()
  }
}).observe(document.documentElement,{childList:true,subtree:true})
export function Trick({ id }) {
  async function send(path, data) {
    const response = await fetch('/tricks/'+id+'/_api/'+path, {
      method:'POST', body: JSON.stringify(data)
    })
    if(!response.ok) throw Error('Request failed')
    return response.json()
  }
  return {id, openTrick: window.testOpenTrick, query:(n,d={})=>send('queries/'+n,d),
    sendEvent:(n,d)=>send('events/'+n,d), notify:(msg,opts)=>send('notify',{msg,opts})}
}`

export function createHost() {
  const home = mkdtempSync(join(tmpdir(), 'pana-desks-'))
  const env = {
    HOME: home,
    PATH: process.env.PATH,
    TRICK_APP_SUPPORT: home + '/owner',
    TRICK_ID: dir,
    TRICK_CALLER_ROLE: 'owner',
  }
  const run = (hook, extra = {}) => exec('./' + hook, [], { cwd: dir, env: { ...env, ...extra } })
  async function call(name, data = {}, group = manifest.queries?.[name] ? 'queries' : 'events') {
    const query = group === 'queries'
    if (group !== 'queries' && group !== 'events') throw Error('Invalid handler group')
    const spec = Object.hasOwn(manifest[group], name) && manifest[group][name]
    if (!spec) throw Error('Undeclared handler ' + name)
    const fields = query ? spec.params : spec.schema
    assert.deepEqual(Object.keys(data).sort(), Object.keys(fields).sort())
    const input = { [query ? 'TRICK_QUERY' : 'TRICK_EVENT']: name }
    for (const [key, value] of Object.entries(data)) {
      assert.equal(typeof value, fields[key])
      input[(query ? 'TRICK_PARAM_' : 'TRICK_PAYLOAD_') + key.toUpperCase()] = query
        ? value
        : JSON.stringify(value)
    }
    const { stdout, stderr } = await run(spec.handler, input)
    assert.equal(stderr, '')
    return JSON.parse(stdout)
  }

  return { env, run, call, close: () => rmSync(home, { recursive: true, force: true }) }
}
