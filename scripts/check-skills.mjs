import assert from 'node:assert/strict'
import { readdirSync, readFileSync, readlinkSync } from 'node:fs'

const read = path => readFileSync(path, 'utf8')
const skills = readdirSync('.agents/skills', { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .map(entry => entry.name)
  .sort()
const index = read('README.md')
const listed = [...index.matchAll(/\]\(\.agents\/skills\/([\w-]+)\/SKILL\.md\)/g)].map(match => match[1])
assert.ok(listed.length, 'README is missing the skill index')
assert.deepEqual(skills, listed.sort(), 'Skill directories must match the README index')
assert.deepEqual(readdirSync('.claude/skills').sort(), skills, 'Claude Code skill names differ')
assert.match(read('CLAUDE.md'), /^@AGENTS\.md$/m)
assert.ok(read('AGENTS.md').trim())

for (const name of skills) {
  const dir = `.agents/skills/${name}`
  const source = read(`${dir}/SKILL.md`)
  const header = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1]
  assert.equal(header?.match(/^name: (.+)$/m)?.[1], name, `Invalid skill name in ${dir}`)
  assert.match(header, /^description: \S/m, `Missing description in ${dir}`)
  assert.equal(readlinkSync(`.claude/skills/${name}`), `../../${dir}`)
  assert.equal(read(`.claude/skills/${name}/SKILL.md`), source)
  if (/^disable-model-invocation: true$/m.test(header)) {
    assert.match(read(`${dir}/agents/openai.yaml`), /^ +allow_implicit_invocation: false$/m)
  }
}
console.log(`Verified ${skills.length} skill definitions, Claude Code links, and invocation policies.`)
