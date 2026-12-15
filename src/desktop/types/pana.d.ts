// Globals installed by the design system assets selected by desktopTrick().
type MenuItem = import('./workspace').MenuItem
interface Window {
  PanaIcons: { paths: Record<string, string> }
}
interface Popup {
  el: HTMLElement
  close(restoreFocus: boolean): void
}
interface MenuAPI extends Popup {
  isOpen(): boolean
  setItems(items: MenuItem[]): void
}
interface Tooltip {
  el: HTMLElement
  hide(): void
  setText(text: string): void
}
declare const PanaMenu: {
  attach(trigger: HTMLElement, items: MenuItem[], choose: (value: string) => void): MenuAPI
}
declare const PanaContextMenu: {
  close(): void
  open(
    target: HTMLElement,
    items: MenuItem[],
    choose: (value: string, item: MenuItem) => void,
    x: number,
    y: number,
  ): void
}
declare const PanaSelector: {
  attach(
    el: HTMLElement,
    options: { value: string; label: string }[],
    value: string,
    change: (value: string) => void,
  ): Popup & { setValue(value: string): void }
}
declare const PanaTooltip: { attach(el: HTMLElement, label: string): Tooltip }
declare const PanaToast: {
  show(options: { message: string; duration: number; action?: string; onAction?: () => void }): {
    el: HTMLElement
    dismiss(): void
  }
}
declare const PanaDialog: {
  open(el: HTMLDialogElement, opener?: HTMLElement | null): void
  close(el: HTMLDialogElement): void
}
declare const PanaSheet: typeof PanaDialog & { compact: MediaQueryList }
declare const PanaTextInput: { attach(el: HTMLElement): void }
declare const PanaTimeInput: { setup(el: HTMLElement): void }
declare const PanaOverflowList: { attach(el: HTMLElement): void }
declare const PanaTabs: { attach(el: HTMLElement): void }
declare const PanaSegmented: { bind(el: HTMLElement): void }
declare const PanaDrag: {
  attach<T extends string | number>(options: {
    root: HTMLElement
    itemSelector: string
    getId: (el: HTMLElement) => string | undefined
    lists: () => { id: T; el: HTMLElement }[]
    itemsIn: () => Element[]
    ghostHost: (index: T) => HTMLElement
    onDrop: (id: string, target: { index: number; list: T }) => void
  }): { destroy(): void }
}
declare module 'pana:components'
