/**
 * Names custom properties by joining each key path with hyphens after its group prefix, omitting `base` keys.
 *
 * @remarks
 * The `bootstrap` group holds the `--bs-*` names of Bootstrap 5.3.8's combined `:root, [data-bs-theme=light]` block.
 * Every group is frozen.
 *
 * @example
 * ```ts
 * TOKEN_NAMES.bootstrap.primary.base // '--bs-primary'
 * TOKEN_NAMES.bootstrap.primary.bg.subtle // '--bs-primary-bg-subtle'
 * ```
 */
export const TOKEN_NAMES = Object.freeze({
	bootstrap: Object.freeze({
		blue: '--bs-blue',
		indigo: '--bs-indigo',
		purple: '--bs-purple',
		pink: '--bs-pink',
		red: '--bs-red',
		orange: '--bs-orange',
		yellow: '--bs-yellow',
		green: '--bs-green',
		teal: '--bs-teal',
		cyan: '--bs-cyan',
		black: Object.freeze({
			base: '--bs-black',
			rgb: '--bs-black-rgb',
		} as const),
		white: Object.freeze({
			base: '--bs-white',
			rgb: '--bs-white-rgb',
		} as const),
		gray: Object.freeze({
			base: '--bs-gray',
			dark: '--bs-gray-dark',
			100: '--bs-gray-100',
			200: '--bs-gray-200',
			300: '--bs-gray-300',
			400: '--bs-gray-400',
			500: '--bs-gray-500',
			600: '--bs-gray-600',
			700: '--bs-gray-700',
			800: '--bs-gray-800',
			900: '--bs-gray-900',
		} as const),
		primary: Object.freeze({
			base: '--bs-primary',
			rgb: '--bs-primary-rgb',
			text: Object.freeze({
				emphasis: '--bs-primary-text-emphasis',
			} as const),
			bg: Object.freeze({
				subtle: '--bs-primary-bg-subtle',
			} as const),
			border: Object.freeze({
				subtle: '--bs-primary-border-subtle',
			} as const),
		} as const),
		secondary: Object.freeze({
			base: '--bs-secondary',
			rgb: '--bs-secondary-rgb',
			text: Object.freeze({
				emphasis: '--bs-secondary-text-emphasis',
			} as const),
			bg: Object.freeze({
				subtle: '--bs-secondary-bg-subtle',
				base: '--bs-secondary-bg',
				rgb: '--bs-secondary-bg-rgb',
			} as const),
			border: Object.freeze({
				subtle: '--bs-secondary-border-subtle',
			} as const),
			color: Object.freeze({
				base: '--bs-secondary-color',
				rgb: '--bs-secondary-color-rgb',
			} as const),
		} as const),
		success: Object.freeze({
			base: '--bs-success',
			rgb: '--bs-success-rgb',
			text: Object.freeze({
				emphasis: '--bs-success-text-emphasis',
			} as const),
			bg: Object.freeze({
				subtle: '--bs-success-bg-subtle',
			} as const),
			border: Object.freeze({
				subtle: '--bs-success-border-subtle',
			} as const),
		} as const),
		info: Object.freeze({
			base: '--bs-info',
			rgb: '--bs-info-rgb',
			text: Object.freeze({
				emphasis: '--bs-info-text-emphasis',
			} as const),
			bg: Object.freeze({
				subtle: '--bs-info-bg-subtle',
			} as const),
			border: Object.freeze({
				subtle: '--bs-info-border-subtle',
			} as const),
		} as const),
		warning: Object.freeze({
			base: '--bs-warning',
			rgb: '--bs-warning-rgb',
			text: Object.freeze({
				emphasis: '--bs-warning-text-emphasis',
			} as const),
			bg: Object.freeze({
				subtle: '--bs-warning-bg-subtle',
			} as const),
			border: Object.freeze({
				subtle: '--bs-warning-border-subtle',
			} as const),
		} as const),
		danger: Object.freeze({
			base: '--bs-danger',
			rgb: '--bs-danger-rgb',
			text: Object.freeze({
				emphasis: '--bs-danger-text-emphasis',
			} as const),
			bg: Object.freeze({
				subtle: '--bs-danger-bg-subtle',
			} as const),
			border: Object.freeze({
				subtle: '--bs-danger-border-subtle',
			} as const),
		} as const),
		light: Object.freeze({
			base: '--bs-light',
			rgb: '--bs-light-rgb',
			text: Object.freeze({
				emphasis: '--bs-light-text-emphasis',
			} as const),
			bg: Object.freeze({
				subtle: '--bs-light-bg-subtle',
			} as const),
			border: Object.freeze({
				subtle: '--bs-light-border-subtle',
			} as const),
		} as const),
		dark: Object.freeze({
			base: '--bs-dark',
			rgb: '--bs-dark-rgb',
			text: Object.freeze({
				emphasis: '--bs-dark-text-emphasis',
			} as const),
			bg: Object.freeze({
				subtle: '--bs-dark-bg-subtle',
			} as const),
			border: Object.freeze({
				subtle: '--bs-dark-border-subtle',
			} as const),
		} as const),
		font: Object.freeze({
			sans: Object.freeze({
				serif: '--bs-font-sans-serif',
			} as const),
			monospace: '--bs-font-monospace',
		} as const),
		gradient: '--bs-gradient',
		body: Object.freeze({
			font: Object.freeze({
				family: '--bs-body-font-family',
				size: '--bs-body-font-size',
				weight: '--bs-body-font-weight',
			} as const),
			line: Object.freeze({
				height: '--bs-body-line-height',
			} as const),
			color: Object.freeze({
				base: '--bs-body-color',
				rgb: '--bs-body-color-rgb',
			} as const),
			bg: Object.freeze({
				base: '--bs-body-bg',
				rgb: '--bs-body-bg-rgb',
			} as const),
		} as const),
		emphasis: Object.freeze({
			color: Object.freeze({
				base: '--bs-emphasis-color',
				rgb: '--bs-emphasis-color-rgb',
			} as const),
		} as const),
		tertiary: Object.freeze({
			color: Object.freeze({
				base: '--bs-tertiary-color',
				rgb: '--bs-tertiary-color-rgb',
			} as const),
			bg: Object.freeze({
				base: '--bs-tertiary-bg',
				rgb: '--bs-tertiary-bg-rgb',
			} as const),
		} as const),
		heading: Object.freeze({
			color: '--bs-heading-color',
		} as const),
		link: Object.freeze({
			color: Object.freeze({
				base: '--bs-link-color',
				rgb: '--bs-link-color-rgb',
			} as const),
			decoration: '--bs-link-decoration',
			hover: Object.freeze({
				color: Object.freeze({
					base: '--bs-link-hover-color',
					rgb: '--bs-link-hover-color-rgb',
				} as const),
			} as const),
		} as const),
		code: Object.freeze({
			color: '--bs-code-color',
		} as const),
		highlight: Object.freeze({
			color: '--bs-highlight-color',
			bg: '--bs-highlight-bg',
		} as const),
		border: Object.freeze({
			width: '--bs-border-width',
			style: '--bs-border-style',
			color: Object.freeze({
				base: '--bs-border-color',
				translucent: '--bs-border-color-translucent',
			} as const),
			radius: Object.freeze({
				base: '--bs-border-radius',
				sm: '--bs-border-radius-sm',
				lg: '--bs-border-radius-lg',
				xl: '--bs-border-radius-xl',
				xxl: '--bs-border-radius-xxl',
				'2xl': '--bs-border-radius-2xl',
				pill: '--bs-border-radius-pill',
			} as const),
		} as const),
		box: Object.freeze({
			shadow: Object.freeze({
				base: '--bs-box-shadow',
				sm: '--bs-box-shadow-sm',
				lg: '--bs-box-shadow-lg',
				inset: '--bs-box-shadow-inset',
			} as const),
		} as const),
		focus: Object.freeze({
			ring: Object.freeze({
				width: '--bs-focus-ring-width',
				opacity: '--bs-focus-ring-opacity',
				color: '--bs-focus-ring-color',
			} as const),
		} as const),
		form: Object.freeze({
			valid: Object.freeze({
				color: '--bs-form-valid-color',
				border: Object.freeze({
					color: '--bs-form-valid-border-color',
				} as const),
			} as const),
			invalid: Object.freeze({
				color: '--bs-form-invalid-color',
				border: Object.freeze({
					color: '--bs-form-invalid-border-color',
				} as const),
			} as const),
		} as const),
	} as const),
} as const)
