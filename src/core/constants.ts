/**
 * Names every canonical custom property the shipped cascade declares, grouped by surface and by
 * the scale or role each name paints.
 *
 * @remarks
 * `veneer` holds the `--vn-*` tree. `bootstrap` holds the Bootstrap `:root` `--bs-*` names. A path
 * is its name under that surface's prefix, so `TOKEN_NAMES.veneer.color.primary.subtle` is
 * `--vn-color-primary-subtle`. The registry holds names alone; each CSS face's `_tokens.scss`
 * holds values. Theme packs under `themes/` retune those tokens. Every group is frozen.
 *
 * @example
 * ```ts
 * TOKEN_NAMES.veneer.color.primary.base // '--vn-color-primary-base'
 * TOKEN_NAMES.bootstrap.color.primary.base // '--bs-primary'
 * ```
 */
export const TOKEN_NAMES = Object.freeze({
	veneer: Object.freeze({
		factor: Object.freeze({
			density: '--vn-factor-density',
			radius: '--vn-factor-radius',
			elevation: '--vn-factor-elevation',
			motion: '--vn-factor-motion',
		} as const),
		palette: Object.freeze({
			blue: '--vn-palette-blue',
			indigo: '--vn-palette-indigo',
			purple: '--vn-palette-purple',
			pink: '--vn-palette-pink',
			red: '--vn-palette-red',
			orange: '--vn-palette-orange',
			yellow: '--vn-palette-yellow',
			green: '--vn-palette-green',
			teal: '--vn-palette-teal',
			cyan: '--vn-palette-cyan',
			black: Object.freeze({
				base: '--vn-palette-black-base',
				rgb: '--vn-palette-black-rgb',
			} as const),
			white: Object.freeze({
				base: '--vn-palette-white-base',
				rgb: '--vn-palette-white-rgb',
			} as const),
		} as const),
		gray: Object.freeze({
			100: '--vn-gray-100',
			200: '--vn-gray-200',
			300: '--vn-gray-300',
			400: '--vn-gray-400',
			500: '--vn-gray-500',
			600: '--vn-gray-600',
			700: '--vn-gray-700',
			800: '--vn-gray-800',
			900: '--vn-gray-900',
		} as const),
		color: Object.freeze({
			primary: Object.freeze({
				base: '--vn-color-primary-base',
				rgb: '--vn-color-primary-rgb',
				subtle: '--vn-color-primary-subtle',
				emphasis: '--vn-color-primary-emphasis',
				border: '--vn-color-primary-border',
			} as const),
			secondary: Object.freeze({
				base: '--vn-color-secondary-base',
				rgb: '--vn-color-secondary-rgb',
				subtle: '--vn-color-secondary-subtle',
				emphasis: '--vn-color-secondary-emphasis',
				border: '--vn-color-secondary-border',
			} as const),
			tertiary: Object.freeze({
				base: '--vn-color-tertiary-base',
				rgb: '--vn-color-tertiary-rgb',
				subtle: '--vn-color-tertiary-subtle',
				emphasis: '--vn-color-tertiary-emphasis',
				border: '--vn-color-tertiary-border',
			} as const),
			success: Object.freeze({
				base: '--vn-color-success-base',
				rgb: '--vn-color-success-rgb',
				subtle: '--vn-color-success-subtle',
				emphasis: '--vn-color-success-emphasis',
				border: '--vn-color-success-border',
			} as const),
			info: Object.freeze({
				base: '--vn-color-info-base',
				rgb: '--vn-color-info-rgb',
				subtle: '--vn-color-info-subtle',
				emphasis: '--vn-color-info-emphasis',
				border: '--vn-color-info-border',
			} as const),
			warning: Object.freeze({
				base: '--vn-color-warning-base',
				rgb: '--vn-color-warning-rgb',
				subtle: '--vn-color-warning-subtle',
				emphasis: '--vn-color-warning-emphasis',
				border: '--vn-color-warning-border',
			} as const),
			danger: Object.freeze({
				base: '--vn-color-danger-base',
				rgb: '--vn-color-danger-rgb',
				subtle: '--vn-color-danger-subtle',
				emphasis: '--vn-color-danger-emphasis',
				border: '--vn-color-danger-border',
			} as const),
			light: Object.freeze({
				base: '--vn-color-light-base',
				rgb: '--vn-color-light-rgb',
				subtle: '--vn-color-light-subtle',
				emphasis: '--vn-color-light-emphasis',
				border: '--vn-color-light-border',
			} as const),
			dark: Object.freeze({
				base: '--vn-color-dark-base',
				rgb: '--vn-color-dark-rgb',
				subtle: '--vn-color-dark-subtle',
				emphasis: '--vn-color-dark-emphasis',
				border: '--vn-color-dark-border',
			} as const),
		} as const),
		text: Object.freeze({
			body: Object.freeze({
				base: '--vn-text-body-base',
				rgb: '--vn-text-body-rgb',
			} as const),
			emphasis: Object.freeze({
				base: '--vn-text-emphasis-base',
				rgb: '--vn-text-emphasis-rgb',
			} as const),
			secondary: '--vn-text-secondary',
			tertiary: '--vn-text-tertiary',
			muted: '--vn-text-muted',
			heading: '--vn-text-heading',
			code: '--vn-text-code',
			mark: '--vn-text-mark',
		} as const),
		surface: Object.freeze({
			body: Object.freeze({
				base: '--vn-surface-body-base',
				rgb: '--vn-surface-body-rgb',
			} as const),
			raised: '--vn-surface-raised',
			secondary: Object.freeze({
				base: '--vn-surface-secondary-base',
				rgb: '--vn-surface-secondary-rgb',
			} as const),
			tertiary: Object.freeze({
				base: '--vn-surface-tertiary-base',
				rgb: '--vn-surface-tertiary-rgb',
			} as const),
			mark: '--vn-surface-mark',
			code: '--vn-surface-code',
			gradient: '--vn-surface-gradient',
		} as const),
		link: Object.freeze({
			base: '--vn-link-base',
			rgb: '--vn-link-rgb',
			hover: Object.freeze({
				base: '--vn-link-hover-base',
				rgb: '--vn-link-hover-rgb',
			} as const),
			decoration: '--vn-link-decoration',
		} as const),
		border: Object.freeze({
			width: '--vn-border-width',
			style: '--vn-border-style',
			color: '--vn-border-color',
			translucent: '--vn-border-translucent',
		} as const),
		radius: Object.freeze({
			small: '--vn-radius-small',
			base: '--vn-radius-base',
			large: '--vn-radius-large',
			xlarge: '--vn-radius-xlarge',
			xxlarge: '--vn-radius-xxlarge',
			pill: '--vn-radius-pill',
		} as const),
		space: Object.freeze({
			1: '--vn-space-1',
			2: '--vn-space-2',
			3: '--vn-space-3',
			4: '--vn-space-4',
			5: '--vn-space-5',
			6: '--vn-space-6',
			7: '--vn-space-7',
			8: '--vn-space-8',
			12: '--vn-space-12',
			24: '--vn-space-24',
		} as const),
		font: Object.freeze({
			sans: '--vn-font-sans',
			mono: Object.freeze({
				base: '--vn-font-mono-base',
				short: '--vn-font-mono-short',
			} as const),
		} as const),
		size: Object.freeze({
			1: '--vn-size-1',
			2: '--vn-size-2',
			3: '--vn-size-3',
			4: '--vn-size-4',
			5: '--vn-size-5',
			6: '--vn-size-6',
			7: '--vn-size-7',
			8: '--vn-size-8',
		} as const),
		display: Object.freeze({
			1: '--vn-display-1',
			2: '--vn-display-2',
			3: '--vn-display-3',
			4: '--vn-display-4',
			5: '--vn-display-5',
			6: '--vn-display-6',
		} as const),
		line: Object.freeze({
			body: '--vn-line-body',
			heading: '--vn-line-heading',
			code: '--vn-line-code',
		} as const),
		weight: Object.freeze({
			body: '--vn-weight-body',
			heading: '--vn-weight-heading',
		} as const),
		shadow: Object.freeze({
			1: '--vn-shadow-1',
			2: '--vn-shadow-2',
			3: '--vn-shadow-3',
			inset: '--vn-shadow-inset',
		} as const),
		motion: Object.freeze({
			feedback: '--vn-motion-feedback',
			panel: '--vn-motion-panel',
		} as const),
		ease: Object.freeze({
			standard: '--vn-ease-standard',
			out: '--vn-ease-out',
			panel: '--vn-ease-panel',
		} as const),
		focus: Object.freeze({
			width: '--vn-focus-width',
			opacity: '--vn-focus-opacity',
			color: '--vn-focus-color',
			highlight: '--vn-focus-highlight',
			reset: '--vn-focus-reset',
		} as const),
		state: Object.freeze({
			mixer: '--vn-state-mixer',
			hover: '--vn-state-hover',
			active: '--vn-state-active',
			stripe: '--vn-state-stripe',
		} as const),
		button: Object.freeze({
			opacity: '--vn-button-opacity',
			shadow: '--vn-button-shadow',
			transparent: '--vn-button-transparent',
			face: '--vn-button-face',
			text: '--vn-button-text',
			highlight: '--vn-button-highlight',
			disabled: '--vn-button-disabled',
		} as const),
		form: Object.freeze({
			valid: '--vn-form-valid',
			invalid: '--vn-form-invalid',
		} as const),
		breakpoint: Object.freeze({
			xs: '--vn-breakpoint-xs',
			sm: '--vn-breakpoint-sm',
			md: '--vn-breakpoint-md',
			lg: '--vn-breakpoint-lg',
			xl: '--vn-breakpoint-xl',
			xxl: '--vn-breakpoint-xxl',
		} as const),
		container: Object.freeze({
			sm: '--vn-container-sm',
			md: '--vn-container-md',
			lg: '--vn-container-lg',
			xl: '--vn-container-xl',
			xxl: '--vn-container-xxl',
		} as const),
		gutter: Object.freeze({
			x: '--vn-gutter-x',
			y: '--vn-gutter-y',
		} as const),
		gap: Object.freeze({
			0: '--vn-gap-0',
			1: '--vn-gap-1',
			2: '--vn-gap-2',
			3: '--vn-gap-3',
			4: '--vn-gap-4',
			5: '--vn-gap-5',
		} as const),
		stack: Object.freeze({
			dropdown: '--vn-stack-dropdown',
			sticky: '--vn-stack-sticky',
			fixed: '--vn-stack-fixed',
			drawer: Object.freeze({
				backdrop: '--vn-stack-drawer-backdrop',
				base: '--vn-stack-drawer-base',
			} as const),
			dialog: Object.freeze({
				backdrop: '--vn-stack-dialog-backdrop',
				base: '--vn-stack-dialog-base',
			} as const),
			popover: '--vn-stack-popover',
			hint: '--vn-stack-hint',
			toast: '--vn-stack-toast',
		} as const),
	} as const),
	bootstrap: Object.freeze({
		palette: Object.freeze({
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
		color: Object.freeze({
			primary: Object.freeze({
				base: '--bs-primary',
				rgb: '--bs-primary-rgb',
				subtle: '--bs-primary-bg-subtle',
				emphasis: '--bs-primary-text-emphasis',
				border: '--bs-primary-border-subtle',
			} as const),
			secondary: Object.freeze({
				base: '--bs-secondary',
				rgb: '--bs-secondary-rgb',
				subtle: '--bs-secondary-bg-subtle',
				emphasis: '--bs-secondary-text-emphasis',
				border: '--bs-secondary-border-subtle',
			} as const),
			success: Object.freeze({
				base: '--bs-success',
				rgb: '--bs-success-rgb',
				subtle: '--bs-success-bg-subtle',
				emphasis: '--bs-success-text-emphasis',
				border: '--bs-success-border-subtle',
			} as const),
			info: Object.freeze({
				base: '--bs-info',
				rgb: '--bs-info-rgb',
				subtle: '--bs-info-bg-subtle',
				emphasis: '--bs-info-text-emphasis',
				border: '--bs-info-border-subtle',
			} as const),
			warning: Object.freeze({
				base: '--bs-warning',
				rgb: '--bs-warning-rgb',
				subtle: '--bs-warning-bg-subtle',
				emphasis: '--bs-warning-text-emphasis',
				border: '--bs-warning-border-subtle',
			} as const),
			danger: Object.freeze({
				base: '--bs-danger',
				rgb: '--bs-danger-rgb',
				subtle: '--bs-danger-bg-subtle',
				emphasis: '--bs-danger-text-emphasis',
				border: '--bs-danger-border-subtle',
			} as const),
			light: Object.freeze({
				base: '--bs-light',
				rgb: '--bs-light-rgb',
				subtle: '--bs-light-bg-subtle',
				emphasis: '--bs-light-text-emphasis',
				border: '--bs-light-border-subtle',
			} as const),
			dark: Object.freeze({
				base: '--bs-dark',
				rgb: '--bs-dark-rgb',
				subtle: '--bs-dark-bg-subtle',
				emphasis: '--bs-dark-text-emphasis',
				border: '--bs-dark-border-subtle',
			} as const),
		} as const),
		body: Object.freeze({
			bg: Object.freeze({
				base: '--bs-body-bg',
				rgb: '--bs-body-bg-rgb',
			} as const),
			color: Object.freeze({
				base: '--bs-body-color',
				rgb: '--bs-body-color-rgb',
			} as const),
			font: Object.freeze({
				family: '--bs-body-font-family',
				size: '--bs-body-font-size',
				weight: '--bs-body-font-weight',
			} as const),
			line: '--bs-body-line-height',
		} as const),
		emphasis: Object.freeze({
			base: '--bs-emphasis-color',
			rgb: '--bs-emphasis-color-rgb',
		} as const),
		secondary: Object.freeze({
			color: Object.freeze({
				base: '--bs-secondary-color',
				rgb: '--bs-secondary-color-rgb',
			} as const),
			bg: Object.freeze({
				base: '--bs-secondary-bg',
				rgb: '--bs-secondary-bg-rgb',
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
		heading: '--bs-heading-color',
		link: Object.freeze({
			base: '--bs-link-color',
			rgb: '--bs-link-color-rgb',
			hover: Object.freeze({
				base: '--bs-link-hover-color',
				rgb: '--bs-link-hover-color-rgb',
			} as const),
			decoration: '--bs-link-decoration',
		} as const),
		code: '--bs-code-color',
		highlight: Object.freeze({
			bg: '--bs-highlight-bg',
			color: '--bs-highlight-color',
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
		font: Object.freeze({
			sans: '--bs-font-sans-serif',
			mono: '--bs-font-monospace',
		} as const),
		gradient: '--bs-gradient',
		shadow: Object.freeze({
			base: '--bs-box-shadow',
			sm: '--bs-box-shadow-sm',
			lg: '--bs-box-shadow-lg',
			inset: '--bs-box-shadow-inset',
		} as const),
		focus: Object.freeze({
			width: '--bs-focus-ring-width',
			opacity: '--bs-focus-ring-opacity',
			color: '--bs-focus-ring-color',
		} as const),
		form: Object.freeze({
			valid: Object.freeze({
				color: '--bs-form-valid-color',
				border: '--bs-form-valid-border-color',
			} as const),
			invalid: Object.freeze({
				color: '--bs-form-invalid-color',
				border: '--bs-form-invalid-border-color',
			} as const),
		} as const),
	} as const),
} as const)
