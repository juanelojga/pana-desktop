import { $, icon, small, label, segmented } from './ui.js'
import { overview } from './overview.js'
import { components, detail, foundation, template, syncTheme } from './pages.js'

const foundations = {
  colors: ['Colors', 'paint-board'],
  typography: ['Typography', 'text-font'],
  spacing: ['Spacing', 'ruler'],
  icons: ['Icons', 'shapes-01'],
  tokens: ['All tokens', 'layers-01'],
  base: ['Base styles', 'layout-01'],
}
const categories = {
  Controls: 'cursor-01',
  Inputs: 'input-text',
  Content: 'package-01',
  Feedback: 'notification-01',
}
const templates = {
  inbox: ['Inbox', 'inbox'],
  'kanban-board': ['Kanban board', 'kanban'],
  'table-filter': ['Filterable table', 'table-01'],
}

function setup(data) {
  const sections = {
    '': [['overview', 'Overview', 'dashboard-square-01']],
    Foundations: Object.entries(foundations).map(([id, item]) => ['foundation/' + id, ...item]),
    Components: [
      ['components', 'All components', 'component', data.components.length],
      ...Object.entries(categories).map(([name, image]) => ['components/' + name, name, image]),
    ],
    Templates: data.templates.map((t) => ['template/' + t.id, ...templates[t.id]]),
  }

  $('#version').textContent = data.tag
  $('#search-trigger').innerHTML = `<button class="search-button" data-command-palette-open="search">
    ${small('search-01')}Search… <kbd class="pana-kbd">${navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'} K</kbd></button>`
  $('#source').innerHTML =
    `<a class="pana-link pana-link--secondary" href="https://github.com/juanelojga/pana-system-design" target="_blank" rel="noopener">
    ${icon('github')} View on GitHub ${small('arrow-up-right-01')}</a>`
  const nav = $('.pana-side-nav')
  nav.innerHTML = Object.entries(sections)
    .map(
      ([group, items]) =>
        `<div class="pana-side-nav__section">
      ${group ? `<span class="pana-side-nav__label">${group}</span>` : ''}
      ${items
        .map(
          ([id, name, image, count]) =>
            `<a class="pana-side-nav__item" href="#${id}">${icon(image, 'pana-side-nav__icon')}
          <span class="pana-side-nav__text">${name}</span>
          ${count ? `<span class="pana-side-nav__end">${count}</span>` : ''}</a>`,
        )
        .join('')}
    </div>`,
    )
    .join('')

  const sheet = $('#mobile-menu')
  const menu = $('#menu')
  const narrow = matchMedia('(max-width: 800px)')
  menu.innerHTML = icon('sidebar-left-01')
  $('[data-sheet-close]').innerHTML = icon('cancel-01')
  $('.pana-bottom-sheet__body').append(nav.cloneNode(true))
  sheet.querySelector('nav').onclick = (event) => {
    if (event.target.closest('a')) PanaSheet.close(sheet)
  }
  function updateMenu() {
    menu.setAttribute('aria-controls', narrow.matches ? 'mobile-menu' : 'sidebar')
    menu.setAttribute('aria-expanded', narrow.matches ? sheet.open : !$('#sidebar').hidden)
  }
  menu.onclick = () => {
    if (narrow.matches) PanaSheet.open(sheet, menu)
    else $('#sidebar').hidden = !$('#sidebar').hidden
    updateMenu()
  }
  sheet.addEventListener('close', updateMenu)
  narrow.onchange = () => {
    if (sheet.open) PanaSheet.close(sheet)
    updateMenu()
  }
  updateMenu()

  const system = matchMedia('(prefers-color-scheme: dark)')
  const root = document.documentElement
  $('#tools').innerHTML =
    `<button class="pana-button pana-button--ghost pana-icon-button" id="quick-search"
    aria-label="Search" data-command-palette-open="search">${small('search-01')}</button>
    ${segmented(
      'Theme',
      [
        ['light', 'Light', 'sun-03'],
        ['dark', 'Dark', 'moon-02'],
        ['system', 'System', 'computer'],
      ],
      root.dataset.theme || 'system',
      'pana-segmented--sm',
    )}`
  const themes = $('#tools .pana-segmented')
  PanaSegmented.bind(themes)
  PanaTooltip.init(document)
  function refreshTheme() {
    syncTheme(root.dataset.theme || (system.matches ? 'dark' : 'light'))
  }
  themes.addEventListener('change', ({ detail: { value } }) => {
    if (value === 'system') delete root.dataset.theme
    else root.dataset.theme = value
    try {
      localStorage.setItem('pana-theme', value)
    } catch {}
    refreshTheme()
  })
  system.onchange = refreshTheme
  refreshTheme()

  const pages = [
    ...Object.values(sections).flat(),
    ...data.components.map((c) => ['component/' + c.id, label(c.title), categories[c.category], c.id]),
  ]
  $('.pana-command-palette__input').insertAdjacentHTML('afterbegin', small('search-01'))
  $('#results').innerHTML =
    pages
      .map(
        ([path, name, image, keywords]) =>
          `<div class="pana-command-palette__item" role="option" data-value="${path}" data-keywords="${keywords || ''}">
      <span class="pana-command-palette__icon">${small(image)}</span>
      <span class="pana-command-palette__label">${name}</span></div>`,
      )
      .join('') + '<div class="pana-command-palette__empty" hidden>No matching pages</div>'
  $('#search').addEventListener('pana-command-select', (event) => {
    location.hash = event.detail.value
  })

  function route() {
    const path = location.hash.slice(1) || 'overview'
    const page = pages.find(([id]) => id === path)
    if (!page) {
      location.replace('#overview')
      return
    }
    const [kind, id] = path.split('/')
    const component = data.components.find((c) => c.id === id)
    const current = kind === 'component' ? 'components/' + component.category : path
    document.querySelectorAll('.pana-side-nav__item').forEach((a) => {
      if (a.hash === '#' + current) a.setAttribute('aria-current', 'page')
      else a.removeAttribute('aria-current')
    })
    document.title = page[1] + ' · Pana Design System'
    const parent =
      kind === 'component' || (kind === 'components' && id)
        ? '<a class="pana-link pana-link--secondary" href="#components">Components</a>'
        : '<a class="pana-link pana-link--secondary" href="#overview">Design system</a>'
    $('#trail').innerHTML =
      `${parent}${small('arrow-right-01')}<span aria-current="page">${page[1]}</span>`
    const main = $('main')
    if (kind === 'overview') overview(data, foundations, templates)
    if (kind === 'components') components(data, id)
    if (kind === 'component') detail(component)
    if (kind === 'foundation') foundation(data, id, page[1])
    if (kind === 'template')
      template(
        data.templates.find((t) => t.id === id),
        page[1],
      )
    main.scrollTop = 0
    main.focus({ preventScroll: true })
  }
  window.addEventListener('hashchange', route)
  route()
}

fetch('/catalog.json')
  .then((response) => response.json())
  .then(setup)
  .catch((error) => {
    console.error(error)
    $('main').innerHTML =
      '<h1>Couldn’t load the design system</h1><button class="pana-button">Try again</button>'
    $('main button').onclick = () => location.reload()
  })
