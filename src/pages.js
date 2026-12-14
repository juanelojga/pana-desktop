import { $, copy, icon, small, label, title, searchField, segmented } from './ui.js'

let theme
export function syncTheme(value) {
  theme = value
  document.querySelectorAll('iframe').forEach((frame) => {
    if (frame.contentDocument) frame.contentDocument.documentElement.dataset.theme = theme
  })
  document.querySelectorAll('[data-token]').forEach(showTokenValue)
}

function showTokenValue(row) {
  const token = row.dataset.token
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  row.querySelector('.value').textContent = value.replace(
    /light-dark\(([^,]+),\s*([^)]+)\)/g,
    theme === 'dark' ? '$2' : '$1',
  )
}

function filterable(name, hint, html) {
  $('main').innerHTML = `<div class="heading"><h1>${name}</h1>${searchField('filter', hint)}</div>
    <div id="items">${html}</div>
    <div id="empty" hidden><div class="pana-empty-state">
      <div class="pana-empty-state__icon">${icon('search-01')}</div>
      <div class="pana-empty-state__text"><h3 class="pana-empty-state__title">No matches</h3>
        <p class="pana-empty-state__description">Try a different search.</p></div>
    </div></div>`
  PanaTextInput.attach($('.pana-text-input'))
  $('#filter').oninput = (event) => {
    const query = event.target.value.trim().toLowerCase()
    document.querySelectorAll('[data-filter]').forEach((item) => {
      item.hidden = !(item.dataset.filter + ' ' + item.textContent).toLowerCase().includes(query)
    })
    $('#empty').hidden = !!$('[data-filter]:not([hidden])')
  }
}

const chevron = icon('arrow-right-01', 'pana-icon pana-icon--sm pana-group__chevron')
export function components(data, category) {
  const groups = data.categories
    .map((name) => {
      if (category && category !== name) return ''
      const items = data.components.filter((c) => c.category === name)
      if (!items.length) return ''
      return `<section class="pana-group" aria-labelledby="group-${name}">
      <h2 class="pana-group__label" id="group-${name}">${name} · ${items.length}</h2>
      <div class="pana-group__card">${items
        .map(
          (c) =>
            `<a class="pana-group__row" data-filter="${c.id} ${name}" href="#component/${c.id}">
          <div><h4>${label(c.title)}</h4><p class="secondary">${c.summary}</p></div>${chevron}
        </a>`,
        )
        .join('')}</div>
    </section>`
    })
    .join('')
  filterable(category || 'All components', 'Search components', groups)
}

function frame(path, name) {
  return `<iframe class="live" title="${name}" src="/${path}?theme=${theme}"></iframe>`
}

function codeBlock(name, html) {
  const block = document.createElement('article')
  block.className = 'code-block'
  block.innerHTML = `<div class="heading"><h4></h4><button class="pana-button pana-button--sm pana-button--ghost">${small('copy-01')} Copy</button></div><pre><code></code></pre>`
  block.querySelector('h4').textContent = name
  block.querySelector('code').textContent = html
  block.querySelector('button').onclick = () => copy(html)
  return block
}

function examplePage(name, summary, examples, spec) {
  const modes = [
    ['preview', 'Preview'],
    ['markup', 'Markup'],
  ]
  if (spec) modes.push(['spec', 'Spec'])
  $('main').innerHTML = `<h1>${name}</h1><p class="summary">${summary}</p>
    ${segmented('View', modes, 'preview')}
    <div class="panel" id="preview"></div><div class="panel" id="markup" hidden></div>
    <div class="panel" id="spec" hidden></div>`
  for (const section of examples) {
    const area = document.createElement('section')
    if (examples.length > 1) area.innerHTML = `<h2>${section.title}</h2>`
    area.insertAdjacentHTML('beforeend', frame(section.path, section.title))
    $('#preview').append(area)
    section.examples.forEach((ex) => $('#markup').append(codeBlock(ex.label, ex.html)))
  }
  // Only the pinned showcase's pre-rendered documentation is HTML.
  if (spec) $('#spec').innerHTML = `<div class="pana-markdown" role="document">${spec}</div>`
  $('main .pana-segmented').onchange = (event) => {
    document
      .querySelectorAll('.panel')
      .forEach((panel) => (panel.hidden = panel.id !== event.detail.value))
  }
}

export function detail(component) {
  const examples = [...new Set(component.sections.map((s) => s.page))].map((page) => {
    const sections = component.sections.filter((s) => s.page === page)
    return {
      title: sections[0].title,
      path: 'design/gallery/' + page + '.html',
      examples: sections.flatMap((s) => s.examples),
    }
  })
  examplePage(label(component.title), component.summary + '.', examples, component.readme)
}

export function template(t, name) {
  examplePage(name, t.title + ' · ' + t.path, [{ ...t, examples: [{ label: t.path, html: t.html }] }])
}

function sample({ name, group }) {
  const value = 'var(' + name + ')'
  if (group === 'color' || group === 'tint') return `<i class="swatch" style="background:${value}"></i>`
  if (group === 'space') return `<i class="measure" style="width:${value}"></i>`
  if (group === 'radius') return `<i class="swatch" style="border-radius:${value}"></i>`
  if (name.includes('font-size')) return `<span style="font-size:${value}">Aa</span>`
  if (name.includes('font-family')) return `<span style="font-family:${value}">Aa</span>`
  if (name.includes('font-weight')) return `<span style="font-weight:${value}">Aa</span>`
  return small('code')
}

export function foundation(data, id, name) {
  if (id === 'base') {
    $('main').innerHTML = '<h1>Base styles</h1>' + frame('design/gallery/base.html', name)
    return
  }
  if (id === 'icons') {
    const items = Object.keys(PanaIcons.paths)
      .sort()
      .map(
        (key) =>
          `<button class="pana-card pana-card--clickable" data-filter="${key}" aria-label="Copy ${key} SVG">
        <span class="glyph">${icon(key, 'pana-icon pana-icon--lg')}${key}</span>
      </button>`,
      )
      .join('')
    filterable(
      name,
      'Search icons',
      `<p class="summary">Select an icon to copy its SVG.</p><div class="glyphs">${items}</div>`,
    )
    $('#items').onclick = (event) => {
      const item = event.target.closest('[data-filter]')
      if (item) copy(icon(item.dataset.filter))
    }
    return
  }
  const groups = { colors: ['color', 'tint'], typography: ['font'], spacing: ['space', 'radius'] }
  const tokens = data.tokens.filter((t) => !groups[id] || groups[id].includes(t.group))
  const rows = Object.entries(Object.groupBy(tokens, (t) => t.group))
    .map(
      ([group, items]) =>
        `<section class="pana-group"><h2 class="pana-group__label">${title(group)}</h2>
      <div class="pana-group__card">${items
        .map(
          (t) =>
            `<button class="pana-group__row" data-token="${t.name}" data-filter="${t.name}">
          <span class="token"><span class="swatch-box">${sample(t)}</span><code>${t.name}</code>
          <span class="value"></span></span>${small('copy-01')}
        </button>`,
        )
        .join('')}</div></section>`,
    )
    .join('')
  filterable(
    name,
    'Search tokens',
    `<p class="summary">Select a token to copy its CSS variable.</p>${rows}`,
  )
  document.querySelectorAll('[data-token]').forEach(showTokenValue)
  $('#items').onclick = (event) => {
    const row = event.target.closest('[data-token]')
    if (row) copy('var(' + row.dataset.token + ')')
  }
}
