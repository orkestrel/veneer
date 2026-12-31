/**
 * Names custom properties by joining each key path with hyphens after its group prefix, omitting a terminal `base` key.
 *
 * @remarks
 * The `bootstrap` group holds every distinct `--bs-*` name Bootstrap 5.3.8's bundled CSS declares, in its `:root` and `[data-bs-theme]` blocks and on its component selectors; a name a rule reads only through a `var()` fallback is not a member. A `bootstrap` name states that the bundled CSS declares it somewhere, not that it is set on `:root`. The `veneer` group holds every `--vn-*` name the built `./styles` sheet declares on any selector: the `drag`, `listbox`, and `splitter` tokens, and the `btn`, `table`, and `form` paint tokens the sheet declares on its root at Bootstrap's compiled values and a theme pack retunes, and the `purple`, `page`, and `syntax` color tokens it declares in each color mode. Every group is frozen.
 *
 * @example
 * ```ts
 * TOKEN_NAMES.bootstrap.primary.base // '--bs-primary'
 * TOKEN_NAMES.bootstrap.primary.bg.subtle // '--bs-primary-bg-subtle'
 * TOKEN_NAMES.bootstrap.btn.padding.x // '--bs-btn-padding-x'
 * TOKEN_NAMES.veneer.btn.primary.hover.bg // '--vn-btn-primary-hover-bg'
 * ```
 */
export const TOKEN_NAMES = /* @__PURE__ */ Object.freeze({
	bootstrap: /* @__PURE__ */ Object.freeze({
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
		black: /* @__PURE__ */ Object.freeze({
			base: '--bs-black',
			rgb: '--bs-black-rgb',
		} as const),
		white: /* @__PURE__ */ Object.freeze({
			base: '--bs-white',
			rgb: '--bs-white-rgb',
		} as const),
		gray: /* @__PURE__ */ Object.freeze({
			base: '--bs-gray',
			dark: '--bs-gray-dark',
			'100': '--bs-gray-100',
			'200': '--bs-gray-200',
			'300': '--bs-gray-300',
			'400': '--bs-gray-400',
			'500': '--bs-gray-500',
			'600': '--bs-gray-600',
			'700': '--bs-gray-700',
			'800': '--bs-gray-800',
			'900': '--bs-gray-900',
		} as const),
		primary: /* @__PURE__ */ Object.freeze({
			base: '--bs-primary',
			rgb: '--bs-primary-rgb',
			text: /* @__PURE__ */ Object.freeze({
				emphasis: '--bs-primary-text-emphasis',
			} as const),
			bg: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-primary-bg-subtle',
			} as const),
			border: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-primary-border-subtle',
			} as const),
		} as const),
		secondary: /* @__PURE__ */ Object.freeze({
			base: '--bs-secondary',
			rgb: '--bs-secondary-rgb',
			text: /* @__PURE__ */ Object.freeze({
				emphasis: '--bs-secondary-text-emphasis',
			} as const),
			bg: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-secondary-bg-subtle',
				base: '--bs-secondary-bg',
				rgb: '--bs-secondary-bg-rgb',
			} as const),
			border: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-secondary-border-subtle',
			} as const),
			color: /* @__PURE__ */ Object.freeze({
				base: '--bs-secondary-color',
				rgb: '--bs-secondary-color-rgb',
			} as const),
		} as const),
		success: /* @__PURE__ */ Object.freeze({
			base: '--bs-success',
			rgb: '--bs-success-rgb',
			text: /* @__PURE__ */ Object.freeze({
				emphasis: '--bs-success-text-emphasis',
			} as const),
			bg: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-success-bg-subtle',
			} as const),
			border: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-success-border-subtle',
			} as const),
		} as const),
		info: /* @__PURE__ */ Object.freeze({
			base: '--bs-info',
			rgb: '--bs-info-rgb',
			text: /* @__PURE__ */ Object.freeze({
				emphasis: '--bs-info-text-emphasis',
			} as const),
			bg: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-info-bg-subtle',
			} as const),
			border: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-info-border-subtle',
			} as const),
		} as const),
		warning: /* @__PURE__ */ Object.freeze({
			base: '--bs-warning',
			rgb: '--bs-warning-rgb',
			text: /* @__PURE__ */ Object.freeze({
				emphasis: '--bs-warning-text-emphasis',
			} as const),
			bg: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-warning-bg-subtle',
			} as const),
			border: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-warning-border-subtle',
			} as const),
		} as const),
		danger: /* @__PURE__ */ Object.freeze({
			base: '--bs-danger',
			rgb: '--bs-danger-rgb',
			text: /* @__PURE__ */ Object.freeze({
				emphasis: '--bs-danger-text-emphasis',
			} as const),
			bg: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-danger-bg-subtle',
			} as const),
			border: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-danger-border-subtle',
			} as const),
		} as const),
		light: /* @__PURE__ */ Object.freeze({
			base: '--bs-light',
			rgb: '--bs-light-rgb',
			text: /* @__PURE__ */ Object.freeze({
				emphasis: '--bs-light-text-emphasis',
			} as const),
			bg: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-light-bg-subtle',
			} as const),
			border: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-light-border-subtle',
			} as const),
		} as const),
		dark: /* @__PURE__ */ Object.freeze({
			base: '--bs-dark',
			rgb: '--bs-dark-rgb',
			text: /* @__PURE__ */ Object.freeze({
				emphasis: '--bs-dark-text-emphasis',
			} as const),
			bg: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-dark-bg-subtle',
			} as const),
			border: /* @__PURE__ */ Object.freeze({
				subtle: '--bs-dark-border-subtle',
			} as const),
		} as const),
		font: /* @__PURE__ */ Object.freeze({
			sans: /* @__PURE__ */ Object.freeze({
				serif: '--bs-font-sans-serif',
			} as const),
			monospace: '--bs-font-monospace',
		} as const),
		gradient: '--bs-gradient',
		body: /* @__PURE__ */ Object.freeze({
			font: /* @__PURE__ */ Object.freeze({
				family: '--bs-body-font-family',
				size: '--bs-body-font-size',
				weight: '--bs-body-font-weight',
			} as const),
			line: /* @__PURE__ */ Object.freeze({
				height: '--bs-body-line-height',
			} as const),
			color: /* @__PURE__ */ Object.freeze({
				base: '--bs-body-color',
				rgb: '--bs-body-color-rgb',
			} as const),
			bg: /* @__PURE__ */ Object.freeze({
				base: '--bs-body-bg',
				rgb: '--bs-body-bg-rgb',
			} as const),
		} as const),
		emphasis: /* @__PURE__ */ Object.freeze({
			color: /* @__PURE__ */ Object.freeze({
				base: '--bs-emphasis-color',
				rgb: '--bs-emphasis-color-rgb',
			} as const),
		} as const),
		tertiary: /* @__PURE__ */ Object.freeze({
			color: /* @__PURE__ */ Object.freeze({
				base: '--bs-tertiary-color',
				rgb: '--bs-tertiary-color-rgb',
			} as const),
			bg: /* @__PURE__ */ Object.freeze({
				base: '--bs-tertiary-bg',
				rgb: '--bs-tertiary-bg-rgb',
			} as const),
		} as const),
		heading: /* @__PURE__ */ Object.freeze({
			color: '--bs-heading-color',
		} as const),
		link: /* @__PURE__ */ Object.freeze({
			color: /* @__PURE__ */ Object.freeze({
				base: '--bs-link-color',
				rgb: '--bs-link-color-rgb',
			} as const),
			decoration: '--bs-link-decoration',
			hover: /* @__PURE__ */ Object.freeze({
				color: /* @__PURE__ */ Object.freeze({
					base: '--bs-link-hover-color',
					rgb: '--bs-link-hover-color-rgb',
				} as const),
			} as const),
			opacity: '--bs-link-opacity',
			underline: /* @__PURE__ */ Object.freeze({
				opacity: '--bs-link-underline-opacity',
			} as const),
		} as const),
		code: /* @__PURE__ */ Object.freeze({
			color: '--bs-code-color',
		} as const),
		highlight: /* @__PURE__ */ Object.freeze({
			color: '--bs-highlight-color',
			bg: '--bs-highlight-bg',
		} as const),
		border: /* @__PURE__ */ Object.freeze({
			width: '--bs-border-width',
			style: '--bs-border-style',
			color: /* @__PURE__ */ Object.freeze({
				base: '--bs-border-color',
				translucent: '--bs-border-color-translucent',
			} as const),
			radius: /* @__PURE__ */ Object.freeze({
				base: '--bs-border-radius',
				sm: '--bs-border-radius-sm',
				lg: '--bs-border-radius-lg',
				xl: '--bs-border-radius-xl',
				xxl: '--bs-border-radius-xxl',
				'2xl': '--bs-border-radius-2xl',
				pill: '--bs-border-radius-pill',
			} as const),
			opacity: '--bs-border-opacity',
		} as const),
		box: /* @__PURE__ */ Object.freeze({
			shadow: /* @__PURE__ */ Object.freeze({
				base: '--bs-box-shadow',
				sm: '--bs-box-shadow-sm',
				lg: '--bs-box-shadow-lg',
				inset: '--bs-box-shadow-inset',
			} as const),
		} as const),
		focus: /* @__PURE__ */ Object.freeze({
			ring: /* @__PURE__ */ Object.freeze({
				width: '--bs-focus-ring-width',
				opacity: '--bs-focus-ring-opacity',
				color: '--bs-focus-ring-color',
			} as const),
		} as const),
		form: /* @__PURE__ */ Object.freeze({
			valid: /* @__PURE__ */ Object.freeze({
				color: '--bs-form-valid-color',
				border: /* @__PURE__ */ Object.freeze({
					color: '--bs-form-valid-border-color',
				} as const),
			} as const),
			invalid: /* @__PURE__ */ Object.freeze({
				color: '--bs-form-invalid-color',
				border: /* @__PURE__ */ Object.freeze({
					color: '--bs-form-invalid-border-color',
				} as const),
			} as const),
			select: /* @__PURE__ */ Object.freeze({
				bg: /* @__PURE__ */ Object.freeze({
					img: '--bs-form-select-bg-img',
					icon: '--bs-form-select-bg-icon',
				} as const),
			} as const),
			check: /* @__PURE__ */ Object.freeze({
				bg: /* @__PURE__ */ Object.freeze({
					base: '--bs-form-check-bg',
					image: '--bs-form-check-bg-image',
				} as const),
			} as const),
			switch: /* @__PURE__ */ Object.freeze({
				bg: '--bs-form-switch-bg',
			} as const),
		} as const),
		gutter: /* @__PURE__ */ Object.freeze({
			x: '--bs-gutter-x',
			y: '--bs-gutter-y',
		} as const),
		breakpoint: /* @__PURE__ */ Object.freeze({
			xs: '--bs-breakpoint-xs',
			sm: '--bs-breakpoint-sm',
			md: '--bs-breakpoint-md',
			lg: '--bs-breakpoint-lg',
			xl: '--bs-breakpoint-xl',
			xxl: '--bs-breakpoint-xxl',
		} as const),
		table: /* @__PURE__ */ Object.freeze({
			color: /* @__PURE__ */ Object.freeze({
				type: '--bs-table-color-type',
				state: '--bs-table-color-state',
				base: '--bs-table-color',
			} as const),
			bg: /* @__PURE__ */ Object.freeze({
				type: '--bs-table-bg-type',
				state: '--bs-table-bg-state',
				base: '--bs-table-bg',
			} as const),
			border: /* @__PURE__ */ Object.freeze({
				color: '--bs-table-border-color',
			} as const),
			accent: /* @__PURE__ */ Object.freeze({
				bg: '--bs-table-accent-bg',
			} as const),
			striped: /* @__PURE__ */ Object.freeze({
				color: '--bs-table-striped-color',
				bg: '--bs-table-striped-bg',
			} as const),
			active: /* @__PURE__ */ Object.freeze({
				color: '--bs-table-active-color',
				bg: '--bs-table-active-bg',
			} as const),
			hover: /* @__PURE__ */ Object.freeze({
				color: '--bs-table-hover-color',
				bg: '--bs-table-hover-bg',
			} as const),
		} as const),
		btn: /* @__PURE__ */ Object.freeze({
			padding: /* @__PURE__ */ Object.freeze({
				x: '--bs-btn-padding-x',
				y: '--bs-btn-padding-y',
			} as const),
			font: /* @__PURE__ */ Object.freeze({
				family: '--bs-btn-font-family',
				size: '--bs-btn-font-size',
				weight: '--bs-btn-font-weight',
			} as const),
			line: /* @__PURE__ */ Object.freeze({
				height: '--bs-btn-line-height',
			} as const),
			color: '--bs-btn-color',
			bg: '--bs-btn-bg',
			border: /* @__PURE__ */ Object.freeze({
				width: '--bs-btn-border-width',
				color: '--bs-btn-border-color',
				radius: '--bs-btn-border-radius',
			} as const),
			hover: /* @__PURE__ */ Object.freeze({
				border: /* @__PURE__ */ Object.freeze({
					color: '--bs-btn-hover-border-color',
				} as const),
				color: '--bs-btn-hover-color',
				bg: '--bs-btn-hover-bg',
			} as const),
			box: /* @__PURE__ */ Object.freeze({
				shadow: '--bs-btn-box-shadow',
			} as const),
			disabled: /* @__PURE__ */ Object.freeze({
				opacity: '--bs-btn-disabled-opacity',
				color: '--bs-btn-disabled-color',
				bg: '--bs-btn-disabled-bg',
				border: /* @__PURE__ */ Object.freeze({
					color: '--bs-btn-disabled-border-color',
				} as const),
			} as const),
			focus: /* @__PURE__ */ Object.freeze({
				box: /* @__PURE__ */ Object.freeze({
					shadow: '--bs-btn-focus-box-shadow',
				} as const),
				shadow: /* @__PURE__ */ Object.freeze({
					rgb: '--bs-btn-focus-shadow-rgb',
				} as const),
			} as const),
			active: /* @__PURE__ */ Object.freeze({
				color: '--bs-btn-active-color',
				bg: '--bs-btn-active-bg',
				border: /* @__PURE__ */ Object.freeze({
					color: '--bs-btn-active-border-color',
				} as const),
				shadow: '--bs-btn-active-shadow',
			} as const),
			close: /* @__PURE__ */ Object.freeze({
				color: '--bs-btn-close-color',
				bg: '--bs-btn-close-bg',
				opacity: '--bs-btn-close-opacity',
				hover: /* @__PURE__ */ Object.freeze({
					opacity: '--bs-btn-close-hover-opacity',
				} as const),
				focus: /* @__PURE__ */ Object.freeze({
					shadow: '--bs-btn-close-focus-shadow',
					opacity: '--bs-btn-close-focus-opacity',
				} as const),
				disabled: /* @__PURE__ */ Object.freeze({
					opacity: '--bs-btn-close-disabled-opacity',
				} as const),
				filter: '--bs-btn-close-filter',
			} as const),
		} as const),
		dropdown: /* @__PURE__ */ Object.freeze({
			zindex: '--bs-dropdown-zindex',
			min: /* @__PURE__ */ Object.freeze({
				width: '--bs-dropdown-min-width',
			} as const),
			padding: /* @__PURE__ */ Object.freeze({
				x: '--bs-dropdown-padding-x',
				y: '--bs-dropdown-padding-y',
			} as const),
			spacer: '--bs-dropdown-spacer',
			font: /* @__PURE__ */ Object.freeze({
				size: '--bs-dropdown-font-size',
			} as const),
			color: '--bs-dropdown-color',
			bg: '--bs-dropdown-bg',
			border: /* @__PURE__ */ Object.freeze({
				color: '--bs-dropdown-border-color',
				radius: '--bs-dropdown-border-radius',
				width: '--bs-dropdown-border-width',
			} as const),
			inner: /* @__PURE__ */ Object.freeze({
				border: /* @__PURE__ */ Object.freeze({
					radius: '--bs-dropdown-inner-border-radius',
				} as const),
			} as const),
			divider: /* @__PURE__ */ Object.freeze({
				bg: '--bs-dropdown-divider-bg',
				margin: /* @__PURE__ */ Object.freeze({
					y: '--bs-dropdown-divider-margin-y',
				} as const),
			} as const),
			box: /* @__PURE__ */ Object.freeze({
				shadow: '--bs-dropdown-box-shadow',
			} as const),
			link: /* @__PURE__ */ Object.freeze({
				color: '--bs-dropdown-link-color',
				hover: /* @__PURE__ */ Object.freeze({
					color: '--bs-dropdown-link-hover-color',
					bg: '--bs-dropdown-link-hover-bg',
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					color: '--bs-dropdown-link-active-color',
					bg: '--bs-dropdown-link-active-bg',
				} as const),
				disabled: /* @__PURE__ */ Object.freeze({
					color: '--bs-dropdown-link-disabled-color',
				} as const),
			} as const),
			item: /* @__PURE__ */ Object.freeze({
				padding: /* @__PURE__ */ Object.freeze({
					x: '--bs-dropdown-item-padding-x',
					y: '--bs-dropdown-item-padding-y',
				} as const),
			} as const),
			header: /* @__PURE__ */ Object.freeze({
				color: '--bs-dropdown-header-color',
				padding: /* @__PURE__ */ Object.freeze({
					x: '--bs-dropdown-header-padding-x',
					y: '--bs-dropdown-header-padding-y',
				} as const),
			} as const),
		} as const),
		position: '--bs-position',
		nav: /* @__PURE__ */ Object.freeze({
			link: /* @__PURE__ */ Object.freeze({
				padding: /* @__PURE__ */ Object.freeze({
					x: '--bs-nav-link-padding-x',
					y: '--bs-nav-link-padding-y',
				} as const),
				font: /* @__PURE__ */ Object.freeze({
					weight: '--bs-nav-link-font-weight',
				} as const),
				color: '--bs-nav-link-color',
				hover: /* @__PURE__ */ Object.freeze({
					color: '--bs-nav-link-hover-color',
				} as const),
				disabled: /* @__PURE__ */ Object.freeze({
					color: '--bs-nav-link-disabled-color',
				} as const),
			} as const),
			tabs: /* @__PURE__ */ Object.freeze({
				border: /* @__PURE__ */ Object.freeze({
					width: '--bs-nav-tabs-border-width',
					color: '--bs-nav-tabs-border-color',
					radius: '--bs-nav-tabs-border-radius',
				} as const),
				link: /* @__PURE__ */ Object.freeze({
					hover: /* @__PURE__ */ Object.freeze({
						border: /* @__PURE__ */ Object.freeze({
							color: '--bs-nav-tabs-link-hover-border-color',
						} as const),
					} as const),
					active: /* @__PURE__ */ Object.freeze({
						color: '--bs-nav-tabs-link-active-color',
						bg: '--bs-nav-tabs-link-active-bg',
						border: /* @__PURE__ */ Object.freeze({
							color: '--bs-nav-tabs-link-active-border-color',
						} as const),
					} as const),
				} as const),
			} as const),
			pills: /* @__PURE__ */ Object.freeze({
				border: /* @__PURE__ */ Object.freeze({
					radius: '--bs-nav-pills-border-radius',
				} as const),
				link: /* @__PURE__ */ Object.freeze({
					active: /* @__PURE__ */ Object.freeze({
						color: '--bs-nav-pills-link-active-color',
						bg: '--bs-nav-pills-link-active-bg',
					} as const),
				} as const),
			} as const),
			underline: /* @__PURE__ */ Object.freeze({
				gap: '--bs-nav-underline-gap',
				border: /* @__PURE__ */ Object.freeze({
					width: '--bs-nav-underline-border-width',
				} as const),
				link: /* @__PURE__ */ Object.freeze({
					active: /* @__PURE__ */ Object.freeze({
						color: '--bs-nav-underline-link-active-color',
					} as const),
				} as const),
			} as const),
		} as const),
		navbar: /* @__PURE__ */ Object.freeze({
			padding: /* @__PURE__ */ Object.freeze({
				x: '--bs-navbar-padding-x',
				y: '--bs-navbar-padding-y',
			} as const),
			color: '--bs-navbar-color',
			hover: /* @__PURE__ */ Object.freeze({
				color: '--bs-navbar-hover-color',
			} as const),
			disabled: /* @__PURE__ */ Object.freeze({
				color: '--bs-navbar-disabled-color',
			} as const),
			active: /* @__PURE__ */ Object.freeze({
				color: '--bs-navbar-active-color',
			} as const),
			brand: /* @__PURE__ */ Object.freeze({
				padding: /* @__PURE__ */ Object.freeze({
					y: '--bs-navbar-brand-padding-y',
				} as const),
				margin: /* @__PURE__ */ Object.freeze({
					end: '--bs-navbar-brand-margin-end',
				} as const),
				font: /* @__PURE__ */ Object.freeze({
					size: '--bs-navbar-brand-font-size',
				} as const),
				color: '--bs-navbar-brand-color',
				hover: /* @__PURE__ */ Object.freeze({
					color: '--bs-navbar-brand-hover-color',
				} as const),
			} as const),
			nav: /* @__PURE__ */ Object.freeze({
				link: /* @__PURE__ */ Object.freeze({
					padding: /* @__PURE__ */ Object.freeze({
						x: '--bs-navbar-nav-link-padding-x',
					} as const),
				} as const),
			} as const),
			toggler: /* @__PURE__ */ Object.freeze({
				padding: /* @__PURE__ */ Object.freeze({
					y: '--bs-navbar-toggler-padding-y',
					x: '--bs-navbar-toggler-padding-x',
				} as const),
				font: /* @__PURE__ */ Object.freeze({
					size: '--bs-navbar-toggler-font-size',
				} as const),
				icon: /* @__PURE__ */ Object.freeze({
					bg: '--bs-navbar-toggler-icon-bg',
				} as const),
				border: /* @__PURE__ */ Object.freeze({
					color: '--bs-navbar-toggler-border-color',
					radius: '--bs-navbar-toggler-border-radius',
				} as const),
				focus: /* @__PURE__ */ Object.freeze({
					width: '--bs-navbar-toggler-focus-width',
				} as const),
				transition: '--bs-navbar-toggler-transition',
			} as const),
		} as const),
		card: /* @__PURE__ */ Object.freeze({
			spacer: /* @__PURE__ */ Object.freeze({
				y: '--bs-card-spacer-y',
				x: '--bs-card-spacer-x',
			} as const),
			title: /* @__PURE__ */ Object.freeze({
				spacer: /* @__PURE__ */ Object.freeze({
					y: '--bs-card-title-spacer-y',
				} as const),
				color: '--bs-card-title-color',
			} as const),
			subtitle: /* @__PURE__ */ Object.freeze({
				color: '--bs-card-subtitle-color',
			} as const),
			border: /* @__PURE__ */ Object.freeze({
				width: '--bs-card-border-width',
				color: '--bs-card-border-color',
				radius: '--bs-card-border-radius',
			} as const),
			box: /* @__PURE__ */ Object.freeze({
				shadow: '--bs-card-box-shadow',
			} as const),
			inner: /* @__PURE__ */ Object.freeze({
				border: /* @__PURE__ */ Object.freeze({
					radius: '--bs-card-inner-border-radius',
				} as const),
			} as const),
			cap: /* @__PURE__ */ Object.freeze({
				padding: /* @__PURE__ */ Object.freeze({
					y: '--bs-card-cap-padding-y',
					x: '--bs-card-cap-padding-x',
				} as const),
				bg: '--bs-card-cap-bg',
				color: '--bs-card-cap-color',
			} as const),
			height: '--bs-card-height',
			color: '--bs-card-color',
			bg: '--bs-card-bg',
			img: /* @__PURE__ */ Object.freeze({
				overlay: /* @__PURE__ */ Object.freeze({
					padding: '--bs-card-img-overlay-padding',
				} as const),
			} as const),
			group: /* @__PURE__ */ Object.freeze({
				margin: '--bs-card-group-margin',
			} as const),
		} as const),
		accordion: /* @__PURE__ */ Object.freeze({
			color: '--bs-accordion-color',
			bg: '--bs-accordion-bg',
			transition: '--bs-accordion-transition',
			border: /* @__PURE__ */ Object.freeze({
				color: '--bs-accordion-border-color',
				width: '--bs-accordion-border-width',
				radius: '--bs-accordion-border-radius',
			} as const),
			inner: /* @__PURE__ */ Object.freeze({
				border: /* @__PURE__ */ Object.freeze({
					radius: '--bs-accordion-inner-border-radius',
				} as const),
			} as const),
			btn: /* @__PURE__ */ Object.freeze({
				padding: /* @__PURE__ */ Object.freeze({
					x: '--bs-accordion-btn-padding-x',
					y: '--bs-accordion-btn-padding-y',
				} as const),
				color: '--bs-accordion-btn-color',
				bg: '--bs-accordion-btn-bg',
				icon: /* @__PURE__ */ Object.freeze({
					base: '--bs-accordion-btn-icon',
					width: '--bs-accordion-btn-icon-width',
					transform: '--bs-accordion-btn-icon-transform',
					transition: '--bs-accordion-btn-icon-transition',
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					icon: '--bs-accordion-btn-active-icon',
				} as const),
				focus: /* @__PURE__ */ Object.freeze({
					box: /* @__PURE__ */ Object.freeze({
						shadow: '--bs-accordion-btn-focus-box-shadow',
					} as const),
				} as const),
			} as const),
			body: /* @__PURE__ */ Object.freeze({
				padding: /* @__PURE__ */ Object.freeze({
					x: '--bs-accordion-body-padding-x',
					y: '--bs-accordion-body-padding-y',
				} as const),
			} as const),
			active: /* @__PURE__ */ Object.freeze({
				color: '--bs-accordion-active-color',
				bg: '--bs-accordion-active-bg',
			} as const),
		} as const),
		breadcrumb: /* @__PURE__ */ Object.freeze({
			padding: /* @__PURE__ */ Object.freeze({
				x: '--bs-breadcrumb-padding-x',
				y: '--bs-breadcrumb-padding-y',
			} as const),
			margin: /* @__PURE__ */ Object.freeze({
				bottom: '--bs-breadcrumb-margin-bottom',
			} as const),
			bg: '--bs-breadcrumb-bg',
			border: /* @__PURE__ */ Object.freeze({
				radius: '--bs-breadcrumb-border-radius',
			} as const),
			divider: /* @__PURE__ */ Object.freeze({
				color: '--bs-breadcrumb-divider-color',
			} as const),
			item: /* @__PURE__ */ Object.freeze({
				padding: /* @__PURE__ */ Object.freeze({
					x: '--bs-breadcrumb-item-padding-x',
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					color: '--bs-breadcrumb-item-active-color',
				} as const),
			} as const),
		} as const),
		pagination: /* @__PURE__ */ Object.freeze({
			padding: /* @__PURE__ */ Object.freeze({
				x: '--bs-pagination-padding-x',
				y: '--bs-pagination-padding-y',
			} as const),
			font: /* @__PURE__ */ Object.freeze({
				size: '--bs-pagination-font-size',
			} as const),
			color: '--bs-pagination-color',
			bg: '--bs-pagination-bg',
			border: /* @__PURE__ */ Object.freeze({
				width: '--bs-pagination-border-width',
				color: '--bs-pagination-border-color',
				radius: '--bs-pagination-border-radius',
			} as const),
			hover: /* @__PURE__ */ Object.freeze({
				color: '--bs-pagination-hover-color',
				bg: '--bs-pagination-hover-bg',
				border: /* @__PURE__ */ Object.freeze({
					color: '--bs-pagination-hover-border-color',
				} as const),
			} as const),
			focus: /* @__PURE__ */ Object.freeze({
				color: '--bs-pagination-focus-color',
				bg: '--bs-pagination-focus-bg',
				box: /* @__PURE__ */ Object.freeze({
					shadow: '--bs-pagination-focus-box-shadow',
				} as const),
			} as const),
			active: /* @__PURE__ */ Object.freeze({
				color: '--bs-pagination-active-color',
				bg: '--bs-pagination-active-bg',
				border: /* @__PURE__ */ Object.freeze({
					color: '--bs-pagination-active-border-color',
				} as const),
			} as const),
			disabled: /* @__PURE__ */ Object.freeze({
				color: '--bs-pagination-disabled-color',
				bg: '--bs-pagination-disabled-bg',
				border: /* @__PURE__ */ Object.freeze({
					color: '--bs-pagination-disabled-border-color',
				} as const),
			} as const),
		} as const),
		badge: /* @__PURE__ */ Object.freeze({
			padding: /* @__PURE__ */ Object.freeze({
				x: '--bs-badge-padding-x',
				y: '--bs-badge-padding-y',
			} as const),
			font: /* @__PURE__ */ Object.freeze({
				size: '--bs-badge-font-size',
				weight: '--bs-badge-font-weight',
			} as const),
			color: '--bs-badge-color',
			border: /* @__PURE__ */ Object.freeze({
				radius: '--bs-badge-border-radius',
			} as const),
		} as const),
		alert: /* @__PURE__ */ Object.freeze({
			bg: '--bs-alert-bg',
			padding: /* @__PURE__ */ Object.freeze({
				x: '--bs-alert-padding-x',
				y: '--bs-alert-padding-y',
			} as const),
			margin: /* @__PURE__ */ Object.freeze({
				bottom: '--bs-alert-margin-bottom',
			} as const),
			color: '--bs-alert-color',
			border: /* @__PURE__ */ Object.freeze({
				color: '--bs-alert-border-color',
				base: '--bs-alert-border',
				radius: '--bs-alert-border-radius',
			} as const),
			link: /* @__PURE__ */ Object.freeze({
				color: '--bs-alert-link-color',
			} as const),
		} as const),
		progress: /* @__PURE__ */ Object.freeze({
			height: '--bs-progress-height',
			font: /* @__PURE__ */ Object.freeze({
				size: '--bs-progress-font-size',
			} as const),
			bg: '--bs-progress-bg',
			border: /* @__PURE__ */ Object.freeze({
				radius: '--bs-progress-border-radius',
			} as const),
			box: /* @__PURE__ */ Object.freeze({
				shadow: '--bs-progress-box-shadow',
			} as const),
			bar: /* @__PURE__ */ Object.freeze({
				color: '--bs-progress-bar-color',
				bg: '--bs-progress-bar-bg',
				transition: '--bs-progress-bar-transition',
			} as const),
		} as const),
		list: /* @__PURE__ */ Object.freeze({
			group: /* @__PURE__ */ Object.freeze({
				color: '--bs-list-group-color',
				bg: '--bs-list-group-bg',
				border: /* @__PURE__ */ Object.freeze({
					color: '--bs-list-group-border-color',
					width: '--bs-list-group-border-width',
					radius: '--bs-list-group-border-radius',
				} as const),
				item: /* @__PURE__ */ Object.freeze({
					padding: /* @__PURE__ */ Object.freeze({
						x: '--bs-list-group-item-padding-x',
						y: '--bs-list-group-item-padding-y',
					} as const),
				} as const),
				action: /* @__PURE__ */ Object.freeze({
					color: '--bs-list-group-action-color',
					hover: /* @__PURE__ */ Object.freeze({
						color: '--bs-list-group-action-hover-color',
						bg: '--bs-list-group-action-hover-bg',
					} as const),
					active: /* @__PURE__ */ Object.freeze({
						color: '--bs-list-group-action-active-color',
						bg: '--bs-list-group-action-active-bg',
					} as const),
				} as const),
				disabled: /* @__PURE__ */ Object.freeze({
					color: '--bs-list-group-disabled-color',
					bg: '--bs-list-group-disabled-bg',
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					color: '--bs-list-group-active-color',
					bg: '--bs-list-group-active-bg',
					border: /* @__PURE__ */ Object.freeze({
						color: '--bs-list-group-active-border-color',
					} as const),
				} as const),
			} as const),
		} as const),
		toast: /* @__PURE__ */ Object.freeze({
			zindex: '--bs-toast-zindex',
			padding: /* @__PURE__ */ Object.freeze({
				x: '--bs-toast-padding-x',
				y: '--bs-toast-padding-y',
			} as const),
			spacing: '--bs-toast-spacing',
			max: /* @__PURE__ */ Object.freeze({
				width: '--bs-toast-max-width',
			} as const),
			font: /* @__PURE__ */ Object.freeze({
				size: '--bs-toast-font-size',
			} as const),
			color: '--bs-toast-color',
			bg: '--bs-toast-bg',
			border: /* @__PURE__ */ Object.freeze({
				width: '--bs-toast-border-width',
				color: '--bs-toast-border-color',
				radius: '--bs-toast-border-radius',
			} as const),
			box: /* @__PURE__ */ Object.freeze({
				shadow: '--bs-toast-box-shadow',
			} as const),
			header: /* @__PURE__ */ Object.freeze({
				color: '--bs-toast-header-color',
				bg: '--bs-toast-header-bg',
				border: /* @__PURE__ */ Object.freeze({
					color: '--bs-toast-header-border-color',
				} as const),
			} as const),
		} as const),
		modal: /* @__PURE__ */ Object.freeze({
			zindex: '--bs-modal-zindex',
			width: '--bs-modal-width',
			padding: '--bs-modal-padding',
			margin: '--bs-modal-margin',
			color: '--bs-modal-color',
			bg: '--bs-modal-bg',
			border: /* @__PURE__ */ Object.freeze({
				color: '--bs-modal-border-color',
				width: '--bs-modal-border-width',
				radius: '--bs-modal-border-radius',
			} as const),
			box: /* @__PURE__ */ Object.freeze({
				shadow: '--bs-modal-box-shadow',
			} as const),
			inner: /* @__PURE__ */ Object.freeze({
				border: /* @__PURE__ */ Object.freeze({
					radius: '--bs-modal-inner-border-radius',
				} as const),
			} as const),
			header: /* @__PURE__ */ Object.freeze({
				padding: /* @__PURE__ */ Object.freeze({
					x: '--bs-modal-header-padding-x',
					y: '--bs-modal-header-padding-y',
					base: '--bs-modal-header-padding',
				} as const),
				border: /* @__PURE__ */ Object.freeze({
					color: '--bs-modal-header-border-color',
					width: '--bs-modal-header-border-width',
				} as const),
			} as const),
			title: /* @__PURE__ */ Object.freeze({
				line: /* @__PURE__ */ Object.freeze({
					height: '--bs-modal-title-line-height',
				} as const),
			} as const),
			footer: /* @__PURE__ */ Object.freeze({
				gap: '--bs-modal-footer-gap',
				bg: '--bs-modal-footer-bg',
				border: /* @__PURE__ */ Object.freeze({
					color: '--bs-modal-footer-border-color',
					width: '--bs-modal-footer-border-width',
				} as const),
			} as const),
		} as const),
		backdrop: /* @__PURE__ */ Object.freeze({
			zindex: '--bs-backdrop-zindex',
			bg: '--bs-backdrop-bg',
			opacity: '--bs-backdrop-opacity',
		} as const),
		tooltip: /* @__PURE__ */ Object.freeze({
			zindex: '--bs-tooltip-zindex',
			max: /* @__PURE__ */ Object.freeze({
				width: '--bs-tooltip-max-width',
			} as const),
			padding: /* @__PURE__ */ Object.freeze({
				x: '--bs-tooltip-padding-x',
				y: '--bs-tooltip-padding-y',
			} as const),
			margin: '--bs-tooltip-margin',
			font: /* @__PURE__ */ Object.freeze({
				size: '--bs-tooltip-font-size',
			} as const),
			color: '--bs-tooltip-color',
			bg: '--bs-tooltip-bg',
			border: /* @__PURE__ */ Object.freeze({
				radius: '--bs-tooltip-border-radius',
			} as const),
			opacity: '--bs-tooltip-opacity',
			arrow: /* @__PURE__ */ Object.freeze({
				width: '--bs-tooltip-arrow-width',
				height: '--bs-tooltip-arrow-height',
			} as const),
		} as const),
		popover: /* @__PURE__ */ Object.freeze({
			zindex: '--bs-popover-zindex',
			max: /* @__PURE__ */ Object.freeze({
				width: '--bs-popover-max-width',
			} as const),
			font: /* @__PURE__ */ Object.freeze({
				size: '--bs-popover-font-size',
			} as const),
			bg: '--bs-popover-bg',
			border: /* @__PURE__ */ Object.freeze({
				width: '--bs-popover-border-width',
				color: '--bs-popover-border-color',
				radius: '--bs-popover-border-radius',
			} as const),
			inner: /* @__PURE__ */ Object.freeze({
				border: /* @__PURE__ */ Object.freeze({
					radius: '--bs-popover-inner-border-radius',
				} as const),
			} as const),
			box: /* @__PURE__ */ Object.freeze({
				shadow: '--bs-popover-box-shadow',
			} as const),
			header: /* @__PURE__ */ Object.freeze({
				padding: /* @__PURE__ */ Object.freeze({
					x: '--bs-popover-header-padding-x',
					y: '--bs-popover-header-padding-y',
				} as const),
				font: /* @__PURE__ */ Object.freeze({
					size: '--bs-popover-header-font-size',
				} as const),
				color: '--bs-popover-header-color',
				bg: '--bs-popover-header-bg',
			} as const),
			body: /* @__PURE__ */ Object.freeze({
				padding: /* @__PURE__ */ Object.freeze({
					x: '--bs-popover-body-padding-x',
					y: '--bs-popover-body-padding-y',
				} as const),
				color: '--bs-popover-body-color',
			} as const),
			arrow: /* @__PURE__ */ Object.freeze({
				width: '--bs-popover-arrow-width',
				height: '--bs-popover-arrow-height',
				border: '--bs-popover-arrow-border',
			} as const),
		} as const),
		carousel: /* @__PURE__ */ Object.freeze({
			indicator: /* @__PURE__ */ Object.freeze({
				active: /* @__PURE__ */ Object.freeze({
					bg: '--bs-carousel-indicator-active-bg',
				} as const),
			} as const),
			caption: /* @__PURE__ */ Object.freeze({
				color: '--bs-carousel-caption-color',
			} as const),
			control: /* @__PURE__ */ Object.freeze({
				icon: /* @__PURE__ */ Object.freeze({
					filter: '--bs-carousel-control-icon-filter',
				} as const),
			} as const),
		} as const),
		spinner: /* @__PURE__ */ Object.freeze({
			width: '--bs-spinner-width',
			height: '--bs-spinner-height',
			vertical: /* @__PURE__ */ Object.freeze({
				align: '--bs-spinner-vertical-align',
			} as const),
			border: /* @__PURE__ */ Object.freeze({
				width: '--bs-spinner-border-width',
			} as const),
			animation: /* @__PURE__ */ Object.freeze({
				speed: '--bs-spinner-animation-speed',
				name: '--bs-spinner-animation-name',
			} as const),
		} as const),
		offcanvas: /* @__PURE__ */ Object.freeze({
			zindex: '--bs-offcanvas-zindex',
			width: '--bs-offcanvas-width',
			height: '--bs-offcanvas-height',
			padding: /* @__PURE__ */ Object.freeze({
				x: '--bs-offcanvas-padding-x',
				y: '--bs-offcanvas-padding-y',
			} as const),
			color: '--bs-offcanvas-color',
			bg: '--bs-offcanvas-bg',
			border: /* @__PURE__ */ Object.freeze({
				width: '--bs-offcanvas-border-width',
				color: '--bs-offcanvas-border-color',
			} as const),
			box: /* @__PURE__ */ Object.freeze({
				shadow: '--bs-offcanvas-box-shadow',
			} as const),
			transition: '--bs-offcanvas-transition',
			title: /* @__PURE__ */ Object.freeze({
				line: /* @__PURE__ */ Object.freeze({
					height: '--bs-offcanvas-title-line-height',
				} as const),
			} as const),
		} as const),
		aspect: /* @__PURE__ */ Object.freeze({
			ratio: '--bs-aspect-ratio',
		} as const),
		text: /* @__PURE__ */ Object.freeze({
			opacity: '--bs-text-opacity',
		} as const),
		bg: /* @__PURE__ */ Object.freeze({
			opacity: '--bs-bg-opacity',
		} as const),
	} as const),
	veneer: /* @__PURE__ */ Object.freeze({
		btn: /* @__PURE__ */ Object.freeze({
			primary: /* @__PURE__ */ Object.freeze({
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-primary-hover-bg' as const,
					border: '--vn-btn-primary-hover-border' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-primary-active-bg' as const,
					border: '--vn-btn-primary-active-border' as const,
				} as const),
				focus: /* @__PURE__ */ Object.freeze({
					rgb: '--vn-btn-primary-focus-rgb' as const,
				} as const),
			} as const),
			secondary: /* @__PURE__ */ Object.freeze({
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-secondary-hover-bg' as const,
					border: '--vn-btn-secondary-hover-border' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-secondary-active-bg' as const,
					border: '--vn-btn-secondary-active-border' as const,
				} as const),
				focus: /* @__PURE__ */ Object.freeze({
					rgb: '--vn-btn-secondary-focus-rgb' as const,
				} as const),
			} as const),
			success: /* @__PURE__ */ Object.freeze({
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-success-hover-bg' as const,
					border: '--vn-btn-success-hover-border' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-success-active-bg' as const,
					border: '--vn-btn-success-active-border' as const,
				} as const),
				focus: /* @__PURE__ */ Object.freeze({
					rgb: '--vn-btn-success-focus-rgb' as const,
				} as const),
			} as const),
			info: /* @__PURE__ */ Object.freeze({
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-info-hover-bg' as const,
					border: '--vn-btn-info-hover-border' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-info-active-bg' as const,
					border: '--vn-btn-info-active-border' as const,
				} as const),
				focus: /* @__PURE__ */ Object.freeze({
					rgb: '--vn-btn-info-focus-rgb' as const,
				} as const),
			} as const),
			warning: /* @__PURE__ */ Object.freeze({
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-warning-hover-bg' as const,
					border: '--vn-btn-warning-hover-border' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-warning-active-bg' as const,
					border: '--vn-btn-warning-active-border' as const,
				} as const),
				focus: /* @__PURE__ */ Object.freeze({
					rgb: '--vn-btn-warning-focus-rgb' as const,
				} as const),
			} as const),
			danger: /* @__PURE__ */ Object.freeze({
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-danger-hover-bg' as const,
					border: '--vn-btn-danger-hover-border' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-danger-active-bg' as const,
					border: '--vn-btn-danger-active-border' as const,
				} as const),
				focus: /* @__PURE__ */ Object.freeze({
					rgb: '--vn-btn-danger-focus-rgb' as const,
				} as const),
			} as const),
			light: /* @__PURE__ */ Object.freeze({
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-light-hover-bg' as const,
					border: '--vn-btn-light-hover-border' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-light-active-bg' as const,
					border: '--vn-btn-light-active-border' as const,
				} as const),
				focus: /* @__PURE__ */ Object.freeze({
					rgb: '--vn-btn-light-focus-rgb' as const,
				} as const),
			} as const),
			dark: /* @__PURE__ */ Object.freeze({
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-dark-hover-bg' as const,
					border: '--vn-btn-dark-hover-border' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-btn-dark-active-bg' as const,
					border: '--vn-btn-dark-active-border' as const,
				} as const),
				focus: /* @__PURE__ */ Object.freeze({
					rgb: '--vn-btn-dark-focus-rgb' as const,
				} as const),
			} as const),
			focus: /* @__PURE__ */ Object.freeze({
				opacity: '--vn-btn-focus-opacity' as const,
			} as const),
			outline: /* @__PURE__ */ Object.freeze({
				primary: /* @__PURE__ */ Object.freeze({
					ink: '--vn-btn-outline-primary-ink' as const,
					focus: /* @__PURE__ */ Object.freeze({
						rgb: '--vn-btn-outline-primary-focus-rgb' as const,
					} as const),
				} as const),
				secondary: /* @__PURE__ */ Object.freeze({
					ink: '--vn-btn-outline-secondary-ink' as const,
					focus: /* @__PURE__ */ Object.freeze({
						rgb: '--vn-btn-outline-secondary-focus-rgb' as const,
					} as const),
				} as const),
				success: /* @__PURE__ */ Object.freeze({
					ink: '--vn-btn-outline-success-ink' as const,
					focus: /* @__PURE__ */ Object.freeze({
						rgb: '--vn-btn-outline-success-focus-rgb' as const,
					} as const),
				} as const),
				info: /* @__PURE__ */ Object.freeze({
					ink: '--vn-btn-outline-info-ink' as const,
					focus: /* @__PURE__ */ Object.freeze({
						rgb: '--vn-btn-outline-info-focus-rgb' as const,
					} as const),
				} as const),
				warning: /* @__PURE__ */ Object.freeze({
					ink: '--vn-btn-outline-warning-ink' as const,
					focus: /* @__PURE__ */ Object.freeze({
						rgb: '--vn-btn-outline-warning-focus-rgb' as const,
					} as const),
				} as const),
				danger: /* @__PURE__ */ Object.freeze({
					ink: '--vn-btn-outline-danger-ink' as const,
					focus: /* @__PURE__ */ Object.freeze({
						rgb: '--vn-btn-outline-danger-focus-rgb' as const,
					} as const),
				} as const),
				light: /* @__PURE__ */ Object.freeze({
					ink: '--vn-btn-outline-light-ink' as const,
					focus: /* @__PURE__ */ Object.freeze({
						rgb: '--vn-btn-outline-light-focus-rgb' as const,
					} as const),
				} as const),
				dark: /* @__PURE__ */ Object.freeze({
					ink: '--vn-btn-outline-dark-ink' as const,
					focus: /* @__PURE__ */ Object.freeze({
						rgb: '--vn-btn-outline-dark-focus-rgb' as const,
					} as const),
				} as const),
			} as const),
		} as const),
		purple: /* @__PURE__ */ Object.freeze({
			text: /* @__PURE__ */ Object.freeze({
				emphasis: '--vn-purple-text-emphasis' as const,
			} as const),
			bg: /* @__PURE__ */ Object.freeze({
				subtle: '--vn-purple-bg-subtle' as const,
			} as const),
			border: /* @__PURE__ */ Object.freeze({
				subtle: '--vn-purple-border-subtle' as const,
			} as const),
		} as const),
		page: /* @__PURE__ */ Object.freeze({
			bg: '--vn-page-bg' as const,
		} as const),
		syntax: /* @__PURE__ */ Object.freeze({
			comment: '--vn-syntax-comment' as const,
			keyword: '--vn-syntax-keyword' as const,
			string: '--vn-syntax-string' as const,
			escape: '--vn-syntax-escape' as const,
			constant: '--vn-syntax-constant' as const,
			function: '--vn-syntax-function' as const,
			type: '--vn-syntax-type' as const,
			tag: '--vn-syntax-tag' as const,
			attribute: '--vn-syntax-attribute' as const,
			property: '--vn-syntax-property' as const,
			variable: '--vn-syntax-variable' as const,
			punctuation: '--vn-syntax-punctuation' as const,
			gutter: '--vn-syntax-gutter' as const,
		} as const),
		status: /* @__PURE__ */ Object.freeze({
			color: '--vn-status-color' as const,
			icon: '--vn-status-icon' as const,
			ink: '--vn-status-ink' as const,
			shape: '--vn-status-shape' as const,
			tooltip: /* @__PURE__ */ Object.freeze({
				bg: '--vn-status-tooltip-bg' as const,
				color: '--vn-status-tooltip-color' as const,
			} as const),
		} as const),
		avatar: /* @__PURE__ */ Object.freeze({
			size: '--vn-avatar-size' as const,
		} as const),
		row: /* @__PURE__ */ Object.freeze({
			cols: /* @__PURE__ */ Object.freeze({
				min: '--vn-row-cols-min' as const,
			} as const),
		} as const),
		content: /* @__PURE__ */ Object.freeze({
			visibility: /* @__PURE__ */ Object.freeze({
				size: '--vn-content-visibility-size' as const,
			} as const),
		} as const),
		inset: /* @__PURE__ */ Object.freeze({
			top: '--vn-inset-top' as const,
			right: '--vn-inset-right' as const,
			bottom: '--vn-inset-bottom' as const,
			left: '--vn-inset-left' as const,
			keyboard: '--vn-inset-keyboard' as const,
		} as const),
		heading: /* @__PURE__ */ Object.freeze({
			1: /* @__PURE__ */ Object.freeze({ size: '--vn-heading-1-size' as const } as const),
			2: /* @__PURE__ */ Object.freeze({ size: '--vn-heading-2-size' as const } as const),
			3: /* @__PURE__ */ Object.freeze({ size: '--vn-heading-3-size' as const } as const),
			4: /* @__PURE__ */ Object.freeze({ size: '--vn-heading-4-size' as const } as const),
			5: /* @__PURE__ */ Object.freeze({ size: '--vn-heading-5-size' as const } as const),
			6: /* @__PURE__ */ Object.freeze({ size: '--vn-heading-6-size' as const } as const),
		} as const),
		blockquote: /* @__PURE__ */ Object.freeze({
			footer: /* @__PURE__ */ Object.freeze({
				dash: '--vn-blockquote-footer-dash' as const,
			} as const),
		} as const),
		link: /* @__PURE__ */ Object.freeze({
			external: /* @__PURE__ */ Object.freeze({
				text: '--vn-link-external-text' as const,
			} as const),
		} as const),
		drag: /* @__PURE__ */ Object.freeze({
			color: '--vn-drag-color' as const,
			tint: '--vn-drag-tint' as const,
			size: '--vn-drag-size' as const,
			opacity: '--vn-drag-opacity' as const,
			empty: '--vn-drag-empty' as const,
		} as const),
		form: /* @__PURE__ */ Object.freeze({
			focus: /* @__PURE__ */ Object.freeze({
				border: '--vn-form-focus-border' as const,
			} as const),
			contrast: /* @__PURE__ */ Object.freeze({
				focus: /* @__PURE__ */ Object.freeze({
					border: '--vn-form-contrast-focus-border' as const,
				} as const),
			} as const),
			floating: /* @__PURE__ */ Object.freeze({
				label: /* @__PURE__ */ Object.freeze({
					opacity: '--vn-form-floating-label-opacity' as const,
				} as const),
			} as const),
			range: /* @__PURE__ */ Object.freeze({
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-form-range-active-bg' as const,
				} as const),
			} as const),
			valid: /* @__PURE__ */ Object.freeze({
				icon: '--vn-form-valid-icon' as const,
				focus: /* @__PURE__ */ Object.freeze({
					ring: '--vn-form-valid-focus-ring' as const,
				} as const),
			} as const),
			invalid: /* @__PURE__ */ Object.freeze({
				icon: '--vn-form-invalid-icon' as const,
				focus: /* @__PURE__ */ Object.freeze({
					ring: '--vn-form-invalid-focus-ring' as const,
				} as const),
			} as const),
		} as const),
		navbar: /* @__PURE__ */ Object.freeze({
			opacity: '--vn-navbar-opacity' as const,
			toggler: /* @__PURE__ */ Object.freeze({
				focus: /* @__PURE__ */ Object.freeze({
					ring: '--vn-navbar-toggler-focus-ring' as const,
				} as const),
			} as const),
		} as const),
		carousel: /* @__PURE__ */ Object.freeze({
			opacity: '--vn-carousel-opacity' as const,
		} as const),
		listbox: /* @__PURE__ */ Object.freeze({
			height: '--vn-listbox-height' as const,
		} as const),
		palette: /* @__PURE__ */ Object.freeze({
			height: '--vn-palette-height' as const,
		} as const),
		progress: /* @__PURE__ */ Object.freeze({
			transition: '--vn-progress-transition' as const,
		} as const),
		tree: /* @__PURE__ */ Object.freeze({
			indent: '--vn-tree-indent' as const,
		} as const),
		caret: /* @__PURE__ */ Object.freeze({
			gap: '--vn-caret-gap' as const,
		} as const),
		splitter: /* @__PURE__ */ Object.freeze({
			size: '--vn-splitter-size' as const,
			handle: '--vn-splitter-handle' as const,
		} as const),
		floater: /* @__PURE__ */ Object.freeze({
			gap: '--vn-floater-gap' as const,
			top: '--vn-floater-top' as const,
			bottom: '--vn-floater-bottom' as const,
			start: '--vn-floater-start' as const,
			end: '--vn-floater-end' as const,
			inline: '--vn-floater-inline' as const,
			block: '--vn-floater-block' as const,
		} as const),
		interval: /* @__PURE__ */ Object.freeze({
			start: '--vn-interval-start' as const,
			end: '--vn-interval-end' as const,
		} as const),
		sticky: /* @__PURE__ */ Object.freeze({
			size: '--vn-sticky-size' as const,
		} as const),
		svh: /* @__PURE__ */ Object.freeze({
			min: '--vn-svh-min' as const,
			offset: '--vn-svh-offset' as const,
		} as const),
		toast: /* @__PURE__ */ Object.freeze({
			bg: '--vn-toast-bg' as const,
			lines: '--vn-toast-lines' as const,
			delay: '--vn-toast-delay' as const,
		} as const),
		toaster: /* @__PURE__ */ Object.freeze({
			size: '--vn-toaster-size' as const,
		} as const),
		table: /* @__PURE__ */ Object.freeze({
			primary: /* @__PURE__ */ Object.freeze({
				bg: '--vn-table-primary-bg' as const,
				ink: '--vn-table-primary-ink' as const,
				border: '--vn-table-primary-border' as const,
				striped: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-primary-striped-bg' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-primary-active-bg' as const,
				} as const),
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-primary-hover-bg' as const,
				} as const),
			} as const),
			secondary: /* @__PURE__ */ Object.freeze({
				bg: '--vn-table-secondary-bg' as const,
				ink: '--vn-table-secondary-ink' as const,
				border: '--vn-table-secondary-border' as const,
				striped: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-secondary-striped-bg' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-secondary-active-bg' as const,
				} as const),
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-secondary-hover-bg' as const,
				} as const),
			} as const),
			success: /* @__PURE__ */ Object.freeze({
				bg: '--vn-table-success-bg' as const,
				ink: '--vn-table-success-ink' as const,
				border: '--vn-table-success-border' as const,
				striped: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-success-striped-bg' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-success-active-bg' as const,
				} as const),
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-success-hover-bg' as const,
				} as const),
			} as const),
			info: /* @__PURE__ */ Object.freeze({
				bg: '--vn-table-info-bg' as const,
				ink: '--vn-table-info-ink' as const,
				border: '--vn-table-info-border' as const,
				striped: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-info-striped-bg' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-info-active-bg' as const,
				} as const),
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-info-hover-bg' as const,
				} as const),
			} as const),
			warning: /* @__PURE__ */ Object.freeze({
				bg: '--vn-table-warning-bg' as const,
				ink: '--vn-table-warning-ink' as const,
				border: '--vn-table-warning-border' as const,
				striped: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-warning-striped-bg' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-warning-active-bg' as const,
				} as const),
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-warning-hover-bg' as const,
				} as const),
			} as const),
			danger: /* @__PURE__ */ Object.freeze({
				bg: '--vn-table-danger-bg' as const,
				ink: '--vn-table-danger-ink' as const,
				border: '--vn-table-danger-border' as const,
				striped: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-danger-striped-bg' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-danger-active-bg' as const,
				} as const),
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-danger-hover-bg' as const,
				} as const),
			} as const),
			light: /* @__PURE__ */ Object.freeze({
				bg: '--vn-table-light-bg' as const,
				ink: '--vn-table-light-ink' as const,
				border: '--vn-table-light-border' as const,
				striped: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-light-striped-bg' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-light-active-bg' as const,
				} as const),
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-light-hover-bg' as const,
				} as const),
			} as const),
			dark: /* @__PURE__ */ Object.freeze({
				bg: '--vn-table-dark-bg' as const,
				ink: '--vn-table-dark-ink' as const,
				border: '--vn-table-dark-border' as const,
				striped: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-dark-striped-bg' as const,
				} as const),
				active: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-dark-active-bg' as const,
				} as const),
				hover: /* @__PURE__ */ Object.freeze({
					bg: '--vn-table-dark-hover-bg' as const,
				} as const),
			} as const),
		} as const),
	} as const),
} as const)

/**
 * Names classes by face, category, and hyphen segments, omitting a terminal `base` key.
 *
 * @remarks
 * A name that another name in its category subtree extends by a hyphen segment sits under a terminal `base` key. A name whose own last segment is `base` writes it twice. Numeric and digit-led segments are quoted keys. Every group is frozen.
 *
 * A root is a name declared outside the utilities API that another declared name extends by a hyphen segment; a root, every name a root prefixes, and every engine-written name carrying a root as a hyphen segment are components, so a modifier or an engine state specific to a component stays with it (`btn-primary`, `bs-tooltip-auto`) while a utility carrying a root's name in a later segment (`d-table`) stays a utility; a token-only class with no declared root is a modifier; a general engine-set state is a composable (`show`, `collapsing`); the remaining names of the utilities API are utilities; every other name is a component. A name with sites inside and outside the utilities API is refused. Membership means a style-rule selector reacts to the name, including compound-only names; an engine write alone does not confer membership.
 *
 * The `veneer` group names every class the built styles sheet selects. A Bootstrap class a partial of the sheet selects sits under `veneer.components` at the key path it holds under `bootstrap.components`; a class that only the sheet declares sits under `veneer.modifiers` or `veneer.utilities`.
 *
 * @example
 * ```ts
 * CLASS_NAMES.bootstrap.components.btn.base // 'btn'
 * CLASS_NAMES.bootstrap.components.btn.primary // 'btn-primary'
 * CLASS_NAMES.bootstrap.utilities.d.md.none // 'd-md-none'
 * CLASS_NAMES.bootstrap.modifiers.bg.opacity['50'] // 'bg-opacity-50'
 * CLASS_NAMES.bootstrap.composables.show // 'show'
 * CLASS_NAMES.bootstrap.utilities.lh.base.base // 'lh-base'
 * ```
 */
export const CLASS_NAMES = /* @__PURE__ */ Object.freeze({
	bootstrap: /* @__PURE__ */ Object.freeze({
		components: /* @__PURE__ */ Object.freeze({
			accordion: /* @__PURE__ */ Object.freeze({
				base: 'accordion' as const,
				body: 'accordion-body' as const,
				button: 'accordion-button' as const,
				collapse: 'accordion-collapse' as const,
				flush: 'accordion-flush' as const,
				header: 'accordion-header' as const,
				item: 'accordion-item' as const,
			}),
			alert: /* @__PURE__ */ Object.freeze({
				base: 'alert' as const,
				danger: 'alert-danger' as const,
				dark: 'alert-dark' as const,
				dismissible: 'alert-dismissible' as const,
				heading: 'alert-heading' as const,
				info: 'alert-info' as const,
				light: 'alert-light' as const,
				link: 'alert-link' as const,
				primary: 'alert-primary' as const,
				secondary: 'alert-secondary' as const,
				success: 'alert-success' as const,
				warning: 'alert-warning' as const,
			}),
			badge: 'badge' as const,
			bi: 'bi' as const,
			blockquote: /* @__PURE__ */ Object.freeze({
				base: 'blockquote' as const,
				footer: 'blockquote-footer' as const,
			}),
			breadcrumb: /* @__PURE__ */ Object.freeze({
				base: 'breadcrumb' as const,
				item: 'breadcrumb-item' as const,
			}),
			bs: /* @__PURE__ */ Object.freeze({
				popover: /* @__PURE__ */ Object.freeze({
					auto: 'bs-popover-auto' as const,
					bottom: 'bs-popover-bottom' as const,
					end: 'bs-popover-end' as const,
					start: 'bs-popover-start' as const,
					top: 'bs-popover-top' as const,
				}),
				tooltip: /* @__PURE__ */ Object.freeze({
					auto: 'bs-tooltip-auto' as const,
					bottom: 'bs-tooltip-bottom' as const,
					end: 'bs-tooltip-end' as const,
					start: 'bs-tooltip-start' as const,
					top: 'bs-tooltip-top' as const,
				}),
			}),
			btn: /* @__PURE__ */ Object.freeze({
				base: 'btn' as const,
				check: 'btn-check' as const,
				close: /* @__PURE__ */ Object.freeze({
					base: 'btn-close' as const,
					white: 'btn-close-white' as const,
				}),
				danger: 'btn-danger' as const,
				dark: 'btn-dark' as const,
				group: /* @__PURE__ */ Object.freeze({
					base: 'btn-group' as const,
					lg: 'btn-group-lg' as const,
					sm: 'btn-group-sm' as const,
					vertical: 'btn-group-vertical' as const,
				}),
				info: 'btn-info' as const,
				lg: 'btn-lg' as const,
				light: 'btn-light' as const,
				link: 'btn-link' as const,
				outline: /* @__PURE__ */ Object.freeze({
					danger: 'btn-outline-danger' as const,
					dark: 'btn-outline-dark' as const,
					info: 'btn-outline-info' as const,
					light: 'btn-outline-light' as const,
					primary: 'btn-outline-primary' as const,
					secondary: 'btn-outline-secondary' as const,
					success: 'btn-outline-success' as const,
					warning: 'btn-outline-warning' as const,
				}),
				primary: 'btn-primary' as const,
				secondary: 'btn-secondary' as const,
				sm: 'btn-sm' as const,
				success: 'btn-success' as const,
				toolbar: 'btn-toolbar' as const,
				warning: 'btn-warning' as const,
			}),
			caption: /* @__PURE__ */ Object.freeze({
				top: 'caption-top' as const,
			}),
			card: /* @__PURE__ */ Object.freeze({
				base: 'card' as const,
				body: 'card-body' as const,
				footer: 'card-footer' as const,
				group: 'card-group' as const,
				header: /* @__PURE__ */ Object.freeze({
					base: 'card-header' as const,
					pills: 'card-header-pills' as const,
					tabs: 'card-header-tabs' as const,
				}),
				img: /* @__PURE__ */ Object.freeze({
					base: 'card-img' as const,
					bottom: 'card-img-bottom' as const,
					overlay: 'card-img-overlay' as const,
					top: 'card-img-top' as const,
				}),
				link: 'card-link' as const,
				subtitle: 'card-subtitle' as const,
				text: 'card-text' as const,
				title: 'card-title' as const,
			}),
			carousel: /* @__PURE__ */ Object.freeze({
				base: 'carousel' as const,
				caption: 'carousel-caption' as const,
				control: /* @__PURE__ */ Object.freeze({
					next: /* @__PURE__ */ Object.freeze({
						base: 'carousel-control-next' as const,
						icon: 'carousel-control-next-icon' as const,
					}),
					prev: /* @__PURE__ */ Object.freeze({
						base: 'carousel-control-prev' as const,
						icon: 'carousel-control-prev-icon' as const,
					}),
				}),
				dark: 'carousel-dark' as const,
				fade: 'carousel-fade' as const,
				indicators: 'carousel-indicators' as const,
				inner: 'carousel-inner' as const,
				item: /* @__PURE__ */ Object.freeze({
					base: 'carousel-item' as const,
					end: 'carousel-item-end' as const,
					next: 'carousel-item-next' as const,
					prev: 'carousel-item-prev' as const,
					start: 'carousel-item-start' as const,
				}),
			}),
			clearfix: 'clearfix' as const,
			col: /* @__PURE__ */ Object.freeze({
				'1': 'col-1' as const,
				'10': 'col-10' as const,
				'11': 'col-11' as const,
				'12': 'col-12' as const,
				'2': 'col-2' as const,
				'3': 'col-3' as const,
				'4': 'col-4' as const,
				'5': 'col-5' as const,
				'6': 'col-6' as const,
				'7': 'col-7' as const,
				'8': 'col-8' as const,
				'9': 'col-9' as const,
				auto: 'col-auto' as const,
				base: 'col' as const,
				form: /* @__PURE__ */ Object.freeze({
					label: /* @__PURE__ */ Object.freeze({
						base: 'col-form-label' as const,
						lg: 'col-form-label-lg' as const,
						sm: 'col-form-label-sm' as const,
					}),
				}),
				lg: /* @__PURE__ */ Object.freeze({
					'1': 'col-lg-1' as const,
					'10': 'col-lg-10' as const,
					'11': 'col-lg-11' as const,
					'12': 'col-lg-12' as const,
					'2': 'col-lg-2' as const,
					'3': 'col-lg-3' as const,
					'4': 'col-lg-4' as const,
					'5': 'col-lg-5' as const,
					'6': 'col-lg-6' as const,
					'7': 'col-lg-7' as const,
					'8': 'col-lg-8' as const,
					'9': 'col-lg-9' as const,
					auto: 'col-lg-auto' as const,
					base: 'col-lg' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'1': 'col-md-1' as const,
					'10': 'col-md-10' as const,
					'11': 'col-md-11' as const,
					'12': 'col-md-12' as const,
					'2': 'col-md-2' as const,
					'3': 'col-md-3' as const,
					'4': 'col-md-4' as const,
					'5': 'col-md-5' as const,
					'6': 'col-md-6' as const,
					'7': 'col-md-7' as const,
					'8': 'col-md-8' as const,
					'9': 'col-md-9' as const,
					auto: 'col-md-auto' as const,
					base: 'col-md' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'1': 'col-sm-1' as const,
					'10': 'col-sm-10' as const,
					'11': 'col-sm-11' as const,
					'12': 'col-sm-12' as const,
					'2': 'col-sm-2' as const,
					'3': 'col-sm-3' as const,
					'4': 'col-sm-4' as const,
					'5': 'col-sm-5' as const,
					'6': 'col-sm-6' as const,
					'7': 'col-sm-7' as const,
					'8': 'col-sm-8' as const,
					'9': 'col-sm-9' as const,
					auto: 'col-sm-auto' as const,
					base: 'col-sm' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'1': 'col-xl-1' as const,
					'10': 'col-xl-10' as const,
					'11': 'col-xl-11' as const,
					'12': 'col-xl-12' as const,
					'2': 'col-xl-2' as const,
					'3': 'col-xl-3' as const,
					'4': 'col-xl-4' as const,
					'5': 'col-xl-5' as const,
					'6': 'col-xl-6' as const,
					'7': 'col-xl-7' as const,
					'8': 'col-xl-8' as const,
					'9': 'col-xl-9' as const,
					auto: 'col-xl-auto' as const,
					base: 'col-xl' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'1': 'col-xxl-1' as const,
					'10': 'col-xxl-10' as const,
					'11': 'col-xxl-11' as const,
					'12': 'col-xxl-12' as const,
					'2': 'col-xxl-2' as const,
					'3': 'col-xxl-3' as const,
					'4': 'col-xxl-4' as const,
					'5': 'col-xxl-5' as const,
					'6': 'col-xxl-6' as const,
					'7': 'col-xxl-7' as const,
					'8': 'col-xxl-8' as const,
					'9': 'col-xxl-9' as const,
					auto: 'col-xxl-auto' as const,
					base: 'col-xxl' as const,
				}),
			}),
			collapse: /* @__PURE__ */ Object.freeze({
				base: 'collapse' as const,
				horizontal: 'collapse-horizontal' as const,
			}),
			container: /* @__PURE__ */ Object.freeze({
				base: 'container' as const,
				fluid: 'container-fluid' as const,
				lg: 'container-lg' as const,
				md: 'container-md' as const,
				sm: 'container-sm' as const,
				xl: 'container-xl' as const,
				xxl: 'container-xxl' as const,
			}),
			disabled: 'disabled' as const,
			display: /* @__PURE__ */ Object.freeze({
				'1': 'display-1' as const,
				'2': 'display-2' as const,
				'3': 'display-3' as const,
				'4': 'display-4' as const,
				'5': 'display-5' as const,
				'6': 'display-6' as const,
			}),
			dropdown: /* @__PURE__ */ Object.freeze({
				base: 'dropdown' as const,
				center: 'dropdown-center' as const,
				divider: 'dropdown-divider' as const,
				header: 'dropdown-header' as const,
				item: /* @__PURE__ */ Object.freeze({
					base: 'dropdown-item' as const,
					text: 'dropdown-item-text' as const,
				}),
				menu: /* @__PURE__ */ Object.freeze({
					base: 'dropdown-menu' as const,
					dark: 'dropdown-menu-dark' as const,
					end: 'dropdown-menu-end' as const,
					lg: /* @__PURE__ */ Object.freeze({
						end: 'dropdown-menu-lg-end' as const,
						start: 'dropdown-menu-lg-start' as const,
					}),
					md: /* @__PURE__ */ Object.freeze({
						end: 'dropdown-menu-md-end' as const,
						start: 'dropdown-menu-md-start' as const,
					}),
					sm: /* @__PURE__ */ Object.freeze({
						end: 'dropdown-menu-sm-end' as const,
						start: 'dropdown-menu-sm-start' as const,
					}),
					start: 'dropdown-menu-start' as const,
					xl: /* @__PURE__ */ Object.freeze({
						end: 'dropdown-menu-xl-end' as const,
						start: 'dropdown-menu-xl-start' as const,
					}),
					xxl: /* @__PURE__ */ Object.freeze({
						end: 'dropdown-menu-xxl-end' as const,
						start: 'dropdown-menu-xxl-start' as const,
					}),
				}),
				toggle: /* @__PURE__ */ Object.freeze({
					base: 'dropdown-toggle' as const,
					split: 'dropdown-toggle-split' as const,
				}),
			}),
			dropend: 'dropend' as const,
			dropstart: 'dropstart' as const,
			dropup: /* @__PURE__ */ Object.freeze({
				base: 'dropup' as const,
				center: 'dropup-center' as const,
			}),
			figure: /* @__PURE__ */ Object.freeze({
				base: 'figure' as const,
				caption: 'figure-caption' as const,
				img: 'figure-img' as const,
			}),
			fixed: /* @__PURE__ */ Object.freeze({
				bottom: 'fixed-bottom' as const,
				top: 'fixed-top' as const,
			}),
			focus: /* @__PURE__ */ Object.freeze({
				ring: /* @__PURE__ */ Object.freeze({
					base: 'focus-ring' as const,
					danger: 'focus-ring-danger' as const,
					dark: 'focus-ring-dark' as const,
					info: 'focus-ring-info' as const,
					light: 'focus-ring-light' as const,
					primary: 'focus-ring-primary' as const,
					secondary: 'focus-ring-secondary' as const,
					success: 'focus-ring-success' as const,
					warning: 'focus-ring-warning' as const,
				}),
			}),
			form: /* @__PURE__ */ Object.freeze({
				check: /* @__PURE__ */ Object.freeze({
					base: 'form-check' as const,
					inline: 'form-check-inline' as const,
					input: 'form-check-input' as const,
					label: 'form-check-label' as const,
					reverse: 'form-check-reverse' as const,
				}),
				control: /* @__PURE__ */ Object.freeze({
					base: 'form-control' as const,
					color: 'form-control-color' as const,
					lg: 'form-control-lg' as const,
					plaintext: 'form-control-plaintext' as const,
					sm: 'form-control-sm' as const,
				}),
				floating: 'form-floating' as const,
				label: 'form-label' as const,
				range: 'form-range' as const,
				select: /* @__PURE__ */ Object.freeze({
					base: 'form-select' as const,
					lg: 'form-select-lg' as const,
					sm: 'form-select-sm' as const,
				}),
				switch: 'form-switch' as const,
				text: 'form-text' as const,
			}),
			h1: 'h1' as const,
			h2: 'h2' as const,
			h3: 'h3' as const,
			h4: 'h4' as const,
			h5: 'h5' as const,
			h6: 'h6' as const,
			has: /* @__PURE__ */ Object.freeze({
				validation: 'has-validation' as const,
			}),
			hstack: 'hstack' as const,
			icon: /* @__PURE__ */ Object.freeze({
				link: /* @__PURE__ */ Object.freeze({
					base: 'icon-link' as const,
					hover: 'icon-link-hover' as const,
				}),
			}),
			img: /* @__PURE__ */ Object.freeze({
				fluid: 'img-fluid' as const,
				thumbnail: 'img-thumbnail' as const,
			}),
			initialism: 'initialism' as const,
			input: /* @__PURE__ */ Object.freeze({
				group: /* @__PURE__ */ Object.freeze({
					base: 'input-group' as const,
					lg: 'input-group-lg' as const,
					sm: 'input-group-sm' as const,
					text: 'input-group-text' as const,
				}),
			}),
			invalid: /* @__PURE__ */ Object.freeze({
				feedback: 'invalid-feedback' as const,
				tooltip: 'invalid-tooltip' as const,
			}),
			is: /* @__PURE__ */ Object.freeze({
				invalid: 'is-invalid' as const,
				valid: 'is-valid' as const,
			}),
			lead: 'lead' as const,
			link: /* @__PURE__ */ Object.freeze({
				body: /* @__PURE__ */ Object.freeze({
					emphasis: 'link-body-emphasis' as const,
				}),
				danger: 'link-danger' as const,
				dark: 'link-dark' as const,
				info: 'link-info' as const,
				light: 'link-light' as const,
				primary: 'link-primary' as const,
				secondary: 'link-secondary' as const,
				success: 'link-success' as const,
				warning: 'link-warning' as const,
			}),
			list: /* @__PURE__ */ Object.freeze({
				group: /* @__PURE__ */ Object.freeze({
					base: 'list-group' as const,
					flush: 'list-group-flush' as const,
					horizontal: /* @__PURE__ */ Object.freeze({
						base: 'list-group-horizontal' as const,
						lg: 'list-group-horizontal-lg' as const,
						md: 'list-group-horizontal-md' as const,
						sm: 'list-group-horizontal-sm' as const,
						xl: 'list-group-horizontal-xl' as const,
						xxl: 'list-group-horizontal-xxl' as const,
					}),
					item: /* @__PURE__ */ Object.freeze({
						action: 'list-group-item-action' as const,
						base: 'list-group-item' as const,
						danger: 'list-group-item-danger' as const,
						dark: 'list-group-item-dark' as const,
						info: 'list-group-item-info' as const,
						light: 'list-group-item-light' as const,
						primary: 'list-group-item-primary' as const,
						secondary: 'list-group-item-secondary' as const,
						success: 'list-group-item-success' as const,
						warning: 'list-group-item-warning' as const,
					}),
					numbered: 'list-group-numbered' as const,
				}),
				inline: /* @__PURE__ */ Object.freeze({
					base: 'list-inline' as const,
					item: 'list-inline-item' as const,
				}),
				unstyled: 'list-unstyled' as const,
			}),
			mark: 'mark' as const,
			modal: /* @__PURE__ */ Object.freeze({
				backdrop: 'modal-backdrop' as const,
				base: 'modal' as const,
				body: 'modal-body' as const,
				content: 'modal-content' as const,
				dialog: /* @__PURE__ */ Object.freeze({
					base: 'modal-dialog' as const,
					centered: 'modal-dialog-centered' as const,
					scrollable: 'modal-dialog-scrollable' as const,
				}),
				footer: 'modal-footer' as const,
				fullscreen: /* @__PURE__ */ Object.freeze({
					base: 'modal-fullscreen' as const,
					lg: /* @__PURE__ */ Object.freeze({
						down: 'modal-fullscreen-lg-down' as const,
					}),
					md: /* @__PURE__ */ Object.freeze({
						down: 'modal-fullscreen-md-down' as const,
					}),
					sm: /* @__PURE__ */ Object.freeze({
						down: 'modal-fullscreen-sm-down' as const,
					}),
					xl: /* @__PURE__ */ Object.freeze({
						down: 'modal-fullscreen-xl-down' as const,
					}),
					xxl: /* @__PURE__ */ Object.freeze({
						down: 'modal-fullscreen-xxl-down' as const,
					}),
				}),
				header: 'modal-header' as const,
				lg: 'modal-lg' as const,
				sm: 'modal-sm' as const,
				static: 'modal-static' as const,
				title: 'modal-title' as const,
				xl: 'modal-xl' as const,
			}),
			nav: /* @__PURE__ */ Object.freeze({
				base: 'nav' as const,
				fill: 'nav-fill' as const,
				item: 'nav-item' as const,
				justified: 'nav-justified' as const,
				link: 'nav-link' as const,
				pills: 'nav-pills' as const,
				tabs: 'nav-tabs' as const,
				underline: 'nav-underline' as const,
			}),
			navbar: /* @__PURE__ */ Object.freeze({
				base: 'navbar' as const,
				brand: 'navbar-brand' as const,
				collapse: 'navbar-collapse' as const,
				dark: 'navbar-dark' as const,
				expand: /* @__PURE__ */ Object.freeze({
					base: 'navbar-expand' as const,
					lg: 'navbar-expand-lg' as const,
					md: 'navbar-expand-md' as const,
					sm: 'navbar-expand-sm' as const,
					xl: 'navbar-expand-xl' as const,
					xxl: 'navbar-expand-xxl' as const,
				}),
				nav: /* @__PURE__ */ Object.freeze({
					base: 'navbar-nav' as const,
					scroll: 'navbar-nav-scroll' as const,
				}),
				text: 'navbar-text' as const,
				toggler: /* @__PURE__ */ Object.freeze({
					base: 'navbar-toggler' as const,
					icon: 'navbar-toggler-icon' as const,
				}),
			}),
			offcanvas: /* @__PURE__ */ Object.freeze({
				backdrop: 'offcanvas-backdrop' as const,
				base: 'offcanvas' as const,
				body: 'offcanvas-body' as const,
				bottom: 'offcanvas-bottom' as const,
				end: 'offcanvas-end' as const,
				header: 'offcanvas-header' as const,
				lg: 'offcanvas-lg' as const,
				md: 'offcanvas-md' as const,
				sm: 'offcanvas-sm' as const,
				start: 'offcanvas-start' as const,
				title: 'offcanvas-title' as const,
				top: 'offcanvas-top' as const,
				xl: 'offcanvas-xl' as const,
				xxl: 'offcanvas-xxl' as const,
			}),
			offset: /* @__PURE__ */ Object.freeze({
				'1': 'offset-1' as const,
				'10': 'offset-10' as const,
				'11': 'offset-11' as const,
				'2': 'offset-2' as const,
				'3': 'offset-3' as const,
				'4': 'offset-4' as const,
				'5': 'offset-5' as const,
				'6': 'offset-6' as const,
				'7': 'offset-7' as const,
				'8': 'offset-8' as const,
				'9': 'offset-9' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'offset-lg-0' as const,
					'1': 'offset-lg-1' as const,
					'10': 'offset-lg-10' as const,
					'11': 'offset-lg-11' as const,
					'2': 'offset-lg-2' as const,
					'3': 'offset-lg-3' as const,
					'4': 'offset-lg-4' as const,
					'5': 'offset-lg-5' as const,
					'6': 'offset-lg-6' as const,
					'7': 'offset-lg-7' as const,
					'8': 'offset-lg-8' as const,
					'9': 'offset-lg-9' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'offset-md-0' as const,
					'1': 'offset-md-1' as const,
					'10': 'offset-md-10' as const,
					'11': 'offset-md-11' as const,
					'2': 'offset-md-2' as const,
					'3': 'offset-md-3' as const,
					'4': 'offset-md-4' as const,
					'5': 'offset-md-5' as const,
					'6': 'offset-md-6' as const,
					'7': 'offset-md-7' as const,
					'8': 'offset-md-8' as const,
					'9': 'offset-md-9' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'offset-sm-0' as const,
					'1': 'offset-sm-1' as const,
					'10': 'offset-sm-10' as const,
					'11': 'offset-sm-11' as const,
					'2': 'offset-sm-2' as const,
					'3': 'offset-sm-3' as const,
					'4': 'offset-sm-4' as const,
					'5': 'offset-sm-5' as const,
					'6': 'offset-sm-6' as const,
					'7': 'offset-sm-7' as const,
					'8': 'offset-sm-8' as const,
					'9': 'offset-sm-9' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'offset-xl-0' as const,
					'1': 'offset-xl-1' as const,
					'10': 'offset-xl-10' as const,
					'11': 'offset-xl-11' as const,
					'2': 'offset-xl-2' as const,
					'3': 'offset-xl-3' as const,
					'4': 'offset-xl-4' as const,
					'5': 'offset-xl-5' as const,
					'6': 'offset-xl-6' as const,
					'7': 'offset-xl-7' as const,
					'8': 'offset-xl-8' as const,
					'9': 'offset-xl-9' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'offset-xxl-0' as const,
					'1': 'offset-xxl-1' as const,
					'10': 'offset-xxl-10' as const,
					'11': 'offset-xxl-11' as const,
					'2': 'offset-xxl-2' as const,
					'3': 'offset-xxl-3' as const,
					'4': 'offset-xxl-4' as const,
					'5': 'offset-xxl-5' as const,
					'6': 'offset-xxl-6' as const,
					'7': 'offset-xxl-7' as const,
					'8': 'offset-xxl-8' as const,
					'9': 'offset-xxl-9' as const,
				}),
			}),
			page: /* @__PURE__ */ Object.freeze({
				item: 'page-item' as const,
				link: 'page-link' as const,
			}),
			pagination: /* @__PURE__ */ Object.freeze({
				base: 'pagination' as const,
				lg: 'pagination-lg' as const,
				sm: 'pagination-sm' as const,
			}),
			placeholder: /* @__PURE__ */ Object.freeze({
				base: 'placeholder' as const,
				glow: 'placeholder-glow' as const,
				lg: 'placeholder-lg' as const,
				sm: 'placeholder-sm' as const,
				wave: 'placeholder-wave' as const,
				xs: 'placeholder-xs' as const,
			}),
			popover: /* @__PURE__ */ Object.freeze({
				arrow: 'popover-arrow' as const,
				base: 'popover' as const,
				body: 'popover-body' as const,
				header: 'popover-header' as const,
			}),
			progress: /* @__PURE__ */ Object.freeze({
				bar: /* @__PURE__ */ Object.freeze({
					animated: 'progress-bar-animated' as const,
					base: 'progress-bar' as const,
					striped: 'progress-bar-striped' as const,
				}),
				base: 'progress' as const,
				stacked: 'progress-stacked' as const,
			}),
			ratio: /* @__PURE__ */ Object.freeze({
				'16x9': 'ratio-16x9' as const,
				'1x1': 'ratio-1x1' as const,
				'21x9': 'ratio-21x9' as const,
				'4x3': 'ratio-4x3' as const,
				base: 'ratio' as const,
			}),
			row: /* @__PURE__ */ Object.freeze({
				base: 'row' as const,
				cols: /* @__PURE__ */ Object.freeze({
					'1': 'row-cols-1' as const,
					'2': 'row-cols-2' as const,
					'3': 'row-cols-3' as const,
					'4': 'row-cols-4' as const,
					'5': 'row-cols-5' as const,
					'6': 'row-cols-6' as const,
					auto: 'row-cols-auto' as const,
					lg: /* @__PURE__ */ Object.freeze({
						'1': 'row-cols-lg-1' as const,
						'2': 'row-cols-lg-2' as const,
						'3': 'row-cols-lg-3' as const,
						'4': 'row-cols-lg-4' as const,
						'5': 'row-cols-lg-5' as const,
						'6': 'row-cols-lg-6' as const,
						auto: 'row-cols-lg-auto' as const,
					}),
					md: /* @__PURE__ */ Object.freeze({
						'1': 'row-cols-md-1' as const,
						'2': 'row-cols-md-2' as const,
						'3': 'row-cols-md-3' as const,
						'4': 'row-cols-md-4' as const,
						'5': 'row-cols-md-5' as const,
						'6': 'row-cols-md-6' as const,
						auto: 'row-cols-md-auto' as const,
					}),
					sm: /* @__PURE__ */ Object.freeze({
						'1': 'row-cols-sm-1' as const,
						'2': 'row-cols-sm-2' as const,
						'3': 'row-cols-sm-3' as const,
						'4': 'row-cols-sm-4' as const,
						'5': 'row-cols-sm-5' as const,
						'6': 'row-cols-sm-6' as const,
						auto: 'row-cols-sm-auto' as const,
					}),
					xl: /* @__PURE__ */ Object.freeze({
						'1': 'row-cols-xl-1' as const,
						'2': 'row-cols-xl-2' as const,
						'3': 'row-cols-xl-3' as const,
						'4': 'row-cols-xl-4' as const,
						'5': 'row-cols-xl-5' as const,
						'6': 'row-cols-xl-6' as const,
						auto: 'row-cols-xl-auto' as const,
					}),
					xxl: /* @__PURE__ */ Object.freeze({
						'1': 'row-cols-xxl-1' as const,
						'2': 'row-cols-xxl-2' as const,
						'3': 'row-cols-xxl-3' as const,
						'4': 'row-cols-xxl-4' as const,
						'5': 'row-cols-xxl-5' as const,
						'6': 'row-cols-xxl-6' as const,
						auto: 'row-cols-xxl-auto' as const,
					}),
				}),
				gap: /* @__PURE__ */ Object.freeze({
					'0': 'row-gap-0' as const,
					'1': 'row-gap-1' as const,
					'2': 'row-gap-2' as const,
					'3': 'row-gap-3' as const,
					'4': 'row-gap-4' as const,
					'5': 'row-gap-5' as const,
					lg: /* @__PURE__ */ Object.freeze({
						'0': 'row-gap-lg-0' as const,
						'1': 'row-gap-lg-1' as const,
						'2': 'row-gap-lg-2' as const,
						'3': 'row-gap-lg-3' as const,
						'4': 'row-gap-lg-4' as const,
						'5': 'row-gap-lg-5' as const,
					}),
					md: /* @__PURE__ */ Object.freeze({
						'0': 'row-gap-md-0' as const,
						'1': 'row-gap-md-1' as const,
						'2': 'row-gap-md-2' as const,
						'3': 'row-gap-md-3' as const,
						'4': 'row-gap-md-4' as const,
						'5': 'row-gap-md-5' as const,
					}),
					sm: /* @__PURE__ */ Object.freeze({
						'0': 'row-gap-sm-0' as const,
						'1': 'row-gap-sm-1' as const,
						'2': 'row-gap-sm-2' as const,
						'3': 'row-gap-sm-3' as const,
						'4': 'row-gap-sm-4' as const,
						'5': 'row-gap-sm-5' as const,
					}),
					xl: /* @__PURE__ */ Object.freeze({
						'0': 'row-gap-xl-0' as const,
						'1': 'row-gap-xl-1' as const,
						'2': 'row-gap-xl-2' as const,
						'3': 'row-gap-xl-3' as const,
						'4': 'row-gap-xl-4' as const,
						'5': 'row-gap-xl-5' as const,
					}),
					xxl: /* @__PURE__ */ Object.freeze({
						'0': 'row-gap-xxl-0' as const,
						'1': 'row-gap-xxl-1' as const,
						'2': 'row-gap-xxl-2' as const,
						'3': 'row-gap-xxl-3' as const,
						'4': 'row-gap-xxl-4' as const,
						'5': 'row-gap-xxl-5' as const,
					}),
				}),
			}),
			small: 'small' as const,
			spinner: /* @__PURE__ */ Object.freeze({
				border: /* @__PURE__ */ Object.freeze({
					base: 'spinner-border' as const,
					sm: 'spinner-border-sm' as const,
				}),
				grow: /* @__PURE__ */ Object.freeze({
					base: 'spinner-grow' as const,
					sm: 'spinner-grow-sm' as const,
				}),
			}),
			sticky: /* @__PURE__ */ Object.freeze({
				bottom: 'sticky-bottom' as const,
				lg: /* @__PURE__ */ Object.freeze({
					bottom: 'sticky-lg-bottom' as const,
					top: 'sticky-lg-top' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					bottom: 'sticky-md-bottom' as const,
					top: 'sticky-md-top' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					bottom: 'sticky-sm-bottom' as const,
					top: 'sticky-sm-top' as const,
				}),
				top: 'sticky-top' as const,
				xl: /* @__PURE__ */ Object.freeze({
					bottom: 'sticky-xl-bottom' as const,
					top: 'sticky-xl-top' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					bottom: 'sticky-xxl-bottom' as const,
					top: 'sticky-xxl-top' as const,
				}),
			}),
			stretched: /* @__PURE__ */ Object.freeze({
				link: 'stretched-link' as const,
			}),
			tab: /* @__PURE__ */ Object.freeze({
				content: 'tab-content' as const,
				pane: 'tab-pane' as const,
			}),
			table: /* @__PURE__ */ Object.freeze({
				active: 'table-active' as const,
				base: 'table' as const,
				bordered: 'table-bordered' as const,
				borderless: 'table-borderless' as const,
				danger: 'table-danger' as const,
				dark: 'table-dark' as const,
				group: /* @__PURE__ */ Object.freeze({
					divider: 'table-group-divider' as const,
				}),
				hover: 'table-hover' as const,
				info: 'table-info' as const,
				light: 'table-light' as const,
				primary: 'table-primary' as const,
				responsive: /* @__PURE__ */ Object.freeze({
					base: 'table-responsive' as const,
					lg: 'table-responsive-lg' as const,
					md: 'table-responsive-md' as const,
					sm: 'table-responsive-sm' as const,
					xl: 'table-responsive-xl' as const,
					xxl: 'table-responsive-xxl' as const,
				}),
				secondary: 'table-secondary' as const,
				sm: 'table-sm' as const,
				striped: /* @__PURE__ */ Object.freeze({
					base: 'table-striped' as const,
					columns: 'table-striped-columns' as const,
				}),
				success: 'table-success' as const,
				warning: 'table-warning' as const,
			}),
			text: /* @__PURE__ */ Object.freeze({
				bg: /* @__PURE__ */ Object.freeze({
					danger: 'text-bg-danger' as const,
					dark: 'text-bg-dark' as const,
					info: 'text-bg-info' as const,
					light: 'text-bg-light' as const,
					primary: 'text-bg-primary' as const,
					secondary: 'text-bg-secondary' as const,
					success: 'text-bg-success' as const,
					warning: 'text-bg-warning' as const,
				}),
				truncate: 'text-truncate' as const,
			}),
			toast: /* @__PURE__ */ Object.freeze({
				base: 'toast' as const,
				body: 'toast-body' as const,
				container: 'toast-container' as const,
				header: 'toast-header' as const,
			}),
			tooltip: /* @__PURE__ */ Object.freeze({
				arrow: 'tooltip-arrow' as const,
				base: 'tooltip' as const,
				inner: 'tooltip-inner' as const,
			}),
			valid: /* @__PURE__ */ Object.freeze({
				feedback: 'valid-feedback' as const,
				tooltip: 'valid-tooltip' as const,
			}),
			visually: /* @__PURE__ */ Object.freeze({
				hidden: /* @__PURE__ */ Object.freeze({
					base: 'visually-hidden' as const,
					focusable: 'visually-hidden-focusable' as const,
				}),
			}),
			vr: 'vr' as const,
			vstack: 'vstack' as const,
			was: /* @__PURE__ */ Object.freeze({
				validated: 'was-validated' as const,
			}),
		}),
		composables: /* @__PURE__ */ Object.freeze({
			active: 'active' as const,
			collapsed: 'collapsed' as const,
			collapsing: 'collapsing' as const,
			fade: 'fade' as const,
			hiding: 'hiding' as const,
			pointer: /* @__PURE__ */ Object.freeze({
				event: 'pointer-event' as const,
			}),
			show: 'show' as const,
			showing: 'showing' as const,
		}),
		modifiers: /* @__PURE__ */ Object.freeze({
			bg: /* @__PURE__ */ Object.freeze({
				opacity: /* @__PURE__ */ Object.freeze({
					'10': 'bg-opacity-10' as const,
					'100': 'bg-opacity-100' as const,
					'25': 'bg-opacity-25' as const,
					'50': 'bg-opacity-50' as const,
					'75': 'bg-opacity-75' as const,
				}),
			}),
			border: /* @__PURE__ */ Object.freeze({
				opacity: /* @__PURE__ */ Object.freeze({
					'10': 'border-opacity-10' as const,
					'100': 'border-opacity-100' as const,
					'25': 'border-opacity-25' as const,
					'50': 'border-opacity-50' as const,
					'75': 'border-opacity-75' as const,
				}),
			}),
			g: /* @__PURE__ */ Object.freeze({
				'0': 'g-0' as const,
				'1': 'g-1' as const,
				'2': 'g-2' as const,
				'3': 'g-3' as const,
				'4': 'g-4' as const,
				'5': 'g-5' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'g-lg-0' as const,
					'1': 'g-lg-1' as const,
					'2': 'g-lg-2' as const,
					'3': 'g-lg-3' as const,
					'4': 'g-lg-4' as const,
					'5': 'g-lg-5' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'g-md-0' as const,
					'1': 'g-md-1' as const,
					'2': 'g-md-2' as const,
					'3': 'g-md-3' as const,
					'4': 'g-md-4' as const,
					'5': 'g-md-5' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'g-sm-0' as const,
					'1': 'g-sm-1' as const,
					'2': 'g-sm-2' as const,
					'3': 'g-sm-3' as const,
					'4': 'g-sm-4' as const,
					'5': 'g-sm-5' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'g-xl-0' as const,
					'1': 'g-xl-1' as const,
					'2': 'g-xl-2' as const,
					'3': 'g-xl-3' as const,
					'4': 'g-xl-4' as const,
					'5': 'g-xl-5' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'g-xxl-0' as const,
					'1': 'g-xxl-1' as const,
					'2': 'g-xxl-2' as const,
					'3': 'g-xxl-3' as const,
					'4': 'g-xxl-4' as const,
					'5': 'g-xxl-5' as const,
				}),
			}),
			gx: /* @__PURE__ */ Object.freeze({
				'0': 'gx-0' as const,
				'1': 'gx-1' as const,
				'2': 'gx-2' as const,
				'3': 'gx-3' as const,
				'4': 'gx-4' as const,
				'5': 'gx-5' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'gx-lg-0' as const,
					'1': 'gx-lg-1' as const,
					'2': 'gx-lg-2' as const,
					'3': 'gx-lg-3' as const,
					'4': 'gx-lg-4' as const,
					'5': 'gx-lg-5' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'gx-md-0' as const,
					'1': 'gx-md-1' as const,
					'2': 'gx-md-2' as const,
					'3': 'gx-md-3' as const,
					'4': 'gx-md-4' as const,
					'5': 'gx-md-5' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'gx-sm-0' as const,
					'1': 'gx-sm-1' as const,
					'2': 'gx-sm-2' as const,
					'3': 'gx-sm-3' as const,
					'4': 'gx-sm-4' as const,
					'5': 'gx-sm-5' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'gx-xl-0' as const,
					'1': 'gx-xl-1' as const,
					'2': 'gx-xl-2' as const,
					'3': 'gx-xl-3' as const,
					'4': 'gx-xl-4' as const,
					'5': 'gx-xl-5' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'gx-xxl-0' as const,
					'1': 'gx-xxl-1' as const,
					'2': 'gx-xxl-2' as const,
					'3': 'gx-xxl-3' as const,
					'4': 'gx-xxl-4' as const,
					'5': 'gx-xxl-5' as const,
				}),
			}),
			gy: /* @__PURE__ */ Object.freeze({
				'0': 'gy-0' as const,
				'1': 'gy-1' as const,
				'2': 'gy-2' as const,
				'3': 'gy-3' as const,
				'4': 'gy-4' as const,
				'5': 'gy-5' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'gy-lg-0' as const,
					'1': 'gy-lg-1' as const,
					'2': 'gy-lg-2' as const,
					'3': 'gy-lg-3' as const,
					'4': 'gy-lg-4' as const,
					'5': 'gy-lg-5' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'gy-md-0' as const,
					'1': 'gy-md-1' as const,
					'2': 'gy-md-2' as const,
					'3': 'gy-md-3' as const,
					'4': 'gy-md-4' as const,
					'5': 'gy-md-5' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'gy-sm-0' as const,
					'1': 'gy-sm-1' as const,
					'2': 'gy-sm-2' as const,
					'3': 'gy-sm-3' as const,
					'4': 'gy-sm-4' as const,
					'5': 'gy-sm-5' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'gy-xl-0' as const,
					'1': 'gy-xl-1' as const,
					'2': 'gy-xl-2' as const,
					'3': 'gy-xl-3' as const,
					'4': 'gy-xl-4' as const,
					'5': 'gy-xl-5' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'gy-xxl-0' as const,
					'1': 'gy-xxl-1' as const,
					'2': 'gy-xxl-2' as const,
					'3': 'gy-xxl-3' as const,
					'4': 'gy-xxl-4' as const,
					'5': 'gy-xxl-5' as const,
				}),
			}),
			link: /* @__PURE__ */ Object.freeze({
				opacity: /* @__PURE__ */ Object.freeze({
					'10': /* @__PURE__ */ Object.freeze({
						base: 'link-opacity-10' as const,
						hover: 'link-opacity-10-hover' as const,
					}),
					'100': /* @__PURE__ */ Object.freeze({
						base: 'link-opacity-100' as const,
						hover: 'link-opacity-100-hover' as const,
					}),
					'25': /* @__PURE__ */ Object.freeze({
						base: 'link-opacity-25' as const,
						hover: 'link-opacity-25-hover' as const,
					}),
					'50': /* @__PURE__ */ Object.freeze({
						base: 'link-opacity-50' as const,
						hover: 'link-opacity-50-hover' as const,
					}),
					'75': /* @__PURE__ */ Object.freeze({
						base: 'link-opacity-75' as const,
						hover: 'link-opacity-75-hover' as const,
					}),
				}),
				underline: /* @__PURE__ */ Object.freeze({
					opacity: /* @__PURE__ */ Object.freeze({
						'0': /* @__PURE__ */ Object.freeze({
							base: 'link-underline-opacity-0' as const,
							hover: 'link-underline-opacity-0-hover' as const,
						}),
						'10': /* @__PURE__ */ Object.freeze({
							base: 'link-underline-opacity-10' as const,
							hover: 'link-underline-opacity-10-hover' as const,
						}),
						'100': /* @__PURE__ */ Object.freeze({
							base: 'link-underline-opacity-100' as const,
							hover: 'link-underline-opacity-100-hover' as const,
						}),
						'25': /* @__PURE__ */ Object.freeze({
							base: 'link-underline-opacity-25' as const,
							hover: 'link-underline-opacity-25-hover' as const,
						}),
						'50': /* @__PURE__ */ Object.freeze({
							base: 'link-underline-opacity-50' as const,
							hover: 'link-underline-opacity-50-hover' as const,
						}),
						'75': /* @__PURE__ */ Object.freeze({
							base: 'link-underline-opacity-75' as const,
							hover: 'link-underline-opacity-75-hover' as const,
						}),
					}),
				}),
			}),
			text: /* @__PURE__ */ Object.freeze({
				opacity: /* @__PURE__ */ Object.freeze({
					'100': 'text-opacity-100' as const,
					'25': 'text-opacity-25' as const,
					'50': 'text-opacity-50' as const,
					'75': 'text-opacity-75' as const,
				}),
			}),
		}),
		utilities: /* @__PURE__ */ Object.freeze({
			align: /* @__PURE__ */ Object.freeze({
				baseline: 'align-baseline' as const,
				bottom: 'align-bottom' as const,
				content: /* @__PURE__ */ Object.freeze({
					around: 'align-content-around' as const,
					between: 'align-content-between' as const,
					center: 'align-content-center' as const,
					end: 'align-content-end' as const,
					lg: /* @__PURE__ */ Object.freeze({
						around: 'align-content-lg-around' as const,
						between: 'align-content-lg-between' as const,
						center: 'align-content-lg-center' as const,
						end: 'align-content-lg-end' as const,
						start: 'align-content-lg-start' as const,
						stretch: 'align-content-lg-stretch' as const,
					}),
					md: /* @__PURE__ */ Object.freeze({
						around: 'align-content-md-around' as const,
						between: 'align-content-md-between' as const,
						center: 'align-content-md-center' as const,
						end: 'align-content-md-end' as const,
						start: 'align-content-md-start' as const,
						stretch: 'align-content-md-stretch' as const,
					}),
					sm: /* @__PURE__ */ Object.freeze({
						around: 'align-content-sm-around' as const,
						between: 'align-content-sm-between' as const,
						center: 'align-content-sm-center' as const,
						end: 'align-content-sm-end' as const,
						start: 'align-content-sm-start' as const,
						stretch: 'align-content-sm-stretch' as const,
					}),
					start: 'align-content-start' as const,
					stretch: 'align-content-stretch' as const,
					xl: /* @__PURE__ */ Object.freeze({
						around: 'align-content-xl-around' as const,
						between: 'align-content-xl-between' as const,
						center: 'align-content-xl-center' as const,
						end: 'align-content-xl-end' as const,
						start: 'align-content-xl-start' as const,
						stretch: 'align-content-xl-stretch' as const,
					}),
					xxl: /* @__PURE__ */ Object.freeze({
						around: 'align-content-xxl-around' as const,
						between: 'align-content-xxl-between' as const,
						center: 'align-content-xxl-center' as const,
						end: 'align-content-xxl-end' as const,
						start: 'align-content-xxl-start' as const,
						stretch: 'align-content-xxl-stretch' as const,
					}),
				}),
				items: /* @__PURE__ */ Object.freeze({
					baseline: 'align-items-baseline' as const,
					center: 'align-items-center' as const,
					end: 'align-items-end' as const,
					lg: /* @__PURE__ */ Object.freeze({
						baseline: 'align-items-lg-baseline' as const,
						center: 'align-items-lg-center' as const,
						end: 'align-items-lg-end' as const,
						start: 'align-items-lg-start' as const,
						stretch: 'align-items-lg-stretch' as const,
					}),
					md: /* @__PURE__ */ Object.freeze({
						baseline: 'align-items-md-baseline' as const,
						center: 'align-items-md-center' as const,
						end: 'align-items-md-end' as const,
						start: 'align-items-md-start' as const,
						stretch: 'align-items-md-stretch' as const,
					}),
					sm: /* @__PURE__ */ Object.freeze({
						baseline: 'align-items-sm-baseline' as const,
						center: 'align-items-sm-center' as const,
						end: 'align-items-sm-end' as const,
						start: 'align-items-sm-start' as const,
						stretch: 'align-items-sm-stretch' as const,
					}),
					start: 'align-items-start' as const,
					stretch: 'align-items-stretch' as const,
					xl: /* @__PURE__ */ Object.freeze({
						baseline: 'align-items-xl-baseline' as const,
						center: 'align-items-xl-center' as const,
						end: 'align-items-xl-end' as const,
						start: 'align-items-xl-start' as const,
						stretch: 'align-items-xl-stretch' as const,
					}),
					xxl: /* @__PURE__ */ Object.freeze({
						baseline: 'align-items-xxl-baseline' as const,
						center: 'align-items-xxl-center' as const,
						end: 'align-items-xxl-end' as const,
						start: 'align-items-xxl-start' as const,
						stretch: 'align-items-xxl-stretch' as const,
					}),
				}),
				middle: 'align-middle' as const,
				self: /* @__PURE__ */ Object.freeze({
					auto: 'align-self-auto' as const,
					baseline: 'align-self-baseline' as const,
					center: 'align-self-center' as const,
					end: 'align-self-end' as const,
					lg: /* @__PURE__ */ Object.freeze({
						auto: 'align-self-lg-auto' as const,
						baseline: 'align-self-lg-baseline' as const,
						center: 'align-self-lg-center' as const,
						end: 'align-self-lg-end' as const,
						start: 'align-self-lg-start' as const,
						stretch: 'align-self-lg-stretch' as const,
					}),
					md: /* @__PURE__ */ Object.freeze({
						auto: 'align-self-md-auto' as const,
						baseline: 'align-self-md-baseline' as const,
						center: 'align-self-md-center' as const,
						end: 'align-self-md-end' as const,
						start: 'align-self-md-start' as const,
						stretch: 'align-self-md-stretch' as const,
					}),
					sm: /* @__PURE__ */ Object.freeze({
						auto: 'align-self-sm-auto' as const,
						baseline: 'align-self-sm-baseline' as const,
						center: 'align-self-sm-center' as const,
						end: 'align-self-sm-end' as const,
						start: 'align-self-sm-start' as const,
						stretch: 'align-self-sm-stretch' as const,
					}),
					start: 'align-self-start' as const,
					stretch: 'align-self-stretch' as const,
					xl: /* @__PURE__ */ Object.freeze({
						auto: 'align-self-xl-auto' as const,
						baseline: 'align-self-xl-baseline' as const,
						center: 'align-self-xl-center' as const,
						end: 'align-self-xl-end' as const,
						start: 'align-self-xl-start' as const,
						stretch: 'align-self-xl-stretch' as const,
					}),
					xxl: /* @__PURE__ */ Object.freeze({
						auto: 'align-self-xxl-auto' as const,
						baseline: 'align-self-xxl-baseline' as const,
						center: 'align-self-xxl-center' as const,
						end: 'align-self-xxl-end' as const,
						start: 'align-self-xxl-start' as const,
						stretch: 'align-self-xxl-stretch' as const,
					}),
				}),
				text: /* @__PURE__ */ Object.freeze({
					bottom: 'align-text-bottom' as const,
					top: 'align-text-top' as const,
				}),
				top: 'align-top' as const,
			}),
			bg: /* @__PURE__ */ Object.freeze({
				black: 'bg-black' as const,
				body: /* @__PURE__ */ Object.freeze({
					base: 'bg-body' as const,
					secondary: 'bg-body-secondary' as const,
					tertiary: 'bg-body-tertiary' as const,
				}),
				danger: /* @__PURE__ */ Object.freeze({
					base: 'bg-danger' as const,
					subtle: 'bg-danger-subtle' as const,
				}),
				dark: /* @__PURE__ */ Object.freeze({
					base: 'bg-dark' as const,
					subtle: 'bg-dark-subtle' as const,
				}),
				gradient: 'bg-gradient' as const,
				info: /* @__PURE__ */ Object.freeze({
					base: 'bg-info' as const,
					subtle: 'bg-info-subtle' as const,
				}),
				light: /* @__PURE__ */ Object.freeze({
					base: 'bg-light' as const,
					subtle: 'bg-light-subtle' as const,
				}),
				primary: /* @__PURE__ */ Object.freeze({
					base: 'bg-primary' as const,
					subtle: 'bg-primary-subtle' as const,
				}),
				secondary: /* @__PURE__ */ Object.freeze({
					base: 'bg-secondary' as const,
					subtle: 'bg-secondary-subtle' as const,
				}),
				success: /* @__PURE__ */ Object.freeze({
					base: 'bg-success' as const,
					subtle: 'bg-success-subtle' as const,
				}),
				transparent: 'bg-transparent' as const,
				warning: /* @__PURE__ */ Object.freeze({
					base: 'bg-warning' as const,
					subtle: 'bg-warning-subtle' as const,
				}),
				white: 'bg-white' as const,
			}),
			border: /* @__PURE__ */ Object.freeze({
				'0': 'border-0' as const,
				'1': 'border-1' as const,
				'2': 'border-2' as const,
				'3': 'border-3' as const,
				'4': 'border-4' as const,
				'5': 'border-5' as const,
				base: 'border' as const,
				black: 'border-black' as const,
				bottom: /* @__PURE__ */ Object.freeze({
					'0': 'border-bottom-0' as const,
					base: 'border-bottom' as const,
				}),
				danger: /* @__PURE__ */ Object.freeze({
					base: 'border-danger' as const,
					subtle: 'border-danger-subtle' as const,
				}),
				dark: /* @__PURE__ */ Object.freeze({
					base: 'border-dark' as const,
					subtle: 'border-dark-subtle' as const,
				}),
				end: /* @__PURE__ */ Object.freeze({
					'0': 'border-end-0' as const,
					base: 'border-end' as const,
				}),
				info: /* @__PURE__ */ Object.freeze({
					base: 'border-info' as const,
					subtle: 'border-info-subtle' as const,
				}),
				light: /* @__PURE__ */ Object.freeze({
					base: 'border-light' as const,
					subtle: 'border-light-subtle' as const,
				}),
				primary: /* @__PURE__ */ Object.freeze({
					base: 'border-primary' as const,
					subtle: 'border-primary-subtle' as const,
				}),
				secondary: /* @__PURE__ */ Object.freeze({
					base: 'border-secondary' as const,
					subtle: 'border-secondary-subtle' as const,
				}),
				start: /* @__PURE__ */ Object.freeze({
					'0': 'border-start-0' as const,
					base: 'border-start' as const,
				}),
				success: /* @__PURE__ */ Object.freeze({
					base: 'border-success' as const,
					subtle: 'border-success-subtle' as const,
				}),
				top: /* @__PURE__ */ Object.freeze({
					'0': 'border-top-0' as const,
					base: 'border-top' as const,
				}),
				warning: /* @__PURE__ */ Object.freeze({
					base: 'border-warning' as const,
					subtle: 'border-warning-subtle' as const,
				}),
				white: 'border-white' as const,
			}),
			bottom: /* @__PURE__ */ Object.freeze({
				'0': 'bottom-0' as const,
				'100': 'bottom-100' as const,
				'50': 'bottom-50' as const,
			}),
			column: /* @__PURE__ */ Object.freeze({
				gap: /* @__PURE__ */ Object.freeze({
					'0': 'column-gap-0' as const,
					'1': 'column-gap-1' as const,
					'2': 'column-gap-2' as const,
					'3': 'column-gap-3' as const,
					'4': 'column-gap-4' as const,
					'5': 'column-gap-5' as const,
					lg: /* @__PURE__ */ Object.freeze({
						'0': 'column-gap-lg-0' as const,
						'1': 'column-gap-lg-1' as const,
						'2': 'column-gap-lg-2' as const,
						'3': 'column-gap-lg-3' as const,
						'4': 'column-gap-lg-4' as const,
						'5': 'column-gap-lg-5' as const,
					}),
					md: /* @__PURE__ */ Object.freeze({
						'0': 'column-gap-md-0' as const,
						'1': 'column-gap-md-1' as const,
						'2': 'column-gap-md-2' as const,
						'3': 'column-gap-md-3' as const,
						'4': 'column-gap-md-4' as const,
						'5': 'column-gap-md-5' as const,
					}),
					sm: /* @__PURE__ */ Object.freeze({
						'0': 'column-gap-sm-0' as const,
						'1': 'column-gap-sm-1' as const,
						'2': 'column-gap-sm-2' as const,
						'3': 'column-gap-sm-3' as const,
						'4': 'column-gap-sm-4' as const,
						'5': 'column-gap-sm-5' as const,
					}),
					xl: /* @__PURE__ */ Object.freeze({
						'0': 'column-gap-xl-0' as const,
						'1': 'column-gap-xl-1' as const,
						'2': 'column-gap-xl-2' as const,
						'3': 'column-gap-xl-3' as const,
						'4': 'column-gap-xl-4' as const,
						'5': 'column-gap-xl-5' as const,
					}),
					xxl: /* @__PURE__ */ Object.freeze({
						'0': 'column-gap-xxl-0' as const,
						'1': 'column-gap-xxl-1' as const,
						'2': 'column-gap-xxl-2' as const,
						'3': 'column-gap-xxl-3' as const,
						'4': 'column-gap-xxl-4' as const,
						'5': 'column-gap-xxl-5' as const,
					}),
				}),
			}),
			d: /* @__PURE__ */ Object.freeze({
				block: 'd-block' as const,
				flex: 'd-flex' as const,
				grid: 'd-grid' as const,
				inline: /* @__PURE__ */ Object.freeze({
					base: 'd-inline' as const,
					block: 'd-inline-block' as const,
					flex: 'd-inline-flex' as const,
					grid: 'd-inline-grid' as const,
				}),
				lg: /* @__PURE__ */ Object.freeze({
					block: 'd-lg-block' as const,
					flex: 'd-lg-flex' as const,
					grid: 'd-lg-grid' as const,
					inline: /* @__PURE__ */ Object.freeze({
						base: 'd-lg-inline' as const,
						block: 'd-lg-inline-block' as const,
						flex: 'd-lg-inline-flex' as const,
						grid: 'd-lg-inline-grid' as const,
					}),
					none: 'd-lg-none' as const,
					table: /* @__PURE__ */ Object.freeze({
						base: 'd-lg-table' as const,
						cell: 'd-lg-table-cell' as const,
						row: 'd-lg-table-row' as const,
					}),
				}),
				md: /* @__PURE__ */ Object.freeze({
					block: 'd-md-block' as const,
					flex: 'd-md-flex' as const,
					grid: 'd-md-grid' as const,
					inline: /* @__PURE__ */ Object.freeze({
						base: 'd-md-inline' as const,
						block: 'd-md-inline-block' as const,
						flex: 'd-md-inline-flex' as const,
						grid: 'd-md-inline-grid' as const,
					}),
					none: 'd-md-none' as const,
					table: /* @__PURE__ */ Object.freeze({
						base: 'd-md-table' as const,
						cell: 'd-md-table-cell' as const,
						row: 'd-md-table-row' as const,
					}),
				}),
				none: 'd-none' as const,
				print: /* @__PURE__ */ Object.freeze({
					block: 'd-print-block' as const,
					flex: 'd-print-flex' as const,
					grid: 'd-print-grid' as const,
					inline: /* @__PURE__ */ Object.freeze({
						base: 'd-print-inline' as const,
						block: 'd-print-inline-block' as const,
						flex: 'd-print-inline-flex' as const,
						grid: 'd-print-inline-grid' as const,
					}),
					none: 'd-print-none' as const,
					table: /* @__PURE__ */ Object.freeze({
						base: 'd-print-table' as const,
						cell: 'd-print-table-cell' as const,
						row: 'd-print-table-row' as const,
					}),
				}),
				sm: /* @__PURE__ */ Object.freeze({
					block: 'd-sm-block' as const,
					flex: 'd-sm-flex' as const,
					grid: 'd-sm-grid' as const,
					inline: /* @__PURE__ */ Object.freeze({
						base: 'd-sm-inline' as const,
						block: 'd-sm-inline-block' as const,
						flex: 'd-sm-inline-flex' as const,
						grid: 'd-sm-inline-grid' as const,
					}),
					none: 'd-sm-none' as const,
					table: /* @__PURE__ */ Object.freeze({
						base: 'd-sm-table' as const,
						cell: 'd-sm-table-cell' as const,
						row: 'd-sm-table-row' as const,
					}),
				}),
				table: /* @__PURE__ */ Object.freeze({
					base: 'd-table' as const,
					cell: 'd-table-cell' as const,
					row: 'd-table-row' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					block: 'd-xl-block' as const,
					flex: 'd-xl-flex' as const,
					grid: 'd-xl-grid' as const,
					inline: /* @__PURE__ */ Object.freeze({
						base: 'd-xl-inline' as const,
						block: 'd-xl-inline-block' as const,
						flex: 'd-xl-inline-flex' as const,
						grid: 'd-xl-inline-grid' as const,
					}),
					none: 'd-xl-none' as const,
					table: /* @__PURE__ */ Object.freeze({
						base: 'd-xl-table' as const,
						cell: 'd-xl-table-cell' as const,
						row: 'd-xl-table-row' as const,
					}),
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					block: 'd-xxl-block' as const,
					flex: 'd-xxl-flex' as const,
					grid: 'd-xxl-grid' as const,
					inline: /* @__PURE__ */ Object.freeze({
						base: 'd-xxl-inline' as const,
						block: 'd-xxl-inline-block' as const,
						flex: 'd-xxl-inline-flex' as const,
						grid: 'd-xxl-inline-grid' as const,
					}),
					none: 'd-xxl-none' as const,
					table: /* @__PURE__ */ Object.freeze({
						base: 'd-xxl-table' as const,
						cell: 'd-xxl-table-cell' as const,
						row: 'd-xxl-table-row' as const,
					}),
				}),
			}),
			end: /* @__PURE__ */ Object.freeze({
				'0': 'end-0' as const,
				'100': 'end-100' as const,
				'50': 'end-50' as const,
			}),
			flex: /* @__PURE__ */ Object.freeze({
				column: /* @__PURE__ */ Object.freeze({
					base: 'flex-column' as const,
					reverse: 'flex-column-reverse' as const,
				}),
				fill: 'flex-fill' as const,
				grow: /* @__PURE__ */ Object.freeze({
					'0': 'flex-grow-0' as const,
					'1': 'flex-grow-1' as const,
				}),
				lg: /* @__PURE__ */ Object.freeze({
					column: /* @__PURE__ */ Object.freeze({
						base: 'flex-lg-column' as const,
						reverse: 'flex-lg-column-reverse' as const,
					}),
					fill: 'flex-lg-fill' as const,
					grow: /* @__PURE__ */ Object.freeze({
						'0': 'flex-lg-grow-0' as const,
						'1': 'flex-lg-grow-1' as const,
					}),
					nowrap: 'flex-lg-nowrap' as const,
					row: /* @__PURE__ */ Object.freeze({
						base: 'flex-lg-row' as const,
						reverse: 'flex-lg-row-reverse' as const,
					}),
					shrink: /* @__PURE__ */ Object.freeze({
						'0': 'flex-lg-shrink-0' as const,
						'1': 'flex-lg-shrink-1' as const,
					}),
					wrap: /* @__PURE__ */ Object.freeze({
						base: 'flex-lg-wrap' as const,
						reverse: 'flex-lg-wrap-reverse' as const,
					}),
				}),
				md: /* @__PURE__ */ Object.freeze({
					column: /* @__PURE__ */ Object.freeze({
						base: 'flex-md-column' as const,
						reverse: 'flex-md-column-reverse' as const,
					}),
					fill: 'flex-md-fill' as const,
					grow: /* @__PURE__ */ Object.freeze({
						'0': 'flex-md-grow-0' as const,
						'1': 'flex-md-grow-1' as const,
					}),
					nowrap: 'flex-md-nowrap' as const,
					row: /* @__PURE__ */ Object.freeze({
						base: 'flex-md-row' as const,
						reverse: 'flex-md-row-reverse' as const,
					}),
					shrink: /* @__PURE__ */ Object.freeze({
						'0': 'flex-md-shrink-0' as const,
						'1': 'flex-md-shrink-1' as const,
					}),
					wrap: /* @__PURE__ */ Object.freeze({
						base: 'flex-md-wrap' as const,
						reverse: 'flex-md-wrap-reverse' as const,
					}),
				}),
				nowrap: 'flex-nowrap' as const,
				row: /* @__PURE__ */ Object.freeze({
					base: 'flex-row' as const,
					reverse: 'flex-row-reverse' as const,
				}),
				shrink: /* @__PURE__ */ Object.freeze({
					'0': 'flex-shrink-0' as const,
					'1': 'flex-shrink-1' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					column: /* @__PURE__ */ Object.freeze({
						base: 'flex-sm-column' as const,
						reverse: 'flex-sm-column-reverse' as const,
					}),
					fill: 'flex-sm-fill' as const,
					grow: /* @__PURE__ */ Object.freeze({
						'0': 'flex-sm-grow-0' as const,
						'1': 'flex-sm-grow-1' as const,
					}),
					nowrap: 'flex-sm-nowrap' as const,
					row: /* @__PURE__ */ Object.freeze({
						base: 'flex-sm-row' as const,
						reverse: 'flex-sm-row-reverse' as const,
					}),
					shrink: /* @__PURE__ */ Object.freeze({
						'0': 'flex-sm-shrink-0' as const,
						'1': 'flex-sm-shrink-1' as const,
					}),
					wrap: /* @__PURE__ */ Object.freeze({
						base: 'flex-sm-wrap' as const,
						reverse: 'flex-sm-wrap-reverse' as const,
					}),
				}),
				wrap: /* @__PURE__ */ Object.freeze({
					base: 'flex-wrap' as const,
					reverse: 'flex-wrap-reverse' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					column: /* @__PURE__ */ Object.freeze({
						base: 'flex-xl-column' as const,
						reverse: 'flex-xl-column-reverse' as const,
					}),
					fill: 'flex-xl-fill' as const,
					grow: /* @__PURE__ */ Object.freeze({
						'0': 'flex-xl-grow-0' as const,
						'1': 'flex-xl-grow-1' as const,
					}),
					nowrap: 'flex-xl-nowrap' as const,
					row: /* @__PURE__ */ Object.freeze({
						base: 'flex-xl-row' as const,
						reverse: 'flex-xl-row-reverse' as const,
					}),
					shrink: /* @__PURE__ */ Object.freeze({
						'0': 'flex-xl-shrink-0' as const,
						'1': 'flex-xl-shrink-1' as const,
					}),
					wrap: /* @__PURE__ */ Object.freeze({
						base: 'flex-xl-wrap' as const,
						reverse: 'flex-xl-wrap-reverse' as const,
					}),
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					column: /* @__PURE__ */ Object.freeze({
						base: 'flex-xxl-column' as const,
						reverse: 'flex-xxl-column-reverse' as const,
					}),
					fill: 'flex-xxl-fill' as const,
					grow: /* @__PURE__ */ Object.freeze({
						'0': 'flex-xxl-grow-0' as const,
						'1': 'flex-xxl-grow-1' as const,
					}),
					nowrap: 'flex-xxl-nowrap' as const,
					row: /* @__PURE__ */ Object.freeze({
						base: 'flex-xxl-row' as const,
						reverse: 'flex-xxl-row-reverse' as const,
					}),
					shrink: /* @__PURE__ */ Object.freeze({
						'0': 'flex-xxl-shrink-0' as const,
						'1': 'flex-xxl-shrink-1' as const,
					}),
					wrap: /* @__PURE__ */ Object.freeze({
						base: 'flex-xxl-wrap' as const,
						reverse: 'flex-xxl-wrap-reverse' as const,
					}),
				}),
			}),
			float: /* @__PURE__ */ Object.freeze({
				end: 'float-end' as const,
				lg: /* @__PURE__ */ Object.freeze({
					end: 'float-lg-end' as const,
					none: 'float-lg-none' as const,
					start: 'float-lg-start' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					end: 'float-md-end' as const,
					none: 'float-md-none' as const,
					start: 'float-md-start' as const,
				}),
				none: 'float-none' as const,
				sm: /* @__PURE__ */ Object.freeze({
					end: 'float-sm-end' as const,
					none: 'float-sm-none' as const,
					start: 'float-sm-start' as const,
				}),
				start: 'float-start' as const,
				xl: /* @__PURE__ */ Object.freeze({
					end: 'float-xl-end' as const,
					none: 'float-xl-none' as const,
					start: 'float-xl-start' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					end: 'float-xxl-end' as const,
					none: 'float-xxl-none' as const,
					start: 'float-xxl-start' as const,
				}),
			}),
			font: /* @__PURE__ */ Object.freeze({
				monospace: 'font-monospace' as const,
			}),
			fs: /* @__PURE__ */ Object.freeze({
				'1': 'fs-1' as const,
				'2': 'fs-2' as const,
				'3': 'fs-3' as const,
				'4': 'fs-4' as const,
				'5': 'fs-5' as const,
				'6': 'fs-6' as const,
			}),
			fst: /* @__PURE__ */ Object.freeze({
				italic: 'fst-italic' as const,
				normal: 'fst-normal' as const,
			}),
			fw: /* @__PURE__ */ Object.freeze({
				bold: 'fw-bold' as const,
				bolder: 'fw-bolder' as const,
				light: 'fw-light' as const,
				lighter: 'fw-lighter' as const,
				medium: 'fw-medium' as const,
				normal: 'fw-normal' as const,
				semibold: 'fw-semibold' as const,
			}),
			gap: /* @__PURE__ */ Object.freeze({
				'0': 'gap-0' as const,
				'1': 'gap-1' as const,
				'2': 'gap-2' as const,
				'3': 'gap-3' as const,
				'4': 'gap-4' as const,
				'5': 'gap-5' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'gap-lg-0' as const,
					'1': 'gap-lg-1' as const,
					'2': 'gap-lg-2' as const,
					'3': 'gap-lg-3' as const,
					'4': 'gap-lg-4' as const,
					'5': 'gap-lg-5' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'gap-md-0' as const,
					'1': 'gap-md-1' as const,
					'2': 'gap-md-2' as const,
					'3': 'gap-md-3' as const,
					'4': 'gap-md-4' as const,
					'5': 'gap-md-5' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'gap-sm-0' as const,
					'1': 'gap-sm-1' as const,
					'2': 'gap-sm-2' as const,
					'3': 'gap-sm-3' as const,
					'4': 'gap-sm-4' as const,
					'5': 'gap-sm-5' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'gap-xl-0' as const,
					'1': 'gap-xl-1' as const,
					'2': 'gap-xl-2' as const,
					'3': 'gap-xl-3' as const,
					'4': 'gap-xl-4' as const,
					'5': 'gap-xl-5' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'gap-xxl-0' as const,
					'1': 'gap-xxl-1' as const,
					'2': 'gap-xxl-2' as const,
					'3': 'gap-xxl-3' as const,
					'4': 'gap-xxl-4' as const,
					'5': 'gap-xxl-5' as const,
				}),
			}),
			h: /* @__PURE__ */ Object.freeze({
				'100': 'h-100' as const,
				'25': 'h-25' as const,
				'50': 'h-50' as const,
				'75': 'h-75' as const,
				auto: 'h-auto' as const,
			}),
			invisible: 'invisible' as const,
			justify: /* @__PURE__ */ Object.freeze({
				content: /* @__PURE__ */ Object.freeze({
					around: 'justify-content-around' as const,
					between: 'justify-content-between' as const,
					center: 'justify-content-center' as const,
					end: 'justify-content-end' as const,
					evenly: 'justify-content-evenly' as const,
					lg: /* @__PURE__ */ Object.freeze({
						around: 'justify-content-lg-around' as const,
						between: 'justify-content-lg-between' as const,
						center: 'justify-content-lg-center' as const,
						end: 'justify-content-lg-end' as const,
						evenly: 'justify-content-lg-evenly' as const,
						start: 'justify-content-lg-start' as const,
					}),
					md: /* @__PURE__ */ Object.freeze({
						around: 'justify-content-md-around' as const,
						between: 'justify-content-md-between' as const,
						center: 'justify-content-md-center' as const,
						end: 'justify-content-md-end' as const,
						evenly: 'justify-content-md-evenly' as const,
						start: 'justify-content-md-start' as const,
					}),
					sm: /* @__PURE__ */ Object.freeze({
						around: 'justify-content-sm-around' as const,
						between: 'justify-content-sm-between' as const,
						center: 'justify-content-sm-center' as const,
						end: 'justify-content-sm-end' as const,
						evenly: 'justify-content-sm-evenly' as const,
						start: 'justify-content-sm-start' as const,
					}),
					start: 'justify-content-start' as const,
					xl: /* @__PURE__ */ Object.freeze({
						around: 'justify-content-xl-around' as const,
						between: 'justify-content-xl-between' as const,
						center: 'justify-content-xl-center' as const,
						end: 'justify-content-xl-end' as const,
						evenly: 'justify-content-xl-evenly' as const,
						start: 'justify-content-xl-start' as const,
					}),
					xxl: /* @__PURE__ */ Object.freeze({
						around: 'justify-content-xxl-around' as const,
						between: 'justify-content-xxl-between' as const,
						center: 'justify-content-xxl-center' as const,
						end: 'justify-content-xxl-end' as const,
						evenly: 'justify-content-xxl-evenly' as const,
						start: 'justify-content-xxl-start' as const,
					}),
				}),
			}),
			lh: /* @__PURE__ */ Object.freeze({
				'1': 'lh-1' as const,
				base: /* @__PURE__ */ Object.freeze({
					base: 'lh-base' as const,
				}),
				lg: 'lh-lg' as const,
				sm: 'lh-sm' as const,
			}),
			link: /* @__PURE__ */ Object.freeze({
				offset: /* @__PURE__ */ Object.freeze({
					'1': /* @__PURE__ */ Object.freeze({
						base: 'link-offset-1' as const,
						hover: 'link-offset-1-hover' as const,
					}),
					'2': /* @__PURE__ */ Object.freeze({
						base: 'link-offset-2' as const,
						hover: 'link-offset-2-hover' as const,
					}),
					'3': /* @__PURE__ */ Object.freeze({
						base: 'link-offset-3' as const,
						hover: 'link-offset-3-hover' as const,
					}),
				}),
				underline: /* @__PURE__ */ Object.freeze({
					base: 'link-underline' as const,
					danger: 'link-underline-danger' as const,
					dark: 'link-underline-dark' as const,
					info: 'link-underline-info' as const,
					light: 'link-underline-light' as const,
					primary: 'link-underline-primary' as const,
					secondary: 'link-underline-secondary' as const,
					success: 'link-underline-success' as const,
					warning: 'link-underline-warning' as const,
				}),
			}),
			m: /* @__PURE__ */ Object.freeze({
				'0': 'm-0' as const,
				'1': 'm-1' as const,
				'2': 'm-2' as const,
				'3': 'm-3' as const,
				'4': 'm-4' as const,
				'5': 'm-5' as const,
				auto: 'm-auto' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'm-lg-0' as const,
					'1': 'm-lg-1' as const,
					'2': 'm-lg-2' as const,
					'3': 'm-lg-3' as const,
					'4': 'm-lg-4' as const,
					'5': 'm-lg-5' as const,
					auto: 'm-lg-auto' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'm-md-0' as const,
					'1': 'm-md-1' as const,
					'2': 'm-md-2' as const,
					'3': 'm-md-3' as const,
					'4': 'm-md-4' as const,
					'5': 'm-md-5' as const,
					auto: 'm-md-auto' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'm-sm-0' as const,
					'1': 'm-sm-1' as const,
					'2': 'm-sm-2' as const,
					'3': 'm-sm-3' as const,
					'4': 'm-sm-4' as const,
					'5': 'm-sm-5' as const,
					auto: 'm-sm-auto' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'm-xl-0' as const,
					'1': 'm-xl-1' as const,
					'2': 'm-xl-2' as const,
					'3': 'm-xl-3' as const,
					'4': 'm-xl-4' as const,
					'5': 'm-xl-5' as const,
					auto: 'm-xl-auto' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'm-xxl-0' as const,
					'1': 'm-xxl-1' as const,
					'2': 'm-xxl-2' as const,
					'3': 'm-xxl-3' as const,
					'4': 'm-xxl-4' as const,
					'5': 'm-xxl-5' as const,
					auto: 'm-xxl-auto' as const,
				}),
			}),
			mb: /* @__PURE__ */ Object.freeze({
				'0': 'mb-0' as const,
				'1': 'mb-1' as const,
				'2': 'mb-2' as const,
				'3': 'mb-3' as const,
				'4': 'mb-4' as const,
				'5': 'mb-5' as const,
				auto: 'mb-auto' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'mb-lg-0' as const,
					'1': 'mb-lg-1' as const,
					'2': 'mb-lg-2' as const,
					'3': 'mb-lg-3' as const,
					'4': 'mb-lg-4' as const,
					'5': 'mb-lg-5' as const,
					auto: 'mb-lg-auto' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'mb-md-0' as const,
					'1': 'mb-md-1' as const,
					'2': 'mb-md-2' as const,
					'3': 'mb-md-3' as const,
					'4': 'mb-md-4' as const,
					'5': 'mb-md-5' as const,
					auto: 'mb-md-auto' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'mb-sm-0' as const,
					'1': 'mb-sm-1' as const,
					'2': 'mb-sm-2' as const,
					'3': 'mb-sm-3' as const,
					'4': 'mb-sm-4' as const,
					'5': 'mb-sm-5' as const,
					auto: 'mb-sm-auto' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'mb-xl-0' as const,
					'1': 'mb-xl-1' as const,
					'2': 'mb-xl-2' as const,
					'3': 'mb-xl-3' as const,
					'4': 'mb-xl-4' as const,
					'5': 'mb-xl-5' as const,
					auto: 'mb-xl-auto' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'mb-xxl-0' as const,
					'1': 'mb-xxl-1' as const,
					'2': 'mb-xxl-2' as const,
					'3': 'mb-xxl-3' as const,
					'4': 'mb-xxl-4' as const,
					'5': 'mb-xxl-5' as const,
					auto: 'mb-xxl-auto' as const,
				}),
			}),
			me: /* @__PURE__ */ Object.freeze({
				'0': 'me-0' as const,
				'1': 'me-1' as const,
				'2': 'me-2' as const,
				'3': 'me-3' as const,
				'4': 'me-4' as const,
				'5': 'me-5' as const,
				auto: 'me-auto' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'me-lg-0' as const,
					'1': 'me-lg-1' as const,
					'2': 'me-lg-2' as const,
					'3': 'me-lg-3' as const,
					'4': 'me-lg-4' as const,
					'5': 'me-lg-5' as const,
					auto: 'me-lg-auto' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'me-md-0' as const,
					'1': 'me-md-1' as const,
					'2': 'me-md-2' as const,
					'3': 'me-md-3' as const,
					'4': 'me-md-4' as const,
					'5': 'me-md-5' as const,
					auto: 'me-md-auto' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'me-sm-0' as const,
					'1': 'me-sm-1' as const,
					'2': 'me-sm-2' as const,
					'3': 'me-sm-3' as const,
					'4': 'me-sm-4' as const,
					'5': 'me-sm-5' as const,
					auto: 'me-sm-auto' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'me-xl-0' as const,
					'1': 'me-xl-1' as const,
					'2': 'me-xl-2' as const,
					'3': 'me-xl-3' as const,
					'4': 'me-xl-4' as const,
					'5': 'me-xl-5' as const,
					auto: 'me-xl-auto' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'me-xxl-0' as const,
					'1': 'me-xxl-1' as const,
					'2': 'me-xxl-2' as const,
					'3': 'me-xxl-3' as const,
					'4': 'me-xxl-4' as const,
					'5': 'me-xxl-5' as const,
					auto: 'me-xxl-auto' as const,
				}),
			}),
			mh: /* @__PURE__ */ Object.freeze({
				'100': 'mh-100' as const,
			}),
			min: /* @__PURE__ */ Object.freeze({
				vh: /* @__PURE__ */ Object.freeze({
					'100': 'min-vh-100' as const,
				}),
				vw: /* @__PURE__ */ Object.freeze({
					'100': 'min-vw-100' as const,
				}),
			}),
			ms: /* @__PURE__ */ Object.freeze({
				'0': 'ms-0' as const,
				'1': 'ms-1' as const,
				'2': 'ms-2' as const,
				'3': 'ms-3' as const,
				'4': 'ms-4' as const,
				'5': 'ms-5' as const,
				auto: 'ms-auto' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'ms-lg-0' as const,
					'1': 'ms-lg-1' as const,
					'2': 'ms-lg-2' as const,
					'3': 'ms-lg-3' as const,
					'4': 'ms-lg-4' as const,
					'5': 'ms-lg-5' as const,
					auto: 'ms-lg-auto' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'ms-md-0' as const,
					'1': 'ms-md-1' as const,
					'2': 'ms-md-2' as const,
					'3': 'ms-md-3' as const,
					'4': 'ms-md-4' as const,
					'5': 'ms-md-5' as const,
					auto: 'ms-md-auto' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'ms-sm-0' as const,
					'1': 'ms-sm-1' as const,
					'2': 'ms-sm-2' as const,
					'3': 'ms-sm-3' as const,
					'4': 'ms-sm-4' as const,
					'5': 'ms-sm-5' as const,
					auto: 'ms-sm-auto' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'ms-xl-0' as const,
					'1': 'ms-xl-1' as const,
					'2': 'ms-xl-2' as const,
					'3': 'ms-xl-3' as const,
					'4': 'ms-xl-4' as const,
					'5': 'ms-xl-5' as const,
					auto: 'ms-xl-auto' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'ms-xxl-0' as const,
					'1': 'ms-xxl-1' as const,
					'2': 'ms-xxl-2' as const,
					'3': 'ms-xxl-3' as const,
					'4': 'ms-xxl-4' as const,
					'5': 'ms-xxl-5' as const,
					auto: 'ms-xxl-auto' as const,
				}),
			}),
			mt: /* @__PURE__ */ Object.freeze({
				'0': 'mt-0' as const,
				'1': 'mt-1' as const,
				'2': 'mt-2' as const,
				'3': 'mt-3' as const,
				'4': 'mt-4' as const,
				'5': 'mt-5' as const,
				auto: 'mt-auto' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'mt-lg-0' as const,
					'1': 'mt-lg-1' as const,
					'2': 'mt-lg-2' as const,
					'3': 'mt-lg-3' as const,
					'4': 'mt-lg-4' as const,
					'5': 'mt-lg-5' as const,
					auto: 'mt-lg-auto' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'mt-md-0' as const,
					'1': 'mt-md-1' as const,
					'2': 'mt-md-2' as const,
					'3': 'mt-md-3' as const,
					'4': 'mt-md-4' as const,
					'5': 'mt-md-5' as const,
					auto: 'mt-md-auto' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'mt-sm-0' as const,
					'1': 'mt-sm-1' as const,
					'2': 'mt-sm-2' as const,
					'3': 'mt-sm-3' as const,
					'4': 'mt-sm-4' as const,
					'5': 'mt-sm-5' as const,
					auto: 'mt-sm-auto' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'mt-xl-0' as const,
					'1': 'mt-xl-1' as const,
					'2': 'mt-xl-2' as const,
					'3': 'mt-xl-3' as const,
					'4': 'mt-xl-4' as const,
					'5': 'mt-xl-5' as const,
					auto: 'mt-xl-auto' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'mt-xxl-0' as const,
					'1': 'mt-xxl-1' as const,
					'2': 'mt-xxl-2' as const,
					'3': 'mt-xxl-3' as const,
					'4': 'mt-xxl-4' as const,
					'5': 'mt-xxl-5' as const,
					auto: 'mt-xxl-auto' as const,
				}),
			}),
			mw: /* @__PURE__ */ Object.freeze({
				'100': 'mw-100' as const,
			}),
			mx: /* @__PURE__ */ Object.freeze({
				'0': 'mx-0' as const,
				'1': 'mx-1' as const,
				'2': 'mx-2' as const,
				'3': 'mx-3' as const,
				'4': 'mx-4' as const,
				'5': 'mx-5' as const,
				auto: 'mx-auto' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'mx-lg-0' as const,
					'1': 'mx-lg-1' as const,
					'2': 'mx-lg-2' as const,
					'3': 'mx-lg-3' as const,
					'4': 'mx-lg-4' as const,
					'5': 'mx-lg-5' as const,
					auto: 'mx-lg-auto' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'mx-md-0' as const,
					'1': 'mx-md-1' as const,
					'2': 'mx-md-2' as const,
					'3': 'mx-md-3' as const,
					'4': 'mx-md-4' as const,
					'5': 'mx-md-5' as const,
					auto: 'mx-md-auto' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'mx-sm-0' as const,
					'1': 'mx-sm-1' as const,
					'2': 'mx-sm-2' as const,
					'3': 'mx-sm-3' as const,
					'4': 'mx-sm-4' as const,
					'5': 'mx-sm-5' as const,
					auto: 'mx-sm-auto' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'mx-xl-0' as const,
					'1': 'mx-xl-1' as const,
					'2': 'mx-xl-2' as const,
					'3': 'mx-xl-3' as const,
					'4': 'mx-xl-4' as const,
					'5': 'mx-xl-5' as const,
					auto: 'mx-xl-auto' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'mx-xxl-0' as const,
					'1': 'mx-xxl-1' as const,
					'2': 'mx-xxl-2' as const,
					'3': 'mx-xxl-3' as const,
					'4': 'mx-xxl-4' as const,
					'5': 'mx-xxl-5' as const,
					auto: 'mx-xxl-auto' as const,
				}),
			}),
			my: /* @__PURE__ */ Object.freeze({
				'0': 'my-0' as const,
				'1': 'my-1' as const,
				'2': 'my-2' as const,
				'3': 'my-3' as const,
				'4': 'my-4' as const,
				'5': 'my-5' as const,
				auto: 'my-auto' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'my-lg-0' as const,
					'1': 'my-lg-1' as const,
					'2': 'my-lg-2' as const,
					'3': 'my-lg-3' as const,
					'4': 'my-lg-4' as const,
					'5': 'my-lg-5' as const,
					auto: 'my-lg-auto' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'my-md-0' as const,
					'1': 'my-md-1' as const,
					'2': 'my-md-2' as const,
					'3': 'my-md-3' as const,
					'4': 'my-md-4' as const,
					'5': 'my-md-5' as const,
					auto: 'my-md-auto' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'my-sm-0' as const,
					'1': 'my-sm-1' as const,
					'2': 'my-sm-2' as const,
					'3': 'my-sm-3' as const,
					'4': 'my-sm-4' as const,
					'5': 'my-sm-5' as const,
					auto: 'my-sm-auto' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'my-xl-0' as const,
					'1': 'my-xl-1' as const,
					'2': 'my-xl-2' as const,
					'3': 'my-xl-3' as const,
					'4': 'my-xl-4' as const,
					'5': 'my-xl-5' as const,
					auto: 'my-xl-auto' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'my-xxl-0' as const,
					'1': 'my-xxl-1' as const,
					'2': 'my-xxl-2' as const,
					'3': 'my-xxl-3' as const,
					'4': 'my-xxl-4' as const,
					'5': 'my-xxl-5' as const,
					auto: 'my-xxl-auto' as const,
				}),
			}),
			object: /* @__PURE__ */ Object.freeze({
				fit: /* @__PURE__ */ Object.freeze({
					contain: 'object-fit-contain' as const,
					cover: 'object-fit-cover' as const,
					fill: 'object-fit-fill' as const,
					lg: /* @__PURE__ */ Object.freeze({
						contain: 'object-fit-lg-contain' as const,
						cover: 'object-fit-lg-cover' as const,
						fill: 'object-fit-lg-fill' as const,
						none: 'object-fit-lg-none' as const,
						scale: 'object-fit-lg-scale' as const,
					}),
					md: /* @__PURE__ */ Object.freeze({
						contain: 'object-fit-md-contain' as const,
						cover: 'object-fit-md-cover' as const,
						fill: 'object-fit-md-fill' as const,
						none: 'object-fit-md-none' as const,
						scale: 'object-fit-md-scale' as const,
					}),
					none: 'object-fit-none' as const,
					scale: 'object-fit-scale' as const,
					sm: /* @__PURE__ */ Object.freeze({
						contain: 'object-fit-sm-contain' as const,
						cover: 'object-fit-sm-cover' as const,
						fill: 'object-fit-sm-fill' as const,
						none: 'object-fit-sm-none' as const,
						scale: 'object-fit-sm-scale' as const,
					}),
					xl: /* @__PURE__ */ Object.freeze({
						contain: 'object-fit-xl-contain' as const,
						cover: 'object-fit-xl-cover' as const,
						fill: 'object-fit-xl-fill' as const,
						none: 'object-fit-xl-none' as const,
						scale: 'object-fit-xl-scale' as const,
					}),
					xxl: /* @__PURE__ */ Object.freeze({
						contain: 'object-fit-xxl-contain' as const,
						cover: 'object-fit-xxl-cover' as const,
						fill: 'object-fit-xxl-fill' as const,
						none: 'object-fit-xxl-none' as const,
						scale: 'object-fit-xxl-scale' as const,
					}),
				}),
			}),
			opacity: /* @__PURE__ */ Object.freeze({
				'0': 'opacity-0' as const,
				'100': 'opacity-100' as const,
				'25': 'opacity-25' as const,
				'50': 'opacity-50' as const,
				'75': 'opacity-75' as const,
			}),
			order: /* @__PURE__ */ Object.freeze({
				'0': 'order-0' as const,
				'1': 'order-1' as const,
				'2': 'order-2' as const,
				'3': 'order-3' as const,
				'4': 'order-4' as const,
				'5': 'order-5' as const,
				first: 'order-first' as const,
				last: 'order-last' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'order-lg-0' as const,
					'1': 'order-lg-1' as const,
					'2': 'order-lg-2' as const,
					'3': 'order-lg-3' as const,
					'4': 'order-lg-4' as const,
					'5': 'order-lg-5' as const,
					first: 'order-lg-first' as const,
					last: 'order-lg-last' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'order-md-0' as const,
					'1': 'order-md-1' as const,
					'2': 'order-md-2' as const,
					'3': 'order-md-3' as const,
					'4': 'order-md-4' as const,
					'5': 'order-md-5' as const,
					first: 'order-md-first' as const,
					last: 'order-md-last' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'order-sm-0' as const,
					'1': 'order-sm-1' as const,
					'2': 'order-sm-2' as const,
					'3': 'order-sm-3' as const,
					'4': 'order-sm-4' as const,
					'5': 'order-sm-5' as const,
					first: 'order-sm-first' as const,
					last: 'order-sm-last' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'order-xl-0' as const,
					'1': 'order-xl-1' as const,
					'2': 'order-xl-2' as const,
					'3': 'order-xl-3' as const,
					'4': 'order-xl-4' as const,
					'5': 'order-xl-5' as const,
					first: 'order-xl-first' as const,
					last: 'order-xl-last' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'order-xxl-0' as const,
					'1': 'order-xxl-1' as const,
					'2': 'order-xxl-2' as const,
					'3': 'order-xxl-3' as const,
					'4': 'order-xxl-4' as const,
					'5': 'order-xxl-5' as const,
					first: 'order-xxl-first' as const,
					last: 'order-xxl-last' as const,
				}),
			}),
			overflow: /* @__PURE__ */ Object.freeze({
				auto: 'overflow-auto' as const,
				hidden: 'overflow-hidden' as const,
				scroll: 'overflow-scroll' as const,
				visible: 'overflow-visible' as const,
				x: /* @__PURE__ */ Object.freeze({
					auto: 'overflow-x-auto' as const,
					hidden: 'overflow-x-hidden' as const,
					scroll: 'overflow-x-scroll' as const,
					visible: 'overflow-x-visible' as const,
				}),
				y: /* @__PURE__ */ Object.freeze({
					auto: 'overflow-y-auto' as const,
					hidden: 'overflow-y-hidden' as const,
					scroll: 'overflow-y-scroll' as const,
					visible: 'overflow-y-visible' as const,
				}),
			}),
			p: /* @__PURE__ */ Object.freeze({
				'0': 'p-0' as const,
				'1': 'p-1' as const,
				'2': 'p-2' as const,
				'3': 'p-3' as const,
				'4': 'p-4' as const,
				'5': 'p-5' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'p-lg-0' as const,
					'1': 'p-lg-1' as const,
					'2': 'p-lg-2' as const,
					'3': 'p-lg-3' as const,
					'4': 'p-lg-4' as const,
					'5': 'p-lg-5' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'p-md-0' as const,
					'1': 'p-md-1' as const,
					'2': 'p-md-2' as const,
					'3': 'p-md-3' as const,
					'4': 'p-md-4' as const,
					'5': 'p-md-5' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'p-sm-0' as const,
					'1': 'p-sm-1' as const,
					'2': 'p-sm-2' as const,
					'3': 'p-sm-3' as const,
					'4': 'p-sm-4' as const,
					'5': 'p-sm-5' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'p-xl-0' as const,
					'1': 'p-xl-1' as const,
					'2': 'p-xl-2' as const,
					'3': 'p-xl-3' as const,
					'4': 'p-xl-4' as const,
					'5': 'p-xl-5' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'p-xxl-0' as const,
					'1': 'p-xxl-1' as const,
					'2': 'p-xxl-2' as const,
					'3': 'p-xxl-3' as const,
					'4': 'p-xxl-4' as const,
					'5': 'p-xxl-5' as const,
				}),
			}),
			pb: /* @__PURE__ */ Object.freeze({
				'0': 'pb-0' as const,
				'1': 'pb-1' as const,
				'2': 'pb-2' as const,
				'3': 'pb-3' as const,
				'4': 'pb-4' as const,
				'5': 'pb-5' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'pb-lg-0' as const,
					'1': 'pb-lg-1' as const,
					'2': 'pb-lg-2' as const,
					'3': 'pb-lg-3' as const,
					'4': 'pb-lg-4' as const,
					'5': 'pb-lg-5' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'pb-md-0' as const,
					'1': 'pb-md-1' as const,
					'2': 'pb-md-2' as const,
					'3': 'pb-md-3' as const,
					'4': 'pb-md-4' as const,
					'5': 'pb-md-5' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'pb-sm-0' as const,
					'1': 'pb-sm-1' as const,
					'2': 'pb-sm-2' as const,
					'3': 'pb-sm-3' as const,
					'4': 'pb-sm-4' as const,
					'5': 'pb-sm-5' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'pb-xl-0' as const,
					'1': 'pb-xl-1' as const,
					'2': 'pb-xl-2' as const,
					'3': 'pb-xl-3' as const,
					'4': 'pb-xl-4' as const,
					'5': 'pb-xl-5' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'pb-xxl-0' as const,
					'1': 'pb-xxl-1' as const,
					'2': 'pb-xxl-2' as const,
					'3': 'pb-xxl-3' as const,
					'4': 'pb-xxl-4' as const,
					'5': 'pb-xxl-5' as const,
				}),
			}),
			pe: /* @__PURE__ */ Object.freeze({
				'0': 'pe-0' as const,
				'1': 'pe-1' as const,
				'2': 'pe-2' as const,
				'3': 'pe-3' as const,
				'4': 'pe-4' as const,
				'5': 'pe-5' as const,
				auto: 'pe-auto' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'pe-lg-0' as const,
					'1': 'pe-lg-1' as const,
					'2': 'pe-lg-2' as const,
					'3': 'pe-lg-3' as const,
					'4': 'pe-lg-4' as const,
					'5': 'pe-lg-5' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'pe-md-0' as const,
					'1': 'pe-md-1' as const,
					'2': 'pe-md-2' as const,
					'3': 'pe-md-3' as const,
					'4': 'pe-md-4' as const,
					'5': 'pe-md-5' as const,
				}),
				none: 'pe-none' as const,
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'pe-sm-0' as const,
					'1': 'pe-sm-1' as const,
					'2': 'pe-sm-2' as const,
					'3': 'pe-sm-3' as const,
					'4': 'pe-sm-4' as const,
					'5': 'pe-sm-5' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'pe-xl-0' as const,
					'1': 'pe-xl-1' as const,
					'2': 'pe-xl-2' as const,
					'3': 'pe-xl-3' as const,
					'4': 'pe-xl-4' as const,
					'5': 'pe-xl-5' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'pe-xxl-0' as const,
					'1': 'pe-xxl-1' as const,
					'2': 'pe-xxl-2' as const,
					'3': 'pe-xxl-3' as const,
					'4': 'pe-xxl-4' as const,
					'5': 'pe-xxl-5' as const,
				}),
			}),
			position: /* @__PURE__ */ Object.freeze({
				absolute: 'position-absolute' as const,
				fixed: 'position-fixed' as const,
				relative: 'position-relative' as const,
				static: 'position-static' as const,
				sticky: 'position-sticky' as const,
			}),
			ps: /* @__PURE__ */ Object.freeze({
				'0': 'ps-0' as const,
				'1': 'ps-1' as const,
				'2': 'ps-2' as const,
				'3': 'ps-3' as const,
				'4': 'ps-4' as const,
				'5': 'ps-5' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'ps-lg-0' as const,
					'1': 'ps-lg-1' as const,
					'2': 'ps-lg-2' as const,
					'3': 'ps-lg-3' as const,
					'4': 'ps-lg-4' as const,
					'5': 'ps-lg-5' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'ps-md-0' as const,
					'1': 'ps-md-1' as const,
					'2': 'ps-md-2' as const,
					'3': 'ps-md-3' as const,
					'4': 'ps-md-4' as const,
					'5': 'ps-md-5' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'ps-sm-0' as const,
					'1': 'ps-sm-1' as const,
					'2': 'ps-sm-2' as const,
					'3': 'ps-sm-3' as const,
					'4': 'ps-sm-4' as const,
					'5': 'ps-sm-5' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'ps-xl-0' as const,
					'1': 'ps-xl-1' as const,
					'2': 'ps-xl-2' as const,
					'3': 'ps-xl-3' as const,
					'4': 'ps-xl-4' as const,
					'5': 'ps-xl-5' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'ps-xxl-0' as const,
					'1': 'ps-xxl-1' as const,
					'2': 'ps-xxl-2' as const,
					'3': 'ps-xxl-3' as const,
					'4': 'ps-xxl-4' as const,
					'5': 'ps-xxl-5' as const,
				}),
			}),
			pt: /* @__PURE__ */ Object.freeze({
				'0': 'pt-0' as const,
				'1': 'pt-1' as const,
				'2': 'pt-2' as const,
				'3': 'pt-3' as const,
				'4': 'pt-4' as const,
				'5': 'pt-5' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'pt-lg-0' as const,
					'1': 'pt-lg-1' as const,
					'2': 'pt-lg-2' as const,
					'3': 'pt-lg-3' as const,
					'4': 'pt-lg-4' as const,
					'5': 'pt-lg-5' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'pt-md-0' as const,
					'1': 'pt-md-1' as const,
					'2': 'pt-md-2' as const,
					'3': 'pt-md-3' as const,
					'4': 'pt-md-4' as const,
					'5': 'pt-md-5' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'pt-sm-0' as const,
					'1': 'pt-sm-1' as const,
					'2': 'pt-sm-2' as const,
					'3': 'pt-sm-3' as const,
					'4': 'pt-sm-4' as const,
					'5': 'pt-sm-5' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'pt-xl-0' as const,
					'1': 'pt-xl-1' as const,
					'2': 'pt-xl-2' as const,
					'3': 'pt-xl-3' as const,
					'4': 'pt-xl-4' as const,
					'5': 'pt-xl-5' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'pt-xxl-0' as const,
					'1': 'pt-xxl-1' as const,
					'2': 'pt-xxl-2' as const,
					'3': 'pt-xxl-3' as const,
					'4': 'pt-xxl-4' as const,
					'5': 'pt-xxl-5' as const,
				}),
			}),
			px: /* @__PURE__ */ Object.freeze({
				'0': 'px-0' as const,
				'1': 'px-1' as const,
				'2': 'px-2' as const,
				'3': 'px-3' as const,
				'4': 'px-4' as const,
				'5': 'px-5' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'px-lg-0' as const,
					'1': 'px-lg-1' as const,
					'2': 'px-lg-2' as const,
					'3': 'px-lg-3' as const,
					'4': 'px-lg-4' as const,
					'5': 'px-lg-5' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'px-md-0' as const,
					'1': 'px-md-1' as const,
					'2': 'px-md-2' as const,
					'3': 'px-md-3' as const,
					'4': 'px-md-4' as const,
					'5': 'px-md-5' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'px-sm-0' as const,
					'1': 'px-sm-1' as const,
					'2': 'px-sm-2' as const,
					'3': 'px-sm-3' as const,
					'4': 'px-sm-4' as const,
					'5': 'px-sm-5' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'px-xl-0' as const,
					'1': 'px-xl-1' as const,
					'2': 'px-xl-2' as const,
					'3': 'px-xl-3' as const,
					'4': 'px-xl-4' as const,
					'5': 'px-xl-5' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'px-xxl-0' as const,
					'1': 'px-xxl-1' as const,
					'2': 'px-xxl-2' as const,
					'3': 'px-xxl-3' as const,
					'4': 'px-xxl-4' as const,
					'5': 'px-xxl-5' as const,
				}),
			}),
			py: /* @__PURE__ */ Object.freeze({
				'0': 'py-0' as const,
				'1': 'py-1' as const,
				'2': 'py-2' as const,
				'3': 'py-3' as const,
				'4': 'py-4' as const,
				'5': 'py-5' as const,
				lg: /* @__PURE__ */ Object.freeze({
					'0': 'py-lg-0' as const,
					'1': 'py-lg-1' as const,
					'2': 'py-lg-2' as const,
					'3': 'py-lg-3' as const,
					'4': 'py-lg-4' as const,
					'5': 'py-lg-5' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'0': 'py-md-0' as const,
					'1': 'py-md-1' as const,
					'2': 'py-md-2' as const,
					'3': 'py-md-3' as const,
					'4': 'py-md-4' as const,
					'5': 'py-md-5' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					'0': 'py-sm-0' as const,
					'1': 'py-sm-1' as const,
					'2': 'py-sm-2' as const,
					'3': 'py-sm-3' as const,
					'4': 'py-sm-4' as const,
					'5': 'py-sm-5' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'0': 'py-xl-0' as const,
					'1': 'py-xl-1' as const,
					'2': 'py-xl-2' as const,
					'3': 'py-xl-3' as const,
					'4': 'py-xl-4' as const,
					'5': 'py-xl-5' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'0': 'py-xxl-0' as const,
					'1': 'py-xxl-1' as const,
					'2': 'py-xxl-2' as const,
					'3': 'py-xxl-3' as const,
					'4': 'py-xxl-4' as const,
					'5': 'py-xxl-5' as const,
				}),
			}),
			rounded: /* @__PURE__ */ Object.freeze({
				'0': 'rounded-0' as const,
				'1': 'rounded-1' as const,
				'2': 'rounded-2' as const,
				'3': 'rounded-3' as const,
				'4': 'rounded-4' as const,
				'5': 'rounded-5' as const,
				base: 'rounded' as const,
				bottom: /* @__PURE__ */ Object.freeze({
					'0': 'rounded-bottom-0' as const,
					'1': 'rounded-bottom-1' as const,
					'2': 'rounded-bottom-2' as const,
					'3': 'rounded-bottom-3' as const,
					'4': 'rounded-bottom-4' as const,
					'5': 'rounded-bottom-5' as const,
					base: 'rounded-bottom' as const,
					circle: 'rounded-bottom-circle' as const,
					pill: 'rounded-bottom-pill' as const,
				}),
				circle: 'rounded-circle' as const,
				end: /* @__PURE__ */ Object.freeze({
					'0': 'rounded-end-0' as const,
					'1': 'rounded-end-1' as const,
					'2': 'rounded-end-2' as const,
					'3': 'rounded-end-3' as const,
					'4': 'rounded-end-4' as const,
					'5': 'rounded-end-5' as const,
					base: 'rounded-end' as const,
					circle: 'rounded-end-circle' as const,
					pill: 'rounded-end-pill' as const,
				}),
				pill: 'rounded-pill' as const,
				start: /* @__PURE__ */ Object.freeze({
					'0': 'rounded-start-0' as const,
					'1': 'rounded-start-1' as const,
					'2': 'rounded-start-2' as const,
					'3': 'rounded-start-3' as const,
					'4': 'rounded-start-4' as const,
					'5': 'rounded-start-5' as const,
					base: 'rounded-start' as const,
					circle: 'rounded-start-circle' as const,
					pill: 'rounded-start-pill' as const,
				}),
				top: /* @__PURE__ */ Object.freeze({
					'0': 'rounded-top-0' as const,
					'1': 'rounded-top-1' as const,
					'2': 'rounded-top-2' as const,
					'3': 'rounded-top-3' as const,
					'4': 'rounded-top-4' as const,
					'5': 'rounded-top-5' as const,
					base: 'rounded-top' as const,
					circle: 'rounded-top-circle' as const,
					pill: 'rounded-top-pill' as const,
				}),
			}),
			shadow: /* @__PURE__ */ Object.freeze({
				base: 'shadow' as const,
				lg: 'shadow-lg' as const,
				none: 'shadow-none' as const,
				sm: 'shadow-sm' as const,
			}),
			start: /* @__PURE__ */ Object.freeze({
				'0': 'start-0' as const,
				'100': 'start-100' as const,
				'50': 'start-50' as const,
			}),
			text: /* @__PURE__ */ Object.freeze({
				black: /* @__PURE__ */ Object.freeze({
					'50': 'text-black-50' as const,
					base: 'text-black' as const,
				}),
				body: /* @__PURE__ */ Object.freeze({
					base: 'text-body' as const,
					emphasis: 'text-body-emphasis' as const,
					secondary: 'text-body-secondary' as const,
					tertiary: 'text-body-tertiary' as const,
				}),
				break: 'text-break' as const,
				capitalize: 'text-capitalize' as const,
				center: 'text-center' as const,
				danger: /* @__PURE__ */ Object.freeze({
					base: 'text-danger' as const,
					emphasis: 'text-danger-emphasis' as const,
				}),
				dark: /* @__PURE__ */ Object.freeze({
					base: 'text-dark' as const,
					emphasis: 'text-dark-emphasis' as const,
				}),
				decoration: /* @__PURE__ */ Object.freeze({
					line: /* @__PURE__ */ Object.freeze({
						through: 'text-decoration-line-through' as const,
					}),
					none: 'text-decoration-none' as const,
					underline: 'text-decoration-underline' as const,
				}),
				end: 'text-end' as const,
				info: /* @__PURE__ */ Object.freeze({
					base: 'text-info' as const,
					emphasis: 'text-info-emphasis' as const,
				}),
				lg: /* @__PURE__ */ Object.freeze({
					center: 'text-lg-center' as const,
					end: 'text-lg-end' as const,
					start: 'text-lg-start' as const,
				}),
				light: /* @__PURE__ */ Object.freeze({
					base: 'text-light' as const,
					emphasis: 'text-light-emphasis' as const,
				}),
				lowercase: 'text-lowercase' as const,
				md: /* @__PURE__ */ Object.freeze({
					center: 'text-md-center' as const,
					end: 'text-md-end' as const,
					start: 'text-md-start' as const,
				}),
				muted: 'text-muted' as const,
				nowrap: 'text-nowrap' as const,
				primary: /* @__PURE__ */ Object.freeze({
					base: 'text-primary' as const,
					emphasis: 'text-primary-emphasis' as const,
				}),
				reset: 'text-reset' as const,
				secondary: /* @__PURE__ */ Object.freeze({
					base: 'text-secondary' as const,
					emphasis: 'text-secondary-emphasis' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					center: 'text-sm-center' as const,
					end: 'text-sm-end' as const,
					start: 'text-sm-start' as const,
				}),
				start: 'text-start' as const,
				success: /* @__PURE__ */ Object.freeze({
					base: 'text-success' as const,
					emphasis: 'text-success-emphasis' as const,
				}),
				uppercase: 'text-uppercase' as const,
				warning: /* @__PURE__ */ Object.freeze({
					base: 'text-warning' as const,
					emphasis: 'text-warning-emphasis' as const,
				}),
				white: /* @__PURE__ */ Object.freeze({
					'50': 'text-white-50' as const,
					base: 'text-white' as const,
				}),
				wrap: 'text-wrap' as const,
				xl: /* @__PURE__ */ Object.freeze({
					center: 'text-xl-center' as const,
					end: 'text-xl-end' as const,
					start: 'text-xl-start' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					center: 'text-xxl-center' as const,
					end: 'text-xxl-end' as const,
					start: 'text-xxl-start' as const,
				}),
			}),
			top: /* @__PURE__ */ Object.freeze({
				'0': 'top-0' as const,
				'100': 'top-100' as const,
				'50': 'top-50' as const,
			}),
			translate: /* @__PURE__ */ Object.freeze({
				middle: /* @__PURE__ */ Object.freeze({
					base: 'translate-middle' as const,
					x: 'translate-middle-x' as const,
					y: 'translate-middle-y' as const,
				}),
			}),
			user: /* @__PURE__ */ Object.freeze({
				select: /* @__PURE__ */ Object.freeze({
					all: 'user-select-all' as const,
					auto: 'user-select-auto' as const,
					none: 'user-select-none' as const,
				}),
			}),
			vh: /* @__PURE__ */ Object.freeze({
				'100': 'vh-100' as const,
			}),
			visible: 'visible' as const,
			vw: /* @__PURE__ */ Object.freeze({
				'100': 'vw-100' as const,
			}),
			w: /* @__PURE__ */ Object.freeze({
				'100': 'w-100' as const,
				'25': 'w-25' as const,
				'50': 'w-50' as const,
				'75': 'w-75' as const,
				auto: 'w-auto' as const,
			}),
			z: /* @__PURE__ */ Object.freeze({
				'0': 'z-0' as const,
				'1': 'z-1' as const,
				'2': 'z-2' as const,
				'3': 'z-3' as const,
				n1: 'z-n1' as const,
			}),
		}),
	}),
	veneer: /* @__PURE__ */ Object.freeze({
		components: /* @__PURE__ */ Object.freeze({
			disabled: 'disabled' as const,
			avatar: /* @__PURE__ */ Object.freeze({
				base: 'avatar' as const,
				group: 'avatar-group' as const,
				ring: 'avatar-ring' as const,
			}),
			callout: /* @__PURE__ */ Object.freeze({
				base: 'callout' as const,
				primary: 'callout-primary' as const,
				secondary: 'callout-secondary' as const,
				success: 'callout-success' as const,
				info: 'callout-info' as const,
				warning: 'callout-warning' as const,
				danger: 'callout-danger' as const,
				light: 'callout-light' as const,
				dark: 'callout-dark' as const,
			}),
			prose: 'prose' as const,
			h1: 'h1' as const,
			h2: 'h2' as const,
			h3: 'h3' as const,
			h4: 'h4' as const,
			h5: 'h5' as const,
			h6: 'h6' as const,
			range: /* @__PURE__ */ Object.freeze({
				vertical: 'range-vertical' as const,
			}),
			card: /* @__PURE__ */ Object.freeze({
				body: 'card-body' as const,
				footer: 'card-footer' as const,
				header: /* @__PURE__ */ Object.freeze({
					base: 'card-header' as const,
				}),
				subgrid: 'card-subgrid' as const,
			}),
			row: /* @__PURE__ */ Object.freeze({
				base: 'row' as const,
				cols: /* @__PURE__ */ Object.freeze({
					fit: 'row-cols-fit' as const,
					pane: /* @__PURE__ */ Object.freeze({
						sm: /* @__PURE__ */ Object.freeze({ '2': 'row-cols-pane-sm-2' as const }),
						md: /* @__PURE__ */ Object.freeze({ '3': 'row-cols-pane-md-3' as const }),
						lg: /* @__PURE__ */ Object.freeze({ '4': 'row-cols-pane-lg-4' as const }),
					}),
				}),
			}),
			pane: 'pane' as const,
			bento: /* @__PURE__ */ Object.freeze({
				base: 'bento' as const,
				tall: 'bento-tall' as const,
				wide: 'bento-wide' as const,
			}),
			calendar: /* @__PURE__ */ Object.freeze({
				base: 'calendar' as const,
				day: /* @__PURE__ */ Object.freeze({
					base: 'calendar-day' as const,
					between: 'calendar-day-between' as const,
					marked: 'calendar-day-marked' as const,
					outside: 'calendar-day-outside' as const,
				}),
			}),
			gap: /* @__PURE__ */ Object.freeze({
				rule: 'gap-rule' as const,
			}),
			fixed: /* @__PURE__ */ Object.freeze({
				bottom: 'fixed-bottom' as const,
				top: 'fixed-top' as const,
			}),
			sticky: /* @__PURE__ */ Object.freeze({
				raised: 'sticky-raised' as const,
			}),
			keycap: 'keycap' as const,
			syntax: /* @__PURE__ */ Object.freeze({
				base: 'syntax' as const,
				field: 'syntax-field' as const,
				line: 'syntax-line' as const,
				numbered: 'syntax-numbered' as const,
				marked: 'syntax-marked' as const,
				inserted: 'syntax-inserted' as const,
				deleted: 'syntax-deleted' as const,
				match: 'syntax-match' as const,
				danger: 'syntax-danger' as const,
				warning: 'syntax-warning' as const,
				info: 'syntax-info' as const,
				comment: 'syntax-comment' as const,
				keyword: 'syntax-keyword' as const,
				string: 'syntax-string' as const,
				escape: 'syntax-escape' as const,
				constant: 'syntax-constant' as const,
				function: 'syntax-function' as const,
				type: 'syntax-type' as const,
				tag: 'syntax-tag' as const,
				attribute: 'syntax-attribute' as const,
				property: 'syntax-property' as const,
				variable: 'syntax-variable' as const,
				punctuation: 'syntax-punctuation' as const,
			}),
			steps: 'steps' as const,
			timeline: /* @__PURE__ */ Object.freeze({
				base: 'timeline' as const,
				alternate: 'timeline-alternate' as const,
				horizontal: 'timeline-horizontal' as const,
			}),
			tree: /* @__PURE__ */ Object.freeze({
				lines: 'tree-lines' as const,
			}),
			org: /* @__PURE__ */ Object.freeze({
				chart: 'org-chart' as const,
			}),
			chart: /* @__PURE__ */ Object.freeze({
				base: 'chart' as const,
				bar: /* @__PURE__ */ Object.freeze({
					base: 'chart-bar' as const,
					sm: 'chart-bar-sm' as const,
				}),
			}),
			image: /* @__PURE__ */ Object.freeze({
				compare: /* @__PURE__ */ Object.freeze({
					base: 'image-compare' as const,
					grip: 'image-compare-grip' as const,
					pane: 'image-compare-pane' as const,
					range: 'image-compare-range' as const,
				}),
			}),
			video: /* @__PURE__ */ Object.freeze({
				caption: 'video-caption' as const,
			}),
			paper: /* @__PURE__ */ Object.freeze({
				base: 'paper' as const,
				alone: 'paper-alone' as const,
				links: 'paper-links' as const,
			}),
			status: /* @__PURE__ */ Object.freeze({
				dot: 'status-dot' as const,
				tooltip: 'status-tooltip' as const,
			}),
			placeholder: /* @__PURE__ */ Object.freeze({
				base: 'placeholder' as const,
				glow: 'placeholder-glow' as const,
				wave: 'placeholder-wave' as const,
			}),
			chip: /* @__PURE__ */ Object.freeze({
				base: 'chip' as const,
				remove: 'chip-remove' as const,
			}),
			tags: /* @__PURE__ */ Object.freeze({
				base: 'tags' as const,
				input: 'tags-input' as const,
			}),
			drop: /* @__PURE__ */ Object.freeze({
				zone: 'drop-zone' as const,
			}),
			accordion: /* @__PURE__ */ Object.freeze({
				base: 'accordion' as const,
				button: 'accordion-button' as const,
				plus: 'accordion-plus' as const,
			}),
			blockquote: /* @__PURE__ */ Object.freeze({
				footer: 'blockquote-footer' as const,
			}),
			breadcrumb: /* @__PURE__ */ Object.freeze({
				chevron: 'breadcrumb-chevron' as const,
				item: 'breadcrumb-item' as const,
			}),
			btn: /* @__PURE__ */ Object.freeze({
				base: 'btn' as const,
				body: 'btn-body' as const,
				check: 'btn-check' as const,
				close: /* @__PURE__ */ Object.freeze({
					base: 'btn-close' as const,
				}),
				danger: 'btn-danger' as const,
				dark: 'btn-dark' as const,
				icon: 'btn-icon' as const,
				info: 'btn-info' as const,
				light: 'btn-light' as const,
				link: 'btn-link' as const,
				outline: /* @__PURE__ */ Object.freeze({
					danger: 'btn-outline-danger' as const,
					dark: 'btn-outline-dark' as const,
					info: 'btn-outline-info' as const,
					light: 'btn-outline-light' as const,
					primary: 'btn-outline-primary' as const,
					secondary: 'btn-outline-secondary' as const,
					success: 'btn-outline-success' as const,
					warning: 'btn-outline-warning' as const,
				}),
				primary: 'btn-primary' as const,
				secondary: 'btn-secondary' as const,
				success: 'btn-success' as const,
				warning: 'btn-warning' as const,
				xl: 'btn-xl' as const,
				xs: 'btn-xs' as const,
			}),
			carousel: /* @__PURE__ */ Object.freeze({
				caption: 'carousel-caption' as const,
				control: /* @__PURE__ */ Object.freeze({
					next: /* @__PURE__ */ Object.freeze({
						base: 'carousel-control-next' as const,
						icon: 'carousel-control-next-icon' as const,
					}),
					prev: /* @__PURE__ */ Object.freeze({
						base: 'carousel-control-prev' as const,
						icon: 'carousel-control-prev-icon' as const,
					}),
				}),
				indicators: 'carousel-indicators' as const,
			}),
			dropdown: /* @__PURE__ */ Object.freeze({
				item: /* @__PURE__ */ Object.freeze({
					base: 'dropdown-item' as const,
				}),
				menu: /* @__PURE__ */ Object.freeze({
					base: 'dropdown-menu' as const,
					dark: 'dropdown-menu-dark' as const,
				}),
				toggle: /* @__PURE__ */ Object.freeze({
					base: 'dropdown-toggle' as const,
					split: 'dropdown-toggle-split' as const,
				}),
			}),
			dropstart: 'dropstart' as const,
			focus: /* @__PURE__ */ Object.freeze({
				ring: /* @__PURE__ */ Object.freeze({
					base: 'focus-ring' as const,
				}),
			}),
			form: /* @__PURE__ */ Object.freeze({
				check: /* @__PURE__ */ Object.freeze({
					base: 'form-check' as const,
					default: 'form-check-default' as const,
					input: 'form-check-input' as const,
					label: 'form-check-label' as const,
				}),
				control: /* @__PURE__ */ Object.freeze({
					base: 'form-control' as const,
					code: 'form-control-code' as const,
					flush: 'form-control-flush' as const,
					sm: 'form-control-sm' as const,
				}),
				floating: 'form-floating' as const,
				range: 'form-range' as const,
				rating: 'form-rating' as const,
				rule: 'form-rule' as const,
				select: /* @__PURE__ */ Object.freeze({
					base: 'form-select' as const,
					sm: 'form-select-sm' as const,
				}),
				swatch: 'form-swatch' as const,
				touch: 'form-touch' as const,
			}),
			input: /* @__PURE__ */ Object.freeze({
				group: /* @__PURE__ */ Object.freeze({
					sm: 'input-group-sm' as const,
					text: 'input-group-text' as const,
				}),
			}),
			invalid: /* @__PURE__ */ Object.freeze({
				feedback: 'invalid-feedback' as const,
			}),
			is: /* @__PURE__ */ Object.freeze({
				invalid: 'is-invalid' as const,
				valid: 'is-valid' as const,
			}),
			list: /* @__PURE__ */ Object.freeze({
				group: /* @__PURE__ */ Object.freeze({
					base: 'list-group' as const,
					flush: 'list-group-flush' as const,
					numbered: 'list-group-numbered' as const,
					rows: 'list-group-rows' as const,
					subgrid: 'list-group-subgrid' as const,
					horizontal: /* @__PURE__ */ Object.freeze({
						base: 'list-group-horizontal' as const,
						sm: 'list-group-horizontal-sm' as const,
						md: 'list-group-horizontal-md' as const,
						lg: 'list-group-horizontal-lg' as const,
						xl: 'list-group-horizontal-xl' as const,
						xxl: 'list-group-horizontal-xxl' as const,
					}),
					item: /* @__PURE__ */ Object.freeze({
						action: 'list-group-item-action' as const,
						base: 'list-group-item' as const,
					}),
				}),
			}),
			modal: /* @__PURE__ */ Object.freeze({
				footer: 'modal-footer' as const,
				header: 'modal-header' as const,
			}),
			nav: /* @__PURE__ */ Object.freeze({
				body: 'nav-body' as const,
				indicator: 'nav-indicator' as const,
				link: 'nav-link' as const,
				pills: 'nav-pills' as const,
				tabs: 'nav-tabs' as const,
				underline: 'nav-underline' as const,
			}),
			navbar: /* @__PURE__ */ Object.freeze({
				base: 'navbar' as const,
				dark: 'navbar-dark' as const,
				nav: 'navbar-nav' as const,
				toggler: /* @__PURE__ */ Object.freeze({
					base: 'navbar-toggler' as const,
				}),
			}),
			offcanvas: /* @__PURE__ */ Object.freeze({
				base: 'offcanvas' as const,
				bottom: 'offcanvas-bottom' as const,
				end: 'offcanvas-end' as const,
				header: 'offcanvas-header' as const,
				start: 'offcanvas-start' as const,
				titled: 'offcanvas-titled' as const,
				top: 'offcanvas-top' as const,
				sm: 'offcanvas-sm' as const,
				md: 'offcanvas-md' as const,
				lg: 'offcanvas-lg' as const,
				xl: 'offcanvas-xl' as const,
				xxl: 'offcanvas-xxl' as const,
			}),
			page: /* @__PURE__ */ Object.freeze({
				link: 'page-link' as const,
			}),
			pagination: /* @__PURE__ */ Object.freeze({
				base: 'pagination' as const,
			}),
			progress: /* @__PURE__ */ Object.freeze({
				base: 'progress' as const,
				bar: /* @__PURE__ */ Object.freeze({
					base: 'progress-bar' as const,
				}),
				label: 'progress-label' as const,
				ring: /* @__PURE__ */ Object.freeze({
					base: 'progress-ring' as const,
					bar: 'progress-ring-bar' as const,
				}),
				scroll: 'progress-scroll' as const,
				stacked: 'progress-stacked' as const,
			}),
			rating: 'rating' as const,
			spinner: /* @__PURE__ */ Object.freeze({
				border: /* @__PURE__ */ Object.freeze({
					base: 'spinner-border' as const,
				}),
				grow: /* @__PURE__ */ Object.freeze({
					base: 'spinner-grow' as const,
				}),
			}),
			tab: /* @__PURE__ */ Object.freeze({
				content: 'tab-content' as const,
				pane: 'tab-pane' as const,
			}),
			table: /* @__PURE__ */ Object.freeze({
				danger: 'table-danger' as const,
				dark: 'table-dark' as const,
				group: /* @__PURE__ */ Object.freeze({
					divider: 'table-group-divider' as const,
				}),
				info: 'table-info' as const,
				light: 'table-light' as const,
				primary: 'table-primary' as const,
				schedule: 'table-schedule' as const,
				secondary: 'table-secondary' as const,
				sticky: /* @__PURE__ */ Object.freeze({
					base: 'table-sticky' as const,
					start: 'table-sticky-start' as const,
				}),
				success: 'table-success' as const,
				warning: 'table-warning' as const,
			}),
			popover: /* @__PURE__ */ Object.freeze({
				arrow: 'popover-arrow' as const,
				body: 'popover-body' as const,
				scrollable: 'popover-scrollable' as const,
				sm: 'popover-sm' as const,
				lg: 'popover-lg' as const,
				primary: 'popover-primary' as const,
				secondary: 'popover-secondary' as const,
				success: 'popover-success' as const,
				info: 'popover-info' as const,
				warning: 'popover-warning' as const,
				danger: 'popover-danger' as const,
				light: 'popover-light' as const,
				dark: 'popover-dark' as const,
			}),
			toast: /* @__PURE__ */ Object.freeze({
				base: 'toast' as const,
				container: 'toast-container' as const,
			}),
			tooltip: /* @__PURE__ */ Object.freeze({
				arrow: 'tooltip-arrow' as const,
				primary: 'tooltip-primary' as const,
				secondary: 'tooltip-secondary' as const,
				success: 'tooltip-success' as const,
				info: 'tooltip-info' as const,
				warning: 'tooltip-warning' as const,
				danger: 'tooltip-danger' as const,
				light: 'tooltip-light' as const,
				dark: 'tooltip-dark' as const,
			}),
			valid: /* @__PURE__ */ Object.freeze({
				feedback: 'valid-feedback' as const,
			}),
			vr: 'vr' as const,
			was: /* @__PURE__ */ Object.freeze({
				validated: 'was-validated' as const,
			}),
		}),
		composables: /* @__PURE__ */ Object.freeze({
			active: 'active' as const,
			disabled: 'disabled' as const,
		}),
		modifiers: /* @__PURE__ */ Object.freeze({
			carousel: /* @__PURE__ */ Object.freeze({
				body: /* @__PURE__ */ Object.freeze({
					emphasis: 'carousel-body-emphasis' as const,
				}),
			}),
			contrast: /* @__PURE__ */ Object.freeze({
				check: 'contrast-check' as const,
				code: 'contrast-code' as const,
				disabled: 'contrast-disabled' as const,
				field: 'contrast-field' as const,
				none: 'contrast-none' as const,
				outline: 'contrast-outline' as const,
				progress: 'contrast-progress' as const,
			}),
			drag: /* @__PURE__ */ Object.freeze({
				primary: 'drag-primary' as const,
				secondary: 'drag-secondary' as const,
				success: 'drag-success' as const,
				info: 'drag-info' as const,
				warning: 'drag-warning' as const,
				danger: 'drag-danger' as const,
				light: 'drag-light' as const,
				dark: 'drag-dark' as const,
			}),
			level: 'level' as const,
			tile: 'tile' as const,
			listbox: /* @__PURE__ */ Object.freeze({
				sm: 'listbox-sm' as const,
				lg: 'listbox-lg' as const,
			}),
			sticky: /* @__PURE__ */ Object.freeze({
				below: 'sticky-below' as const,
				offset: 'sticky-offset' as const,
				target: 'sticky-target' as const,
				sm: /* @__PURE__ */ Object.freeze({
					below: 'sticky-sm-below' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					below: 'sticky-md-below' as const,
				}),
				lg: /* @__PURE__ */ Object.freeze({
					below: 'sticky-lg-below' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					below: 'sticky-xl-below' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					below: 'sticky-xxl-below' as const,
				}),
			}),
			status: /* @__PURE__ */ Object.freeze({
				dot: /* @__PURE__ */ Object.freeze({
					primary: 'status-dot-primary' as const,
					secondary: 'status-dot-secondary' as const,
					success: 'status-dot-success' as const,
					info: 'status-dot-info' as const,
					warning: 'status-dot-warning' as const,
					danger: 'status-dot-danger' as const,
					light: 'status-dot-light' as const,
					dark: 'status-dot-dark' as const,
					purple: 'status-dot-purple' as const,
					sm: 'status-dot-sm' as const,
					live: 'status-dot-live' as const,
				}),
			}),
		}),
		utilities: /* @__PURE__ */ Object.freeze({
			bg: /* @__PURE__ */ Object.freeze({
				page: 'bg-page' as const,
				purple: /* @__PURE__ */ Object.freeze({
					subtle: 'bg-purple-subtle' as const,
				}),
			}),
			border: /* @__PURE__ */ Object.freeze({
				dashed: 'border-dashed' as const,
				purple: /* @__PURE__ */ Object.freeze({
					subtle: 'border-purple-subtle' as const,
				}),
				sm: /* @__PURE__ */ Object.freeze({
					top: 'border-sm-top' as const,
					end: 'border-sm-end' as const,
					bottom: 'border-sm-bottom' as const,
					start: 'border-sm-start' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					top: 'border-md-top' as const,
					end: 'border-md-end' as const,
					bottom: 'border-md-bottom' as const,
					start: 'border-md-start' as const,
				}),
				lg: /* @__PURE__ */ Object.freeze({
					top: 'border-lg-top' as const,
					end: 'border-lg-end' as const,
					bottom: 'border-lg-bottom' as const,
					start: 'border-lg-start' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					top: 'border-xl-top' as const,
					end: 'border-xl-end' as const,
					bottom: 'border-xl-bottom' as const,
					start: 'border-xl-start' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					top: 'border-xxl-top' as const,
					end: 'border-xxl-end' as const,
					bottom: 'border-xxl-bottom' as const,
					start: 'border-xxl-start' as const,
				}),
			}),
			text: /* @__PURE__ */ Object.freeze({
				purple: /* @__PURE__ */ Object.freeze({
					emphasis: 'text-purple-emphasis' as const,
				}),
				balance: 'text-balance' as const,
				pretty: 'text-pretty' as const,
				pre: /* @__PURE__ */ Object.freeze({ wrap: 'text-pre-wrap' as const }),
				trim: 'text-trim' as const,
				fit: 'text-fit' as const,
				indent: /* @__PURE__ */ Object.freeze({ hanging: 'text-indent-hanging' as const }),
				upright: 'text-upright' as const,
				emphasis: /* @__PURE__ */ Object.freeze({ dot: 'text-emphasis-dot' as const }),
			}),
			font: /* @__PURE__ */ Object.freeze({
				tabular: 'font-tabular' as const,
				slashed: /* @__PURE__ */ Object.freeze({ zero: 'font-slashed-zero' as const }),
				small: /* @__PURE__ */ Object.freeze({ caps: 'font-small-caps' as const }),
				ligatures: /* @__PURE__ */ Object.freeze({ none: 'font-ligatures-none' as const }),
			}),
			hyphens: /* @__PURE__ */ Object.freeze({
				auto: 'hyphens-auto' as const,
				none: 'hyphens-none' as const,
			}),
			columns: /* @__PURE__ */ Object.freeze({
				'2': 'columns-2' as const,
				'3': 'columns-3' as const,
				sm: /* @__PURE__ */ Object.freeze({
					'2': 'columns-sm-2' as const,
					'3': 'columns-sm-3' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'2': 'columns-md-2' as const,
					'3': 'columns-md-3' as const,
				}),
				lg: /* @__PURE__ */ Object.freeze({
					'2': 'columns-lg-2' as const,
					'3': 'columns-lg-3' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'2': 'columns-xl-2' as const,
					'3': 'columns-xl-3' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'2': 'columns-xxl-2' as const,
					'3': 'columns-xxl-3' as const,
				}),
			}),
			column: /* @__PURE__ */ Object.freeze({
				span: /* @__PURE__ */ Object.freeze({ all: 'column-span-all' as const }),
			}),
			box: /* @__PURE__ */ Object.freeze({
				decoration: /* @__PURE__ */ Object.freeze({ clone: 'box-decoration-clone' as const }),
			}),
			list: /* @__PURE__ */ Object.freeze({
				check: 'list-check' as const,
				dash: 'list-dash' as const,
				multilevel: 'list-multilevel' as const,
			}),
			writing: /* @__PURE__ */ Object.freeze({
				mode: /* @__PURE__ */ Object.freeze({
					vertical: /* @__PURE__ */ Object.freeze({ rl: 'writing-mode-vertical-rl' as const }),
				}),
			}),
			overflow: /* @__PURE__ */ Object.freeze({
				sm: /* @__PURE__ */ Object.freeze({
					auto: 'overflow-sm-auto' as const,
					hidden: 'overflow-sm-hidden' as const,
					scroll: 'overflow-sm-scroll' as const,
					visible: 'overflow-sm-visible' as const,
					x: /* @__PURE__ */ Object.freeze({
						auto: 'overflow-x-sm-auto' as const,
						hidden: 'overflow-x-sm-hidden' as const,
						scroll: 'overflow-x-sm-scroll' as const,
						visible: 'overflow-x-sm-visible' as const,
					}),
					y: /* @__PURE__ */ Object.freeze({
						auto: 'overflow-y-sm-auto' as const,
						hidden: 'overflow-y-sm-hidden' as const,
						scroll: 'overflow-y-sm-scroll' as const,
						visible: 'overflow-y-sm-visible' as const,
					}),
				}),
				md: /* @__PURE__ */ Object.freeze({
					auto: 'overflow-md-auto' as const,
					hidden: 'overflow-md-hidden' as const,
					scroll: 'overflow-md-scroll' as const,
					visible: 'overflow-md-visible' as const,
					x: /* @__PURE__ */ Object.freeze({
						auto: 'overflow-x-md-auto' as const,
						hidden: 'overflow-x-md-hidden' as const,
						scroll: 'overflow-x-md-scroll' as const,
						visible: 'overflow-x-md-visible' as const,
					}),
					y: /* @__PURE__ */ Object.freeze({
						auto: 'overflow-y-md-auto' as const,
						hidden: 'overflow-y-md-hidden' as const,
						scroll: 'overflow-y-md-scroll' as const,
						visible: 'overflow-y-md-visible' as const,
					}),
				}),
				lg: /* @__PURE__ */ Object.freeze({
					auto: 'overflow-lg-auto' as const,
					hidden: 'overflow-lg-hidden' as const,
					scroll: 'overflow-lg-scroll' as const,
					visible: 'overflow-lg-visible' as const,
					x: /* @__PURE__ */ Object.freeze({
						auto: 'overflow-x-lg-auto' as const,
						hidden: 'overflow-x-lg-hidden' as const,
						scroll: 'overflow-x-lg-scroll' as const,
						visible: 'overflow-x-lg-visible' as const,
					}),
					y: /* @__PURE__ */ Object.freeze({
						auto: 'overflow-y-lg-auto' as const,
						hidden: 'overflow-y-lg-hidden' as const,
						scroll: 'overflow-y-lg-scroll' as const,
						visible: 'overflow-y-lg-visible' as const,
					}),
				}),
				xl: /* @__PURE__ */ Object.freeze({
					auto: 'overflow-xl-auto' as const,
					hidden: 'overflow-xl-hidden' as const,
					scroll: 'overflow-xl-scroll' as const,
					visible: 'overflow-xl-visible' as const,
					x: /* @__PURE__ */ Object.freeze({
						auto: 'overflow-x-xl-auto' as const,
						hidden: 'overflow-x-xl-hidden' as const,
						scroll: 'overflow-x-xl-scroll' as const,
						visible: 'overflow-x-xl-visible' as const,
					}),
					y: /* @__PURE__ */ Object.freeze({
						auto: 'overflow-y-xl-auto' as const,
						hidden: 'overflow-y-xl-hidden' as const,
						scroll: 'overflow-y-xl-scroll' as const,
						visible: 'overflow-y-xl-visible' as const,
					}),
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					auto: 'overflow-xxl-auto' as const,
					hidden: 'overflow-xxl-hidden' as const,
					scroll: 'overflow-xxl-scroll' as const,
					visible: 'overflow-xxl-visible' as const,
					x: /* @__PURE__ */ Object.freeze({
						auto: 'overflow-x-xxl-auto' as const,
						hidden: 'overflow-x-xxl-hidden' as const,
						scroll: 'overflow-x-xxl-scroll' as const,
						visible: 'overflow-x-xxl-visible' as const,
					}),
					y: /* @__PURE__ */ Object.freeze({
						auto: 'overflow-y-xxl-auto' as const,
						hidden: 'overflow-y-xxl-hidden' as const,
						scroll: 'overflow-y-xxl-scroll' as const,
						visible: 'overflow-y-xxl-visible' as const,
					}),
				}),
			}),
			min: /* @__PURE__ */ Object.freeze({
				w: /* @__PURE__ */ Object.freeze({
					'0': 'min-w-0' as const,
					'12': 'min-w-12' as const,
					'18': 'min-w-18' as const,
					'24': 'min-w-24' as const,
					'30': 'min-w-30' as const,
					'36': 'min-w-36' as const,
					max: 'min-w-max' as const,
					sm: /* @__PURE__ */ Object.freeze({ '0': 'min-w-sm-0' as const }),
					md: /* @__PURE__ */ Object.freeze({ '0': 'min-w-md-0' as const }),
					lg: /* @__PURE__ */ Object.freeze({ '0': 'min-w-lg-0' as const }),
					xl: /* @__PURE__ */ Object.freeze({ '0': 'min-w-xl-0' as const }),
					xxl: /* @__PURE__ */ Object.freeze({ '0': 'min-w-xxl-0' as const }),
				}),
				h: /* @__PURE__ */ Object.freeze({ '0': 'min-h-0' as const }),
				lh: /* @__PURE__ */ Object.freeze({
					'1': 'min-lh-1' as const,
					'2': 'min-lh-2' as const,
					'3': 'min-lh-3' as const,
				}),
			}),
			max: /* @__PURE__ */ Object.freeze({
				lh: /* @__PURE__ */ Object.freeze({
					'2': 'max-lh-2' as const,
					'3': 'max-lh-3' as const,
					'6': 'max-lh-6' as const,
				}),
				svh: /* @__PURE__ */ Object.freeze({
					'25': 'max-svh-25' as const,
					'50': 'max-svh-50' as const,
					'75': 'max-svh-75' as const,
					'100': 'max-svh-100' as const,
					offset: 'max-svh-offset' as const,
					sm: /* @__PURE__ */ Object.freeze({
						'25': 'max-svh-sm-25' as const,
						'50': 'max-svh-sm-50' as const,
						'75': 'max-svh-sm-75' as const,
						'100': 'max-svh-sm-100' as const,
					}),
					md: /* @__PURE__ */ Object.freeze({
						'25': 'max-svh-md-25' as const,
						'50': 'max-svh-md-50' as const,
						'75': 'max-svh-md-75' as const,
						'100': 'max-svh-md-100' as const,
					}),
					lg: /* @__PURE__ */ Object.freeze({
						'25': 'max-svh-lg-25' as const,
						'50': 'max-svh-lg-50' as const,
						'75': 'max-svh-lg-75' as const,
						'100': 'max-svh-lg-100' as const,
					}),
					xl: /* @__PURE__ */ Object.freeze({
						'25': 'max-svh-xl-25' as const,
						'50': 'max-svh-xl-50' as const,
						'75': 'max-svh-xl-75' as const,
						'100': 'max-svh-xl-100' as const,
					}),
					xxl: /* @__PURE__ */ Object.freeze({
						'25': 'max-svh-xxl-25' as const,
						'50': 'max-svh-xxl-50' as const,
						'75': 'max-svh-xxl-75' as const,
						'100': 'max-svh-xxl-100' as const,
					}),
				}),
			}),
			mw: /* @__PURE__ */ Object.freeze({
				measure: 'mw-measure' as const,
			}),
			hit: /* @__PURE__ */ Object.freeze({
				area: 'hit-area' as const,
			}),
			touch: /* @__PURE__ */ Object.freeze({
				target: 'touch-target' as const,
			}),
			d: /* @__PURE__ */ Object.freeze({
				touch: /* @__PURE__ */ Object.freeze({ none: 'd-touch-none' as const }),
			}),
			fs: /* @__PURE__ */ Object.freeze({
				sm: /* @__PURE__ */ Object.freeze({
					'1': 'fs-sm-1' as const,
					'2': 'fs-sm-2' as const,
					'3': 'fs-sm-3' as const,
					'4': 'fs-sm-4' as const,
					'5': 'fs-sm-5' as const,
					'6': 'fs-sm-6' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'1': 'fs-md-1' as const,
					'2': 'fs-md-2' as const,
					'3': 'fs-md-3' as const,
					'4': 'fs-md-4' as const,
					'5': 'fs-md-5' as const,
					'6': 'fs-md-6' as const,
				}),
				lg: /* @__PURE__ */ Object.freeze({
					'1': 'fs-lg-1' as const,
					'2': 'fs-lg-2' as const,
					'3': 'fs-lg-3' as const,
					'4': 'fs-lg-4' as const,
					'5': 'fs-lg-5' as const,
					'6': 'fs-lg-6' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'1': 'fs-xl-1' as const,
					'2': 'fs-xl-2' as const,
					'3': 'fs-xl-3' as const,
					'4': 'fs-xl-4' as const,
					'5': 'fs-xl-5' as const,
					'6': 'fs-xl-6' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'1': 'fs-xxl-1' as const,
					'2': 'fs-xxl-2' as const,
					'3': 'fs-xxl-3' as const,
					'4': 'fs-xxl-4' as const,
					'5': 'fs-xxl-5' as const,
					'6': 'fs-xxl-6' as const,
				}),
			}),
			field: /* @__PURE__ */ Object.freeze({
				sizing: /* @__PURE__ */ Object.freeze({
					content: 'field-sizing-content' as const,
				}),
			}),
			content: /* @__PURE__ */ Object.freeze({
				visibility: /* @__PURE__ */ Object.freeze({
					auto: 'content-visibility-auto' as const,
				}),
			}),
			reading: /* @__PURE__ */ Object.freeze({
				flow: /* @__PURE__ */ Object.freeze({
					visual: 'reading-flow-visual' as const,
				}),
			}),
			break: /* @__PURE__ */ Object.freeze({
				inside: /* @__PURE__ */ Object.freeze({ avoid: 'break-inside-avoid' as const }),
				before: /* @__PURE__ */ Object.freeze({ page: 'break-before-page' as const }),
				after: /* @__PURE__ */ Object.freeze({ page: 'break-after-page' as const }),
			}),
			flex: /* @__PURE__ */ Object.freeze({
				wrap: /* @__PURE__ */ Object.freeze({
					balance: 'flex-wrap-balance' as const,
				}),
			}),
			scrollbar: /* @__PURE__ */ Object.freeze({
				width: /* @__PURE__ */ Object.freeze({
					thin: 'scrollbar-width-thin' as const,
				}),
				gutter: /* @__PURE__ */ Object.freeze({
					stable: 'scrollbar-gutter-stable' as const,
				}),
			}),
			link: /* @__PURE__ */ Object.freeze({
				underline: /* @__PURE__ */ Object.freeze({
					dotted: 'link-underline-dotted' as const,
					thick: 'link-underline-thick' as const,
				}),
				external: 'link-external' as const,
				visited: 'link-visited' as const,
			}),
			object: /* @__PURE__ */ Object.freeze({
				position: /* @__PURE__ */ Object.freeze({
					top: 'object-position-top' as const,
					end: 'object-position-end' as const,
					bottom: 'object-position-bottom' as const,
					start: 'object-position-start' as const,
				}),
			}),
			image: /* @__PURE__ */ Object.freeze({
				rendering: /* @__PURE__ */ Object.freeze({
					pixelated: 'image-rendering-pixelated' as const,
				}),
			}),
			scroll: /* @__PURE__ */ Object.freeze({
				snap: /* @__PURE__ */ Object.freeze({
					type: /* @__PURE__ */ Object.freeze({ x: 'scroll-snap-type-x' as const }),
					align: /* @__PURE__ */ Object.freeze({ start: 'scroll-snap-align-start' as const }),
				}),
			}),
			appearance: /* @__PURE__ */ Object.freeze({
				textfield: 'appearance-textfield' as const,
			}),
			resize: /* @__PURE__ */ Object.freeze({
				none: 'resize-none' as const,
				y: 'resize-y' as const,
			}),
			svh: /* @__PURE__ */ Object.freeze({
				'25': 'svh-25' as const,
				'50': 'svh-50' as const,
				'75': 'svh-75' as const,
				'100': 'svh-100' as const,
				sm: /* @__PURE__ */ Object.freeze({
					'25': 'svh-sm-25' as const,
					'50': 'svh-sm-50' as const,
					'75': 'svh-sm-75' as const,
					'100': 'svh-sm-100' as const,
				}),
				md: /* @__PURE__ */ Object.freeze({
					'25': 'svh-md-25' as const,
					'50': 'svh-md-50' as const,
					'75': 'svh-md-75' as const,
					'100': 'svh-md-100' as const,
				}),
				lg: /* @__PURE__ */ Object.freeze({
					'25': 'svh-lg-25' as const,
					'50': 'svh-lg-50' as const,
					'75': 'svh-lg-75' as const,
					'100': 'svh-lg-100' as const,
				}),
				xl: /* @__PURE__ */ Object.freeze({
					'25': 'svh-xl-25' as const,
					'50': 'svh-xl-50' as const,
					'75': 'svh-xl-75' as const,
					'100': 'svh-xl-100' as const,
				}),
				xxl: /* @__PURE__ */ Object.freeze({
					'25': 'svh-xxl-25' as const,
					'50': 'svh-xxl-50' as const,
					'75': 'svh-xxl-75' as const,
					'100': 'svh-xxl-100' as const,
				}),
			}),
		}),
	}),
})

/**
 * Names the CSS Custom Highlight API registrations the engine writes and the built styles sheet paints.
 *
 * @remarks
 * The browser engine registers one shared `Highlight` under each name in `CSS.highlights`, and the built `./styles` sheet styles it through a `::highlight()` selector of the same name. The group is frozen.
 *
 * @example
 * ```ts
 * HIGHLIGHT_NAMES.match // 'vn-match'
 * ```
 */
export const HIGHLIGHT_NAMES = /* @__PURE__ */ Object.freeze({
	match: 'vn-match' as const,
	selection: 'vn-selection' as const,
})

/**
 * Names attributes Veneer engines read or write and configuration additions to Bootstrap families, keyed by face, family or shared-group noun, and one-word role.
 *
 * @remarks
 * The `veneer` group holds every `data-vn-*` attribute a Veneer engine reads or writes: a host marker, an anatomy marker, an author option, or a projected state. It also holds `chart.share`, which a sheet rule alone reads, and `theme`, the one leaf outside a group, which carries a theme pack's name on an element. The `bootstrap` group holds every `data-bs-*` attribute a Veneer engine reads or writes, plus Veneer's Bootstrap configuration additions: the `tip` group, `overlay.returnFocus`, `toast.overlay`, `collapse.searchable`, and `scrollspy.edges`. Bootstrap-family code keeps Bootstrap's wire literals. A leaf that two engines write under one meaning appears under each engine. Every group is frozen.
 *
 * @example
 * ```ts
 * ATTRIBUTE_NAMES.veneer.follow.host // 'data-vn-follow'
 * ATTRIBUTE_NAMES.bootstrap.tip.persistent // 'data-bs-persistent'
 * ```
 */
export const ATTRIBUTE_NAMES = /* @__PURE__ */ Object.freeze({
	veneer: /* @__PURE__ */ Object.freeze({
		follow: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-follow' as const,
			end: 'data-vn-follow-end' as const,
			anchored: 'data-vn-anchored' as const,
		}),
		sticky: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-sticky' as const,
		}),
		copier: /* @__PURE__ */ Object.freeze({
			format: 'data-vn-copier-format' as const,
			copied: 'data-vn-copier-copied' as const,
			failed: 'data-vn-copier-failed' as const,
		}),
		confirm: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-confirm' as const,
			armed: 'data-vn-armed' as const,
			kept: 'data-vn-confirm-kept' as const,
			guarded: 'data-vn-confirm-guarded' as const,
		}),
		listbox: /* @__PURE__ */ Object.freeze({
			filter: 'data-vn-filter' as const,
			debounce: 'data-vn-debounce' as const,
			slow: 'data-vn-slow' as const,
			shown: 'data-vn-shown' as const,
			empty: 'data-vn-empty' as const,
			current: 'data-vn-current' as const,
			label: 'data-vn-label' as const,
			value: 'data-vn-value' as const,
			pinned: 'data-vn-pinned' as const,
			aside: 'data-vn-aside' as const,
			keywords: 'data-vn-keywords' as const,
			failed: 'data-vn-failed' as const,
			short: 'data-vn-short' as const,
			caret: 'data-vn-caret' as const,
		}),
		toaster: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-toaster' as const,
			limit: 'data-vn-limit' as const,
			template: 'data-vn-toast' as const,
			title: 'data-vn-toast-title' as const,
			text: 'data-vn-toast-text' as const,
			arrivals: 'data-vn-toast-arrivals' as const,
			time: 'data-vn-toast-time' as const,
			more: 'data-vn-toaster-more' as const,
			queued: 'data-vn-toaster-queued' as const,
			severity: 'data-vn-severity' as const,
			silent: 'data-vn-silent' as const,
			delay: 'data-vn-delay' as const,
			order: 'data-vn-order' as const,
			swipeable: 'data-vn-swipeable' as const,
			shortcut: 'data-vn-shortcut' as const,
			overlay: 'data-vn-overlay' as const,
			paused: 'data-vn-paused' as const,
		}),
		tagger: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-tagger' as const,
			tokens: 'data-vn-tokens' as const,
			status: 'data-vn-status' as const,
			strict: 'data-vn-strict' as const,
			limit: 'data-vn-limit' as const,
		}),
		tree: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-tree' as const,
			lazy: 'data-vn-lazy' as const,
			current: 'data-vn-current' as const,
			reorder: 'data-vn-reorder' as const,
			container: 'data-vn-container' as const,
			checkable: 'data-vn-checkable' as const,
		}),
		drag: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-drag' as const,
			limited: 'data-vn-limited' as const,
			layout: 'data-vn-layout' as const,
			key: 'data-vn-key' as const,
			grabbed: 'data-vn-grabbed' as const,
			over: 'data-vn-over' as const,
			insert: 'data-vn-insert' as const,
			hint: 'data-vn-hint' as const,
		}),
		resizer: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-resizer' as const,
			separator: 'data-vn-separator' as const,
			captured: 'data-vn-captured' as const,
		}),
		splitter: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-splitter' as const,
			pane: 'data-vn-pane' as const,
			separator: 'data-vn-separator' as const,
			size: 'data-vn-size' as const,
			min: 'data-vn-min' as const,
			max: 'data-vn-max' as const,
			step: 'data-vn-step' as const,
			vertical: 'data-vn-vertical' as const,
			collapsible: 'data-vn-collapsible' as const,
			captured: 'data-vn-captured' as const,
		}),
		floater: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-floater' as const,
			grip: 'data-vn-grip' as const,
			place: 'data-vn-place' as const,
			places: 'data-vn-places' as const,
			inline: 'data-vn-inline' as const,
			block: 'data-vn-block' as const,
			free: 'data-vn-free' as const,
			step: 'data-vn-step' as const,
			captured: 'data-vn-captured' as const,
		}),
		interval: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-interval' as const,
			gap: 'data-vn-gap' as const,
			start: 'data-vn-start' as const,
			end: 'data-vn-end' as const,
		}),
		intake: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-intake' as const,
			over: 'data-vn-over' as const,
			size: 'data-vn-limit-size' as const,
			count: 'data-vn-limit-count' as const,
		}),
		attach: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-attach' as const,
			files: 'data-vn-files' as const,
			limit: 'data-vn-limit' as const,
		}),
		time: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-time' as const,
		}),
		clock: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-clock' as const,
			unit: 'data-vn-clock-unit' as const,
			zone: 'data-vn-clock-zone' as const,
			dial: 'data-vn-clock-dial' as const,
			hand: 'data-vn-clock-hand' as const,
		}),
		timer: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-timer' as const,
			duration: 'data-vn-timer-duration' as const,
			deadline: 'data-vn-timer-deadline' as const,
			marks: 'data-vn-timer-marks' as const,
			next: 'data-vn-timer-next' as const,
			text: 'data-vn-timer-text' as const,
			value: 'data-vn-timer-value' as const,
			word: 'data-vn-timer-word' as const,
			progress: 'data-vn-timer-progress' as const,
		}),
		password: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-password' as const,
			duration: 'data-vn-password-duration' as const,
			rule: 'data-vn-password-rule' as const,
			field: 'data-vn-password-field' as const,
			required: 'data-vn-password-required' as const,
			word: 'data-vn-password-word' as const,
			meter: 'data-vn-password-meter' as const,
			level: 'data-vn-password-level' as const,
			caps: 'data-vn-password-caps' as const,
		}),
		calendar: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-calendar' as const,
			month: 'data-vn-calendar-month' as const,
			min: 'data-vn-calendar-min' as const,
			max: 'data-vn-calendar-max' as const,
			ranged: 'data-vn-calendar-ranged' as const,
			refuse: 'data-vn-calendar-refuse' as const,
			marks: 'data-vn-calendar-marks' as const,
		}),
		wizard: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-wizard' as const,
			step: 'data-vn-wizard-step' as const,
			markers: 'data-vn-wizard-markers' as const,
			status: 'data-vn-wizard-status' as const,
		}),
		player: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-player' as const,
			seek: 'data-vn-player-seek' as const,
			volume: 'data-vn-player-volume' as const,
			elapsed: 'data-vn-player-elapsed' as const,
			duration: 'data-vn-player-duration' as const,
			tracks: 'data-vn-player-tracks' as const,
			captions: 'data-vn-player-captions' as const,
			exclusive: 'data-vn-player-exclusive' as const,
		}),
		form: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-form' as const,
			changed: 'data-vn-changed' as const,
			feedback: 'data-vn-feedback' as const,
			summary: 'data-vn-summary' as const,
			reserved: 'data-vn-reserved' as const,
		}),
		table: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-table' as const,
			empty: 'data-vn-empty' as const,
		}),
		autocomplete: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-autocomplete' as const,
			pressable: 'data-vn-pressable' as const,
			min: 'data-vn-min' as const,
		}),
		combobox: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-combobox' as const,
			chosen: 'data-vn-chosen' as const,
		}),
		palette: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-palette' as const,
			recent: 'data-vn-recent' as const,
			shortcut: 'data-vn-shortcut' as const,
			limit: 'data-vn-limit' as const,
			page: 'data-vn-page' as const,
			placeholder: 'data-vn-placeholder' as const,
			opens: 'data-vn-opens' as const,
			stay: 'data-vn-stay' as const,
			query: 'data-vn-query' as const,
			more: 'data-vn-more' as const,
		}),
		menu: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-menu' as const,
			targets: 'data-vn-targets' as const,
			detached: 'data-vn-detached' as const,
		}),
		rove: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-rove' as const,
			wrap: 'data-vn-rove-wrap' as const,
		}),
		overflow: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-overflow' as const,
			more: 'data-vn-overflow-more' as const,
			pinned: 'data-vn-overflow-pinned' as const,
		}),
		mode: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-mode' as const,
			print: 'data-vn-mode-print' as const,
		}),
		popover: /* @__PURE__ */ Object.freeze({
			template: 'data-vn-popover' as const,
		}),
		chart: /* @__PURE__ */ Object.freeze({
			share: 'data-vn-share' as const,
		}),
		editor: /* @__PURE__ */ Object.freeze({
			host: 'data-vn-editor' as const,
			region: 'data-vn-editor-region' as const,
			control: 'data-vn-editor-control' as const,
			level: 'data-vn-editor-level' as const,
			empty: 'data-vn-editor-empty' as const,
		}),
		theme: 'data-vn-theme' as const,
		tone: 'data-vn-tone' as const,
	}),
	bootstrap: /* @__PURE__ */ Object.freeze({
		toast: /* @__PURE__ */ Object.freeze({
			autohide: 'data-bs-autohide' as const,
			delay: 'data-bs-delay' as const,
			dismiss: 'data-bs-dismiss' as const,
			overlay: 'data-bs-overlay' as const,
		}),
		tip: /* @__PURE__ */ Object.freeze({
			persistent: 'data-bs-persistent' as const,
			autoClose: 'data-bs-auto-close' as const,
			padding: 'data-bs-padding' as const,
			role: 'data-bs-role' as const,
		}),
		overlay: /* @__PURE__ */ Object.freeze({
			returnFocus: 'data-bs-return-focus' as const,
		}),
		collapse: /* @__PURE__ */ Object.freeze({
			searchable: 'data-bs-searchable' as const,
		}),
		scrollspy: /* @__PURE__ */ Object.freeze({
			edges: 'data-bs-edges' as const,
		}),
	}),
})

/**
 * Lists every code a `VeneerError` carries, grouped by the scope, the registry, and each component family.
 *
 * @remarks
 * A `VENEER_*` code names a scope fault and a `REGISTRY_*` code names a registry fault. Every other code is a family fault, spelled `<FAMILY>_<FAULT>` after the component family that raises it. The list is frozen, and `VeneerErrorCode` derives from it.
 *
 * @example
 * ```ts
 * VENEER_ERROR_CODES.includes('FORM_HOST') // true
 * ```
 */
export const VENEER_ERROR_CODES = /* @__PURE__ */ Object.freeze([
	'COMPONENT_ELEMENT',
	'VENEER_DESTROY',
	'VENEER_DESTROYED',
	'VENEER_ROOT',
	'REGISTRY_COMPONENT',
	'REGISTRY_CONFLICT',
	'TIP_HIDDEN',
	'TIP_OPTIONS',
	'DROPDOWN_MENU',
	'INTAKE_INPUT',
	'INTAKE_OPTIONS',
	'INTAKE_OWNER',
	'ATTACH_ANATOMY',
	'ATTACH_OPTIONS',
	'SPLITTER_ANATOMY',
	'SPLITTER_ID',
	'SPLITTER_NAME',
	'SPLITTER_OPTIONS',
	'SPLITTER_SIZE',
	'FLOATER_ANATOMY',
	'FLOATER_NAME',
	'FLOATER_OPTIONS',
	'FLOATER_PLACE',
	'INTERVAL_ANATOMY',
	'INTERVAL_OPTIONS',
	'RESIZER_ANATOMY',
	'RESIZER_NAME',
	'RESIZER_OPTIONS',
	'RESIZER_COLUMN',
	'RESIZER_SIZE',
	'LISTBOX_ANATOMY',
	'LISTBOX_OPTIONS',
	'FOLLOW_ANATOMY',
	'FOLLOW_OPTIONS',
	'COPIER_OPTIONS',
	'CONFIRM_BUTTON',
	'CONFIRM_OPTIONS',
	'DRAG_OPTIONS',
	'FULLSCREEN_OPTIONS',
	'MODE_OPTIONS',
	'WAKE_OPTIONS',
	'POPOUT_OPTIONS',
	'TIME_OPTIONS',
	'CLOCK_OPTIONS',
	'TIMER_OPTIONS',
	'PASSWORD_ANATOMY',
	'PASSWORD_OPTIONS',
	'CALENDAR_OPTIONS',
	'WIZARD_ANATOMY',
	'WIZARD_OPTIONS',
	'PLAYER_ANATOMY',
	'PLAYER_OPTIONS',
	'TOASTER_ANATOMY',
	'TOASTER_OPTIONS',
	'AUTOCOMPLETE_MARKER',
	'AUTOCOMPLETE_PRESENTATION',
	'AUTOCOMPLETE_OPTIONS',
	'PALETTE_KEY',
	'PALETTE_MODAL',
	'PALETTE_MARKER',
	'PALETTE_PRESENTATION',
	'PALETTE_OPTIONS',
	'MENU_OPTIONS',
	'ROVE_ANATOMY',
	'ROVE_OPTIONS',
	'OVERFLOW_ANATOMY',
	'OVERFLOW_OPTIONS',
	'EDITOR_ANATOMY',
	'EDITOR_OPTIONS',
	'COMBOBOX_CONTROL',
	'COMBOBOX_MARKER',
	'COMBOBOX_PRESENTATION',
	'COMBOBOX_OPTIONS',
	'TAGGER_CONTROL',
	'TAGGER_OPTIONS',
	'TAGGER_PARENT',
	'TAGGER_PRESENTATION',
	'TREE_ANATOMY',
	'TREE_LEVEL',
	'TREE_CHILDREN',
	'TREE_LAYOUT',
	'TREE_OPTIONS',
	'FORM_HOST',
	'FORM_BINDING',
	'FORM_DOCUMENT',
	'FORM_MARKUP',
	'FORM_OPTIONS',
	'TABLE_HOST',
	'TABLE_BINDING',
	'TABLE_DOCUMENT',
	'TABLE_OPTIONS',
] as const)

/**
 * Keys the own property that brands every `VeneerError` with the error itself.
 *
 * @remarks
 * The key comes from the global symbol registry, so every copy of the package stamps and reads the same key: another installed version, the other module format, or a bundle that carries its own copy.
 *
 * @example
 * ```ts
 * VENEER_ERROR_BRAND === Symbol.for('@orkestrel/veneer.VeneerError') // true
 * ```
 */
export const VENEER_ERROR_BRAND = Symbol.for('@orkestrel/veneer.VeneerError')
