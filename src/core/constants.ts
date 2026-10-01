/**
 * Names custom properties by joining each key path with hyphens after its group prefix, omitting `base` keys.
 *
 * @remarks
 * The `bootstrap` group holds every distinct `--bs-*` name Bootstrap 5.3.8's bundled CSS declares, in its `:root` and `[data-bs-theme]` blocks and on its component selectors; a name a rule reads only through a `var()` fallback is not a member. A registry name states that the bundled CSS declares it somewhere, not that it is set on `:root`. Every group is frozen.
 *
 * @example
 * ```ts
 * TOKEN_NAMES.bootstrap.primary.base // '--bs-primary'
 * TOKEN_NAMES.bootstrap.primary.bg.subtle // '--bs-primary-bg-subtle'
 * TOKEN_NAMES.bootstrap.btn.padding.x // '--bs-btn-padding-x'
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
			opacity: '--bs-link-opacity',
			underline: Object.freeze({
				opacity: '--bs-link-underline-opacity',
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
			opacity: '--bs-border-opacity',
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
			select: Object.freeze({
				bg: Object.freeze({
					img: '--bs-form-select-bg-img',
					icon: '--bs-form-select-bg-icon',
				} as const),
			} as const),
			check: Object.freeze({
				bg: Object.freeze({
					base: '--bs-form-check-bg',
					image: '--bs-form-check-bg-image',
				} as const),
			} as const),
			switch: Object.freeze({
				bg: '--bs-form-switch-bg',
			} as const),
		} as const),
		gutter: Object.freeze({
			x: '--bs-gutter-x',
			y: '--bs-gutter-y',
		} as const),
		breakpoint: Object.freeze({
			xs: '--bs-breakpoint-xs',
			sm: '--bs-breakpoint-sm',
			md: '--bs-breakpoint-md',
			lg: '--bs-breakpoint-lg',
			xl: '--bs-breakpoint-xl',
			xxl: '--bs-breakpoint-xxl',
		} as const),
		table: Object.freeze({
			color: Object.freeze({
				type: '--bs-table-color-type',
				state: '--bs-table-color-state',
				base: '--bs-table-color',
			} as const),
			bg: Object.freeze({
				type: '--bs-table-bg-type',
				state: '--bs-table-bg-state',
				base: '--bs-table-bg',
			} as const),
			border: Object.freeze({
				color: '--bs-table-border-color',
			} as const),
			accent: Object.freeze({
				bg: '--bs-table-accent-bg',
			} as const),
			striped: Object.freeze({
				color: '--bs-table-striped-color',
				bg: '--bs-table-striped-bg',
			} as const),
			active: Object.freeze({
				color: '--bs-table-active-color',
				bg: '--bs-table-active-bg',
			} as const),
			hover: Object.freeze({
				color: '--bs-table-hover-color',
				bg: '--bs-table-hover-bg',
			} as const),
		} as const),
		btn: Object.freeze({
			padding: Object.freeze({
				x: '--bs-btn-padding-x',
				y: '--bs-btn-padding-y',
			} as const),
			font: Object.freeze({
				family: '--bs-btn-font-family',
				size: '--bs-btn-font-size',
				weight: '--bs-btn-font-weight',
			} as const),
			line: Object.freeze({
				height: '--bs-btn-line-height',
			} as const),
			color: '--bs-btn-color',
			bg: '--bs-btn-bg',
			border: Object.freeze({
				width: '--bs-btn-border-width',
				color: '--bs-btn-border-color',
				radius: '--bs-btn-border-radius',
			} as const),
			hover: Object.freeze({
				border: Object.freeze({
					color: '--bs-btn-hover-border-color',
				} as const),
				color: '--bs-btn-hover-color',
				bg: '--bs-btn-hover-bg',
			} as const),
			box: Object.freeze({
				shadow: '--bs-btn-box-shadow',
			} as const),
			disabled: Object.freeze({
				opacity: '--bs-btn-disabled-opacity',
				color: '--bs-btn-disabled-color',
				bg: '--bs-btn-disabled-bg',
				border: Object.freeze({
					color: '--bs-btn-disabled-border-color',
				} as const),
			} as const),
			focus: Object.freeze({
				box: Object.freeze({
					shadow: '--bs-btn-focus-box-shadow',
				} as const),
				shadow: Object.freeze({
					rgb: '--bs-btn-focus-shadow-rgb',
				} as const),
			} as const),
			active: Object.freeze({
				color: '--bs-btn-active-color',
				bg: '--bs-btn-active-bg',
				border: Object.freeze({
					color: '--bs-btn-active-border-color',
				} as const),
				shadow: '--bs-btn-active-shadow',
			} as const),
			close: Object.freeze({
				color: '--bs-btn-close-color',
				bg: '--bs-btn-close-bg',
				opacity: '--bs-btn-close-opacity',
				hover: Object.freeze({
					opacity: '--bs-btn-close-hover-opacity',
				} as const),
				focus: Object.freeze({
					shadow: '--bs-btn-close-focus-shadow',
					opacity: '--bs-btn-close-focus-opacity',
				} as const),
				disabled: Object.freeze({
					opacity: '--bs-btn-close-disabled-opacity',
				} as const),
				filter: '--bs-btn-close-filter',
			} as const),
		} as const),
		dropdown: Object.freeze({
			zindex: '--bs-dropdown-zindex',
			min: Object.freeze({
				width: '--bs-dropdown-min-width',
			} as const),
			padding: Object.freeze({
				x: '--bs-dropdown-padding-x',
				y: '--bs-dropdown-padding-y',
			} as const),
			spacer: '--bs-dropdown-spacer',
			font: Object.freeze({
				size: '--bs-dropdown-font-size',
			} as const),
			color: '--bs-dropdown-color',
			bg: '--bs-dropdown-bg',
			border: Object.freeze({
				color: '--bs-dropdown-border-color',
				radius: '--bs-dropdown-border-radius',
				width: '--bs-dropdown-border-width',
			} as const),
			inner: Object.freeze({
				border: Object.freeze({
					radius: '--bs-dropdown-inner-border-radius',
				} as const),
			} as const),
			divider: Object.freeze({
				bg: '--bs-dropdown-divider-bg',
				margin: Object.freeze({
					y: '--bs-dropdown-divider-margin-y',
				} as const),
			} as const),
			box: Object.freeze({
				shadow: '--bs-dropdown-box-shadow',
			} as const),
			link: Object.freeze({
				color: '--bs-dropdown-link-color',
				hover: Object.freeze({
					color: '--bs-dropdown-link-hover-color',
					bg: '--bs-dropdown-link-hover-bg',
				} as const),
				active: Object.freeze({
					color: '--bs-dropdown-link-active-color',
					bg: '--bs-dropdown-link-active-bg',
				} as const),
				disabled: Object.freeze({
					color: '--bs-dropdown-link-disabled-color',
				} as const),
			} as const),
			item: Object.freeze({
				padding: Object.freeze({
					x: '--bs-dropdown-item-padding-x',
					y: '--bs-dropdown-item-padding-y',
				} as const),
			} as const),
			header: Object.freeze({
				color: '--bs-dropdown-header-color',
				padding: Object.freeze({
					x: '--bs-dropdown-header-padding-x',
					y: '--bs-dropdown-header-padding-y',
				} as const),
			} as const),
		} as const),
		position: '--bs-position',
		nav: Object.freeze({
			link: Object.freeze({
				padding: Object.freeze({
					x: '--bs-nav-link-padding-x',
					y: '--bs-nav-link-padding-y',
				} as const),
				font: Object.freeze({
					weight: '--bs-nav-link-font-weight',
				} as const),
				color: '--bs-nav-link-color',
				hover: Object.freeze({
					color: '--bs-nav-link-hover-color',
				} as const),
				disabled: Object.freeze({
					color: '--bs-nav-link-disabled-color',
				} as const),
			} as const),
			tabs: Object.freeze({
				border: Object.freeze({
					width: '--bs-nav-tabs-border-width',
					color: '--bs-nav-tabs-border-color',
					radius: '--bs-nav-tabs-border-radius',
				} as const),
				link: Object.freeze({
					hover: Object.freeze({
						border: Object.freeze({
							color: '--bs-nav-tabs-link-hover-border-color',
						} as const),
					} as const),
					active: Object.freeze({
						color: '--bs-nav-tabs-link-active-color',
						bg: '--bs-nav-tabs-link-active-bg',
						border: Object.freeze({
							color: '--bs-nav-tabs-link-active-border-color',
						} as const),
					} as const),
				} as const),
			} as const),
			pills: Object.freeze({
				border: Object.freeze({
					radius: '--bs-nav-pills-border-radius',
				} as const),
				link: Object.freeze({
					active: Object.freeze({
						color: '--bs-nav-pills-link-active-color',
						bg: '--bs-nav-pills-link-active-bg',
					} as const),
				} as const),
			} as const),
			underline: Object.freeze({
				gap: '--bs-nav-underline-gap',
				border: Object.freeze({
					width: '--bs-nav-underline-border-width',
				} as const),
				link: Object.freeze({
					active: Object.freeze({
						color: '--bs-nav-underline-link-active-color',
					} as const),
				} as const),
			} as const),
		} as const),
		navbar: Object.freeze({
			padding: Object.freeze({
				x: '--bs-navbar-padding-x',
				y: '--bs-navbar-padding-y',
			} as const),
			color: '--bs-navbar-color',
			hover: Object.freeze({
				color: '--bs-navbar-hover-color',
			} as const),
			disabled: Object.freeze({
				color: '--bs-navbar-disabled-color',
			} as const),
			active: Object.freeze({
				color: '--bs-navbar-active-color',
			} as const),
			brand: Object.freeze({
				padding: Object.freeze({
					y: '--bs-navbar-brand-padding-y',
				} as const),
				margin: Object.freeze({
					end: '--bs-navbar-brand-margin-end',
				} as const),
				font: Object.freeze({
					size: '--bs-navbar-brand-font-size',
				} as const),
				color: '--bs-navbar-brand-color',
				hover: Object.freeze({
					color: '--bs-navbar-brand-hover-color',
				} as const),
			} as const),
			nav: Object.freeze({
				link: Object.freeze({
					padding: Object.freeze({
						x: '--bs-navbar-nav-link-padding-x',
					} as const),
				} as const),
			} as const),
			toggler: Object.freeze({
				padding: Object.freeze({
					y: '--bs-navbar-toggler-padding-y',
					x: '--bs-navbar-toggler-padding-x',
				} as const),
				font: Object.freeze({
					size: '--bs-navbar-toggler-font-size',
				} as const),
				icon: Object.freeze({
					bg: '--bs-navbar-toggler-icon-bg',
				} as const),
				border: Object.freeze({
					color: '--bs-navbar-toggler-border-color',
					radius: '--bs-navbar-toggler-border-radius',
				} as const),
				focus: Object.freeze({
					width: '--bs-navbar-toggler-focus-width',
				} as const),
				transition: '--bs-navbar-toggler-transition',
			} as const),
		} as const),
		card: Object.freeze({
			spacer: Object.freeze({
				y: '--bs-card-spacer-y',
				x: '--bs-card-spacer-x',
			} as const),
			title: Object.freeze({
				spacer: Object.freeze({
					y: '--bs-card-title-spacer-y',
				} as const),
				color: '--bs-card-title-color',
			} as const),
			subtitle: Object.freeze({
				color: '--bs-card-subtitle-color',
			} as const),
			border: Object.freeze({
				width: '--bs-card-border-width',
				color: '--bs-card-border-color',
				radius: '--bs-card-border-radius',
			} as const),
			box: Object.freeze({
				shadow: '--bs-card-box-shadow',
			} as const),
			inner: Object.freeze({
				border: Object.freeze({
					radius: '--bs-card-inner-border-radius',
				} as const),
			} as const),
			cap: Object.freeze({
				padding: Object.freeze({
					y: '--bs-card-cap-padding-y',
					x: '--bs-card-cap-padding-x',
				} as const),
				bg: '--bs-card-cap-bg',
				color: '--bs-card-cap-color',
			} as const),
			height: '--bs-card-height',
			color: '--bs-card-color',
			bg: '--bs-card-bg',
			img: Object.freeze({
				overlay: Object.freeze({
					padding: '--bs-card-img-overlay-padding',
				} as const),
			} as const),
			group: Object.freeze({
				margin: '--bs-card-group-margin',
			} as const),
		} as const),
		accordion: Object.freeze({
			color: '--bs-accordion-color',
			bg: '--bs-accordion-bg',
			transition: '--bs-accordion-transition',
			border: Object.freeze({
				color: '--bs-accordion-border-color',
				width: '--bs-accordion-border-width',
				radius: '--bs-accordion-border-radius',
			} as const),
			inner: Object.freeze({
				border: Object.freeze({
					radius: '--bs-accordion-inner-border-radius',
				} as const),
			} as const),
			btn: Object.freeze({
				padding: Object.freeze({
					x: '--bs-accordion-btn-padding-x',
					y: '--bs-accordion-btn-padding-y',
				} as const),
				color: '--bs-accordion-btn-color',
				bg: '--bs-accordion-btn-bg',
				icon: Object.freeze({
					base: '--bs-accordion-btn-icon',
					width: '--bs-accordion-btn-icon-width',
					transform: '--bs-accordion-btn-icon-transform',
					transition: '--bs-accordion-btn-icon-transition',
				} as const),
				active: Object.freeze({
					icon: '--bs-accordion-btn-active-icon',
				} as const),
				focus: Object.freeze({
					box: Object.freeze({
						shadow: '--bs-accordion-btn-focus-box-shadow',
					} as const),
				} as const),
			} as const),
			body: Object.freeze({
				padding: Object.freeze({
					x: '--bs-accordion-body-padding-x',
					y: '--bs-accordion-body-padding-y',
				} as const),
			} as const),
			active: Object.freeze({
				color: '--bs-accordion-active-color',
				bg: '--bs-accordion-active-bg',
			} as const),
		} as const),
		breadcrumb: Object.freeze({
			padding: Object.freeze({
				x: '--bs-breadcrumb-padding-x',
				y: '--bs-breadcrumb-padding-y',
			} as const),
			margin: Object.freeze({
				bottom: '--bs-breadcrumb-margin-bottom',
			} as const),
			bg: '--bs-breadcrumb-bg',
			border: Object.freeze({
				radius: '--bs-breadcrumb-border-radius',
			} as const),
			divider: Object.freeze({
				color: '--bs-breadcrumb-divider-color',
			} as const),
			item: Object.freeze({
				padding: Object.freeze({
					x: '--bs-breadcrumb-item-padding-x',
				} as const),
				active: Object.freeze({
					color: '--bs-breadcrumb-item-active-color',
				} as const),
			} as const),
		} as const),
		pagination: Object.freeze({
			padding: Object.freeze({
				x: '--bs-pagination-padding-x',
				y: '--bs-pagination-padding-y',
			} as const),
			font: Object.freeze({
				size: '--bs-pagination-font-size',
			} as const),
			color: '--bs-pagination-color',
			bg: '--bs-pagination-bg',
			border: Object.freeze({
				width: '--bs-pagination-border-width',
				color: '--bs-pagination-border-color',
				radius: '--bs-pagination-border-radius',
			} as const),
			hover: Object.freeze({
				color: '--bs-pagination-hover-color',
				bg: '--bs-pagination-hover-bg',
				border: Object.freeze({
					color: '--bs-pagination-hover-border-color',
				} as const),
			} as const),
			focus: Object.freeze({
				color: '--bs-pagination-focus-color',
				bg: '--bs-pagination-focus-bg',
				box: Object.freeze({
					shadow: '--bs-pagination-focus-box-shadow',
				} as const),
			} as const),
			active: Object.freeze({
				color: '--bs-pagination-active-color',
				bg: '--bs-pagination-active-bg',
				border: Object.freeze({
					color: '--bs-pagination-active-border-color',
				} as const),
			} as const),
			disabled: Object.freeze({
				color: '--bs-pagination-disabled-color',
				bg: '--bs-pagination-disabled-bg',
				border: Object.freeze({
					color: '--bs-pagination-disabled-border-color',
				} as const),
			} as const),
		} as const),
		badge: Object.freeze({
			padding: Object.freeze({
				x: '--bs-badge-padding-x',
				y: '--bs-badge-padding-y',
			} as const),
			font: Object.freeze({
				size: '--bs-badge-font-size',
				weight: '--bs-badge-font-weight',
			} as const),
			color: '--bs-badge-color',
			border: Object.freeze({
				radius: '--bs-badge-border-radius',
			} as const),
		} as const),
		alert: Object.freeze({
			bg: '--bs-alert-bg',
			padding: Object.freeze({
				x: '--bs-alert-padding-x',
				y: '--bs-alert-padding-y',
			} as const),
			margin: Object.freeze({
				bottom: '--bs-alert-margin-bottom',
			} as const),
			color: '--bs-alert-color',
			border: Object.freeze({
				color: '--bs-alert-border-color',
				base: '--bs-alert-border',
				radius: '--bs-alert-border-radius',
			} as const),
			link: Object.freeze({
				color: '--bs-alert-link-color',
			} as const),
		} as const),
		progress: Object.freeze({
			height: '--bs-progress-height',
			font: Object.freeze({
				size: '--bs-progress-font-size',
			} as const),
			bg: '--bs-progress-bg',
			border: Object.freeze({
				radius: '--bs-progress-border-radius',
			} as const),
			box: Object.freeze({
				shadow: '--bs-progress-box-shadow',
			} as const),
			bar: Object.freeze({
				color: '--bs-progress-bar-color',
				bg: '--bs-progress-bar-bg',
				transition: '--bs-progress-bar-transition',
			} as const),
		} as const),
		list: Object.freeze({
			group: Object.freeze({
				color: '--bs-list-group-color',
				bg: '--bs-list-group-bg',
				border: Object.freeze({
					color: '--bs-list-group-border-color',
					width: '--bs-list-group-border-width',
					radius: '--bs-list-group-border-radius',
				} as const),
				item: Object.freeze({
					padding: Object.freeze({
						x: '--bs-list-group-item-padding-x',
						y: '--bs-list-group-item-padding-y',
					} as const),
				} as const),
				action: Object.freeze({
					color: '--bs-list-group-action-color',
					hover: Object.freeze({
						color: '--bs-list-group-action-hover-color',
						bg: '--bs-list-group-action-hover-bg',
					} as const),
					active: Object.freeze({
						color: '--bs-list-group-action-active-color',
						bg: '--bs-list-group-action-active-bg',
					} as const),
				} as const),
				disabled: Object.freeze({
					color: '--bs-list-group-disabled-color',
					bg: '--bs-list-group-disabled-bg',
				} as const),
				active: Object.freeze({
					color: '--bs-list-group-active-color',
					bg: '--bs-list-group-active-bg',
					border: Object.freeze({
						color: '--bs-list-group-active-border-color',
					} as const),
				} as const),
			} as const),
		} as const),
		toast: Object.freeze({
			zindex: '--bs-toast-zindex',
			padding: Object.freeze({
				x: '--bs-toast-padding-x',
				y: '--bs-toast-padding-y',
			} as const),
			spacing: '--bs-toast-spacing',
			max: Object.freeze({
				width: '--bs-toast-max-width',
			} as const),
			font: Object.freeze({
				size: '--bs-toast-font-size',
			} as const),
			color: '--bs-toast-color',
			bg: '--bs-toast-bg',
			border: Object.freeze({
				width: '--bs-toast-border-width',
				color: '--bs-toast-border-color',
				radius: '--bs-toast-border-radius',
			} as const),
			box: Object.freeze({
				shadow: '--bs-toast-box-shadow',
			} as const),
			header: Object.freeze({
				color: '--bs-toast-header-color',
				bg: '--bs-toast-header-bg',
				border: Object.freeze({
					color: '--bs-toast-header-border-color',
				} as const),
			} as const),
		} as const),
		modal: Object.freeze({
			zindex: '--bs-modal-zindex',
			width: '--bs-modal-width',
			padding: '--bs-modal-padding',
			margin: '--bs-modal-margin',
			color: '--bs-modal-color',
			bg: '--bs-modal-bg',
			border: Object.freeze({
				color: '--bs-modal-border-color',
				width: '--bs-modal-border-width',
				radius: '--bs-modal-border-radius',
			} as const),
			box: Object.freeze({
				shadow: '--bs-modal-box-shadow',
			} as const),
			inner: Object.freeze({
				border: Object.freeze({
					radius: '--bs-modal-inner-border-radius',
				} as const),
			} as const),
			header: Object.freeze({
				padding: Object.freeze({
					x: '--bs-modal-header-padding-x',
					y: '--bs-modal-header-padding-y',
					base: '--bs-modal-header-padding',
				} as const),
				border: Object.freeze({
					color: '--bs-modal-header-border-color',
					width: '--bs-modal-header-border-width',
				} as const),
			} as const),
			title: Object.freeze({
				line: Object.freeze({
					height: '--bs-modal-title-line-height',
				} as const),
			} as const),
			footer: Object.freeze({
				gap: '--bs-modal-footer-gap',
				bg: '--bs-modal-footer-bg',
				border: Object.freeze({
					color: '--bs-modal-footer-border-color',
					width: '--bs-modal-footer-border-width',
				} as const),
			} as const),
		} as const),
		backdrop: Object.freeze({
			zindex: '--bs-backdrop-zindex',
			bg: '--bs-backdrop-bg',
			opacity: '--bs-backdrop-opacity',
		} as const),
		tooltip: Object.freeze({
			zindex: '--bs-tooltip-zindex',
			max: Object.freeze({
				width: '--bs-tooltip-max-width',
			} as const),
			padding: Object.freeze({
				x: '--bs-tooltip-padding-x',
				y: '--bs-tooltip-padding-y',
			} as const),
			margin: '--bs-tooltip-margin',
			font: Object.freeze({
				size: '--bs-tooltip-font-size',
			} as const),
			color: '--bs-tooltip-color',
			bg: '--bs-tooltip-bg',
			border: Object.freeze({
				radius: '--bs-tooltip-border-radius',
			} as const),
			opacity: '--bs-tooltip-opacity',
			arrow: Object.freeze({
				width: '--bs-tooltip-arrow-width',
				height: '--bs-tooltip-arrow-height',
			} as const),
		} as const),
		popover: Object.freeze({
			zindex: '--bs-popover-zindex',
			max: Object.freeze({
				width: '--bs-popover-max-width',
			} as const),
			font: Object.freeze({
				size: '--bs-popover-font-size',
			} as const),
			bg: '--bs-popover-bg',
			border: Object.freeze({
				width: '--bs-popover-border-width',
				color: '--bs-popover-border-color',
				radius: '--bs-popover-border-radius',
			} as const),
			inner: Object.freeze({
				border: Object.freeze({
					radius: '--bs-popover-inner-border-radius',
				} as const),
			} as const),
			box: Object.freeze({
				shadow: '--bs-popover-box-shadow',
			} as const),
			header: Object.freeze({
				padding: Object.freeze({
					x: '--bs-popover-header-padding-x',
					y: '--bs-popover-header-padding-y',
				} as const),
				font: Object.freeze({
					size: '--bs-popover-header-font-size',
				} as const),
				color: '--bs-popover-header-color',
				bg: '--bs-popover-header-bg',
			} as const),
			body: Object.freeze({
				padding: Object.freeze({
					x: '--bs-popover-body-padding-x',
					y: '--bs-popover-body-padding-y',
				} as const),
				color: '--bs-popover-body-color',
			} as const),
			arrow: Object.freeze({
				width: '--bs-popover-arrow-width',
				height: '--bs-popover-arrow-height',
				border: '--bs-popover-arrow-border',
			} as const),
		} as const),
		carousel: Object.freeze({
			indicator: Object.freeze({
				active: Object.freeze({
					bg: '--bs-carousel-indicator-active-bg',
				} as const),
			} as const),
			caption: Object.freeze({
				color: '--bs-carousel-caption-color',
			} as const),
			control: Object.freeze({
				icon: Object.freeze({
					filter: '--bs-carousel-control-icon-filter',
				} as const),
			} as const),
		} as const),
		spinner: Object.freeze({
			width: '--bs-spinner-width',
			height: '--bs-spinner-height',
			vertical: Object.freeze({
				align: '--bs-spinner-vertical-align',
			} as const),
			border: Object.freeze({
				width: '--bs-spinner-border-width',
			} as const),
			animation: Object.freeze({
				speed: '--bs-spinner-animation-speed',
				name: '--bs-spinner-animation-name',
			} as const),
		} as const),
		offcanvas: Object.freeze({
			zindex: '--bs-offcanvas-zindex',
			width: '--bs-offcanvas-width',
			height: '--bs-offcanvas-height',
			padding: Object.freeze({
				x: '--bs-offcanvas-padding-x',
				y: '--bs-offcanvas-padding-y',
			} as const),
			color: '--bs-offcanvas-color',
			bg: '--bs-offcanvas-bg',
			border: Object.freeze({
				width: '--bs-offcanvas-border-width',
				color: '--bs-offcanvas-border-color',
			} as const),
			box: Object.freeze({
				shadow: '--bs-offcanvas-box-shadow',
			} as const),
			transition: '--bs-offcanvas-transition',
			title: Object.freeze({
				line: Object.freeze({
					height: '--bs-offcanvas-title-line-height',
				} as const),
			} as const),
		} as const),
		aspect: Object.freeze({
			ratio: '--bs-aspect-ratio',
		} as const),
		text: Object.freeze({
			opacity: '--bs-text-opacity',
		} as const),
		bg: Object.freeze({
			opacity: '--bs-bg-opacity',
		} as const),
	} as const),
} as const)
