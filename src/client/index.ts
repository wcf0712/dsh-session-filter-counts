/**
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
