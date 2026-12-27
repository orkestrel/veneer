import type { MaybeRefOrGetter } from 'vue'

/**
 * Names the element an engine is built on, as a template ref, a getter, or the element itself, absent while Vue has not rendered it.
 *
 * @example
 * ```ts
 * const host: EngineHost<HTMLDivElement> = useTemplateRef<HTMLDivElement>('invite')
 * ```
 */
export type EngineHost<TElement extends HTMLElement> = MaybeRefOrGetter<TElement | null | undefined>
