import type { Trick } from '../../types/workspace'

// Each match selects a pictogram, palette and pattern independent of the installation ID.
const purposes: [string, string, string, RegExp][] = [
  [
    'tasks',
    'teal',
    'rings',
    /\b(to ?dos?|tasks?|check ?lists?|checkmark|tareas?|pendientes?|kanban)\b/,
  ],
  [
    'notes',
    'yellow',
    'sun',
    /\b(notes?|note ?pad|memos?|journal|notebook|notas?|apuntes|diario)\b/,
  ],
  ['paint', 'purple', 'flower', /\b(white ?board|drawing|paint|canvas|sketch|pizarra|dibujo)\b/],
  [
    'clock',
    'orange',
    'waves',
    /\b(routines?|habits?|timers?|clock|alarms?|pomodoro|rutinas|habitos|reloj)\b/,
  ],
  ['shapes', 'pink', 'blocks', /\b(design|shapes|palette|diseno)\b/],
  ['tools', 'blue', 'gear', /\b(backstage|tools?|wrench|utilities|herramientas)\b/],
  ['calendar', 'red', 'dots', /\b(calendars?|agenda|schedule|events?|calendario|eventos|citas)\b/],
  ['mail', 'cyan', 'orbit', /\b(mail|emails?|inbox|gmail|envelope|correos?)\b/],
  ['bookmark', 'orange', 'chevrons', /\b(bookmarks?|reading list|marcadores|favoritos)\b/],
  ['files', 'blue', 'sheets', /\b(files?|folders?|archive|storage|drive|archivos|carpetas)\b/],
  ['contacts', 'green', 'clover', /\b(contacts?|people|users?|address book|contactos|personas)\b/],
  ['settings', 'purple', 'rays', /\b(settings|preferences|configuration|ajustes|preferencias)\b/],
  ['connector', 'orange', 'orbit', /\b(connectors?|integrations?|plug|enlace|conector)\b/],
  ['desktop', 'teal', 'blocks', /\b(desktop|workspace|monitor|escritorio)\b/],
  ['chat', 'green', 'waves', /\b(chat|messages?|messenger|conversation|mensajes)\b/],
  ['code', 'purple', 'chevrons', /\b(code|programming|developer|terminal|github|codigo)\b/],
  ['music', 'pink', 'rings', /\b(music|audio|playlist|sound|musica)\b/],
  ['weather', 'yellow', 'dots', /\b(weather|forecast|sun|cloud|clima)\b/],
  ['dashboard', 'teal', 'blocks', /\b(gestion|dashboard|analytics|tablero)\b/],
  ['code', 'orange', 'chevrons', /\b(engineering|development|ingenieria)\b/],
  ['key', 'yellow', 'orbit', /\b(key ?paste|keys?|llaves?|passwords?)\b/],
]

function purpose(text = '') {
  const words = text
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
  return purposes.find(([, , , matches]) => matches.test(words))
}

export function trickArt(app: Trick) {
  // A specific name such as "Meeting Notes" beats a generic file icon.
  const match =
    purpose(app.name) ||
    purpose(app.icon) ||
    purpose(
      app.id
        .replace(/\.beta$/, '')
        .split('.')
        .pop(),
    )
  let hash = 0
  if (!match) {
    for (const char of app.id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  }
  const [, color, pattern] = match || purposes[hash % purposes.length]
  return {
    symbol: match?.[0] || 'initial',
    pattern,
    style: {
      '--tile-tint': 'var(--pana-tint-' + color + ')',
      '--tile-ink': 'var(--pana-tint-on-' + color + ')',
    },
  }
}
