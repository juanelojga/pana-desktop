import { $, icon, small, segmented, label } from './ui.js'

const previews = {
  colors: `<div class="palette">${['text-primary', 'info', 'success', 'warning', 'status-error']
    .map((c) => `<i style="background:var(--pana-color-${c})"></i>`)
    .join('')}</div>`,
  typography: '<div class="type-sample"><span>Aa</span><span>Aa</span><span>Aa</span></div>',
  spacing: `<div class="scale">${[1, 2, 3, 4, 5, 6]
    .map((i) => `<i style="width:var(--pana-space-${i})"></i>`)
    .join('')}</div>`,
  icons: `<div class="symbols">${['happy', 'star', 'favourite', 'flash']
    .map((name) => icon(name, 'pana-icon pana-icon--lg'))
    .join('')}</div>`,
}

const demos = {
  button: `<button type="button" class="pana-button pana-button--primary">${small('add-01')} Create</button>
    <button type="button" class="pana-button pana-button--secondary">Cancel</button>`,
  textinput: `<div class="sample-width"><div class="pana-text-input">
    ${icon('mail-01', 'pana-icon pana-icon--sm pana-icon--secondary')}
    <input type="email" class="pana-text-input__input" aria-label="Email address" placeholder="Email address">
  </div></div>`,
  badge: `<span class="pana-badge pana-badge--green">Active</span>
    <span class="pana-badge pana-badge--yellow">Pending</span>
    <span class="pana-badge pana-badge--purple">New</span>`,
  switch: `<label class="pana-switch-field">
    <input type="checkbox" class="pana-switch" role="switch" checked>
    <span class="pana-switch-field__labels"><span class="pana-switch-field__label">Notifications</span></span>
  </label>`,
  slider: `<div class="sample-width"><span class="pana-visually-hidden" id="volume">Volume</span>
    <div class="pana-slider" data-value="65" data-display="text" data-format="{v}%" aria-labelledby="volume"></div></div>`,
  segmentedcontrol: segmented(
    'Time period',
    [
      ['day', 'Day'],
      ['week', 'Week'],
      ['month', 'Month'],
    ],
    'week',
  ),
}

function card(link, name, content, interactive = false) {
  return `<div class="pana-card pana-card--clickable">
    <a class="pana-card__target" aria-label="${name}" href="#${link}"></a>
    <div class="preview" ${interactive ? '' : 'aria-hidden="true"'}>${content}</div>
    <div class="caption" aria-hidden="true"><span class="pana-card__title">${name}</span>${small('arrow-up-right-01')}</div>
  </div>`
}

export function overview(data, foundations, templates) {
  $('main').innerHTML = `<div class="intro">
    <div><h1>Pana Design System</h1><p>Foundations, components, and templates for Pana Desktop.</p></div>
    <img src="/construction.svg" alt="">
  </div>
  <section><div class="heading"><h2>Foundations</h2>
    <a class="pana-link pana-link--secondary" href="#foundation/tokens">All tokens ${small('arrow-right-02')}</a></div>
    <div class="grid foundations">${Object.entries(previews)
      .map(([id, html]) => card('foundation/' + id, foundations[id][0], html))
      .join('')}</div>
  </section>
  <section><div class="heading"><h2>Components</h2>
    <a class="pana-link pana-link--secondary" href="#components">View all ${data.components.length} ${small('arrow-right-02')}</a></div>
    <div class="grid demos">${Object.entries(demos)
      .map(([id, html]) =>
        card('component/' + id, label(data.components.find((c) => c.id === id).title), html, true),
      )
      .join('')}</div>
  </section>
  <section><div class="heading"><h2>Templates</h2></div>
    <div class="grid templates">${data.templates
      .map((t) =>
        card(
          'template/' + t.id,
          templates[t.id][0],
          icon(templates[t.id][1], 'pana-icon pana-icon--lg'),
        ),
      )
      .join('')}</div>
  </section>`
  PanaSlider.attach($('.pana-slider'))
  PanaTextInput.attach($('.pana-text-input'))
  $('.demos .pana-button--primary').onclick = () =>
    PanaToast.show({ message: 'Item created', duration: 2000 })
  $('.demos .pana-button--secondary').onclick = () =>
    PanaToast.show({ message: 'Creation canceled', duration: 2000 })
}
