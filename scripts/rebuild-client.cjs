// Rebuild the patched client bundle from the installed DSH workspace UI package.
// Run with ELECTRON_RUN_AS_NODE=1 and the DSH Electron executable so that
// app.asar paths are readable. The source package defaults to the sibling
// @deepseek-ai/dsh-client-ui-workspace package of DSH_INSTALL_DIR; pass a path
// as the first argument to override.
const fs = require('node:fs')
const path = require('node:path')

const PKG = 'dsh-session-filter-counts'
const OLD = '@deepseek-ai/dsh-client-ui-workspace'
const OUT = path.resolve(__dirname, '..')
const sourceArg = process.argv[2] ?? (
  process.env.DSH_INSTALL_DIR === undefined
    ? undefined
    : path.resolve(process.env.DSH_INSTALL_DIR, '..', 'dsh-client-ui-workspace')
)
if (sourceArg === undefined) {
  console.error('usage: rebuild-client.cjs [path/to/@deepseek-ai/dsh-client-ui-workspace]')
  process.exit(2)
}
const SRC = path.resolve(sourceArg)
const sourceManifest = JSON.parse(fs.readFileSync(path.join(SRC, 'package.json'), 'utf8'))
if (sourceManifest.name !== OLD) {
  throw new Error('source package is ' + sourceManifest.name + ', expected ' + OLD)
}
const targetManifest = JSON.parse(fs.readFileSync(path.join(OUT, 'package.json'), 'utf8'))
if (targetManifest.name !== PKG) {
  throw new Error('unexpected target package: ' + targetManifest.name)
}
console.log('source:', sourceManifest.name + '@' + sourceManifest.version)
if (sourceManifest.version !== '0.2.2-rc.5') {
  console.warn('warning: this rewrite is tuned for ' + OLD + '@0.2.2-rc.5; anchors may need updates for ' + sourceManifest.version)
}

function replaceOnce(text, from, to, label) {
  const index = text.indexOf(from)
  if (index === -1) throw new Error('anchor not found: ' + label)
  if (text.indexOf(from, index + 1) !== -1) throw new Error('anchor not unique: ' + label)
  return text.slice(0, index) + to + text.slice(index + from.length)
}

function replaceExactCount(text, from, to, expected, label) {
  let count = 0
  let index = -1
  while ((index = text.indexOf(from, index + 1)) !== -1) count++
  if (count !== expected) throw new Error(label + ': expected ' + expected + ' occurrences, found ' + count)
  return text.split(from).join(to)
}

// 1. Copy the runtime bundle and readable sources.
fs.mkdirSync(path.join(OUT, 'lib'), { recursive: true })
fs.copyFileSync(path.join(SRC, 'lib', 'client.js'), path.join(OUT, 'lib', 'client.js'))
function copyTree(from, to) {
  fs.mkdirSync(to, { recursive: true })
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name)
    const target = path.join(to, entry.name)
    if (entry.isDirectory()) copyTree(source, target)
    else fs.writeFileSync(target, fs.readFileSync(source))
  }
}
fs.rmSync(path.join(OUT, 'src'), { recursive: true, force: true })
copyTree(path.join(SRC, 'src'), path.join(OUT, 'src'))

// 2. Patch the built client bundle.
let client = fs.readFileSync(path.join(OUT, 'lib', 'client.js'), 'utf8')
const oldNameCount = client.split(OLD).length - 1
if (oldNameCount === 0) throw new Error('source bundle does not reference ' + OLD)
client = replaceExactCount(client, OLD, PKG, oldNameCount, 'module id/style tags')
client = client.replace(/\n\/\/# sourceMappingURL=client\.js\.map\s*$/, '\n')

const countLabelHelper = 'function viewOptionCountLabel(text,count,selected){return(0,react_jsx_runtime.jsxs)(`span`,{style:{display:`flex`,alignItems:`center`,justifyContent:`space-between`,gap:`12px`,width:`100%`,paddingInlineEnd:selected?void 0:`20px`},children:[(0,react_jsx_runtime.jsx)(`span`,{style:{minWidth:0,overflow:`hidden`,textOverflow:`ellipsis`,whiteSpace:`nowrap`},children:text}),(0,react_jsx_runtime.jsx)(`span`,{style:{flex:`none`,color:`var(--dsw-alias-label-secondary)`,fontVariantNumeric:`tabular-nums`},children:count})]})}'
client = replaceOnce(
  client,
  'function ViewOptionsMenu({groupBy,orderBy,archivedFilter,onGroupPick,onOrderPick,onArchivedFilterPick,t}){',
  countLabelHelper + 'function ViewOptionsMenu({groupBy,orderBy,archivedFilter,counts,onGroupPick,onOrderPick,onArchivedFilterPick,t}){',
  'ViewOptionsMenu destructuring',
)
client = replaceOnce(
  client,
  'const flatMemberIds=(0,react.useMemo)(()=>sessionMemberIds(list),[list]);',
  'const flatMemberIds=(0,react.useMemo)(()=>sessionMemberIds(list),[list]);const sessionCounts=(0,react.useMemo)(()=>({default:visibleSessionIds(list,archivedSessionIds,`default`).length,show:visibleSessionIds(list,archivedSessionIds,`show`).length,only:visibleSessionIds(list,archivedSessionIds,`only`).length}),[list,archivedSessionIds]);',
  'WorkspaceBrowser counts',
)
client = replaceOnce(
  client,
  '{id:`hide-archived`,label:t(`viewOptions.hideArchived`),',
  '{id:`hide-archived`,label:viewOptionCountLabel(t(`viewOptions.hideArchived`),t(`viewOptions.count`,{n:counts.default}),archivedFilter===`default`),',
  'hide-archived label',
)
client = replaceOnce(
  client,
  '{id:`show-archived`,label:t(`viewOptions.showArchived`),',
  '{id:`show-archived`,label:viewOptionCountLabel(t(`viewOptions.showArchived`),t(`viewOptions.count`,{n:counts.show}),archivedFilter===`show`),',
  'show-archived label',
)
client = replaceOnce(
  client,
  '{id:`only-archived`,label:t(`viewOptions.onlyArchived`),',
  '{id:`only-archived`,label:viewOptionCountLabel(t(`viewOptions.onlyArchived`),t(`viewOptions.count`,{n:counts.only}),archivedFilter===`only`),',
  'only-archived label',
)
client = replaceOnce(
  client,
  '(ViewOptionsMenu,{groupBy,orderBy,archivedFilter,onGroupPick:actions.setGroupBy,',
  '(ViewOptionsMenu,{groupBy,orderBy,archivedFilter,counts:sessionCounts,onGroupPick:actions.setGroupBy,',
  'ViewOptionsMenu call',
)

const dictFormats = [
  ['仅显示已归档', '{n}个'],
  ['Archived only', '{n}'],
  ['アーカイブのみ', '{n}件'],
  ['Sólo archivado', '{n}'],
  ['Archivé uniquement', '{n}'],
  ['Nur archiviert', '{n}'],
  ['Только в архиве', '{n}'],
  ['Somente arquivado', '{n}'],
]
for (const [value, format] of dictFormats) {
  const from = '"viewOptions.onlyArchived":`' + value + '`,'
  const to = '"viewOptions.onlyArchived":`' + value + '`,"viewOptions.count":`' + format + '`,'
  client = replaceOnce(client, from, to, 'dictionary ' + value)
}

// 2b. Replace the standalone workspace plugin's entry point. The built-in
// plugin stays enabled and keeps owning the service, its other slots, and its
// store; this module only shadows the sidebar browser at a lower priority,
// reusing the built-in entry's store, injected callbacks, and child
// declarations. Labels use the plugin-owned workspaceCounts locale namespace.
const shadowApply = [
  'function applyShadow(ctx){',
  'ctx.effect(()=>ctx.locale.register("workspaceCounts",{zh,en,ja,es,fr,de,ru,pt}),"session-filter-counts: dictionaries");',
  'ctx.slots.inject("sidebar.workspaces",()=>{',
  'let shadowDispose;let shadowOptions;',
  'const sync=()=>{',
  'const entries=ctx.slots.entries("sidebar.workspaces");',
  'const builtIn=entries.find(entry=>entry.component!==WorkspaceBrowser',
  '&&entry.children!==void 0',
  '&&Object.prototype.hasOwnProperty.call(entry.children,"sidebar.workspaces.directoryFlow")',
  '&&entry.store!==void 0',
  '&&entry.inject!==void 0);',
  'if(builtIn===void 0){',
  'if(shadowDispose!==void 0){shadowDispose();shadowDispose=void 0;shadowOptions=void 0}',
  'return;',
  '}',
  'const options=builtIn;',
  'if(shadowDispose!==void 0&&shadowOptions===options)return;',
  'if(shadowDispose!==void 0)shadowDispose();',
  'shadowOptions=options;',
  'shadowDispose=ctx.slots.register({name:"sidebar.workspaces",priority:-100,store:options.store,inject:options.inject,locale:"workspaceCounts"},WorkspaceBrowser);',
  'const shadow=ctx.slots.entries("sidebar.workspaces").find(entry=>entry.component===WorkspaceBrowser&&entry.options!==void 0&&entry.options.priority===-100);',
  'if(shadow!==void 0)shadow.children=options.children;',
  '};',
  'sync();',
  'const off=ctx.slots.subscribe("sidebar.workspaces",sync);',
  'return()=>{off();if(shadowDispose!==void 0){shadowDispose();shadowDispose=void 0}};',
  '});',
  '}',
  'const shadowInject=["slots","locale"];',
].join('')
client = replaceOnce(
  client,
  'exports.apply=apply;exports.inject=inject;return module.exports}});',
  shadowApply + 'exports.apply=applyShadow;exports.inject=shadowInject;return module.exports}});',
  'module exports',
)
fs.writeFileSync(path.join(OUT, 'lib', 'client.js'), client)

// 3. Patch the readable source files to match the bundle.
let tsx = fs.readFileSync(path.join(OUT, 'src', 'client', 'rows', 'WorkspaceBrowser.tsx'), 'utf8')
tsx = replaceOnce(
  tsx,
  "  pinCurrentBlank, reconcileManualOrder, sessionMemberIds, UNGROUPED_KEY,\n} from '../tree.ts'",
  "  pinCurrentBlank, reconcileManualOrder, sessionMemberIds, UNGROUPED_KEY, visibleSessionIds,\n} from '../tree.ts'",
  'tree import',
)
const countLabelComponent = `/** Left label plus a right-aligned session count; reserve the selection-check column on unselected rows. */
function ViewOptionCountLabel({ text, count, selected }: {
  text: string
  count: string
  selected: boolean
}) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, width: '100%', paddingInlineEnd: selected ? undefined : 20 }}>
      <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{text}</span>
      <span style={{ flex: 'none', color: 'var(--dsw-alias-label-secondary)', fontVariantNumeric: 'tabular-nums' }}>{count}</span>
    </span>
  )
}

`
tsx = replaceOnce(tsx, 'function ViewOptionsMenu({', countLabelComponent + 'function ViewOptionsMenu({', 'count label component')
tsx = replaceOnce(
  tsx,
  'function ViewOptionsMenu({ groupBy, orderBy, archivedFilter, onGroupPick, onOrderPick, onArchivedFilterPick, t }: {\n  groupBy: SessionGroupBy\n  orderBy: SessionOrderBy\n  archivedFilter: ArchivedFilter\n',
  'function ViewOptionsMenu({ groupBy, orderBy, archivedFilter, counts, onGroupPick, onOrderPick, onArchivedFilterPick, t }: {\n  groupBy: SessionGroupBy\n  orderBy: SessionOrderBy\n  archivedFilter: ArchivedFilter\n  counts: Readonly<Record<ArchivedFilter, number>>\n',
  'ViewOptionsMenu props',
)
tsx = replaceOnce(
  tsx,
  "{ id: 'hide-archived', label: t('viewOptions.hideArchived'), icon: <IconArchiveOffOutlineRegular /> },",
  "{ id: 'hide-archived', label: <ViewOptionCountLabel text={t('viewOptions.hideArchived')} count={t('viewOptions.count', { n: counts.default })} selected={archivedFilter === 'default'} />, icon: <IconArchiveOffOutlineRegular /> },",
  'hide-archived TSX label',
)
tsx = replaceOnce(
  tsx,
  "{ id: 'show-archived', label: t('viewOptions.showArchived'), icon: <IconQueueOutlineRegular /> },",
  "{ id: 'show-archived', label: <ViewOptionCountLabel text={t('viewOptions.showArchived')} count={t('viewOptions.count', { n: counts.show })} selected={archivedFilter === 'show'} />, icon: <IconQueueOutlineRegular /> },",
  'show-archived TSX label',
)
tsx = replaceOnce(
  tsx,
  "{ id: 'only-archived', label: t('viewOptions.onlyArchived'), icon: <IconArchiveCheckOutlineRegular /> },",
  "{ id: 'only-archived', label: <ViewOptionCountLabel text={t('viewOptions.onlyArchived')} count={t('viewOptions.count', { n: counts.only })} selected={archivedFilter === 'only'} />, icon: <IconArchiveCheckOutlineRegular /> },",
  'only-archived TSX label',
)
tsx = replaceOnce(
  tsx,
  '  const flatMemberIds = useMemo(() => sessionMemberIds(list), [list])\n',
  "  const sessionCounts = useMemo<Record<ArchivedFilter, number>>(() => ({\n    default: visibleSessionIds(list, archivedSessionIds, 'default').length,\n    show: visibleSessionIds(list, archivedSessionIds, 'show').length,\n    only: visibleSessionIds(list, archivedSessionIds, 'only').length,\n  }), [list, archivedSessionIds])\n  const flatMemberIds = useMemo(() => sessionMemberIds(list), [list])\n",
  'WorkspaceBrowser TSX counts',
)
tsx = replaceOnce(
  tsx,
  '              archivedFilter={archivedFilter}\n              onGroupPick={actions.setGroupBy}',
  '              archivedFilter={archivedFilter}\n              counts={sessionCounts}\n              onGroupPick={actions.setGroupBy}',
  'WorkspaceBrowser TSX call',
)
fs.writeFileSync(path.join(OUT, 'src', 'client', 'rows', 'WorkspaceBrowser.tsx'), tsx)

let locales = fs.readFileSync(path.join(OUT, 'src', 'client', 'locales.ts'), 'utf8')
const sourceFormats = [
  ['仅显示已归档', '{n}个'],
  ['Archived only', '{n}'],
  ['アーカイブのみ', '{n}件'],
  ['Sólo archivado', '{n}'],
  ['Archivé uniquement', '{n}'],
  ['Nur archiviert', '{n}'],
  ['Только в архиве', '{n}'],
  ['Somente arquivado', '{n}'],
]
for (const [value, format] of sourceFormats) {
  const from = "  'viewOptions.onlyArchived': '" + value + "',\n"
  const to = "  'viewOptions.onlyArchived': '" + value + "',\n  'viewOptions.count': '" + format + "',\n"
  locales = replaceOnce(locales, from, to, 'source dictionary ' + value)
}
fs.writeFileSync(path.join(OUT, 'src', 'client', 'locales.ts'), locales)

const shadowIndex = `/**
 * Browser half of dsh-session-filter-counts.
 *
 * The built-in @deepseek-ai/dsh-client-ui-workspace plugin stays enabled. This
 * plugin only fills the same sidebar.workspaces single slot at a lower
 * priority, reusing the built-in entry's store, injected callbacks, and child
 * declarations. Its labels use a plugin-owned locale namespace (workspaceCounts)
 * so the built-in workspace namespace stays untouched. The slot registry renders
 * the lowest priority occupant and keeps all of the built-in plugin's services,
 * child slot declarations, and other entries.
 */
import type { Context } from '@deepseek-ai/cordis'
import { WorkspaceBrowser } from './rows/WorkspaceBrowser.tsx'
import { zh, en, ja, es, fr, de, ru, pt } from './locales.ts'

/** Required client services. */
export const inject = ['slots', 'locale']

interface SlotEntry {
  readonly component: unknown
  readonly options: { readonly priority?: number }
  children?: Record<string, unknown>
  readonly store?: unknown
  readonly inject?: unknown
  readonly locale?: string
}

interface SlotsService {
  inject(name: string, run: () => (() => void) | void): void
  entries(name: string): readonly SlotEntry[]
  subscribe(name: string, listener: () => void): () => void
  register(options: Record<string, unknown>, component: unknown): () => void
}

/**
 * Shadow the built-in sidebar browser once its entry exists.
 * @param ctx - client root context.
 */
export function apply(ctx: Context): void {
  const locale = ctx.get('locale') as unknown as {
    register(ns: string, locale: string, dict: Record<string, string>): () => void
  }
  ctx.effect(() => {
    const dictionaries: Record<string, Record<string, string>> = { zh, en, ja, es, fr, de, ru, pt }
    const disposers = Object.entries(dictionaries).map(([language, dict]) =>
      locale.register('workspaceCounts', language, dict))
    return () => { for (const dispose of disposers) dispose() }
  }, 'session-filter-counts: dictionaries')
  const slots = ctx.get('slots') as unknown as SlotsService
  slots.inject('sidebar.workspaces', () => {
    let shadowDispose: (() => void) | undefined
    let shadowOptions: SlotEntry['options'] | undefined
    const sync = (): void => {
      const builtIn = slots.entries('sidebar.workspaces').find(entry =>
        entry.component !== WorkspaceBrowser
        && entry.children !== undefined
        && Object.hasOwn(entry.children, 'sidebar.workspaces.directoryFlow')
        && entry.store !== undefined
        && entry.inject !== undefined)
      if (builtIn === undefined) {
        if (shadowDispose !== undefined) {
          shadowDispose()
          shadowDispose = undefined
          shadowOptions = undefined
        }
        return
      }
      const options = builtIn
      if (shadowDispose !== undefined && shadowOptions === options) return
      if (shadowDispose !== undefined) shadowDispose()
      shadowOptions = options
      shadowDispose = slots.register({
        name: 'sidebar.workspaces',
        priority: -100,
        store: options.store,
        inject: options.inject,
        locale: 'workspaceCounts',
      }, WorkspaceBrowser)
      // Slot children may be declared once. Reuse the built-in entry's
      // declared children on the shadow entry so renderSlot() stays available.
      const shadow = slots.entries('sidebar.workspaces').find(entry =>
        entry.component === WorkspaceBrowser && entry.options.priority === -100)
      if (shadow !== undefined) shadow.children = options.children
    }
    sync()
    const off = slots.subscribe('sidebar.workspaces', sync)
    return () => {
      off()
      if (shadowDispose !== undefined) {
        shadowDispose()
        shadowDispose = undefined
      }
    }
  })
}
`
fs.writeFileSync(path.join(OUT, 'src', 'client', 'index.ts'), shadowIndex)

console.log('built', OUT)
console.log('client.js bytes:', fs.statSync(path.join(OUT, 'lib', 'client.js')).size)
