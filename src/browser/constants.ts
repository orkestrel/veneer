/**
 * Names the classes the engine writes that no rule of Bootstrap's bundled sheet declares, keyed by hyphen segments.
 *
 * @remarks
 * `tests/fixtures/bootstrap/engine.json` marks each member `declared: false`: Bootstrap 5.3.8 adds `modal-open` to `document.body` while a modal shows (`node_modules/bootstrap/js/src/modal.js:116`) and adds `hide` to a hidden toast (`node_modules/bootstrap/js/src/toast.js:114`, deprecated in that source). Read every class a sheet rule declares from `CLASS_NAMES.bootstrap`, never from this group. Every group is frozen.
 *
 * @example
 * ```ts
 * UNDECLARED_CLASS_NAMES.modal.open // 'modal-open'
 * UNDECLARED_CLASS_NAMES.hide // 'hide'
 * ```
 */
export const UNDECLARED_CLASS_NAMES = /* @__PURE__ */ Object.freeze({
	hide: 'hide' as const,
	modal: /* @__PURE__ */ Object.freeze({
		open: 'modal-open' as const,
	}),
})
