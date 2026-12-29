import type { ShallowRef } from 'vue'
import type { ComponentContract, VeneerInterface } from '@src/browser'
import type { EngineHost } from './types.js'
import { destroyComponent, matchesDestroyedComponent } from '@src/browser'
import {
	computed,
	getCurrentScope,
	onActivated,
	onDeactivated,
	onMounted,
	shallowReadonly,
	shallowRef,
	toValue,
	watch,
} from 'vue'

/**
 * Constructs an engine or a scope on a host after Vue renders it, and ends it when the host leaves, is replaced, or its component unmounts or deactivates.
 *
 * @remarks
 * Call it in `setup`, before the first `await`. `create` runs one time for each element the host
 * names, and no reactive read inside it builds the engine again: change the `key` of the host to
 * build one with other options. A component that `KeepAlive` activates again builds another engine
 * on its element. An engine that is shown when it ends releases its backdrop, its scroll lock, and
 * its focus trap, and dispatches no `hidden` event. An error in `create` reaches the error handler
 * of Vue, and the ref stays `undefined`. The ref is readonly at run time. A scope boots the hosts
 * that its root holds when `create` runs: call its `start` for a component that Vue renders later.
 *
 * @param host - Element that Vue renders, as a ref, a getter, or the element itself.
 * @param create - Constructs the engine on the rendered element.
 * @returns A readonly ref to the live engine, `undefined` while there is none.
 * @example
 * ```ts
 * const host = useTemplateRef<HTMLDivElement>('invite')
 * const modal = useEngine(host, (element) => createBootstrapModal(element))
 * modal.value // undefined in `setup`, and the modal after Vue renders the host
 * ```
 */
export function useEngine<
	TElement extends HTMLElement,
	TEngine extends ComponentContract | VeneerInterface,
>(
	host: EngineHost<TElement>,
	create: (element: TElement) => TEngine,
): Readonly<ShallowRef<TEngine | undefined>> {
	const scope = getCurrentScope()
	const engine = shallowRef<TEngine>()
	const held = shallowRef<TElement>()
	const active = shallowRef(false)
	const target = computed(() => (active.value ? (toValue(host) ?? undefined) : undefined))
	onMounted(() => {
		active.value = true
	})
	onActivated(() => {
		active.value = true
	})
	onDeactivated(() => {
		active.value = false
	})
	// The engine ends with the element it holds, and the scope of the component runs the same cleanup.
	watch(
		held,
		(element, _previous, onCleanup) => {
			if (element === undefined) return
			onCleanup(() => {
				const built = engine.value
				if (built === undefined) return
				engine.value = undefined
				if ('element' in built) destroyComponent(built)
				else built.destroy()
			})
		},
		{ flush: 'sync' },
	)
	// A `Suspense` that waits holds every `post` watcher, so the element leaves in a `pre` one.
	watch(
		[target, held],
		([element, current]) => {
			if (current !== undefined && element !== current) held.value = undefined
		},
		{ flush: 'pre' },
	)
	// Follows the held element too, because a `Suspense` that turns back drops the job of its wait.
	watch(
		[target, held],
		([element, current]) => {
			if (element === undefined || current !== undefined) return
			held.value = element
			const built = create(element)
			// A `create` that ends its scope or changes its host leaves no live engine behind.
			if (scope?.active === false || target.value !== element) {
				held.value = undefined
				if ('element' in built) destroyComponent(built)
				else built.destroy()
				return
			}
			engine.value = built
		},
		{ flush: 'post' },
	)
	return shallowReadonly(engine)
}

/**
 * Reads a value from a live engine after its construction and after each named event on its host.
 *
 * @remarks
 * Call it in `setup`, before the first `await`. The ref follows the engine: it holds `undefined`
 * while there is no engine, and returns to `undefined` when `useEngine` ends one. The ref is
 * readonly at run time. An error of the first `read` reaches the error handler of Vue, and the
 * listeners stay bound so a later event reads again. An error of a later `read` reaches the page as
 * from any listener. A hook in `options.on` runs before the ref changes. An engine that other code
 * ends dispatches no event, and any later event on the host writes nothing, so the ref keeps the
 * last value. End an engine by removing its host, never by its own `destroy()` or `dispose()`.
 *
 * @param engine - Ref that `useEngine` returned.
 * @param events - Names of the events that change the value.
 * @param read - Reads the value from the engine.
 * @returns A readonly ref to the value, `undefined` while there is no engine.
 * @example
 * ```ts
 * const shown = useEngineValue(
 * 	modal,
 * 	[BOOTSTRAP_MODAL_EVENTS.shown, BOOTSTRAP_MODAL_EVENTS.hidden],
 * 	(engine) => engine.isShown(),
 * )
 * ```
 */
export function useEngineValue<TEngine extends ComponentContract, TValue>(
	engine: Readonly<ShallowRef<TEngine | undefined>>,
	events: readonly string[],
	read: (engine: TEngine) => TValue,
): Readonly<ShallowRef<TValue | undefined>> {
	const value = shallowRef<TValue>()
	watch(
		engine,
		(current, _previous, onCleanup) => {
			if (current === undefined || matchesDestroyedComponent(current)) return
			const lifetime = new AbortController()
			onCleanup(() => {
				lifetime.abort()
				value.value = undefined
			})
			for (const event of events) {
				current.element.addEventListener(
					event,
					() => {
						if (matchesDestroyedComponent(current)) return
						const answer = read(current)
						// A `read` that ends its engine leaves no value behind.
						if (!lifetime.signal.aborted && !matchesDestroyedComponent(current))
							value.value = answer
					},
					{ signal: lifetime.signal },
				)
			}
			const answer = read(current)
			// A `read` that ends its engine leaves no value behind.
			if (!lifetime.signal.aborted && !matchesDestroyedComponent(current)) value.value = answer
		},
		// The value and the engine change together, so no render sees one without the other.
		{ immediate: true, flush: 'sync' },
	)
	return shallowReadonly(value)
}
