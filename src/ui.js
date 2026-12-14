import extraIcons from './icons.json'

// Additional stroke-rounded Hugeicons used by the desktop shell.
Object.assign(PanaIcons.paths, extraIcons)
export const icon = (name, cls = 'pana-icon') => PanaIcons.svg(name, cls)
export const small = (name) => icon(name, 'pana-icon pana-icon--sm')
export const $ = (selector) => document.querySelector(selector)
export const title = (id) => id[0].toUpperCase() + id.slice(1)
export const label = (name) => name.replace(/([a-z])([A-Z])/g, (_, a, b) => a + ' ' + b.toLowerCase())

export function segmented(name, options, selected, size = '') {
  return `<div role="radiogroup" aria-label="${name}" class="pana-segmented ${size}">
    ${options
      .map(
        ([value, text, image]) => `
      <button type="button" class="pana-segmented__item" role="radio" data-value="${value}"
        aria-checked="${value === selected}" tabindex="${value === selected ? 0 : -1}"
        ${image ? `aria-label="${text}" data-pana-tooltip="${text}"` : ''}>
        ${image ? icon(image) : text}
      </button>`,
      )
      .join('')}
  </div>`
}

export function searchField(id, placeholder) {
  return `<div class="pana-text-input">${icon('search-01', 'pana-icon pana-icon--sm pana-icon--secondary')}
    <input id="${id}" type="search" class="pana-text-input__input" aria-label="${placeholder}" placeholder="${placeholder}…">
  </div>`
}

export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    PanaToast.show({ message: 'Copied to clipboard', duration: 2200 })
  } catch {
    PanaToast.show({ message: 'Clipboard access unavailable' })
  }
}
