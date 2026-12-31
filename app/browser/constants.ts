import * as contract from '@orkestrel/contract'
import * as form from '@orkestrel/form'
import * as formBrowser from '@orkestrel/form/browser'
import * as html from '@orkestrel/html'
import * as markdown from '@orkestrel/markdown'
import * as table from '@orkestrel/table'
import * as tableBrowser from '@orkestrel/table/browser'
import * as browser from '@src/browser'
import * as core from '@src/core'
import { cloneFormSchema } from '@orkestrel/form'
import type { GridRow, GridSchema } from '@orkestrel/table'
import type { FieldRuleName, FormSchema } from '@orkestrel/form'
import type {
	PageSection,
	DispatchShipment,
	DispatchPeriod,
	DispatchMetrics,
	DispatchRoute,
	PageActivity,
	DispatchException,
	YardDock,
	YardTruck,
	ShipmentAccount,
	ShipmentWindow,
	MailFolderEntry,
	MailMessage,
	AccountRow,
	LaunchPlan,
	AccessParameters,
	AccessAccount,
	AccessEntry,
	AccessForm,
	BoardColumn,
	BoardMovement,
	Breakpoint,
	Choice,
	EngineRow,
	EventRow,
	ExampleSection,
	FileKind,
	Group,
	Owner,
	Pack,
	PlaygroundGrammar,
	Section,
	SettingsPane,
	Template,
	SpecimenModule,
	WorkspaceKey,
} from './types.js'
import type { VeneerListboxOption, VeneerModeChoice } from '@src/browser'
import {
	BOOTSTRAP_ALERT_EVENTS,
	VENEER_ATTACH_EVENTS,
	VENEER_AUTOCOMPLETE_EVENTS,
	BOOTSTRAP_BUTTON_EVENTS,
	BOOTSTRAP_CAROUSEL_EVENTS,
	BOOTSTRAP_COLLAPSE_EVENTS,
	VENEER_COMBOBOX_EVENTS,
	VENEER_CONFIRM_EVENTS,
	VENEER_COPIER_EVENTS,
	VENEER_DRAG_EVENTS,
	VENEER_EDITOR_EVENTS,
	BOOTSTRAP_DROPDOWN_EVENTS,
	BOOTSTRAP_DROPDOWN_TOGGLE,
	VENEER_FLOATER_EVENTS,
	VENEER_FOLLOW_EVENTS,
	VENEER_FORM_EVENTS,
	VENEER_FULLSCREEN_EVENTS,
	VENEER_MODE_EVENTS,
	VENEER_INTAKE_EVENTS,
	BOOTSTRAP_MODAL_EVENTS,
	BOOTSTRAP_OFFCANVAS_EVENTS,
	VENEER_PALETTE_EVENTS,
	VENEER_RESIZER_EVENTS,
	BOOTSTRAP_SCROLLSPY_EVENTS,
	VENEER_SPLITTER_EVENTS,
	VENEER_TABLE_EVENTS,
	BOOTSTRAP_TAB_EVENTS,
	VENEER_TAGGER_EVENTS,
	VENEER_CLOCK_EVENTS,
	VENEER_TIME_EVENTS,
	VENEER_TIMER_EVENTS,
	VENEER_PASSWORD_EVENTS,
	VENEER_CALENDAR_EVENTS,
	VENEER_PLAYER_EVENTS,
	VENEER_POPOUT_EVENTS,
	VENEER_OVERFLOW_EVENTS,
	BOOTSTRAP_POPOVER_EVENTS,
	BOOTSTRAP_TOOLTIP_EVENTS,
	VENEER_TOASTER_EVENTS,
	BOOTSTRAP_TOAST_EVENTS,
	VENEER_TREE_EVENTS,
	VENEER_WIZARD_EVENTS,
	VENEER_WAKE_EVENTS,
	createBootstrapPlugins,
} from '@src/browser'
import { CLASS_NAMES } from '@src/core'

/** Declares the mounted page destinations and their engine disclosures. */
export const PAGE_SECTIONS: readonly PageSection[] = Object.freeze([
	Object.freeze({
		id: 'dispatch',
		title: 'Dispatch',
		heading: "Run today's dispatch",
		lead: 'A shipment dashboard with views, metric explanations, actions, and activity receipts.',
		icon: 'truck',
		note: 'Sample shipments for this page session. Nothing is sent.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createBootstrapOffcanvas',
				label: 'Offcanvas',
				source: 'veneer',
				role: 'The Views drawer.',
			}),
			Object.freeze({
				name: 'createBootstrapTab',
				label: 'Tab',
				source: 'veneer',
				role: 'The dispatch views.',
			}),
			Object.freeze({
				name: 'createBootstrapTooltipPlugin',
				label: 'Tooltip',
				source: 'veneer',
				role: 'The metric explanations.',
			}),
			Object.freeze({
				name: 'createBootstrapDropdownPlugin',
				label: 'Dropdown',
				source: 'veneer',
				role: 'Destinations.',
			}),
			Object.freeze({
				name: 'createVeneerToaster',
				label: 'Toaster',
				source: 'veneer',
				role: 'Delivery receipts and Undo.',
			}),
			Object.freeze({
				name: 'createVeneerTable',
				label: 'Table controls',
				source: 'veneer',
				role: 'The shipment table controls.',
			}),
			Object.freeze({
				name: 'createVeneerResizer',
				label: 'Column widths',
				source: 'veneer',
				role: 'The shipment columns you widen and narrow from their headers.',
			}),
			Object.freeze({
				name: 'createGrid',
				label: 'Table rows',
				source: 'table',
				role: 'Shipment filtering, selection, sorting, and paging.',
			}),
			Object.freeze({
				name: 'createVeneerTime',
				label: 'Relative time',
				source: 'veneer',
				role: 'The activity timestamps.',
			}),
			Object.freeze({
				name: 'createVeneerCopierPlugin',
				label: 'Copy',
				source: 'veneer',
				role: 'Tracking numbers on the clipboard.',
			}),
		]),
		links: Object.freeze([
			'offcanvas',
			'list-group',
			'tooltips',
			'data-tables',
			'relative-time',
			'clipboard-copy',
			'toast-queue',
		]),
		group: 'pages',
		scope: 'session',
	}),
	Object.freeze({
		id: 'yard',
		title: 'Yard',
		heading: 'Call trucks to their docks',
		lead: 'The gate board of the Helsinki depot: who waits, which dock is free, and how long each truck has.',
		icon: 'signpost-split',
		note: 'Sample data. Each slot is set from the minute you opened the page.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createVeneerClock',
				label: 'Clock',
				source: 'veneer',
				role: 'The Helsinki time and offset from your clock.',
			}),
			Object.freeze({
				name: 'createVeneerTimer',
				label: 'Countdown',
				source: 'veneer',
				role: 'Each dock countdown to the end of its slot.',
			}),
			Object.freeze({
				name: 'createVeneerWake',
				label: 'Screen wake',
				source: 'veneer',
				role: 'Keeps the screen on while the marshal reads the board.',
			}),
			Object.freeze({
				name: 'createVeneerToaster',
				label: 'Toaster',
				source: 'veneer',
				role: 'Departure receipts and Undo.',
			}),
		]),
		links: Object.freeze([
			'clock',
			'wake-lock',
			'toast-queue',
			'list-group',
			'status-dots',
			'badge',
		]),
		group: 'pages',
		scope: 'session',
	}),
	Object.freeze({
		id: 'shipment',
		title: 'Shipment',
		heading: 'Book a shipment',
		lead: 'Take an order from an account and leave with a tracking number.',
		icon: 'box-seam',
		note: 'Sample data. Nothing is sent, and Narvik answers on the second try.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createVeneerWizard',
				label: 'Form steps',
				source: 'veneer',
				role: 'The four booking steps and their checks.',
			}),
			Object.freeze({
				name: 'createVeneerForm',
				label: 'Form fields and feedback',
				source: 'veneer',
				role: 'Field values, feedback, and desk refusals.',
			}),
			Object.freeze({
				name: 'createVeneerCombobox',
				label: 'Combobox',
				source: 'veneer',
				role: 'The searchable account list.',
			}),
			Object.freeze({
				name: 'createVeneerAutocomplete',
				label: 'Autocomplete',
				source: 'veneer',
				role: 'The collection and delivery place suggestions.',
			}),
			Object.freeze({
				name: 'createVeneerAttach',
				label: 'File attachments',
				source: 'veneer',
				role: 'The retained shipping papers and limits.',
			}),
			Object.freeze({
				name: 'createVeneerCalendar',
				label: 'Calendar',
				source: 'veneer',
				role: 'The ranged collection window picker.',
			}),
			Object.freeze({
				name: 'createVeneerCopierPlugin',
				label: 'Copy',
				source: 'veneer',
				role: 'Tracking numbers on the clipboard.',
			}),
		]),
		links: Object.freeze([
			'form-wizard',
			'validation',
			'combobox',
			'autocomplete',
			'file-drop',
			'calendar',
			'clipboard-copy',
		]),
		group: 'pages',
		scope: 'session',
	}),
	Object.freeze({
		id: 'mail',
		title: 'Mail',
		heading: 'Work through the dispatch inbox',
		lead: 'A mailbox that reads, files, and answers messages about shipments.',
		icon: 'envelope-open',
		note: 'Sample messages for this page session. Nothing is sent or received.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createBootstrapOffcanvas',
				label: 'Offcanvas',
				source: 'veneer',
				role: 'Folders and the message reader.',
			}),
			Object.freeze({
				name: 'createBootstrapDropdownPlugin',
				label: 'Dropdown',
				source: 'veneer',
				role: 'Message actions.',
			}),
			Object.freeze({
				name: 'createBootstrapModal',
				label: 'Modal',
				source: 'veneer',
				role: 'The compose dialog.',
			}),
			Object.freeze({
				name: 'createVeneerTagger',
				label: 'Tags',
				source: 'veneer',
				role: 'The recipient chips and suggestions.',
			}),
			Object.freeze({
				name: 'createVeneerToaster',
				label: 'Toaster',
				source: 'veneer',
				role: 'Archive and Sent receipts.',
			}),
			Object.freeze({
				name: 'createVeneerForm',
				label: 'Form fields and feedback',
				source: 'veneer',
				role: 'The compose fields and feedback.',
			}),
			Object.freeze({
				name: 'Form',
				label: 'Form validation',
				source: 'form',
				role: 'Compose validation.',
			}),
			Object.freeze({
				name: 'createVeneerTime',
				label: 'Relative time',
				source: 'veneer',
				role: 'The message timestamps.',
			}),
			Object.freeze({
				name: 'createVeneerCopierPlugin',
				label: 'Copy',
				source: 'veneer',
				role: 'Tracking numbers on the clipboard.',
			}),
		]),
		links: Object.freeze([
			'offcanvas',
			'list-group',
			'dropdowns',
			'modal',
			'toast-queue',
			'validation',
			'tags-input',
			'relative-time',
			'clipboard-copy',
		]),
		group: 'pages',
		scope: 'session',
	}),
	Object.freeze({
		id: 'accounts',
		title: 'Accounts',
		heading: 'Keep customer accounts moving',
		lead: 'An account directory that filters, stages, and edits accounts and lists their contacts.',
		icon: 'people',
		note: 'Sample accounts for this page session.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createGrid',
				label: 'Table rows',
				source: 'table',
				role: 'Account filtering, sorting, selection, and paging.',
			}),
			Object.freeze({
				name: 'createVeneerTable',
				label: 'Table controls',
				source: 'veneer',
				role: 'The account table controls.',
			}),
			Object.freeze({
				name: 'createVeneerResizer',
				label: 'Column widths',
				source: 'veneer',
				role: 'The account columns you widen and narrow from their headers.',
			}),
			Object.freeze({
				name: 'createVeneerForm',
				label: 'Form fields and feedback',
				source: 'veneer',
				role: 'The editor fields and feedback.',
			}),
			Object.freeze({
				name: 'Form',
				label: 'Form validation',
				source: 'form',
				role: 'Account validation.',
			}),
			Object.freeze({
				name: 'createBootstrapOffcanvas',
				label: 'Offcanvas',
				source: 'veneer',
				role: 'Account details.',
			}),
			Object.freeze({
				name: 'createBootstrapTab',
				label: 'Tab',
				source: 'veneer',
				role: 'Overview, contacts, and activity.',
			}),
			Object.freeze({
				name: 'createBootstrapModal',
				label: 'Modal',
				source: 'veneer',
				role: 'The account editor.',
			}),
			Object.freeze({
				name: 'createVeneerToaster',
				label: 'Toaster',
				source: 'veneer',
				role: 'Saved account receipts.',
			}),
			Object.freeze({
				name: 'createVeneerTime',
				label: 'Relative time',
				source: 'veneer',
				role: 'The account activity timestamps.',
			}),
		]),
		links: Object.freeze([
			'data-tables',
			'tables',
			'navs-tabs',
			'offcanvas',
			'modal',
			'validation',
			'badge',
		]),
		group: 'pages',
		scope: 'session',
	}),
	Object.freeze({
		id: 'launch',
		title: 'Launch',
		heading: 'Launch Harborline Track',
		lead: 'A product page with plans, answers, and a way to reach sales.',
		icon: 'rocket-takeoff',
		note: 'Sample product copy. Contact requests stay on this page.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createBootstrapCollapsePlugin',
				label: 'Collapse',
				source: 'veneer',
				role: 'The menu and questions.',
			}),
			Object.freeze({
				name: 'createBootstrapCarouselPlugin',
				label: 'Carousel',
				source: 'veneer',
				role: 'The sample customer quotes.',
			}),
			Object.freeze({
				name: 'createBootstrapPopoverPlugin',
				label: 'Popover',
				source: 'veneer',
				role: 'Plan terms.',
			}),
			Object.freeze({
				name: 'createBootstrapModal',
				label: 'Modal',
				source: 'veneer',
				role: 'The contact dialog.',
			}),
			Object.freeze({
				name: 'createVeneerForm',
				label: 'Form fields and feedback',
				source: 'veneer',
				role: 'Contact fields and feedback.',
			}),
		]),
		links: Object.freeze([
			'navbar',
			'carousel',
			'popovers',
			'accordion',
			'checks-radios',
			'modal',
			'validation',
		]),
		group: 'pages',
		scope: 'session',
	}),
	Object.freeze({
		id: 'sign-in',
		title: 'Sign in',
		heading: 'Sign in to Harborline',
		lead: 'A sign-in and account form that checks a sample credential with real validation and a busy state.',
		icon: 'box-arrow-in-right',
		note: 'Use the sample account on this page. No password leaves this page.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createBootstrapTabPlugin',
				label: 'Tab',
				source: 'veneer',
				role: 'Sign in and Register.',
			}),
			Object.freeze({
				name: 'createVeneerPasswordPlugin',
				label: 'Password',
				source: 'veneer',
				role: 'Password visibility, Caps Lock hint, and live rules.',
			}),
			Object.freeze({
				name: 'createVeneerWizardPlugin',
				label: 'Form steps',
				source: 'veneer',
				role: 'Email and password steps.',
			}),
			Object.freeze({
				name: 'createBootstrapPlugins',
				label: 'Bootstrap components',
				source: 'veneer',
				role: 'The dialog after a session ends.',
			}),
			Object.freeze({
				name: 'createVeneerForm',
				label: 'Form fields and feedback',
				source: 'veneer',
				role: 'Account fields and feedback.',
			}),
			Object.freeze({
				name: 'Form',
				label: 'Form validation',
				source: 'form',
				role: 'Sign-in and account validation.',
			}),
		]),
		links: Object.freeze([
			'navs-tabs',
			'input-group',
			'password-fields',
			'form-wizard',
			'validation',
			'spinners',
			'modal',
		]),
		group: 'pages',
		scope: 'session',
	}),
	Object.freeze({
		id: 'article',
		title: 'Article',
		heading: 'Read the engineering journal',
		lead: 'A long article with a live table of contents, footnotes, and copyable samples.',
		icon: 'newspaper',
		note: 'Sample article. Copy buttons write to your clipboard only.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createBootstrapScrollspy',
				label: 'Scrollspy',
				source: 'veneer',
				role: 'The article contents.',
			}),
			Object.freeze({
				name: 'createBootstrapPopoverPlugin',
				label: 'Popover',
				source: 'veneer',
				role: 'The footnotes.',
			}),
			Object.freeze({
				name: 'createVeneerTimePlugin',
				label: 'Relative time',
				source: 'veneer',
				role: 'The publication timestamp.',
			}),
			Object.freeze({
				name: 'createVeneerCopierPlugin',
				label: 'Copy',
				source: 'veneer',
				role: 'The code snippet.',
			}),
			Object.freeze({
				name: 'createVeneerFullscreenPlugin',
				label: 'Fullscreen',
				source: 'veneer',
				role: 'The carrier event figure.',
			}),
		]),
		links: Object.freeze([
			'list-group',
			'popovers',
			'relative-time',
			'clipboard-copy',
			'fullscreen',
			'typography',
		]),
		group: 'pages',
		scope: 'session',
	}),
])

/** Supplies frozen shipper accounts for the Shipment page. */
export const SHIPMENT_ACCOUNTS: readonly ShipmentAccount[] = Object.freeze([
	Object.freeze({ code: 'alder-timber', name: 'Alder Timber' }),
	Object.freeze({ code: 'amber-optics', name: 'Amber Optics' }),
	Object.freeze({ code: 'baltic-saltworks', name: 'Baltic Saltworks' }),
	Object.freeze({ code: 'brightwater-foods', name: 'Brightwater Foods' }),
	Object.freeze({ code: 'cedar-packaging', name: 'Cedar Packaging' }),
	Object.freeze({ code: 'cobalt-paints', name: 'Cobalt Paints' }),
	Object.freeze({ code: 'dover-bearings', name: 'Dover Bearings' }),
	Object.freeze({ code: 'elm-instrumentation', name: 'Elm Instrumentation' }),
	Object.freeze({ code: 'fjord-textiles', name: 'Fjord Textiles' }),
	Object.freeze({ code: 'granite-valves', name: 'Granite Valves' }),
	Object.freeze({ code: 'harbor-paper', name: 'Harbor Paper' }),
	Object.freeze({ code: 'kestrel-alloys', name: 'Kestrel Alloys' }),
	Object.freeze({ code: 'lumen-glass', name: 'Lumen Glass' }),
	Object.freeze({ code: 'meridian-cables', name: 'Meridian Cables' }),
	Object.freeze({ code: 'northwind-ceramics', name: 'Northwind Ceramics' }),
	Object.freeze({ code: 'osprey-plastics', name: 'Osprey Plastics' }),
])

/** Supplies frozen collection and delivery places for the Shipment page. */
export const SHIPMENT_PLACES: readonly string[] = Object.freeze([
	'Bergen',
	'Gdańsk',
	'Gothenburg',
	'Hamburg',
	'Helsinki',
	'Malmö',
	'Narvik',
	'Oslo',
	'Rotterdam',
	'Stavanger',
	'Tallinn',
	'Trondheim',
])

/** Names the closed weekday depot date on the Shipment calendar. */
export const SHIPMENT_CLOSED_DAY = '2027-03-17'

/** Bounds the collection window that the sample Shipment desk refuses. */
export const SHIPMENT_REFUSED_WINDOW: ShipmentWindow = Object.freeze({
	start: '2027-03-24',
	end: '2027-03-25',
})

/** Sets the first numeric tracking suffix assigned by the Shipment page. */
export const SHIPMENT_FIRST_CODE = 24083

/** Supplies resettable Harborline shipments keyed by tracking number. */
export const DISPATCH_SHIPMENTS: readonly DispatchShipment[] = Object.freeze([
	Object.freeze({
		id: 'HL-24071',
		destination: 'Gdańsk',
		carrier: 'Baltic Cargo',
		status: 'In transit',
		ship: '2026-10-10',
		eta: '2026-10-12T10:00:00Z',
		parcels: 24,
	}),
	Object.freeze({
		id: 'HL-24072',
		destination: 'Rotterdam',
		carrier: 'North Sea Lines',
		status: 'Delayed',
		ship: '2026-10-11',
		eta: '2026-10-13T11:00:00Z',
		parcels: 31,
	}),
	Object.freeze({
		id: 'HL-24073',
		destination: 'Hamburg',
		carrier: 'Harbor Express',
		status: 'At customs',
		ship: '2026-10-12',
		eta: '2026-10-14T12:00:00Z',
		parcels: 38,
	}),
	Object.freeze({
		id: 'HL-24074',
		destination: 'Antwerp',
		carrier: 'Baltic Cargo',
		status: 'Delivered',
		ship: '2026-10-10',
		eta: '2026-10-15T13:00:00Z',
		parcels: 45,
	}),
	Object.freeze({
		id: 'HL-24075',
		destination: 'Gothenburg',
		carrier: 'North Sea Lines',
		status: 'In transit',
		ship: '2026-10-11',
		eta: '2026-10-16T14:00:00Z',
		parcels: 52,
	}),
	Object.freeze({
		id: 'HL-24076',
		destination: 'Helsinki',
		carrier: 'Harbor Express',
		status: 'Delayed',
		ship: '2026-10-12',
		eta: '2026-10-12T15:00:00Z',
		parcels: 59,
	}),
	Object.freeze({
		id: 'HL-24077',
		destination: 'Tallinn',
		carrier: 'Baltic Cargo',
		status: 'At customs',
		ship: '2026-10-10',
		eta: '2026-10-13T16:00:00Z',
		parcels: 66,
	}),
	Object.freeze({
		id: 'HL-24078',
		destination: 'Riga',
		carrier: 'North Sea Lines',
		status: 'Delivered',
		ship: '2026-10-11',
		eta: '2026-10-14T17:00:00Z',
		parcels: 73,
	}),
	Object.freeze({
		id: 'HL-24079',
		destination: 'Klaipėda',
		carrier: 'Harbor Express',
		status: 'In transit',
		ship: '2026-10-12',
		eta: '2026-10-15T10:00:00Z',
		parcels: 80,
	}),
	Object.freeze({
		id: 'HL-24080',
		destination: 'Aarhus',
		carrier: 'Baltic Cargo',
		status: 'Delayed',
		ship: '2026-10-10',
		eta: '2026-10-16T11:00:00Z',
		parcels: 87,
	}),
	Object.freeze({
		id: 'HL-24081',
		destination: 'Oslo',
		carrier: 'North Sea Lines',
		status: 'At customs',
		ship: '2026-10-11',
		eta: '2026-10-12T12:00:00Z',
		parcels: 94,
	}),
	Object.freeze({
		id: 'HL-24082',
		destination: 'Bremen',
		carrier: 'Harbor Express',
		status: 'Delivered',
		ship: '2026-10-12',
		eta: '2026-10-13T13:00:00Z',
		parcels: 101,
	}),
])

/** Pins sample reporting totals and signed changes for each period. */
export const DISPATCH_METRICS: Readonly<Record<DispatchPeriod, DispatchMetrics>> = Object.freeze({
	today: Object.freeze({
		shipments: 128,
		punctuality: 96,
		exceptions: 3,
		parcels: 1840,
		changes: Object.freeze({
			shipments: 12,
			punctuality: 2,
			exceptions: -2,
			parcels: 8,
		}),
	}),
	week: Object.freeze({
		shipments: 842,
		punctuality: 94,
		exceptions: 11,
		parcels: 12340,
		changes: Object.freeze({
			shipments: 8,
			punctuality: -1,
			exceptions: 3,
			parcels: 11,
		}),
	}),
	month: Object.freeze({
		shipments: 3480,
		punctuality: 95,
		exceptions: 28,
		parcels: 50960,
		changes: Object.freeze({
			shipments: 14,
			punctuality: 0,
			exceptions: -6,
			parcels: 16,
		}),
	}),
})

/** Supplies on-time route percentages for the text table. */
export const DISPATCH_ROUTES: readonly DispatchRoute[] = Object.freeze([
	Object.freeze({
		id: 'baltic',
		title: 'Baltic ports',
		punctuality: 98,
	}),
	Object.freeze({
		id: 'north-sea',
		title: 'North Sea ports',
		punctuality: 94,
	}),
	Object.freeze({
		id: 'nordic',
		title: 'Nordic ports',
		punctuality: 89,
	}),
])

/** Supplies activity offsets relative to the mount time. */
export const DISPATCH_ACTIVITY: readonly PageActivity[] = Object.freeze([
	Object.freeze({
		id: 'arrival',
		minutes: 4,
		text: 'HL-24074 arrived in Antwerp.',
		event: 'arrived',
	}),
	Object.freeze({
		id: 'customs',
		minutes: 18,
		text: 'Customs documents received for HL-24073.',
		event: 'received',
	}),
	Object.freeze({
		id: 'loading',
		minutes: 37,
		text: 'The Gdańsk morning load left the warehouse.',
		event: 'departed',
	}),
	Object.freeze({
		id: 'delay',
		minutes: 62,
		text: 'Carrier reported a delay for HL-24072.',
		event: 'delayed',
	}),
])

/** Supplies exceptions that Dispatch can resolve during the session. */
export const DISPATCH_EXCEPTIONS: readonly DispatchException[] = Object.freeze([
	Object.freeze({
		id: 'customs',
		shipment: 'HL-24073',
		title: 'Customs document check',
		description: 'Confirm the signed packing list with the Hamburg broker.',
	}),
	Object.freeze({
		id: 'delay',
		shipment: 'HL-24072',
		title: 'Carrier delay',
		description: 'Rotterdam arrival needs a revised unloading slot.',
	}),
	Object.freeze({
		id: 'address',
		shipment: 'HL-24079',
		title: 'Delivery contact missing',
		description: 'Confirm the Klaipėda receiving desk contact before departure.',
	}),
])

/** Pins the IANA time zone of the Helsinki depot gate board. */
export const YARD_ZONE = 'Europe/Helsinki'

/** Lists the carriers that serve the Helsinki depot. */
export const YARD_CARRIERS: readonly string[] = Object.freeze([
	'Baltic Cargo',
	'North Sea Lines',
	'Harbor Express',
])

/** Supplies the four Helsinki depot docks with initial slots as minutes from the visit. */
export const YARD_DOCKS: readonly YardDock[] = Object.freeze([
	Object.freeze({
		number: 1,
		truck: Object.freeze({
			plate: 'TRK-104',
			carrier: 'North Sea Lines',
			minutes: 10,
		}),
	}),
	Object.freeze({
		number: 2,
		truck: Object.freeze({
			plate: 'FIN-209',
			carrier: 'Harbor Express',
			minutes: 10,
		}),
	}),
	Object.freeze({
		number: 3,
		truck: Object.freeze({
			plate: 'KLM-418',
			carrier: 'Baltic Cargo',
			minutes: 25,
		}),
	}),
	Object.freeze({
		number: 4,
	}),
])

/** Supplies the queued trucks waiting for a dock, with each slot as minutes from the visit. */
export const YARD_TRUCKS: readonly YardTruck[] = Object.freeze([
	Object.freeze({
		plate: 'KLM-502',
		carrier: 'Baltic Cargo',
		minutes: 35,
	}),
	Object.freeze({
		plate: 'HKA-219',
		carrier: 'North Sea Lines',
		minutes: 45,
	}),
	Object.freeze({
		plate: 'NRT-307',
		carrier: 'Harbor Express',
		minutes: 55,
	}),
])

/** Declares stored folders and the derived flagged view. */
export const MAIL_FOLDERS: readonly MailFolderEntry[] = Object.freeze([
	Object.freeze({
		id: 'inbox',
		title: 'Inbox',
		icon: 'inbox',
	}),
	Object.freeze({
		id: 'flagged',
		title: 'Flagged',
		icon: 'flag',
	}),
	Object.freeze({
		id: 'sent',
		title: 'Sent',
		icon: 'send',
	}),
	Object.freeze({
		id: 'archive',
		title: 'Archive',
		icon: 'archive',
	}),
])

/** Supplies sample messages with stable identities and session filing state. */
export const MAIL_MESSAGES: readonly MailMessage[] = Object.freeze([
	Object.freeze({
		id: 'mail-message-1',
		sender: 'Marta Nowak',
		email: 'marta@balticbroker.test',
		recipient: ['dana@harborline.test'],
		folder: 'inbox',
		unread: true,
		flagged: false,
		minutes: 8,
		subject: 'Customs documents for Hamburg',
		body: Object.freeze([
			'The signed packing list is ready.',
			'Confirm the customs reference before the afternoon handover.',
		]),
		label: 'customs',
		shipment: 'HL-24071',
	}),
	Object.freeze({
		id: 'mail-message-2',
		sender: 'Elias Berg',
		email: 'desk@northsea.test',
		recipient: ['dana@harborline.test'],
		folder: 'inbox',
		unread: true,
		flagged: true,
		minutes: 51,
		subject: 'Revised Rotterdam arrival',
		body: Object.freeze([
			'The carrier expects a later berth this afternoon.',
			'Reserve the next available unloading slot.',
		]),
		label: 'carrier',
		shipment: 'HL-24072',
	}),
	Object.freeze({
		id: 'mail-message-3',
		sender: 'Gdańsk terminal',
		email: 'terminal@gdansk.test',
		recipient: ['dana@harborline.test'],
		folder: 'inbox',
		unread: true,
		flagged: false,
		minutes: 94,
		subject: 'Morning load received',
		body: Object.freeze([
			'The morning load reached the terminal.',
			'The receiving team counted every parcel against the manifest.',
		]),
		shipment: 'HL-24073',
	}),
	Object.freeze({
		id: 'mail-message-4',
		sender: 'Leah Chen',
		email: 'leah@northwind.test',
		recipient: ['dana@harborline.test'],
		folder: 'inbox',
		unread: true,
		flagged: false,
		minutes: 137,
		subject: 'Tracking for our delivery',
		body: Object.freeze([
			'Could you share the tracking number for our shipment?',
			'Our receiving desk is available until 18:00.',
		]),
		shipment: 'HL-24074',
	}),
	Object.freeze({
		id: 'mail-message-5',
		sender: 'Ravi Patel',
		email: 'ravi@harborline.test',
		recipient: ['dana@harborline.test'],
		folder: 'inbox',
		unread: false,
		flagged: false,
		minutes: 180,
		subject: 'Warehouse handover',
		body: Object.freeze([
			'The warehouse has prepared the Nordic route pallets.',
			'The handover notes include the temperature checks.',
		]),
	}),
	Object.freeze({
		id: 'mail-message-6',
		sender: 'Dana Ortiz',
		email: 'dana@harborline.test',
		recipient: ['dana@harborline.test'],
		folder: 'sent',
		unread: false,
		flagged: false,
		minutes: 223,
		subject: 'Antwerp delivery confirmed',
		body: Object.freeze([
			'The delivery receipt is attached to this sample message.',
			'Thank you for confirming the receiving contact.',
		]),
		attachment: 'delivery-receipt.pdf',
	}),
	Object.freeze({
		id: 'mail-message-7',
		sender: 'Sofia Lind',
		email: 'sofia@balticreefer.test',
		recipient: ['dana@harborline.test'],
		folder: 'inbox',
		unread: false,
		flagged: true,
		minutes: 266,
		subject: 'Cold-chain instructions',
		body: Object.freeze([
			'Keep the reefer load within its agreed temperature range.',
			'The customer contact will meet the driver at the gate.',
		]),
	}),
	Object.freeze({
		id: 'mail-message-8',
		sender: 'Harbor Express desk',
		email: 'desk@harborexpress.test',
		recipient: ['dana@harborline.test'],
		folder: 'archive',
		unread: false,
		flagged: false,
		minutes: 309,
		subject: 'Last week’s route review',
		body: Object.freeze([
			'The route review is complete.',
			'The dispatch team can use the notes for the next planning session.',
		]),
		label: 'carrier',
	}),
])

/** Names the sample account owners; Claim selects Dana Ortiz. */
export const ACCOUNT_OWNERS: readonly string[] = Object.freeze([
	'Dana Ortiz',
	'Alex Morgan',
	'Samira Khan',
])

/** Supplies customer records, contacts, and relative activity for the session. */
export const ACCOUNT_ROWS: readonly AccountRow[] = Object.freeze([
	Object.freeze({
		id: 'AC-1001',
		name: 'Northline Freight',
		region: 'Baltic',
		stage: 'Lead',
		owner: 'Dana Ortiz',
		value: 24000,
		contacted: '2026-10-12',
		notes:
			'Sample account for Northline Freight. Coordinate receiving slots with its logistics team.',
		contacts: Object.freeze([
			Object.freeze({
				name: 'Leah Chen',
				role: 'Logistics lead',
				email: 'contact1@account1001.test',
				phone: '+1 202 555 0100',
			}),
			Object.freeze({
				name: 'Tomas Weber',
				role: 'Receiving coordinator',
				email: 'contact2@account1001.test',
				phone: '+1 202 555 0101',
			}),
		]),
		activity: Object.freeze([
			Object.freeze({
				id: 'account-1-contact',
				minutes: 60,
				text: 'Confirmed the next receiving window.',
			}),
			Object.freeze({
				id: 'account-1-review',
				minutes: 1440,
				text: 'Reviewed the sample service proposal.',
			}),
		]),
	}),
	Object.freeze({
		id: 'AC-1002',
		name: 'Baltic Reefer Lines',
		region: 'Central Europe',
		stage: 'Proposal',
		owner: 'Alex Morgan',
		value: 31500,
		contacted: '2026-10-11',
		notes:
			'Sample account for Baltic Reefer Lines. Coordinate receiving slots with its logistics team.',
		contacts: Object.freeze([
			Object.freeze({
				name: 'Tomas Weber',
				role: 'Logistics lead',
				email: 'contact1@account1002.test',
				phone: '+1 202 555 0103',
			}),
			Object.freeze({
				name: 'Anika Sørensen',
				role: 'Receiving coordinator',
				email: 'contact2@account1002.test',
				phone: '+1 202 555 0104',
			}),
			Object.freeze({
				name: 'Leah Chen',
				role: 'Finance contact',
				email: 'contact3@account1002.test',
				phone: '+1 202 555 0105',
			}),
		]),
		activity: Object.freeze([
			Object.freeze({
				id: 'account-2-contact',
				minutes: 180,
				text: 'Confirmed the next receiving window.',
			}),
			Object.freeze({
				id: 'account-2-review',
				minutes: 1500,
				text: 'Reviewed the sample service proposal.',
			}),
		]),
	}),
	Object.freeze({
		id: 'AC-1003',
		name: 'Kestrel Produce',
		region: 'Nordic',
		stage: 'Contract',
		owner: 'Samira Khan',
		value: 39000,
		contacted: '2026-08-25',
		notes:
			'Sample account for Kestrel Produce. Coordinate receiving slots with its logistics team.',
		contacts: Object.freeze([
			Object.freeze({
				name: 'Anika Sørensen',
				role: 'Logistics lead',
				email: 'contact1@account1003.test',
				phone: '+1 202 555 0106',
			}),
			Object.freeze({
				name: 'Leah Chen',
				role: 'Receiving coordinator',
				email: 'contact2@account1003.test',
				phone: '+1 202 555 0107',
			}),
		]),
		activity: Object.freeze([
			Object.freeze({
				id: 'account-3-contact',
				minutes: 300,
				text: 'Confirmed the next receiving window.',
			}),
			Object.freeze({
				id: 'account-3-review',
				minutes: 1560,
				text: 'Reviewed the sample service proposal.',
			}),
		]),
	}),
	Object.freeze({
		id: 'AC-1004',
		name: 'Ostrava Steelworks',
		region: 'Western Europe',
		stage: 'Customer',
		owner: 'Dana Ortiz',
		value: 46500,
		contacted: '2026-10-09',
		notes:
			'Sample account for Ostrava Steelworks. Coordinate receiving slots with its logistics team.',
		contacts: Object.freeze([
			Object.freeze({
				name: 'Leah Chen',
				role: 'Logistics lead',
				email: 'contact1@account1004.test',
				phone: '+1 202 555 0109',
			}),
			Object.freeze({
				name: 'Tomas Weber',
				role: 'Receiving coordinator',
				email: 'contact2@account1004.test',
				phone: '+1 202 555 0110',
			}),
			Object.freeze({
				name: 'Anika Sørensen',
				role: 'Finance contact',
				email: 'contact3@account1004.test',
				phone: '+1 202 555 0111',
			}),
		]),
		activity: Object.freeze([
			Object.freeze({
				id: 'account-4-contact',
				minutes: 420,
				text: 'Confirmed the next receiving window.',
			}),
			Object.freeze({
				id: 'account-4-review',
				minutes: 1620,
				text: 'Reviewed the sample service proposal.',
			}),
		]),
	}),
	Object.freeze({
		id: 'AC-1005',
		name: 'Nordic Paper',
		region: 'Baltic',
		stage: 'Lead',
		owner: 'Alex Morgan',
		value: 54000,
		contacted: '2026-08-19',
		notes: 'Sample account for Nordic Paper. Coordinate receiving slots with its logistics team.',
		contacts: Object.freeze([
			Object.freeze({
				name: 'Tomas Weber',
				role: 'Logistics lead',
				email: 'contact1@account1005.test',
				phone: '+1 202 555 0112',
			}),
			Object.freeze({
				name: 'Anika Sørensen',
				role: 'Receiving coordinator',
				email: 'contact2@account1005.test',
				phone: '+1 202 555 0113',
			}),
		]),
		activity: Object.freeze([
			Object.freeze({
				id: 'account-5-contact',
				minutes: 540,
				text: 'Confirmed the next receiving window.',
			}),
			Object.freeze({
				id: 'account-5-review',
				minutes: 1680,
				text: 'Reviewed the sample service proposal.',
			}),
		]),
	}),
	Object.freeze({
		id: 'AC-1006',
		name: 'Vistula Foods',
		region: 'Central Europe',
		stage: 'Proposal',
		owner: 'Samira Khan',
		value: 61500,
		contacted: '2026-10-07',
		notes: 'Sample account for Vistula Foods. Coordinate receiving slots with its logistics team.',
		contacts: Object.freeze([
			Object.freeze({
				name: 'Anika Sørensen',
				role: 'Logistics lead',
				email: 'contact1@account1006.test',
				phone: '+1 202 555 0115',
			}),
			Object.freeze({
				name: 'Leah Chen',
				role: 'Receiving coordinator',
				email: 'contact2@account1006.test',
				phone: '+1 202 555 0116',
			}),
			Object.freeze({
				name: 'Tomas Weber',
				role: 'Finance contact',
				email: 'contact3@account1006.test',
				phone: '+1 202 555 0117',
			}),
		]),
		activity: Object.freeze([
			Object.freeze({
				id: 'account-6-contact',
				minutes: 660,
				text: 'Confirmed the next receiving window.',
			}),
			Object.freeze({
				id: 'account-6-review',
				minutes: 1740,
				text: 'Reviewed the sample service proposal.',
			}),
		]),
	}),
	Object.freeze({
		id: 'AC-1007',
		name: 'Amber Textiles',
		region: 'Nordic',
		stage: 'Contract',
		owner: 'Dana Ortiz',
		value: 69000,
		contacted: '2026-08-30',
		notes: 'Sample account for Amber Textiles. Coordinate receiving slots with its logistics team.',
		contacts: Object.freeze([
			Object.freeze({
				name: 'Leah Chen',
				role: 'Logistics lead',
				email: 'contact1@account1007.test',
				phone: '+1 202 555 0118',
			}),
			Object.freeze({
				name: 'Tomas Weber',
				role: 'Receiving coordinator',
				email: 'contact2@account1007.test',
				phone: '+1 202 555 0119',
			}),
		]),
		activity: Object.freeze([
			Object.freeze({
				id: 'account-7-contact',
				minutes: 780,
				text: 'Confirmed the next receiving window.',
			}),
			Object.freeze({
				id: 'account-7-review',
				minutes: 1800,
				text: 'Reviewed the sample service proposal.',
			}),
		]),
	}),
	Object.freeze({
		id: 'AC-1008',
		name: 'Hansa Components',
		region: 'Western Europe',
		stage: 'Customer',
		owner: 'Alex Morgan',
		value: 76500,
		contacted: '2026-10-05',
		notes:
			'Sample account for Hansa Components. Coordinate receiving slots with its logistics team.',
		contacts: Object.freeze([
			Object.freeze({
				name: 'Tomas Weber',
				role: 'Logistics lead',
				email: 'contact1@account1008.test',
				phone: '+1 202 555 0121',
			}),
			Object.freeze({
				name: 'Anika Sørensen',
				role: 'Receiving coordinator',
				email: 'contact2@account1008.test',
				phone: '+1 202 555 0122',
			}),
			Object.freeze({
				name: 'Leah Chen',
				role: 'Finance contact',
				email: 'contact3@account1008.test',
				phone: '+1 202 555 0123',
			}),
		]),
		activity: Object.freeze([
			Object.freeze({
				id: 'account-8-contact',
				minutes: 900,
				text: 'Confirmed the next receiving window.',
			}),
			Object.freeze({
				id: 'account-8-review',
				minutes: 1860,
				text: 'Reviewed the sample service proposal.',
			}),
		]),
	}),
	Object.freeze({
		id: 'AC-1009',
		name: 'Fjord Equipment',
		region: 'Baltic',
		stage: 'Lead',
		owner: 'Samira Khan',
		value: 84000,
		contacted: '2026-09-02',
		notes:
			'Sample account for Fjord Equipment. Coordinate receiving slots with its logistics team.',
		contacts: Object.freeze([
			Object.freeze({
				name: 'Anika Sørensen',
				role: 'Logistics lead',
				email: 'contact1@account1009.test',
				phone: '+1 202 555 0124',
			}),
			Object.freeze({
				name: 'Leah Chen',
				role: 'Receiving coordinator',
				email: 'contact2@account1009.test',
				phone: '+1 202 555 0125',
			}),
		]),
		activity: Object.freeze([
			Object.freeze({
				id: 'account-9-contact',
				minutes: 1020,
				text: 'Confirmed the next receiving window.',
			}),
			Object.freeze({
				id: 'account-9-review',
				minutes: 1920,
				text: 'Reviewed the sample service proposal.',
			}),
		]),
	}),
	Object.freeze({
		id: 'AC-1010',
		name: 'Elbe Packaging',
		region: 'Central Europe',
		stage: 'Proposal',
		owner: 'Dana Ortiz',
		value: 91500,
		contacted: '2026-10-12',
		notes: 'Sample account for Elbe Packaging. Coordinate receiving slots with its logistics team.',
		contacts: Object.freeze([
			Object.freeze({
				name: 'Leah Chen',
				role: 'Logistics lead',
				email: 'contact1@account1010.test',
				phone: '+1 202 555 0127',
			}),
			Object.freeze({
				name: 'Tomas Weber',
				role: 'Receiving coordinator',
				email: 'contact2@account1010.test',
				phone: '+1 202 555 0128',
			}),
			Object.freeze({
				name: 'Anika Sørensen',
				role: 'Finance contact',
				email: 'contact3@account1010.test',
				phone: '+1 202 555 0129',
			}),
		]),
		activity: Object.freeze([
			Object.freeze({
				id: 'account-10-contact',
				minutes: 1140,
				text: 'Confirmed the next receiving window.',
			}),
			Object.freeze({
				id: 'account-10-review',
				minutes: 1980,
				text: 'Reviewed the sample service proposal.',
			}),
		]),
	}),
	Object.freeze({
		id: 'AC-1011',
		name: 'Seaport Medical',
		region: 'Nordic',
		stage: 'Contract',
		owner: 'Alex Morgan',
		value: 99000,
		contacted: '2026-10-11',
		notes:
			'Sample account for Seaport Medical. Coordinate receiving slots with its logistics team.',
		contacts: Object.freeze([
			Object.freeze({
				name: 'Tomas Weber',
				role: 'Logistics lead',
				email: 'contact1@account1011.test',
				phone: '+1 202 555 0130',
			}),
			Object.freeze({
				name: 'Anika Sørensen',
				role: 'Receiving coordinator',
				email: 'contact2@account1011.test',
				phone: '+1 202 555 0131',
			}),
		]),
		activity: Object.freeze([
			Object.freeze({
				id: 'account-11-contact',
				minutes: 1260,
				text: 'Confirmed the next receiving window.',
			}),
			Object.freeze({
				id: 'account-11-review',
				minutes: 2040,
				text: 'Reviewed the sample service proposal.',
			}),
		]),
	}),
	Object.freeze({
		id: 'AC-1012',
		name: 'Adriatic Glass',
		region: 'Western Europe',
		stage: 'Customer',
		owner: 'Samira Khan',
		value: 106500,
		contacted: '2026-10-10',
		notes: 'Sample account for Adriatic Glass. Coordinate receiving slots with its logistics team.',
		contacts: Object.freeze([
			Object.freeze({
				name: 'Anika Sørensen',
				role: 'Logistics lead',
				email: 'contact1@account1012.test',
				phone: '+1 202 555 0133',
			}),
			Object.freeze({
				name: 'Leah Chen',
				role: 'Receiving coordinator',
				email: 'contact2@account1012.test',
				phone: '+1 202 555 0134',
			}),
			Object.freeze({
				name: 'Tomas Weber',
				role: 'Finance contact',
				email: 'contact3@account1012.test',
				phone: '+1 202 555 0135',
			}),
		]),
		activity: Object.freeze([
			Object.freeze({
				id: 'account-12-contact',
				minutes: 1380,
				text: 'Confirmed the next receiving window.',
			}),
			Object.freeze({
				id: 'account-12-review',
				minutes: 2100,
				text: 'Reviewed the sample service proposal.',
			}),
		]),
	}),
])

/** Declares the account table columns and stable identity. */
export const ACCOUNT_SCHEMA: GridSchema = Object.freeze({
	key: 'id',
	columns: Object.freeze([
		Object.freeze({
			key: 'id',
			cell: 'text',
			hidden: true,
		}),
		Object.freeze({
			key: 'name',
			cell: 'text',
			label: 'Account',
		}),
		Object.freeze({
			key: 'region',
			cell: 'text',
			label: 'Region',
		}),
		Object.freeze({
			key: 'stage',
			cell: 'choice',
			label: 'Stage',
			choices: Object.freeze([
				Object.freeze({
					value: 'Lead',
					label: 'Lead',
				}),
				Object.freeze({
					value: 'Proposal',
					label: 'Proposal',
				}),
				Object.freeze({
					value: 'Contract',
					label: 'Contract',
				}),
				Object.freeze({
					value: 'Customer',
					label: 'Customer',
				}),
			]),
		}),
		Object.freeze({
			key: 'owner',
			cell: 'text',
			label: 'Owner',
		}),
		Object.freeze({
			key: 'value',
			cell: 'number',
			label: 'Value',
		}),
		Object.freeze({
			key: 'contacted',
			cell: 'text',
			label: 'Contacted',
		}),
		Object.freeze({
			key: 'notes',
			cell: 'text',
			hidden: true,
		}),
	]),
})

/** Supplies monthly plan prices; annual monthly equivalents derive as Math.round(monthly * 10 / 12). */
export const LAUNCH_PLANS: readonly LaunchPlan[] = Object.freeze([
	Object.freeze({
		id: 'starter',
		title: 'Starter',
		monthly: 29,
		featured: false,
		features: Object.freeze(['One dispatch workspace', 'Shipment timelines', 'Email summaries']),
		terms:
			'Sample price per workspace. Annual billing charges ten monthly payments for twelve months.',
	}),
	Object.freeze({
		id: 'team',
		title: 'Team',
		monthly: 79,
		featured: true,
		features: Object.freeze([
			'Shared dispatch workspaces',
			'Carrier event history',
			'Account handovers',
		]),
		terms:
			'Sample price per workspace. Annual billing charges ten monthly payments for twelve months.',
	}),
	Object.freeze({
		id: 'enterprise',
		title: 'Enterprise',
		featured: false,
		features: Object.freeze([
			'Coordinated fleet planning',
			'Regional workspaces',
			'A named onboarding contact',
		]),
		terms: 'Custom sample pricing discussed through Contact.',
	}),
])

/** Pins the Web Crypto PBKDF2 inputs for the sample credential. */
export const ACCESS_PARAMETERS: AccessParameters = Object.freeze({
	salt: 'harborline-showcase-2026',
	iterations: 120000,
	hash: 'SHA-256',
	length: 256,
})

/** Supplies the sample identity and its pinned hexadecimal PBKDF2 digest. */
export const ACCESS_ACCOUNT: AccessAccount = Object.freeze({
	name: 'Dana Ortiz',
	email: 'dana@harborline.test',
	phone: '+1 555 0142',
	digest: 'c7094cc84be0445d9e433ede2ecc407ffe707343f044fab9195ee0f601363622',
})

/** Declares the fields of each sign-in form and the sentences that open, refuse, and accept it. */
export const ACCESS_FORMS: Readonly<Record<AccessForm, AccessEntry>> = Object.freeze({
	'sign-in': { fields: ['email', 'password'], lead: 'Not signed in.' },
	steps: {
		fields: ['email', 'password'],
		lead: 'Step 1 of 2. Enter your email.',
		refusal: "That email and password don't match an account on this page.",
	},
	phone: {
		fields: ['phone', 'password'],
		lead: 'Enter your phone number and password.',
		refusal: "That phone number and password don't match an account on this page.",
	},
	link: { fields: ['email'], lead: 'Enter your email to ask for a sign-in link.' },
	reset: { fields: ['email'], lead: 'Enter your email to ask for a reset link.' },
	locked: {
		fields: ['password'],
		lead: 'Session locked. Enter your password to go on.',
		refusal: "That password doesn't match this account.",
		refused: 'Still locked.',
		accepted: 'Unlocked.',
	},
	expired: {
		fields: ['password'],
		lead: 'Your session ended. Enter your password to go on.',
		refusal: "That password doesn't match this account.",
		refused: 'Your session is still over.',
		accepted: 'Signed in again. The page is as you left it.',
	},
})

/** Counts the milliseconds between two sends of the emailed sign-in link. */
export const ACCESS_RESEND = 30_000

/** Counts the days a kept session lasts. */
export const ACCESS_DAYS = 30

/**
 * Lists the correspondents the compose To field suggests: one entry per distinct address in
 * `MAIL_MESSAGES`, in message order, without the account's own address.
 *
 * @example
 * ```ts
 * MAIL_CONTACTS[0]?.email // 'marta@balticbroker.test'
 * ```
 */
export const MAIL_CONTACTS: ReadonlyArray<Pick<MailMessage, 'sender' | 'email'>> = Object.freeze(
	MAIL_MESSAGES.filter(
		(message, index) =>
			message.email !== ACCESS_ACCOUNT.email &&
			MAIL_MESSAGES.findIndex((other) => other.email === message.email) === index,
	).map((message) => Object.freeze({ sender: message.sender, email: message.email })),
)

/** Maps page ids to their bundled full-page fragments. */
export const PAGE_FRAGMENTS: Readonly<Record<string, string>> = Object.freeze(
	Object.fromEntries(
		Object.entries(
			import.meta.glob<string>('./pages/*.html', {
				eager: true,
				query: '?raw',
				import: 'default',
			}),
		).map(([path, markup]): readonly [string, string] => [
			path.slice('./pages/'.length, -'.html'.length),
			markup,
		]),
	),
)

/** Declares values and choices for the retained dispatch form specimen. */
export const DISPATCH_SCHEMA = Object.freeze<FormSchema>({
	fields: [
		{
			control: 'text',
			name: 'reference',
			label: 'Dispatch reference',
			default: 'Northbound parcels',
		},
		{
			control: 'select',
			name: 'service',
			label: 'Dispatch service',
			default: 'standard',
			choices: [
				{ value: 'standard', label: 'Standard' },
				{ value: 'express', label: 'Express' },
			],
		},
		{ control: 'confirm', name: 'notify', label: 'Send dispatch updates', default: true },
	],
})

/**
 * Declares the saved berth reference and loading window the Flush controls reference marks when they change.
 *
 * @example
 * ```ts
 * BERTH_SCHEMA.fields[0]?.name // 'berth'
 * ```
 */
export const BERTH_SCHEMA = Object.freeze<FormSchema>({
	fields: [
		{ control: 'text', name: 'berth', label: 'Berth reference', default: 'NP-14' },
		{
			control: 'select',
			name: 'window',
			label: 'Loading window',
			default: 'morning',
			choices: [
				{ value: 'morning', label: 'Morning' },
				{ value: 'afternoon', label: 'Afternoon' },
			],
		},
	],
})

/**
 * Holds the document title the showcase sets.
 *
 * @example
 * ```ts
 * document.title = TITLE // 'Veneer showcase'
 * ```
 */
export const TITLE = 'Veneer showcase'

/** Holds the locally remembered color-mode key. */
export const THEME_STORAGE = 'veneer.workbench.theme'

/**
 * Holds the locally remembered theme key, which carries a `PACKS` value while that pack applies.
 *
 * @example
 * ```ts
 * localStorage.getItem(PACK_STORAGE) // 'onehalf' while One Half applies, otherwise null
 * ```
 */
export const PACK_STORAGE = 'veneer.workbench.pack'

/**
 * Lists the attributes every search and filter field carries, so neither the browser nor a password
 * manager fills it.
 *
 * @remarks
 * `autocomplete="off"` stops the browser's own suggestions. Each other attribute is the ignore hint
 * one password manager reads: `data-1p-ignore` for 1Password, `data-lpignore` for LastPass,
 * `data-bwignore` for Bitwarden, and `data-form-type="other"` for Dashlane. The browser's own
 * password manager reads none of them, so a credential field never sits in the same form as a search
 * field: each specimen credential field sits inside its own `form`.
 *
 * @example
 * ```ts
 * SEARCH_ATTRIBUTES['data-lpignore'] // 'true'
 * ```
 */
export const SEARCH_ATTRIBUTES: Readonly<Record<string, string>> = Object.freeze({
	autocomplete: 'off',
	'data-1p-ignore': '',
	'data-lpignore': 'true',
	'data-bwignore': '',
	'data-form-type': 'other',
})

/**
 * Declares the working examples before the reference navigation, each with the task heading, scope,
 * and exports its chrome names.
 *
 * @remarks
 * Every `runs` entry names an export of the package entry its `source` names, and every `links`
 * entry is a `SECTIONS` id.
 *
 * @example
 * ```ts
 * EXAMPLE_SECTIONS.find((example) => example.id === 'settings')?.scope // 'device'
 * ```
 */
export const EXAMPLE_SECTIONS: readonly ExampleSection[] = Object.freeze([
	Object.freeze({
		id: 'board',
		title: 'Board',
		group: 'examples',
		lead: 'A release board where cards move between stages by pointer, keyboard, or command button.',
		heading: 'Plan a release',
		icon: 'kanban',
		scope: 'session',
		note: 'Changes last until you leave this page.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createVeneerDrag',
				label: 'Drag',
				source: 'veneer',
				role: 'Grouped movement by pointer, Alt + arrow keys, and move buttons.',
			}),
			Object.freeze({
				name: 'createBootstrapModal',
				label: 'Modal',
				source: 'veneer',
				role: 'The card editor dialog.',
			}),
			Object.freeze({
				name: 'createVeneerForm',
				label: 'Form fields and feedback',
				source: 'veneer',
				role: 'The card editor fields and feedback.',
			}),
			Object.freeze({
				name: 'Form',
				label: 'Form validation',
				source: 'form',
				role: 'Card editor validation and unsaved change tracking.',
			}),
		]),
		links: Object.freeze(['sortable-list', 'modal', 'validation']),
	}),
	Object.freeze({
		id: 'settings',
		title: 'Settings',
		group: 'examples',
		lead: 'A preferences form that validates, guards unsaved edits, and saves on this device.',
		heading: 'Workspace preferences',
		icon: 'sliders',
		scope: 'device',
		note: 'Preferences you save stay in this browser and are not synced.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createVeneerForm',
				label: 'Form fields and feedback',
				source: 'veneer',
				role: 'Binds the fields and shows validation.',
			}),
			Object.freeze({
				name: 'Form',
				label: 'Form validation',
				source: 'form',
				role: 'Values, validation, unsaved changes, and acknowledged saves.',
			}),
		]),
		links: Object.freeze(['form-state', 'form-controls', 'validation']),
	}),
	Object.freeze({
		id: 'records',
		title: 'Records',
		group: 'examples',
		lead: 'A table of sample work that searches, filters, sorts, selects across pages, and opens details.',
		heading: 'Review the work',
		icon: 'table',
		scope: 'session',
		note: 'Changes last until you leave this page. Reset restores the sample.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createVeneerTable',
				label: 'Table controls',
				source: 'veneer',
				role: 'Binds the table, its sort buttons, its selection, and its opening details.',
			}),
			Object.freeze({
				name: 'createVeneerResizer',
				label: 'Column widths',
				source: 'veneer',
				role: 'The record columns you widen and narrow from their headers.',
			}),
			Object.freeze({
				name: 'createGrid',
				label: 'Table rows',
				source: 'table',
				role: 'Search, filter, sort, selection across pages, details, and paging.',
			}),
		]),
		links: Object.freeze(['data-tables', 'tables']),
	}),
	Object.freeze({
		id: 'prices',
		title: 'Prices',
		group: 'examples',
		lead: 'A price list you edit in place, with changes checked and saved together.',
		heading: 'Update the price list',
		icon: 'tags',
		scope: 'session',
		note: 'Changes last until you leave this page. Reset restores the sample.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createVeneerForm',
				label: 'Form fields and feedback',
				source: 'veneer',
				role: 'Binds every editable cell and shows its feedback under it.',
			}),
			Object.freeze({
				name: 'Form',
				label: 'Form validation',
				source: 'form',
				role: 'Holds the unsaved cells, checks them, and acknowledges each save.',
			}),
			Object.freeze({
				name: 'createVeneerTable',
				label: 'Table controls',
				source: 'veneer',
				role: 'Binds the table, its sort buttons, and its pager.',
			}),
			Object.freeze({
				name: 'createVeneerResizer',
				label: 'Column widths',
				source: 'veneer',
				role: 'The price columns you widen and narrow from their headers.',
			}),
			Object.freeze({
				name: 'createGrid',
				label: 'Table rows',
				source: 'table',
				role: 'The saved prices, with search, a price filter, sort, and paging.',
			}),
			Object.freeze({
				name: 'createVeneerInterval',
				label: 'Price filter',
				source: 'veneer',
				role: 'Keeps the lowest price of the filter from passing the highest.',
			}),
			Object.freeze({
				name: 'createVeneerConfirm',
				label: 'Second press',
				source: 'veneer',
				role: 'Asks for a second press before Discard or Reset drops changes.',
			}),
		]),
		links: Object.freeze(['flush-controls', 'tables', 'validation', 'data-tables']),
	}),
	Object.freeze({
		id: 'files',
		title: 'Files',
		group: 'examples',
		lead: 'A file list with type, size, and count limits and resizable, collapsible panes.',
		heading: 'Files',
		icon: 'layout-split',
		scope: 'session',
		note: 'Files stay on this page. Nothing is uploaded.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createVeneerIntake',
				label: 'File checks',
				source: 'veneer',
				role: 'Checks chosen and dropped files before any are added.',
			}),
			Object.freeze({
				name: 'createVeneerSplitter',
				label: 'Resizable panes',
				source: 'veneer',
				role: 'Resizes and collapses the panes by pointer and keyboard.',
			}),
		]),
		links: Object.freeze(['form-controls', 'file-drop', 'splitter', 'list-group']),
	}),
	Object.freeze({
		id: 'workspace',
		title: 'Workspace',
		group: 'examples',
		lead: 'A document editor that saves drafts, renames and removes documents, and searches saved text.',
		heading: 'Write session documents',
		icon: 'journal-text',
		scope: 'session',
		note: 'Documents live in this page session. Closing the page clears them.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createWorkspace',
				label: 'Workspace',
				source: 'workspace',
				role: 'Saved text for this page session.',
			}),
			Object.freeze({
				name: 'createVeneerForm',
				label: 'Form fields and feedback',
				source: 'veneer',
				role: 'The draft and its last saved text.',
			}),
			Object.freeze({
				name: 'createBootstrapModal',
				label: 'Modal',
				source: 'veneer',
				role: 'New, rename, and remove dialogs.',
			}),
		]),
		links: Object.freeze(['modal', 'form-state']),
	}),
])

/**
 * Lists the registry name of every Bootstrap behavior Veneer's engine runs, in plugin order.
 *
 * @remarks
 * Read from `createBootstrapPlugins`, so the Overview's behavior count follows the plugin list.
 *
 * @example
 * ```ts
 * BEHAVIORS.length === createBootstrapPlugins().length // true
 * ```
 */
export const BEHAVIORS: readonly string[] = Object.freeze(
	createBootstrapPlugins().map((plugin) => plugin.name),
)

/**
 * Pins the installed Bootstrap and Bootstrap Icons versions the showcase names.
 *
 * @remarks
 * `bootstrap` mirrors the `version` field of the installed `bootstrap` manifest and `icons` that of
 * the installed `bootstrap-icons` manifest.
 *
 * @example
 * ```ts
 * VERSIONS.bootstrap // '5.3.8'
 * ```
 */
export const VERSIONS = Object.freeze({ bootstrap: '5.3.8', icons: '1.13.2' })

/** Declares the active document's text draft without imposing a content requirement. */
export const DOCUMENT_SCHEMA = Object.freeze<FormSchema>({
	fields: [{ name: 'text', control: 'editor', label: 'Document text' }],
})

/** Supplies useful saved text for the page-session documents. */
export const DOCUMENT_SEEDS: Readonly<Record<string, string>> = Object.freeze({
	'release-notes.txt':
		'Release notes\nReview navigation labels and keyboard focus before the release.\nSave the release notes after the review.',
	'accessibility-checklist.txt':
		'Accessibility checklist\nCheck keyboard focus in both color modes.\nCheck keyboard focus after each dialog closes.\nMeasure contrast and test the narrow layout.',
	'handoff.txt':
		'Handoff\nShare the release notes with the next reviewer.\nConfirm that saved documents are ready for the handoff.',
})

/**
 * Fixes the one date form every page reads: a medium English date in UTC, and the same date with a
 * 24-hour time of day.
 *
 * @example
 * ```ts
 * new Intl.DateTimeFormat('en', DATE_FORMS.day).format(new Date('2026-10-09')) // 'Oct 9, 2026'
 * ```
 */
export const DATE_FORMS: Readonly<Record<'day' | 'moment', Intl.DateTimeFormatOptions>> =
	Object.freeze({
		day: Object.freeze({ dateStyle: 'medium', timeZone: 'UTC' }),
		moment: Object.freeze({
			dateStyle: 'medium',
			timeStyle: 'short',
			hourCycle: 'h23',
			timeZone: 'UTC',
		}),
	})

/** Bounds admitted file bytes, batch count, and the page-session attachment count. */
export const FILE_LIMITS = Object.freeze({ size: 5 * 1024 * 1024, count: 5, held: 10 })

/**
 * Fixes the file list's expanded percentage bounds and keyboard step.
 *
 * @remarks
 * The list stops at 55 percent, so the details pane keeps the other 45 percent of the frame, which
 * reads the declared type and size of the open file in a stacked frame.
 */
export const FILE_PANES = Object.freeze({ size: 45, min: 25, max: 55, step: 5 })

/**
 * Maps each declared MIME type the Files intake admits to its kind label and `ICONS` glyph name.
 *
 * @remarks
 * `types` is keyed by the browser-declared `File.type`, which names the type without inspecting the
 * bytes. `unknown` covers an empty declared type and any type `types` does not list.
 *
 * @example
 * ```ts
 * const kind = FILE_KINDS.types['application/pdf'] ?? FILE_KINDS.unknown
 * kind.label // 'PDF'
 * ```
 */
export const FILE_KINDS = Object.freeze({
	types: Object.freeze<Record<string, FileKind>>({
		'application/pdf': Object.freeze({ label: 'PDF', icon: 'file-earmark-pdf' }),
		'image/png': Object.freeze({ label: 'PNG', icon: 'file-earmark-image' }),
		'image/jpeg': Object.freeze({ label: 'JPEG', icon: 'file-earmark-image' }),
		'text/plain': Object.freeze({ label: 'Text', icon: 'file-earmark-text' }),
	}),
	unknown: Object.freeze<FileKind>({ label: 'Unknown type', icon: 'file-earmark' }),
})

/** Declares grouped movement commands with their worded labels. */
export const BOARD_MOVEMENTS: readonly BoardMovement[] = Object.freeze([
	{
		label: 'Order',
		commands: [
			['--first', 'First'],
			['--previous', 'Up'],
			['--next', 'Down'],
			['--last', 'Last'],
		],
	},
	{
		label: 'Stage',
		commands: [
			['--backward', 'Previous stage'],
			['--forward', 'Next stage'],
		],
	},
])

/** Supplies the session board's initial order and stable card identities. */
export const BOARD_COLUMNS: readonly BoardColumn[] = Object.freeze([
	{
		id: 'planned',
		title: 'Planned',
		mark: 'calendar-event',
		cards: [
			{
				id: 'RB-1',
				tag: 'Content',
				title: 'Review navigation labels',
				notes: 'Check that each destination names the task clearly.',
				days: 3,
				owners: ['Kai Ito', 'Mira Haddad'],
			},
			{
				id: 'RB-2',
				tag: 'Accessibility',
				title: 'Walk the keyboard flow',
				notes: 'Reach every action with Tab and Enter.',
				days: 5,
				owners: ['Dana Ortiz'],
			},
			{
				id: 'RB-3',
				tag: 'Release',
				title: 'Publish the release',
				notes: 'Announce it to the desks that asked for it.',
				needs: ['RB-1', 'RB-4'],
				days: 7,
				owners: ['Kai Ito', 'Mira Haddad', 'Dana Ortiz'],
			},
		],
	},
	{
		id: 'progress',
		title: 'In progress',
		mark: 'clock-history',
		limit: 3,
		cards: [
			{
				id: 'RB-4',
				tag: 'Quality',
				title: 'Test preference recovery',
				notes: 'Keep the draft when a save is refused.',
				days: -2,
				owners: ['Mira Haddad'],
			},
			{
				id: 'RB-5',
				tag: 'Accessibility',
				title: 'Check contrast in dark mode',
				notes: 'Measure text and controls in both theme packs.',
				days: 1,
				owners: ['Kai Ito', 'Dana Ortiz'],
			},
		],
	},
	{ id: 'complete', title: 'Complete', mark: 'check-circle-fill', cards: [] },
])

/** Declares the records example's typed columns and stable identity. */
export const RECORD_SCHEMA: GridSchema = Object.freeze<GridSchema>({
	key: 'id',
	columns: [
		{ key: 'id', cell: 'text', hidden: true },
		{ key: 'title', cell: 'text', label: 'Title' },
		{ key: 'owner', cell: 'text', label: 'Owner' },
		{
			key: 'status',
			cell: 'choice',
			label: 'Status',
			choices: [
				{ value: 'Open', label: 'Open' },
				{ value: 'In progress', label: 'In progress' },
				{ value: 'Reviewed', label: 'Reviewed' },
			],
		},
		{ key: 'updated', cell: 'text', label: 'Updated' },
		{ key: 'effort', cell: 'number', label: 'Effort' },
		{ key: 'notes', cell: 'text', hidden: true },
	],
})

/** Supplies resettable page-session work records. */
export const RECORD_ROWS: readonly GridRow[] = Object.freeze([
	{
		id: 'WK-101',
		title: 'Navigation labels',
		owner: 'Avery',
		status: 'Open',
		updated: '2026-10-09',
		effort: 2,
		notes: 'Review destination names with the task vocabulary.',
	},
	{
		id: 'WK-102',
		title: 'Keyboard walkthrough',
		owner: 'Morgan',
		status: 'In progress',
		updated: '2026-10-10',
		effort: 3,
		notes: 'Check focus order, dialogs, and every visible action.',
	},
	{
		id: 'WK-103',
		title: 'Preference recovery',
		owner: 'Casey',
		status: 'Open',
		updated: '2026-10-08',
		effort: 5,
		notes: 'Keep edits after a refused save and recover the saved revision.',
	},
	{
		id: 'WK-104',
		title: 'Narrow layout review',
		owner: 'Avery',
		status: 'Reviewed',
		updated: '2026-10-07',
		effort: 2,
		notes: 'Inspect the board, form, and comparison table at narrow widths.',
	},
	{
		id: 'WK-105',
		title: 'Empty state copy',
		owner: 'Riley',
		status: 'Open',
		updated: '2026-10-06',
		effort: 1,
		notes: 'Retain a clear recovery action when filters match nothing.',
	},
	{
		id: 'WK-106',
		title: 'Theme contrast',
		owner: 'Morgan',
		status: 'In progress',
		updated: '2026-10-11',
		effort: 3,
		notes: 'Measure selected and unselected controls in both modes.',
	},
	{
		id: 'WK-107',
		title: 'Release notes',
		owner: 'Casey',
		status: 'Open',
		updated: '2026-10-05',
		effort: 2,
		notes: 'Describe the observable behavior and its verification limits.',
	},
	{
		id: 'WK-108',
		title: 'Reference inventory',
		owner: 'Riley',
		status: 'Reviewed',
		updated: '2026-10-04',
		effort: 4,
		notes: 'Preserve every Bootstrap specimen and section destination.',
	},
])

/**
 * Maps each record status to the classes that tone its badge: a fill, the text on it, and the border
 * around it.
 *
 * @remarks
 * Each tone's classes read in both color modes and under a theme pack. The border keeps a badge
 * apart from a selected row, whose surface a subtle fill alone can match. The Open tone fills with the
 * body surface and takes the solid secondary border, which reads 1.5:1 or more against a selected row
 * in light, dark, and One Half; its fill alone falls under 1.2:1 in One Half light, and Bootstrap's
 * secondary fill reads under 1.1:1. A status the map does not name takes the Open tone.
 *
 * @example
 * ```ts
 * RECORD_TONES.Reviewed // ['bg-success-subtle', 'text-success-emphasis', 'border-success-subtle']
 * ```
 */
export const RECORD_TONES: Readonly<Record<string, readonly string[]>> = Object.freeze({
	Open: Object.freeze(['bg-body', 'text-body-secondary', 'border-secondary']),
	'In progress': Object.freeze([
		'bg-primary-subtle',
		'text-primary-emphasis',
		'border-primary-subtle',
	]),
	Reviewed: Object.freeze(['bg-success-subtle', 'text-success-emphasis', 'border-success-subtle']),
})

/**
 * Lists the product categories the price list offers, in the order its Category control lists them.
 *
 * @example
 * ```ts
 * PRICE_CATEGORIES.includes('Tape') // true
 * ```
 */
export const PRICE_CATEGORIES: readonly string[] = Object.freeze([
	'Mailers',
	'Boxes',
	'Labels',
	'Tape',
	'Protection',
])

/**
 * Declares the price list's typed columns, keyed by each product's SKU.
 *
 * @remarks
 * `price` and `pack` hold numbers, `effective` holds an ISO `YYYY-MM-DD` date as text, and
 * `stock` is the read-only quantity on hand. The table holds the saved values; the price form holds
 * the edits until Save writes them here.
 *
 * @example
 * ```ts
 * PRICE_SCHEMA.columns.map((column) => column.key) // ['sku', 'name', 'category', 'price', 'pack', 'effective', 'stock']
 * ```
 */
export const PRICE_SCHEMA: GridSchema = Object.freeze<GridSchema>({
	key: 'sku',
	columns: [
		{ key: 'sku', cell: 'text', label: 'SKU' },
		{ key: 'name', cell: 'text', label: 'Product' },
		{
			key: 'category',
			cell: 'choice',
			label: 'Category',
			choices: PRICE_CATEGORIES.map((value) => ({ value, label: value })),
		},
		{ key: 'price', cell: 'number', label: 'Price' },
		{ key: 'pack', cell: 'number', label: 'Pack size' },
		{ key: 'effective', cell: 'text', label: 'Effective' },
		{ key: 'stock', cell: 'number', label: 'On hand' },
	],
})

/**
 * Supplies the resettable sample price list: eight packaging products over two pages of five.
 *
 * @example
 * ```ts
 * PRICE_ROWS.find((row) => row.sku === 'PL-104')?.price // 18.5
 * ```
 */
export const PRICE_ROWS: readonly GridRow[] = Object.freeze([
	Object.freeze({
		sku: 'PL-101',
		name: 'Small kraft mailer',
		category: 'Mailers',
		price: 0.85,
		pack: 100,
		effective: '2026-11-02',
		stock: 4200,
	}),
	Object.freeze({
		sku: 'PL-102',
		name: 'Large kraft mailer',
		category: 'Mailers',
		price: 1.2,
		pack: 100,
		effective: '2026-11-02',
		stock: 2650,
	}),
	Object.freeze({
		sku: 'PL-103',
		name: 'Double-wall box',
		category: 'Boxes',
		price: 2.4,
		pack: 25,
		effective: '2026-11-02',
		stock: 980,
	}),
	Object.freeze({
		sku: 'PL-104',
		name: 'Shipping label roll',
		category: 'Labels',
		price: 18.5,
		pack: 1,
		effective: '2026-12-01',
		stock: 140,
	}),
	Object.freeze({
		sku: 'PL-105',
		name: 'Fragile labels',
		category: 'Labels',
		price: 6.9,
		pack: 1,
		effective: '2026-12-01',
		stock: 75,
	}),
	Object.freeze({
		sku: 'PL-106',
		name: 'Packing tape',
		category: 'Tape',
		price: 3.75,
		pack: 6,
		effective: '2026-11-16',
		stock: 610,
	}),
	Object.freeze({
		sku: 'PL-107',
		name: 'Bubble wrap roll',
		category: 'Protection',
		price: 24,
		pack: 1,
		effective: '2026-11-16',
		stock: 38,
	}),
	Object.freeze({
		sku: 'PL-108',
		name: 'Corner protectors',
		category: 'Protection',
		price: 9.6,
		pack: 50,
		effective: '2026-11-16',
		stock: 220,
	}),
])

/**
 * Words each named rule's refusal on a price cell, with `{limit}` standing for the rule's operand.
 *
 * @remarks
 * Product takes `required` and `maximum`, Price `required` and `minimum`, Pack size `required`,
 * `minimum`, and `integer`, and Effective `required`.
 *
 * @example
 * ```ts
 * PRICE_MESSAGES.integer // 'Use a whole number.'
 * ```
 */
export const PRICE_MESSAGES: Readonly<Partial<Record<FieldRuleName, string>>> = Object.freeze({
	required: 'Enter a value.',
	minimum: 'Use {limit} or more.',
	maximum: 'Use {limit} characters or fewer.',
	integer: 'Use a whole number.',
})

/**
 * Lists the color mode choices in button order, each with the label of the button that selects it.
 *
 * @example
 * ```ts
 * THEMES.map((theme) => theme.label) // ['Light', 'Dark', 'System']
 * ```
 */
export const THEMES: ReadonlyArray<Choice<VeneerModeChoice>> = Object.freeze([
	Object.freeze({ value: 'light', label: 'Light' }),
	Object.freeze({ value: 'dark', label: 'Dark' }),
	Object.freeze({ value: 'system', label: 'System' }),
])

/**
 * Holds the label and description of Bootstrap's own look in the Theme menu.
 *
 * @example
 * ```ts
 * PACK_DEFAULT.label // 'Default'
 * ```
 */
export const PACK_DEFAULT: Choice<''> = Object.freeze({
	value: '',
	label: 'Default',
	description: 'The colors of Bootstrap.',
})

/**
 * Lists the theme packs in menu order, each with the label of the item that applies it and a
 * sentence that explains the pack to a reader who does not know its name.
 *
 * @example
 * ```ts
 * PACKS.map((pack) => pack.label) // ['One Half', 'High contrast']
 * ```
 */
export const PACKS: ReadonlyArray<Choice<Pack>> = Object.freeze([
	Object.freeze({
		value: 'onehalf',
		label: 'One Half',
		description: 'A second color palette that works with Light or Dark.',
	}),
	Object.freeze({
		value: 'highcontrast',
		label: 'High contrast',
		description: 'Text on every surface at 7:1, with visible borders.',
	}),
])

/**
 * Lists the class infixes in matrix column order, after the base column.
 *
 * @example
 * ```ts
 * BREAKPOINTS.includes('print') // true
 * ```
 */
export const BREAKPOINTS: readonly Breakpoint[] = Object.freeze([
	'sm',
	'md',
	'lg',
	'xl',
	'xxl',
	'print',
])

/** Orders showcase areas and reference groups with their destinations. */
export const GROUPS: readonly Group[] = Object.freeze([
	Object.freeze({
		id: 'showcase',
		title: 'Showcase',
		lead: 'The landing and the index that frame every area.',
		icon: 'house',
		area: true,
		sections: Object.freeze([
			Object.freeze({
				id: 'overview',
				title: 'Overview',
				group: 'showcase',
				lead: "Bootstrap's markup, classes, and data attributes running on Veneer's own CSS and JavaScript, with no Bootstrap JavaScript.",
			}),
			Object.freeze({
				id: 'reference',
				title: 'Reference',
				group: 'showcase',
				lead: "Every Bootstrap class and every Veneer addition on its own page, grouped the way Bootstrap's documentation groups them.",
			}),
		]),
	}),
	Object.freeze({
		id: 'examples',
		title: 'Examples',
		lead: 'Complete screens that put the library to work.',
		icon: 'kanban',
		area: true,
		sections: EXAMPLE_SECTIONS,
	}),
	Object.freeze({
		id: 'pages',
		title: 'Pages',
		lead: 'Full pages for a sample freight company.',
		icon: 'window-stack',
		area: true,
		sections: PAGE_SECTIONS,
	}),
	Object.freeze({
		id: 'getting-started',
		title: 'Getting started',
		lead: 'The sheets that load, the scope that runs the engine, and the contracts every component follows.',
		icon: 'rocket-takeoff',
		sections: Object.freeze([
			Object.freeze({
				id: 'stylesheets',
				title: 'Stylesheets',
				group: 'getting-started',
				lead: 'The published sheets and the cascade layer order they load into.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'environments',
				title: 'Environments',
				group: 'getting-started',
				lead: 'How parts adapt to forced colors, reduced motion, right-to-left text, touch pointers, and short viewports.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'javascript',
				title: 'JavaScript',
				group: 'getting-started',
				lead: "One Veneer scope that runs Bootstrap's components and Veneer's plugins on the page's own markup.",
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'options',
				title: 'Options',
				group: 'getting-started',
				lead: 'Component options resolved from defaults, JSON configuration, data attributes, and script, in that order.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'events',
				title: 'Events',
				group: 'getting-started',
				lead: "Named events and hooks that report each component's changes and let a handler cancel those that allow it.",
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'commands',
				title: 'Commands',
				group: 'getting-started',
				lead: 'Invoker commands that run a Veneer behavior on a target element from a plain button.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'state-classes',
				title: 'State classes',
				group: 'getting-started',
				lead: 'Classes the engine writes while a component moves, held still beside the control that writes them.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'focus-management',
				title: 'Focus management',
				group: 'getting-started',
				lead: 'Focus return, focus trapping, and persistent hints for overlays, and a rearranged row whose focus follows the shown order.',
				kind: 'veneer-engine',
			}),
		]),
	}),
	Object.freeze({
		id: 'customize',
		title: 'Customize',
		lead: 'Tokens, color modes, themes, and contrast scopes that change how Veneer paints Bootstrap.',
		icon: 'palette',
		sections: Object.freeze([
			Object.freeze({
				id: 'tokens',
				title: 'Tokens',
				group: 'customize',
				lead: 'The custom properties Veneer paints with, grouped by the component they style.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'color-modes',
				title: 'Color modes',
				group: 'customize',
				lead: 'Light and dark retunings of each pack, switched on a page or a subtree without changing the markup.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'themes',
				title: 'Themes',
				group: 'customize',
				lead: 'Theme packs that repaint every Bootstrap component, across Default, One Half, and High contrast.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'contrast',
				title: 'Contrast',
				group: 'customize',
				lead: 'Opt-in scopes that raise check and radio boundaries, outline buttons, field boundaries, and disabled controls to higher contrast.',
				kind: 'veneer-class',
			}),
		]),
	}),
	Object.freeze({
		id: 'layout',
		title: 'Layout',
		lead: 'Breakpoints, containers, the grid, and resizable panes that structure a page.',
		icon: 'grid-1x2',
		sections: Object.freeze([
			Object.freeze({
				id: 'breakpoints',
				title: 'Breakpoints',
				group: 'layout',
				lead: 'The viewport widths at which every responsive class and matrix column changes.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'containers',
				title: 'Containers',
				group: 'layout',
				lead: 'Fixed, fluid, and responsive containers that bound the content width, and panes that set the columns inside them.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'grid',
				title: 'Grid',
				group: 'layout',
				lead: 'Rows and row columns that lay out equal-width children at each breakpoint.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'columns',
				title: 'Columns',
				group: 'layout',
				lead: 'Column widths and offsets at the base and at each breakpoint.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'gutters',
				title: 'Gutters',
				group: 'layout',
				lead: 'Horizontal and vertical gutters between the columns of a row.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'splitter',
				title: 'Splitter',
				group: 'layout',
				lead: 'Panes that resize and collapse by pointer or keyboard within minimum and maximum sizes.',
				kind: 'native',
			}),
		]),
	}),
	Object.freeze({
		id: 'content',
		title: 'Content',
		lead: "Reboot, typography, images, tables, figures, and writing systems, with Veneer's code inks, keycaps, data tables, charts, log tail, and relative time.",
		icon: 'file-earmark-text',
		sections: Object.freeze([
			Object.freeze({
				id: 'reboot',
				title: 'Reboot',
				group: 'content',
				lead: 'Element defaults for code, rules, addresses, inline text, and unclassed controls, set before any class applies.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'syntax',
				title: 'Syntax',
				group: 'content',
				lead: 'Inks for the tokens of code in any language, with line numbers, tinted lines, findings, and matches.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'typography',
				title: 'Typography',
				group: 'content',
				lead: 'Headings, lead text, inline text elements, quotes, lists, and dividers, with classes for list marks, figures, line breaks, columns, and highlights.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'rich-text',
				title: 'Rich text',
				group: 'content',
				lead: 'A document that Markdown or HTML writes as plain elements, and the region where a person edits one.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'keycaps',
				title: 'Keycaps',
				group: 'content',
				lead: 'Adaptive keycaps for shortcuts and key combinations.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'images',
				title: 'Images',
				group: 'content',
				lead: 'Responsive images, thumbnails, the edge a crop keeps, sharp enlargement, and a picture whose file follows the screen.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'gallery',
				title: 'Gallery',
				group: 'content',
				lead: 'A grid of pictures that opens each one large in a dialog, and columns that keep the shape of each picture.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'image-compare',
				title: 'Image compare',
				group: 'content',
				lead: 'Two versions of one picture in one frame, with a divider that moves between them.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'map-pins',
				title: 'Map pins',
				group: 'content',
				lead: 'Pins and a route on a drawn map, matched to a list of the same places.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'tables',
				title: 'Tables',
				group: 'content',
				lead: 'Table variants, borders, captions, totals, groups, comparisons, rich cells, and a header row and a first column that stay.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'data-tables',
				title: 'Data tables',
				group: 'content',
				lead: 'Tables that sort, filter, select, page, fold, nest, load, and save their rows while a status line reports the state.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'charts',
				title: 'Charts',
				group: 'content',
				lead: 'Bar, line, area, and donut charts over the table that holds their numbers, and a year of shaded days.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'log-tail',
				title: 'Log tail',
				group: 'content',
				lead: 'A scrolling log that follows new entries until the reader scrolls away, and one that scrolls both ways.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'relative-time',
				title: 'Relative time',
				group: 'content',
				lead: 'Timestamps that read as relative to the time of reading, in the language of the page.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'clock',
				title: 'Clock and timers',
				group: 'content',
				lead: 'The time of day in digits, on a face, and in other cities, with a stopwatch, a timer, and a deadline.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'media-player',
				title: 'Media player',
				group: 'content',
				lead: 'Controls for sound and video, with captions, a list of tracks, and a small window on top.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'figures',
				title: 'Figures',
				group: 'content',
				lead: 'Figures that pair an image with its caption.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'writing-systems',
				title: 'Writing systems',
				group: 'content',
				lead: 'Ruby notes, upright text, emphasis marks, and the rules of a language.',
				kind: 'native',
			}),
		]),
	}),
	Object.freeze({
		id: 'forms',
		title: 'Forms',
		lead: 'Controls, file intake, layout, and validation for collecting input.',
		icon: 'ui-checks',
		sections: Object.freeze([
			Object.freeze({
				id: 'form-controls',
				title: 'Form controls',
				group: 'forms',
				lead: 'Text, file, color, and plain-text fields with their labels and help text, and fields that check, format, count, step, suggest, and pick.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'flush-controls',
				title: 'Flush controls',
				group: 'forms',
				lead: 'Editable fields with a rest underline and stable read-only geometry.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'file-drop',
				title: 'File drop',
				group: 'forms',
				lead: 'Areas that admit files, folders, and pictures by type, size, and count, a queue of uploads, and an Attachments form.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'select',
				title: 'Select',
				group: 'forms',
				lead: 'Native select menus at each size.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'checks-radios',
				title: 'Checks and radios',
				group: 'forms',
				lead: 'Checkboxes, radios, and switches, the cards, rows, and marks they become, and the mark of a starting choice.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'range',
				title: 'Range',
				group: 'forms',
				lead: 'Range inputs with their labels and values, a price and a span they set, and upright controls.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'input-group',
				title: 'Input group',
				group: 'forms',
				lead: 'Inputs extended with text, icons, and buttons on either side, and one box that holds a chip beside its input.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'floating-labels',
				title: 'Floating labels',
				group: 'forms',
				lead: 'Labels that float above the value of a filled control.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'form-layout',
				title: 'Form layout',
				group: 'forms',
				lead: 'Form rows with column labels, and whole forms for a message, a sign-up, settings, and a registration.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'validation',
				title: 'Validation',
				group: 'forms',
				lead: 'Valid and invalid states with feedback text and tooltips.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'password-fields',
				title: 'Password fields',
				group: 'forms',
				lead: 'Password fields whose text can show, with rules that tick off, their count, and a Caps Lock hint.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'form-state',
				title: 'Form state',
				group: 'forms',
				lead: 'Forms that track unsaved edits, project validation feedback, name their save state in words, settle a colleague’s change, and guard departure.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'questionnaire',
				title: 'Questionnaire',
				group: 'forms',
				lead: 'Patterns of a form that asks many numbered questions, each composed from stock and Veneer classes.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'code-field',
				title: 'Code field',
				group: 'forms',
				lead: 'One input that draws a short code in separate boxes, with the ring and the checks of a form control.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'star-rating',
				title: 'Star rating',
				group: 'forms',
				lead: 'Stars that take a score or show one, and the share of reviews behind each star count.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'color-swatches',
				title: 'Color swatches',
				group: 'forms',
				lead: 'Tiles that show a role color with its name, and sets of radios that pick one color.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'form-wizard',
				title: 'Form wizard',
				group: 'forms',
				lead: 'A long form in steps, with a marker for each step and a check before each move forward.',
				kind: 'veneer-engine',
			}),
		]),
	}),
	Object.freeze({
		id: 'search-selection',
		title: 'Search and selection',
		lead: 'Fields and dialogs that offer a searchable list of options and return a choice.',
		icon: 'search',
		sections: Object.freeze([
			Object.freeze({
				id: 'suggestion-lists',
				title: 'Suggestion lists',
				group: 'search-selection',
				lead: 'The option list that every suggestion field opens: how it matches, what a row shows, and where it stands.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'autocomplete',
				title: 'Autocomplete',
				group: 'search-selection',
				lead: 'A text field that suggests values from the page or from a source, and keeps any text you type.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'combobox',
				title: 'Combobox',
				group: 'search-selection',
				lead: 'A searchable select that posts a listed value and refuses any other text under its field.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'tags-input',
				title: 'Tags input',
				group: 'search-selection',
				lead: 'A field that collects several values as removable chips, from suggestions or free text.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'clear-button',
				title: 'Clear button',
				group: 'search-selection',
				lead: 'A button that empties a search or suggestion field and keeps focus in it.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'command-palette',
				title: 'Command palette',
				group: 'search-selection',
				lead: 'A dialog with one field that finds records, lists, and commands and runs the chosen one.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'search-bar',
				title: 'Search bar',
				group: 'search-selection',
				lead: 'One field that searches records, with its resting panel, its results, and its forms on a phone.',
				kind: 'native',
			}),
		]),
	}),
	Object.freeze({
		id: 'components',
		title: 'Components',
		lead: "Bootstrap's components on their own markup, with the Veneer additions that extend them.",
		icon: 'boxes',
		sections: Object.freeze([
			Object.freeze({
				id: 'accordion',
				title: 'Accordion',
				group: 'components',
				lead: 'Stacked collapsible panels, with plus or number markers, a second line in the header, or two columns.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'details',
				title: 'Details',
				group: 'components',
				lead: "Native details disclosures that open one at a time, with the browser's own keyboard behavior.",
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'alerts',
				title: 'Alerts',
				group: 'components',
				lead: 'Contextual feedback messages that close, act, and fold their detail, callouts for running text, and banners at a page edge.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'avatars',
				title: 'Avatars',
				group: 'components',
				lead: 'Round identity marks alone, in a stack with a count, or with a presence dot, and square tiles that mark a record.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'badge',
				title: 'Badge',
				group: 'components',
				lead: 'Small count and label badges, with a glyph, a live dot, or a seal, and a live count on a button.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'status-dots',
				title: 'Status dots',
				group: 'components',
				lead: 'Small marks that give each status its own color and shape, and lines that take the tone of a status.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'breadcrumb',
				title: 'Breadcrumb',
				group: 'components',
				lead: 'The location of the current page within a hierarchy, with chevrons, glyphs, folded levels, and a page heading.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'buttons',
				title: 'Buttons',
				group: 'components',
				lead: 'Solid, outline, link, and neutral buttons at each size, and buttons that stay pressed, fill, share, or act after a hold.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'button-states',
				title: 'Button states',
				group: 'components',
				lead: 'Buttons that explain why they are unavailable or busy, write a receipt, and ask a question in their own place.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'button-group',
				title: 'Button group',
				group: 'components',
				lead: 'Joined buttons in horizontal and vertical groups, and toolbars that answer the arrow keys.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'floater',
				title: 'Floater',
				group: 'components',
				lead: 'Toolbars and panels a person moves over the work by drag, press, or arrow key, to a named place or free point.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'calendar',
				title: 'Calendar',
				group: 'components',
				lead: 'A month to choose a day or a range from, with marks on busy days, and the free times of a day.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'card',
				title: 'Card',
				group: 'components',
				lead: 'Bordered content containers with headers, footers, images, and links.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'carousel',
				title: 'Carousel',
				group: 'components',
				lead: 'Slides that cycle with controls, indicators, captions, and swipe, and a row of cards that stops at each card.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'close-button',
				title: 'Close button',
				group: 'components',
				lead: 'The dismiss control of alerts, toasts, and dialogs, alone, with a word or a key, and over a picture.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'collapse',
				title: 'Collapse',
				group: 'components',
				lead: 'Vertical and horizontal panels that show and hide on a trigger.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'dropdowns',
				title: 'Dropdowns',
				group: 'components',
				lead: 'Menus that open from a button, at the pointer, from an item of another menu, and side by side in a bar.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'list-group',
				title: 'List group',
				group: 'components',
				lead: 'Lists of items, links, and actions in contextual variants, rows that open a record, long lists, and reasons with their conditions.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'steps-timeline',
				title: 'Steps and timeline',
				group: 'components',
				lead: 'Steps, timelines, and change histories built on list groups.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'agenda',
				title: 'Agenda',
				group: 'components',
				lead: 'Events listed under a date tile for each day, with a strip of the week over them.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'gantt',
				title: 'Gantt chart',
				group: 'components',
				lead: 'Tasks of one year drawn as bars across the months, in a table that keeps the tasks in view.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'schedule',
				title: 'Schedule',
				group: 'components',
				lead: 'Bookings that span their half hours in a table of days or docks, and the shifts a driver is free.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'sortable-list',
				title: 'Sortable list',
				group: 'components',
				lead: 'Lists that reorder or transfer items by pointer, or by Alt and Arrow keys.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'tree',
				title: 'Tree',
				group: 'components',
				lead: 'Nested lists that open by arrow keys and type-ahead, load lazy children, check whole branches, and draw lines between levels.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'modal',
				title: 'Modal',
				group: 'components',
				lead: 'Dialogs with a backdrop and focus handling, at each size, for a question, a form, or a password shown one time.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'navbar',
				title: 'Navbar',
				group: 'components',
				lead: 'Responsive headers with a brand, links, and a toggler.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'navs-tabs',
				title: 'Navs and tabs',
				group: 'components',
				lead: 'Tab, pill, underline, and fill navigation with live panes, a sliding mark, counts, rows that scroll or fold, and tabs that close.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'offcanvas',
				title: 'Offcanvas',
				group: 'components',
				lead: 'Panels that slide in from each edge over a backdrop, and a sheet of actions.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'pagination',
				title: 'Pagination',
				group: 'components',
				lead: 'Page links at each size with active, disabled, and current states, pages left out, a page counter, and rows on demand.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'placeholders',
				title: 'Placeholders',
				group: 'components',
				lead: 'Loading placeholders with glow and wave animations, a block that loads or fails, and layouts of text, lists, tables, and products.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'popovers',
				title: 'Popovers',
				group: 'components',
				lead: 'Panels that a press opens beside a button, for details, a question, one field, a person, or a tour.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'progress',
				title: 'Progress',
				group: 'components',
				lead: 'Progress bars with labels, stripes, stacks, blocks, and goal marks, beside rings, a gauge, and the native progress element.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'meters',
				title: 'Meters',
				group: 'components',
				lead: 'Native meter elements that show a measurement within a known range.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'scrollspy',
				title: 'Scrollspy',
				group: 'components',
				lead: 'Navigation that follows the visible section of a scrolling region.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'spinners',
				title: 'Spinners',
				group: 'components',
				lead: 'Border and grow spinners at each size, a working line that names each phase, and a loader that covers a page.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'toasts',
				title: 'Toasts',
				group: 'components',
				lead: 'Short messages that show over the page, with a header, a color, an avatar, an Undo, or the time left.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'toast-queue',
				title: 'Toast queue',
				group: 'components',
				lead: 'A stack that limits, counts, and pauses its toasts, holds them behind a dialog, and stands at any edge of the window.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'tooltips',
				title: 'Tooltips',
				group: 'components',
				lead: 'Short labels that open on hover and focus, for a control, an icon, or a name that its column cuts.',
				kind: 'veneer-engine',
			}),
			Object.freeze({
				id: 'conversation',
				title: 'Conversation',
				group: 'components',
				lead: 'A thread of questions and answers, a chat, and comments, each composed from stock and Veneer classes.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'notification-center',
				title: 'Notification center',
				group: 'components',
				lead: 'A bell that counts the unread, a page of notifications with a filter, and requests answered in place.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'todo-list',
				title: 'Task list',
				group: 'components',
				lead: 'A list of tasks to add, check, rename, filter, and delete, with an Undo after each delete.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'page-headers',
				title: 'Page headers',
				group: 'components',
				lead: 'Site headers with a centered name, two decks, a wide search, or icon controls, and the footers that close a page.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'sidebars',
				title: 'Sidebars',
				group: 'components',
				lead: 'Sidebars for an application, its settings, and a rail, one element at every width.',
				kind: 'bootstrap-class',
			}),
		]),
	}),
	Object.freeze({
		id: 'blocks',
		title: 'Page blocks',
		lead: 'Whole parts of a page, composed from the classes and the engines of the sections before them.',
		icon: 'window-stack',
		sections: Object.freeze([
			Object.freeze({
				id: 'heroes',
				title: 'Heroes',
				group: 'blocks',
				lead: 'The opening of a page: a centered heading with its actions, a sign-up field, a picture, or a phone.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'page-sections',
				title: 'Page sections',
				group: 'blocks',
				lead: 'Bands that follow the opening: picture rows, steps, large figures, customer names, linked features, and a closing call to action.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'bento-grid',
				title: 'Bento grid',
				group: 'blocks',
				lead: 'Tiles of different sizes in a grid that follows the width of its container.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'testimonials',
				title: 'Testimonials',
				group: 'blocks',
				lead: 'Customer quotes with a name, a role, and a company, as a large quote, a row of cards, or a wall.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'pricing',
				title: 'Pricing',
				group: 'blocks',
				lead: 'Prices on a page: one plan alone, plans whose features line up, and a price list of services.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'cart',
				title: 'Cart',
				group: 'blocks',
				lead: 'A cart on a page and in a drawer, a checkout on one page, and the invoice that follows.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'newsletter',
				title: 'Newsletter',
				group: 'blocks',
				lead: 'A sign-up for a newsletter as a bar, a card, a topic picker, or a prompt, confirmed in its place.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'prelaunch',
				title: 'Prelaunch',
				group: 'blocks',
				lead: 'The page that stands in before a launch or during maintenance, with its dates in numerals.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'error-pages',
				title: 'Error pages',
				group: 'blocks',
				lead: 'Pages for a missing address, a refused visit, and a fault, each with its facts and the ways onward.',
				kind: 'bootstrap-class',
			}),
		]),
	}),
	Object.freeze({
		id: 'helpers',
		title: 'Helpers',
		lead: 'Single classes for common patterns.',
		icon: 'puzzle',
		sections: Object.freeze([
			Object.freeze({
				id: 'clearfix',
				title: 'Clearfix',
				group: 'helpers',
				lead: 'A container that clears the floats inside it.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'color-background',
				title: 'Color and background',
				group: 'helpers',
				lead: 'Background colors paired with a contrasting text color.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'colored-links',
				title: 'Colored links',
				group: 'helpers',
				lead: 'Links in each theme color, underline styles, and marks for outside and opened links.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'focus-ring',
				title: 'Focus ring',
				group: 'helpers',
				lead: 'A visible focus ring in each theme color.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'icon-link',
				title: 'Icon link',
				group: 'helpers',
				lead: 'Links with a leading or trailing icon, and one that saves a file.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'position-helpers',
				title: 'Position helpers',
				group: 'helpers',
				lead: 'Fixed and sticky positioning for headers and footers, clear of the edges of a phone screen.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'sticky-offset',
				title: 'Sticky offset',
				group: 'helpers',
				lead: 'Content, sticky parts, and scroll targets that clear a fixed banner at the height it renders.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'ratio',
				title: 'Ratio',
				group: 'helpers',
				lead: 'Frames that keep an aspect ratio around a picture, an embedded page, or an embedded document.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'stacks',
				title: 'Stacks',
				group: 'helpers',
				lead: 'Horizontal and vertical stacks with gaps, and wrapped rows with even lines.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'stretched-link',
				title: 'Stretched link',
				group: 'helpers',
				lead: 'A link whose hit area covers its containing block.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'text-truncation',
				title: 'Text truncation',
				group: 'helpers',
				lead: 'Text truncated to one line with an ellipsis, or capped at a count of lines with a button that opens it.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'vertical-rule',
				title: 'Vertical rule',
				group: 'helpers',
				lead: 'A vertical divider between inline items, and lines in the gaps of a row or a grid.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'visually-hidden',
				title: 'Visually hidden',
				group: 'helpers',
				lead: 'Content hidden from view and kept for assistive technology.',
				kind: 'bootstrap-class',
			}),
		]),
	}),
	Object.freeze({
		id: 'utilities',
		title: 'Utilities',
		lead: 'Single-purpose classes at every breakpoint.',
		icon: 'braces',
		sections: Object.freeze([
			Object.freeze({
				id: 'background',
				title: 'Background',
				group: 'utilities',
				lead: 'Background colors, subtle fills, gradients, and background opacity.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'borders',
				title: 'Borders',
				group: 'utilities',
				lead: 'Border opacity, widths, sides, colors, dashed style, and corner sizes on every corner and each side.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'colors',
				title: 'Colors',
				group: 'utilities',
				lead: 'Fixed and adaptive text colors, with text opacity utilities.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'display',
				title: 'Display',
				group: 'utilities',
				lead: 'Display values at the base, at each breakpoint, and for print.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'flex',
				title: 'Flex',
				group: 'utilities',
				lead: 'Flex direction, wrapping, alignment, growth, and order.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'float',
				title: 'Float',
				group: 'utilities',
				lead: 'Floats at the base and at each breakpoint.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'interactions',
				title: 'Interactions',
				group: 'utilities',
				lead: 'Text selection and pointer events.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'link-utilities',
				title: 'Link utilities',
				group: 'utilities',
				lead: 'Link opacity, underline color, underline opacity, and underline offset.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'object-fit',
				title: 'Object fit',
				group: 'utilities',
				lead: 'How an image fills its box at the base and at each breakpoint.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'opacity',
				title: 'Opacity',
				group: 'utilities',
				lead: 'Element opacity from transparent to opaque.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'overflow',
				title: 'Overflow',
				group: 'utilities',
				lead: 'Overflow behavior on both axes and on each axis alone.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'position-utilities',
				title: 'Position utilities',
				group: 'utilities',
				lead: 'Position values, edge offsets, and centering translations.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'resize',
				title: 'Resize',
				group: 'utilities',
				lead: 'Resize handles, a textarea that grows with its text, and a region that stops at a cap.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'shadows',
				title: 'Shadows',
				group: 'utilities',
				lead: 'Box shadows from none to large.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'sizing',
				title: 'Sizing',
				group: 'utilities',
				lead: 'Widths and heights relative to the parent and the viewport, with minimum-size resets and small-viewport heights.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'spacing',
				title: 'Spacing',
				group: 'utilities',
				lead: 'Margin, padding, and gap at the base and at each breakpoint.',
				kind: 'bootstrap-class',
				tabs: Object.freeze([
					'All sides',
					'Top',
					'Bottom',
					'Start',
					'End',
					'Horizontal',
					'Vertical',
					'Gap',
				]),
			}),
			Object.freeze({
				id: 'text',
				title: 'Text',
				group: 'utilities',
				lead: 'Text alignment, transform, decoration, wrapping, font style, line height, size, weight, family, and reset color.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'vertical-align',
				title: 'Vertical align',
				group: 'utilities',
				lead: 'Vertical alignment of inline content within its line.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'visibility',
				title: 'Visibility',
				group: 'utilities',
				lead: 'Visible and invisible elements that keep their layout space.',
				kind: 'bootstrap-class',
			}),
			Object.freeze({
				id: 'z-index',
				title: 'Z-index',
				group: 'utilities',
				lead: 'Stacking order of overlapping positioned elements.',
				kind: 'bootstrap-class',
			}),
		]),
	}),
	Object.freeze({
		id: 'platform',
		title: 'Platform',
		lead: 'Browser abilities Bootstrap leaves out: clipboard copy, fullscreen, print, and wake lock.',
		icon: 'cpu',
		sections: Object.freeze([
			Object.freeze({
				id: 'clipboard-copy',
				title: 'Clipboard copy',
				group: 'platform',
				lead: 'Buttons that copy a text block, a field value, a note, a table, or a picture and report the result.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'fullscreen',
				title: 'Fullscreen',
				group: 'platform',
				lead: 'A button that expands any element to fill the screen and returns on the same control.',
				kind: 'native',
			}),
			Object.freeze({
				id: 'print',
				title: 'Print',
				group: 'platform',
				lead: 'A button that prints one sheet alone, the page breaks inside it, and a form made for paper.',
				kind: 'veneer-class',
			}),
			Object.freeze({
				id: 'wake-lock',
				title: 'Wake lock',
				group: 'platform',
				lead: 'A switch that keeps the screen awake and explains every refusal.',
				kind: 'native',
			}),
		]),
	}),
])

/** Lists reference destinations by flattening the ordered rail groups. */
export const SECTIONS: readonly Section[] = Object.freeze(
	GROUPS.filter((group) => !group.area).flatMap((group) => group.sections),
)

/**
 * Routes every Bootstrap registry class and every Veneer utility class to one section, in match order.
 *
 * @remarks
 * A row matches a name equal to its prefix or followed by a hyphen, and a row with `values` only
 * the names whose value it lists. The first matching row owns the name, so a narrower row precedes
 * the broader one it would otherwise lose to (`btn-check` before `btn`, `row-gap` before `row`,
 * `link-underline-opacity` before `link-underline`, the border widths before the subtle border
 * colors). A row with a template generates one matrix titled for its concept; a row without one
 * leaves the name to its section's fragment.
 *
 * @example
 * ```ts
 * OWNERSHIP.find((owner) => owner.prefix === 'btn-check')?.section // 'checks-radios'
 * ```
 */
export const OWNERSHIP: readonly Owner[] = Object.freeze([
	Object.freeze({ prefix: 'form-control-code', section: 'code-field' }),
	Object.freeze({ prefix: 'form-rating', section: 'star-rating' }),
	Object.freeze({ prefix: 'rating', section: 'star-rating' }),
	Object.freeze({ prefix: 'form-swatch', section: 'color-swatches' }),
	Object.freeze({ prefix: 'form-rule', section: 'password-fields' }),
	Object.freeze({ prefix: 'form-control-flush', section: 'flush-controls' }),
	Object.freeze({ prefix: 'steps', section: 'steps-timeline' }),
	Object.freeze({ prefix: 'timeline', section: 'steps-timeline' }),
	Object.freeze({ prefix: 'tree-lines', section: 'tree' }),
	Object.freeze({ prefix: 'org-chart', section: 'tree' }),
	Object.freeze({ prefix: 'table-schedule', section: 'schedule' }),
	Object.freeze({ prefix: 'chart', section: 'charts' }),
	Object.freeze({ prefix: 'image-compare', section: 'image-compare' }),
	Object.freeze({ prefix: 'video-caption', section: 'media-player' }),
	// A script writes `paper-alone` for the time of a print, so no markup shows it.
	Object.freeze({ prefix: 'paper-links', section: 'print' }),
	Object.freeze({ prefix: 'break', section: 'print' }),
	Object.freeze({ prefix: 'status-dot', section: 'status-dots' }),
	Object.freeze({ prefix: 'status-tooltip', section: 'tags-input' }),
	Object.freeze({ prefix: 'touch-target', section: 'environments' }),
	Object.freeze({ prefix: 'avatar', section: 'avatars' }),
	Object.freeze({ prefix: 'keycap', section: 'keycaps' }),
	Object.freeze({ prefix: 'syntax', section: 'syntax' }),
	Object.freeze({ prefix: 'prose', section: 'rich-text' }),
	Object.freeze({ prefix: 'chip', section: 'tags-input' }),
	Object.freeze({ prefix: 'tags', section: 'tags-input' }),
	Object.freeze({ prefix: 'drop-zone', section: 'file-drop' }),
	Object.freeze({ prefix: 'container', section: 'containers' }),
	Object.freeze({ prefix: 'pane', section: 'containers' }),
	Object.freeze({ prefix: 'row-cols-pane', section: 'containers' }),
	Object.freeze({ prefix: 'row-cols-fit', section: 'card' }),
	Object.freeze({ prefix: 'bento', section: 'bento-grid' }),
	Object.freeze({ prefix: 'calendar', section: 'calendar' }),
	Object.freeze({
		prefix: 'row-gap',
		section: 'spacing',
		template: 'stack',
		title: 'Row gap',
		tab: 'Gap',
	}),
	Object.freeze({
		prefix: 'row-cols',
		section: 'grid',
		template: 'row',
		title: 'Row columns',
	}),
	Object.freeze({
		prefix: 'row',
		section: 'grid',
		template: 'row',
		title: 'Row',
	}),
	Object.freeze({ prefix: 'col-form-label', section: 'form-layout' }),
	Object.freeze({
		prefix: 'col',
		section: 'columns',
		template: 'column',
		title: 'Column widths',
	}),
	Object.freeze({
		prefix: 'offset',
		section: 'columns',
		template: 'offset',
		title: 'Column offsets',
	}),
	Object.freeze({
		prefix: 'g',
		section: 'gutters',
		template: 'gutter',
		title: 'Gutters on both axes',
	}),
	Object.freeze({
		prefix: 'gx',
		section: 'gutters',
		template: 'gutter',
		title: 'Horizontal gutters',
	}),
	Object.freeze({
		prefix: 'gy',
		section: 'gutters',
		template: 'gutter',
		title: 'Vertical gutters',
	}),
	Object.freeze({ prefix: 'h1', section: 'typography' }),
	Object.freeze({ prefix: 'h2', section: 'typography' }),
	Object.freeze({ prefix: 'h3', section: 'typography' }),
	Object.freeze({ prefix: 'h4', section: 'typography' }),
	Object.freeze({ prefix: 'h5', section: 'typography' }),
	Object.freeze({ prefix: 'h6', section: 'typography' }),
	Object.freeze({ prefix: 'display', section: 'typography' }),
	Object.freeze({ prefix: 'lead', section: 'typography' }),
	Object.freeze({ prefix: 'small', section: 'typography' }),
	Object.freeze({ prefix: 'mark', section: 'typography' }),
	Object.freeze({ prefix: 'initialism', section: 'typography' }),
	Object.freeze({ prefix: 'blockquote', section: 'typography' }),
	Object.freeze({ prefix: 'list-unstyled', section: 'typography' }),
	Object.freeze({ prefix: 'list-inline', section: 'typography' }),
	Object.freeze({ prefix: 'list-check', section: 'typography' }),
	Object.freeze({ prefix: 'list-dash', section: 'typography' }),
	Object.freeze({ prefix: 'list-multilevel', section: 'typography' }),
	Object.freeze({ prefix: 'font-tabular', section: 'typography' }),
	Object.freeze({ prefix: 'font-slashed', section: 'typography' }),
	Object.freeze({ prefix: 'font-small', section: 'typography' }),
	Object.freeze({ prefix: 'font-ligatures', section: 'typography' }),
	Object.freeze({ prefix: 'text-balance', section: 'typography' }),
	Object.freeze({ prefix: 'text-pretty', section: 'typography' }),
	Object.freeze({ prefix: 'text-trim', section: 'typography' }),
	Object.freeze({ prefix: 'text-fit', section: 'typography' }),
	Object.freeze({ prefix: 'text-indent-hanging', section: 'typography' }),
	Object.freeze({ prefix: 'hyphens', section: 'typography' }),
	Object.freeze({ prefix: 'columns', section: 'typography' }),
	Object.freeze({ prefix: 'column-span', section: 'typography' }),
	Object.freeze({ prefix: 'box-decoration', section: 'typography' }),
	Object.freeze({ prefix: 'text-upright', section: 'writing-systems' }),
	Object.freeze({ prefix: 'text-emphasis', section: 'writing-systems' }),
	Object.freeze({ prefix: 'writing-mode', section: 'writing-systems' }),
	Object.freeze({ prefix: 'img', section: 'images' }),
	Object.freeze({ prefix: 'object-position', section: 'images' }),
	Object.freeze({ prefix: 'image-rendering', section: 'images' }),
	Object.freeze({ prefix: 'table', section: 'tables' }),
	Object.freeze({ prefix: 'caption', section: 'tables' }),
	Object.freeze({ prefix: 'figure', section: 'figures' }),
	Object.freeze({ prefix: 'form-control', section: 'form-controls' }),
	Object.freeze({ prefix: 'form-label', section: 'form-controls' }),
	Object.freeze({ prefix: 'form-text', section: 'form-controls' }),
	Object.freeze({ prefix: 'appearance', section: 'form-controls' }),
	Object.freeze({ prefix: 'form-select', section: 'select' }),
	Object.freeze({ prefix: 'form-check', section: 'checks-radios' }),
	Object.freeze({ prefix: 'form-switch', section: 'checks-radios' }),
	Object.freeze({ prefix: 'btn-check', section: 'checks-radios' }),
	Object.freeze({ prefix: 'form-range', section: 'range' }),
	Object.freeze({ prefix: 'range-vertical', section: 'range' }),
	Object.freeze({ prefix: 'input-group', section: 'input-group' }),
	Object.freeze({ prefix: 'form-floating', section: 'floating-labels' }),
	Object.freeze({ prefix: 'valid', section: 'validation' }),
	Object.freeze({ prefix: 'invalid', section: 'validation' }),
	Object.freeze({ prefix: 'is', section: 'validation' }),
	Object.freeze({ prefix: 'was-validated', section: 'validation' }),
	Object.freeze({ prefix: 'has-validation', section: 'validation' }),
	Object.freeze({ prefix: 'accordion', section: 'accordion' }),
	Object.freeze({ prefix: 'alert', section: 'alerts' }),
	Object.freeze({ prefix: 'callout', section: 'alerts' }),
	Object.freeze({ prefix: 'badge', section: 'badge' }),
	Object.freeze({ prefix: 'breadcrumb', section: 'breadcrumb' }),
	Object.freeze({ prefix: 'btn-close', section: 'close-button' }),
	Object.freeze({ prefix: 'btn-group', section: 'button-group' }),
	Object.freeze({ prefix: 'btn-toolbar', section: 'button-group' }),
	Object.freeze({ prefix: 'btn', section: 'buttons' }),
	Object.freeze({ prefix: 'disabled', section: 'buttons' }),
	Object.freeze({ prefix: 'card', section: 'card' }),
	Object.freeze({ prefix: 'carousel', section: 'carousel' }),
	Object.freeze({ prefix: 'scroll-snap', section: 'carousel' }),
	Object.freeze({ prefix: 'collapse', section: 'collapse' }),
	Object.freeze({ prefix: 'dropdown', section: 'dropdowns' }),
	Object.freeze({ prefix: 'dropup', section: 'dropdowns' }),
	Object.freeze({ prefix: 'dropend', section: 'dropdowns' }),
	Object.freeze({ prefix: 'dropstart', section: 'dropdowns' }),
	Object.freeze({ prefix: 'list-group-subgrid', section: 'pricing' }),
	Object.freeze({ prefix: 'list-group', section: 'list-group' }),
	Object.freeze({ prefix: 'content-visibility', section: 'list-group' }),
	Object.freeze({ prefix: 'reading-flow', section: 'focus-management' }),
	Object.freeze({ prefix: 'modal', section: 'modal' }),
	Object.freeze({ prefix: 'navbar', section: 'navbar' }),
	Object.freeze({ prefix: 'nav', section: 'navs-tabs' }),
	Object.freeze({ prefix: 'tab', section: 'navs-tabs' }),
	Object.freeze({ prefix: 'offcanvas', section: 'offcanvas' }),
	Object.freeze({ prefix: 'pagination', section: 'pagination' }),
	Object.freeze({ prefix: 'page', section: 'pagination' }),
	Object.freeze({ prefix: 'placeholder', section: 'placeholders' }),
	Object.freeze({ prefix: 'popover', section: 'popovers' }),
	Object.freeze({ prefix: 'bs-popover', section: 'popovers' }),
	Object.freeze({ prefix: 'progress', section: 'progress' }),
	Object.freeze({ prefix: 'spinner', section: 'spinners' }),
	Object.freeze({ prefix: 'toast', section: 'toasts' }),
	Object.freeze({ prefix: 'tooltip', section: 'tooltips' }),
	Object.freeze({ prefix: 'bs-tooltip', section: 'tooltips' }),
	Object.freeze({ prefix: 'clearfix', section: 'clearfix' }),
	Object.freeze({ prefix: 'text-bg', section: 'color-background' }),
	Object.freeze({
		prefix: 'link-opacity',
		section: 'link-utilities',
		template: 'link',
		title: 'Link opacity',
	}),
	Object.freeze({
		prefix: 'link-underline-opacity',
		section: 'link-utilities',
		template: 'link',
		title: 'Underline opacity',
	}),
	Object.freeze({
		prefix: 'link-offset',
		section: 'link-utilities',
		template: 'link',
		title: 'Underline offset',
	}),
	Object.freeze({ prefix: 'link-underline-dotted', section: 'colored-links' }),
	Object.freeze({ prefix: 'link-underline-thick', section: 'colored-links' }),
	Object.freeze({
		prefix: 'link-underline',
		section: 'link-utilities',
		template: 'link',
		title: 'Underline colors',
	}),
	Object.freeze({ prefix: 'link', section: 'colored-links' }),
	Object.freeze({ prefix: 'focus-ring', section: 'focus-ring' }),
	Object.freeze({ prefix: 'icon-link', section: 'icon-link' }),
	Object.freeze({ prefix: 'bi', section: 'icon-link' }),
	Object.freeze({ prefix: 'fixed', section: 'position-helpers' }),
	// Each Veneer sticky class routes by its whole name, ahead of Bootstrap's sticky helpers.
	Object.freeze({ prefix: 'sticky-below', section: 'sticky-offset' }),
	Object.freeze({ prefix: 'sticky-sm-below', section: 'sticky-offset' }),
	Object.freeze({ prefix: 'sticky-md-below', section: 'sticky-offset' }),
	Object.freeze({ prefix: 'sticky-lg-below', section: 'sticky-offset' }),
	Object.freeze({ prefix: 'sticky-xl-below', section: 'sticky-offset' }),
	Object.freeze({ prefix: 'sticky-xxl-below', section: 'sticky-offset' }),
	Object.freeze({ prefix: 'sticky-offset', section: 'sticky-offset' }),
	Object.freeze({ prefix: 'sticky-target', section: 'sticky-offset' }),
	Object.freeze({ prefix: 'sticky-raised', section: 'sticky-offset' }),
	Object.freeze({ prefix: 'sticky', section: 'position-helpers' }),
	Object.freeze({ prefix: 'ratio', section: 'ratio' }),
	Object.freeze({ prefix: 'flex-wrap-balance', section: 'stacks' }),
	Object.freeze({ prefix: 'hstack', section: 'stacks' }),
	Object.freeze({ prefix: 'vstack', section: 'stacks' }),
	Object.freeze({ prefix: 'stretched-link', section: 'stretched-link' }),
	Object.freeze({ prefix: 'hit-area', section: 'stretched-link' }),
	Object.freeze({ prefix: 'text-truncate', section: 'text-truncation' }),
	Object.freeze({ prefix: 'vr', section: 'vertical-rule' }),
	Object.freeze({ prefix: 'gap-rule', section: 'vertical-rule' }),
	Object.freeze({ prefix: 'scrollbar', section: 'log-tail' }),
	Object.freeze({ prefix: 'visually-hidden', section: 'visually-hidden' }),
	Object.freeze({
		prefix: 'bg-opacity',
		section: 'background',
		template: 'tint',
		title: 'Background opacity',
	}),
	Object.freeze({
		prefix: 'bg',
		values: Object.freeze(['page']),
		section: 'background',
		template: 'swatch',
		title: 'Page color',
	}),
	Object.freeze({
		prefix: 'bg',
		values: Object.freeze(['purple-subtle']),
		section: 'background',
		template: 'swatch',
		title: 'Purple background',
	}),
	Object.freeze({
		prefix: 'bg',
		section: 'background',
		template: 'swatch',
		title: 'Background colors',
	}),
	Object.freeze({
		prefix: 'border-dashed',
		section: 'borders',
		template: 'edge',
		title: 'Dashed borders',
	}),
	Object.freeze({
		prefix: 'border-opacity',
		section: 'borders',
		template: 'stroke',
		title: 'Border opacity',
	}),
	Object.freeze({
		prefix: 'border',
		values: Object.freeze(['1', '2', '3', '4', '5']),
		section: 'borders',
		template: 'edge',
		title: 'Border widths',
	}),
	Object.freeze({
		prefix: 'border',
		values: Object.freeze([
			'',
			'0',
			'top',
			'top-0',
			'end',
			'end-0',
			'bottom',
			'bottom-0',
			'start',
			'start-0',
		]),
		section: 'borders',
		template: 'edge',
		title: 'Border sides',
	}),
	Object.freeze({
		prefix: 'border',
		values: Object.freeze([
			'primary',
			'secondary',
			'success',
			'danger',
			'warning',
			'info',
			'light',
			'dark',
			'black',
			'white',
		]),
		section: 'borders',
		template: 'edge',
		title: 'Fixed border colors',
	}),
	Object.freeze({
		prefix: 'border',
		values: Object.freeze(['purple-subtle']),
		section: 'borders',
		template: 'edge',
		title: 'Purple border',
	}),
	Object.freeze({
		prefix: 'border',
		section: 'borders',
		template: 'edge',
		title: 'Subtle border colors',
	}),
	Object.freeze({
		prefix: 'rounded',
		values: Object.freeze(['', '0', '1', '2', '3', '4', '5', 'circle', 'pill']),
		section: 'borders',
		template: 'corner',
		title: 'Corner sizes',
	}),
	Object.freeze({
		prefix: 'rounded-top',
		section: 'borders',
		template: 'corner',
		title: 'Top corners',
	}),
	Object.freeze({
		prefix: 'rounded-end',
		section: 'borders',
		template: 'corner',
		title: 'End corners',
	}),
	Object.freeze({
		prefix: 'rounded-bottom',
		section: 'borders',
		template: 'corner',
		title: 'Bottom corners',
	}),
	Object.freeze({
		prefix: 'rounded-start',
		section: 'borders',
		template: 'corner',
		title: 'Start corners',
	}),
	Object.freeze({
		prefix: 'd',
		section: 'display',
		template: 'display',
		title: 'Display values',
	}),
	Object.freeze({
		prefix: 'flex',
		values: Object.freeze(['row', 'row-reverse', 'column', 'column-reverse']),
		section: 'flex',
		template: 'container',
		title: 'Flex direction',
	}),
	Object.freeze({
		prefix: 'flex',
		values: Object.freeze(['wrap', 'nowrap', 'wrap-reverse']),
		section: 'flex',
		template: 'wrap',
		title: 'Flex wrap',
	}),
	Object.freeze({
		prefix: 'flex',
		section: 'flex',
		template: 'item',
		title: 'Grow, shrink, and fill',
	}),
	Object.freeze({
		prefix: 'justify-content',
		section: 'flex',
		template: 'container',
		title: 'Justify content',
	}),
	Object.freeze({
		prefix: 'align-items',
		section: 'flex',
		template: 'container',
		title: 'Align items',
	}),
	Object.freeze({
		prefix: 'align-content',
		section: 'flex',
		template: 'wrap',
		title: 'Align content',
	}),
	Object.freeze({
		prefix: 'align-self',
		section: 'flex',
		template: 'item',
		title: 'Align self',
	}),
	Object.freeze({
		prefix: 'order',
		section: 'flex',
		template: 'item',
		title: 'Order',
	}),
	Object.freeze({
		prefix: 'float',
		section: 'float',
		template: 'float',
		title: 'Float values',
	}),
	Object.freeze({ prefix: 'user-select', section: 'interactions' }),
	Object.freeze({ prefix: 'pe-none', section: 'interactions' }),
	Object.freeze({ prefix: 'pe-auto', section: 'interactions' }),
	Object.freeze({ prefix: 'resize', section: 'resize' }),
	Object.freeze({ prefix: 'field-sizing', section: 'resize' }),
	Object.freeze({
		prefix: 'object-fit',
		section: 'object-fit',
		template: 'image',
		title: 'Object fit values',
	}),
	Object.freeze({
		prefix: 'opacity',
		section: 'opacity',
		template: 'tint',
		title: 'Opacity values',
	}),
	Object.freeze({
		prefix: 'overflow',
		values: Object.freeze(['auto', 'hidden', 'visible', 'scroll']),
		section: 'overflow',
		template: 'scroll',
		title: 'Both axes',
	}),
	Object.freeze({
		prefix: 'overflow-x',
		values: Object.freeze(['auto', 'hidden', 'visible', 'scroll']),
		section: 'overflow',
		template: 'scroll',
		title: 'Horizontal axis',
	}),
	Object.freeze({
		prefix: 'overflow-y',
		values: Object.freeze(['auto', 'hidden', 'visible', 'scroll']),
		section: 'overflow',
		template: 'scroll',
		title: 'Vertical axis',
	}),
	Object.freeze({ prefix: 'position', section: 'position-utilities' }),
	Object.freeze({ prefix: 'top', section: 'position-utilities' }),
	Object.freeze({ prefix: 'bottom', section: 'position-utilities' }),
	Object.freeze({ prefix: 'start', section: 'position-utilities' }),
	Object.freeze({ prefix: 'end', section: 'position-utilities' }),
	Object.freeze({ prefix: 'translate', section: 'position-utilities' }),
	Object.freeze({
		prefix: 'shadow',
		section: 'shadows',
		template: 'raise',
		title: 'Shadow sizes',
	}),
	Object.freeze({
		prefix: 'w',
		section: 'sizing',
		template: 'size',
		title: 'Width',
	}),
	Object.freeze({
		prefix: 'h',
		section: 'sizing',
		template: 'size',
		title: 'Height',
	}),
	Object.freeze({
		prefix: 'mw',
		section: 'sizing',
		template: 'size',
		title: 'Maximum width',
	}),
	Object.freeze({
		prefix: 'mh',
		section: 'sizing',
		template: 'size',
		title: 'Maximum height',
	}),
	Object.freeze({
		prefix: 'vw',
		section: 'sizing',
		template: 'size',
		title: 'Viewport width',
	}),
	Object.freeze({
		prefix: 'vh',
		section: 'sizing',
		template: 'size',
		title: 'Viewport height',
	}),
	Object.freeze({
		prefix: 'min',
		values: Object.freeze(['vw-100', 'vh-100']),
		section: 'sizing',
		template: 'size',
		title: 'Minimum viewport size',
	}),
	Object.freeze({
		prefix: 'svh',
		section: 'sizing',
		template: 'viewport',
		title: 'Small viewport height',
	}),
	Object.freeze({
		prefix: 'min-w',
		section: 'sizing',
		template: 'floor',
		title: 'Minimum width',
	}),
	Object.freeze({
		prefix: 'min-h',
		section: 'sizing',
		template: 'size',
		title: 'Minimum height',
	}),
	Object.freeze({
		prefix: 'max-svh',
		section: 'sizing',
		template: 'viewport',
		title: 'Maximum small viewport height',
	}),
	Object.freeze({
		prefix: 'm',
		section: 'spacing',
		template: 'margin',
		title: 'Margin on every side',
		tab: 'All sides',
	}),
	Object.freeze({
		prefix: 'mt',
		section: 'spacing',
		template: 'margin',
		title: 'Top margin',
		tab: 'Top',
	}),
	Object.freeze({
		prefix: 'mb',
		section: 'spacing',
		template: 'margin',
		title: 'Bottom margin',
		tab: 'Bottom',
	}),
	Object.freeze({
		prefix: 'ms',
		section: 'spacing',
		template: 'margin',
		title: 'Start margin',
		tab: 'Start',
	}),
	Object.freeze({
		prefix: 'me',
		section: 'spacing',
		template: 'margin',
		title: 'End margin',
		tab: 'End',
	}),
	Object.freeze({
		prefix: 'mx',
		section: 'spacing',
		template: 'margin',
		title: 'Horizontal margin',
		tab: 'Horizontal',
	}),
	Object.freeze({
		prefix: 'my',
		section: 'spacing',
		template: 'margin',
		title: 'Vertical margin',
		tab: 'Vertical',
	}),
	Object.freeze({
		prefix: 'p',
		section: 'spacing',
		template: 'padding',
		title: 'Padding on every side',
		tab: 'All sides',
	}),
	Object.freeze({
		prefix: 'pt',
		section: 'spacing',
		template: 'padding',
		title: 'Top padding',
		tab: 'Top',
	}),
	Object.freeze({
		prefix: 'pb',
		section: 'spacing',
		template: 'padding',
		title: 'Bottom padding',
		tab: 'Bottom',
	}),
	Object.freeze({
		prefix: 'ps',
		section: 'spacing',
		template: 'padding',
		title: 'Start padding',
		tab: 'Start',
	}),
	Object.freeze({
		prefix: 'pe',
		section: 'spacing',
		template: 'padding',
		title: 'End padding',
		tab: 'End',
	}),
	Object.freeze({
		prefix: 'px',
		section: 'spacing',
		template: 'padding',
		title: 'Horizontal padding',
		tab: 'Horizontal',
	}),
	Object.freeze({
		prefix: 'py',
		section: 'spacing',
		template: 'padding',
		title: 'Vertical padding',
		tab: 'Vertical',
	}),
	Object.freeze({
		prefix: 'gap',
		section: 'spacing',
		template: 'container',
		title: 'Gap',
		tab: 'Gap',
	}),
	Object.freeze({
		prefix: 'column-gap',
		section: 'spacing',
		template: 'container',
		title: 'Column gap',
		tab: 'Gap',
	}),
	Object.freeze({
		prefix: 'text',
		values: Object.freeze(['start', 'center', 'end']),
		section: 'text',
		template: 'align',
		title: 'Text alignment',
	}),
	Object.freeze({
		prefix: 'text',
		values: Object.freeze(['lowercase', 'uppercase', 'capitalize']),
		section: 'text',
		template: 'text',
		title: 'Text transform',
	}),
	Object.freeze({
		prefix: 'text-decoration',
		section: 'text',
		template: 'text',
		title: 'Text decoration',
	}),
	Object.freeze({
		prefix: 'text',
		values: Object.freeze(['wrap', 'nowrap', 'pre-wrap', 'break']),
		section: 'text',
		template: 'prose',
		title: 'Wrapping and breaking',
	}),
	Object.freeze({
		prefix: 'fst',
		section: 'text',
		template: 'text',
		title: 'Font styles',
	}),
	Object.freeze({
		prefix: 'text-opacity',
		section: 'colors',
		template: 'tone',
		title: 'Text opacity',
	}),
	Object.freeze({
		prefix: 'lh',
		section: 'text',
		template: 'text',
		title: 'Line heights',
	}),
	Object.freeze({
		prefix: 'min',
		values: Object.freeze(['lh-1', 'lh-2', 'lh-3']),
		section: 'text',
		template: 'text',
		title: 'Line reservation',
	}),
	Object.freeze({
		prefix: 'max-lh',
		section: 'text',
		template: 'text',
		title: 'Line cap',
	}),

	Object.freeze({
		prefix: 'fs',
		section: 'text',
		template: 'text',
		title: 'Font sizes',
	}),
	Object.freeze({
		prefix: 'fw',
		section: 'text',
		template: 'text',
		title: 'Font weights',
	}),
	Object.freeze({
		prefix: 'text',
		values: Object.freeze(['reset']),
		section: 'text',
		template: 'text',
		title: 'Reset color',
	}),
	Object.freeze({
		prefix: 'text',
		values: Object.freeze([
			'primary',
			'secondary',
			'success',
			'danger',
			'warning',
			'info',
			'light',
			'dark',
			'black',
			'black-50',
			'white',
			'white-50',
		]),
		section: 'colors',
		template: 'text',
		title: 'Fixed text colors',
	}),
	Object.freeze({
		prefix: 'text',
		values: Object.freeze(['purple-emphasis']),
		section: 'colors',
		template: 'text',
		title: 'Purple text',
	}),
	Object.freeze({
		prefix: 'text',
		section: 'colors',
		template: 'text',
		title: 'Adaptive text colors',
	}),
	Object.freeze({
		prefix: 'font',
		section: 'text',
		template: 'text',
		title: 'Font family',
	}),
	Object.freeze({
		prefix: 'align',
		section: 'vertical-align',
		template: 'inline',
		title: 'Vertical alignment',
	}),
	Object.freeze({ prefix: 'visible', section: 'visibility' }),
	Object.freeze({ prefix: 'invisible', section: 'visibility' }),
	Object.freeze({ prefix: 'z', section: 'z-index' }),
	Object.freeze({ prefix: 'active', section: 'state-classes' }),
	Object.freeze({ prefix: 'collapsed', section: 'state-classes' }),
	Object.freeze({ prefix: 'collapsing', section: 'state-classes' }),
	Object.freeze({ prefix: 'fade', section: 'state-classes' }),
	Object.freeze({ prefix: 'hiding', section: 'state-classes' }),
	Object.freeze({ prefix: 'pointer-event', section: 'state-classes' }),
	Object.freeze({ prefix: 'show', section: 'state-classes' }),
	Object.freeze({ prefix: 'showing', section: 'state-classes' }),
])

/**
 * Lists the specimen shapes that show the class they carry as their text.
 *
 * @remarks
 * A matrix of one of these shapes with no infix column hides its Value column below the `sm`
 * breakpoint, because each specimen already reads its whole class name. The `viewport` matrix has
 * no Value column, because it heads each bar with its value.
 *
 * @example
 * ```ts
 * NAMED_TEMPLATES.has('edge') // true
 * ```
 */
export const NAMED_TEMPLATES: ReadonlySet<Template> = new Set<Template>([
	'edge',
	'stroke',
	'corner',
	'raise',
	'link',
	'size',
	'floor',
	'text',
	'tone',
	'inline',
	'column',
	'offset',
	'viewport',
])

/**
 * Lists the specimen shapes whose fluid grid columns need a minimum matrix cell width.
 *
 * @remarks
 * Padded matrix headings keep these shapes wide enough for their bordered number chips.
 *
 * @example
 * ```ts
 * FLUID_TEMPLATES.has('gutter') // true
 * ```
 */
export const FLUID_TEMPLATES: ReadonlySet<Template> = new Set<Template>(['row', 'gutter'])

/**
 * Names the section whose body opens with the engine table.
 *
 * @example
 * ```ts
 * SECTIONS.some((section) => section.id === ENGINE_SECTION) // true
 * ```
 */
export const ENGINE_SECTION = 'state-classes'

/**
 * Lists each Bootstrap JavaScript module with the registry classes it writes, the sections that
 * show those states, and what Veneer's engine adds for it.
 *
 * @remarks
 * The union of every row's `classes` equals the registry classes `tests/fixtures/bootstrap/engine.json`
 * records as written. That fixture cites one witness site per class, so a row's attribution reads
 * Bootstrap's module sources rather than that fixture: `tooltip.js` writes the placement class for
 * popovers too, and the backdrop and swipe utilities write for the modal, offcanvas, and carousel.
 * The Lock, Placement, and Hold rows name engine modules that write inline values and attributes
 * rather than registry classes, so their `classes` are empty.
 *
 * @example
 * ```ts
 * ENGINE_ROWS.find((row) => row.module === 'Button')?.classes // ['active']
 * ```
 */
export const ENGINE_ROWS: readonly EngineRow[] = Object.freeze([
	Object.freeze({
		module: 'Alert',
		classes: Object.freeze(['fade', 'show']),
		sections: Object.freeze(['alerts']),
		adds: 'Removes show to fade a dismissed alert out, then removes the alert.',
	}),
	Object.freeze({
		module: 'Button',
		classes: Object.freeze(['active']),
		sections: Object.freeze(['buttons']),
		adds: 'Toggles active and aria-pressed on a toggle button.',
	}),
	Object.freeze({
		module: 'Carousel',
		classes: Object.freeze([
			'active',
			'carousel-item-next',
			'carousel-item-prev',
			'carousel-item-start',
			'carousel-item-end',
		]),
		sections: Object.freeze(['carousel']),
		adds: 'Moves active between slides and adds the direction classes for the slide transition.',
	}),
	Object.freeze({
		module: 'Collapse',
		classes: Object.freeze(['collapse', 'collapsing', 'collapsed', 'show']),
		sections: Object.freeze(['collapse', 'accordion']),
		adds: 'Swaps collapse for collapsing while the size animates, sets show when open, and marks a closed trigger collapsed.',
	}),
	Object.freeze({
		module: 'Dropdown',
		classes: Object.freeze(['show']),
		sections: Object.freeze(['dropdowns', 'navbar']),
		adds: 'Adds show to the open menu and its toggle, and places the menu beside the toggle.',
	}),
	Object.freeze({
		module: 'Modal',
		classes: Object.freeze(['fade', 'show', 'modal-static']),
		sections: Object.freeze(['modal']),
		adds: 'Shows the dialog, adds modal-static while a static backdrop refuses a click, and adds modal-open to the body.',
	}),
	Object.freeze({
		module: 'Offcanvas',
		classes: Object.freeze(['show', 'showing', 'hiding']),
		sections: Object.freeze(['offcanvas']),
		adds: 'Adds showing and hiding while the panel slides, and show while it is open.',
	}),
	Object.freeze({
		module: 'Popover',
		classes: Object.freeze(['fade', 'show', 'bs-popover-auto']),
		sections: Object.freeze(['popovers']),
		adds: 'Inserts the popover, adds its placement class and show, and places it beside its trigger.',
	}),
	Object.freeze({
		module: 'Scrollspy',
		classes: Object.freeze(['active']),
		sections: Object.freeze(['scrollspy']),
		adds: 'Sets active on the link whose target section is in view.',
	}),
	Object.freeze({
		module: 'Tab',
		classes: Object.freeze(['active', 'fade', 'show']),
		sections: Object.freeze(['navs-tabs']),
		adds: 'Moves active between tabs and panes, and adds show to a fading pane.',
	}),
	Object.freeze({
		module: 'Toast',
		classes: Object.freeze(['fade', 'show', 'showing']),
		sections: Object.freeze(['toasts']),
		adds: 'Adds showing then show to open a toast, and hide while it closes.',
	}),
	Object.freeze({
		module: 'Tooltip',
		classes: Object.freeze(['fade', 'show', 'bs-tooltip-auto']),
		sections: Object.freeze(['tooltips']),
		adds: 'Inserts the tooltip, adds its placement class and show, and places it beside its trigger.',
	}),
	Object.freeze({
		module: 'Backdrop',
		classes: Object.freeze(['modal-backdrop', 'offcanvas-backdrop', 'fade', 'show']),
		sections: Object.freeze(['modal', 'offcanvas']),
		adds: 'Inserts the backdrop element behind a modal or offcanvas and fades it in with show.',
	}),
	Object.freeze({
		module: 'Swipe',
		classes: Object.freeze(['pointer-event']),
		sections: Object.freeze(['carousel']),
		adds: 'Adds pointer-event to a carousel that reads pointer swipes.',
	}),
	Object.freeze({
		module: 'Lock',
		classes: Object.freeze([]),
		sections: Object.freeze(['modal', 'offcanvas']),
		adds: 'Writes overflow and compensating padding inline on the body and on fixed content such as fixed-top, fixed-bottom, and is-fixed while a dialog or panel shows, and restores each value when the last one closes.',
	}),
	Object.freeze({
		module: 'Placement',
		classes: Object.freeze([]),
		sections: Object.freeze(['dropdowns', 'tooltips', 'popovers']),
		adds: 'Anchors the menu or tip to its trigger, flips it when it does not fit, and writes the side it resolved to data-popper-placement.',
	}),
	Object.freeze({
		module: 'Hold',
		classes: Object.freeze([]),
		sections: Object.freeze(['collapse', 'navs-tabs', 'carousel']),
		adds: 'Counts the owners of each class, attribute, and inline style the engine writes, and restores the original value when the last owner releases it.',
	}),
])

/**
 * Lists every published wire event map with the detail each hook carries and the hooks a handler can
 * cancel, in component order, for the Events reference table.
 *
 * @remarks
 * Each row takes its wire names from the map `@src/browser` publishes, so a renamed event renames
 * its row. A hook is cancelable when its `preventDefault` call stops the change the event announces;
 * the other hooks dispatch with nothing to stop.
 *
 * @example
 * ```ts
 * EVENT_ROWS.find((row) => row.component === 'Modal')?.cancelable // ['show', 'hide', 'hidePrevented']
 * ```
 */
export const EVENT_ROWS: readonly EventRow[] = Object.freeze([
	Object.freeze({
		component: 'Alert',
		events: BOOTSTRAP_ALERT_EVENTS,
		payload: Object.freeze({ close: 'None', closed: 'None' }),
		cancelable: Object.freeze(['close']),
	}),
	Object.freeze({
		component: 'Autocomplete',
		events: VENEER_AUTOCOMPLETE_EVENTS,
		payload: Object.freeze({
			select: 'option, value, label, by',
			query: 'query, signal',
			change: 'option, value, label, by',
			state: 'shown, current, count',
		}),
		cancelable: Object.freeze(['select']),
	}),
	Object.freeze({
		component: 'Button',
		events: BOOTSTRAP_BUTTON_EVENTS,
		payload: Object.freeze({ toggle: 'active' }),
		cancelable: Object.freeze([]),
	}),
	Object.freeze({
		component: 'Calendar',
		events: VENEER_CALENDAR_EVENTS,
		payload: Object.freeze({
			select: 'value',
			change: 'value, partial',
			refuse: 'value, day',
			view: 'month',
		}),
		cancelable: Object.freeze(['select']),
	}),
	Object.freeze({
		component: 'Carousel',
		events: BOOTSTRAP_CAROUSEL_EVENTS,
		payload: Object.freeze({
			slide: 'relatedTarget, direction, from, to',
			slid: 'relatedTarget, direction, from, to',
		}),
		cancelable: Object.freeze(['slide']),
	}),
	Object.freeze({
		component: 'Clipboard copy',
		events: VENEER_COPIER_EVENTS,
		payload: Object.freeze({ copy: 'text', result: 'text, and error on a failure' }),
		cancelable: Object.freeze(['copy']),
	}),
	Object.freeze({
		component: 'Clock',
		events: VENEER_CLOCK_EVENTS,
		payload: Object.freeze({ tick: 'instant, offset' }),
		cancelable: Object.freeze([]),
	}),
	Object.freeze({
		component: 'Collapse',
		events: BOOTSTRAP_COLLAPSE_EVENTS,
		payload: Object.freeze({ show: 'None', shown: 'None', hide: 'None', hidden: 'None' }),
		cancelable: Object.freeze(['show', 'hide']),
	}),
	Object.freeze({
		component: 'Color mode',
		events: VENEER_MODE_EVENTS,
		payload: Object.freeze({ change: 'choice, mode' }),
		cancelable: Object.freeze([]),
	}),
	Object.freeze({
		component: 'Combobox',
		events: VENEER_COMBOBOX_EVENTS,
		payload: Object.freeze({
			query: 'query, signal',
			select: 'option, value, label, by',
			change: 'from, to, by',
			refuse: 'text, by',
			state: 'shown, current, count',
		}),
		cancelable: Object.freeze(['select']),
	}),
	Object.freeze({
		component: 'Command palette',
		events: VENEER_PALETTE_EVENTS,
		payload: Object.freeze({
			query: 'query, signal',
			select: 'option, value, label, by, secondary, query',
			state: 'shown, current, count',
		}),
		cancelable: Object.freeze(['select']),
	}),
	Object.freeze({
		component: 'Confirm',
		events: VENEER_CONFIRM_EVENTS,
		payload: Object.freeze({ arm: 'None', disarm: 'None' }),
		cancelable: Object.freeze([]),
	}),
	Object.freeze({
		component: 'Data table',
		events: VENEER_TABLE_EVENTS,
		payload: Object.freeze({ sort: 'orders', render: 'None', error: 'error' }),
		cancelable: Object.freeze(['sort']),
	}),
	Object.freeze({
		component: 'Dropdown',
		events: BOOTSTRAP_DROPDOWN_EVENTS,
		payload: Object.freeze({
			show: 'relatedTarget',
			shown: 'relatedTarget',
			hide: 'relatedTarget, and clickEvent when a page click closes the menu',
			hidden: 'relatedTarget, and clickEvent when a page click closes the menu',
		}),
		cancelable: Object.freeze(['show', 'hide']),
	}),
	Object.freeze({
		component: 'Editor',
		events: VENEER_EDITOR_EVENTS,
		payload: Object.freeze({
			command: 'command, and trigger where a button asked',
			change: 'value',
		}),
		cancelable: Object.freeze(['command']),
	}),
	Object.freeze({
		component: 'File drop',
		events: VENEER_INTAKE_EVENTS,
		payload: Object.freeze({
			intake: 'files, by',
			accept: 'files, by',
			refuse: 'files, by, issues',
		}),
		cancelable: Object.freeze(['intake']),
	}),
	Object.freeze({
		component: 'Retained file selection',
		events: VENEER_ATTACH_EVENTS,
		payload: Object.freeze({
			change: 'files',
			refuse: 'reason, files, and error when the platform threw',
		}),
		cancelable: Object.freeze([]),
	}),
	Object.freeze({
		component: 'Floater',
		events: VENEER_FLOATER_EVENTS,
		payload: Object.freeze({
			start: 'from',
			move: 'from, to, by',
			change: 'from, to, by',
			end: 'from, to, aborted',
		}),
		cancelable: Object.freeze(['start', 'move']),
	}),
	Object.freeze({
		component: 'Form state',
		events: VENEER_FORM_EVENTS,
		payload: Object.freeze({
			submit: 'submission, submitter',
			dirty: 'None',
			clean: 'None',
			refuse: 'fields',
			render: 'None',
			error: 'error',
		}),
		cancelable: Object.freeze([]),
	}),
	Object.freeze({
		component: 'Fullscreen',
		events: VENEER_FULLSCREEN_EVENTS,
		payload: Object.freeze({ enter: 'None', exit: 'None', change: 'active', error: 'error' }),
		cancelable: Object.freeze(['enter', 'exit']),
	}),
	Object.freeze({
		component: 'Tags input',
		events: VENEER_TAGGER_EVENTS,
		payload: Object.freeze({
			query: 'query, signal',
			change: 'tokens',
			state: 'shown, current, count',
		}),
		cancelable: Object.freeze([]),
	}),
	Object.freeze({
		component: 'Log tail',
		events: VENEER_FOLLOW_EVENTS,
		payload: Object.freeze({ follow: 'None', leave: 'None' }),
		cancelable: Object.freeze([]),
	}),
	Object.freeze({
		component: 'Media player',
		events: VENEER_PLAYER_EVENTS,
		payload: Object.freeze({
			play: 'None',
			change: 'active',
			end: 'None',
			track: 'track',
			error: 'error',
		}),
		cancelable: Object.freeze(['play']),
	}),
	Object.freeze({
		component: 'Modal',
		events: BOOTSTRAP_MODAL_EVENTS,
		payload: Object.freeze({
			show: 'relatedTarget',
			shown: 'relatedTarget',
			hide: 'None',
			hidden: 'None',
			hidePrevented: 'None',
		}),
		cancelable: Object.freeze(['show', 'hide', 'hidePrevented']),
	}),
	Object.freeze({
		component: 'Offcanvas',
		events: BOOTSTRAP_OFFCANVAS_EVENTS,
		payload: Object.freeze({
			show: 'relatedTarget',
			shown: 'relatedTarget',
			hide: 'None',
			hidden: 'None',
			hidePrevented: 'None',
		}),
		cancelable: Object.freeze(['show', 'hide']),
	}),
	Object.freeze({
		component: 'Overflow',
		events: VENEER_OVERFLOW_EVENTS,
		payload: Object.freeze({ change: 'count' }),
		cancelable: Object.freeze([]),
	}),
	Object.freeze({
		component: 'Password',
		events: VENEER_PASSWORD_EVENTS,
		payload: Object.freeze({ state: 'revealed, caps, level, total, valid' }),
		cancelable: Object.freeze([]),
	}),
	Object.freeze({
		component: 'Popover',
		events: BOOTSTRAP_POPOVER_EVENTS,
		payload: Object.freeze({
			show: 'None',
			shown: 'None',
			hide: 'None',
			hidden: 'None',
			inserted: 'None',
		}),
		cancelable: Object.freeze(['show', 'hide']),
	}),
	Object.freeze({
		component: 'Popout',
		events: VENEER_POPOUT_EVENTS,
		payload: Object.freeze({ enter: 'None', exit: 'None', change: 'active', error: 'error' }),
		cancelable: Object.freeze(['enter', 'exit']),
	}),
	Object.freeze({
		component: 'Relative time',
		events: VENEER_TIME_EVENTS,
		payload: Object.freeze({
			change: 'value, unit',
			error: 'error',
		}),
		cancelable: Object.freeze([]),
	}),
	Object.freeze({
		component: 'Resizer',
		events: VENEER_RESIZER_EVENTS,
		payload: Object.freeze({
			start: 'column',
			resize: 'from, to, by',
			change: 'from, to, by',
			end: 'column, aborted',
		}),
		cancelable: Object.freeze(['start', 'resize']),
	}),
	Object.freeze({
		component: 'Scrollspy',
		events: BOOTSTRAP_SCROLLSPY_EVENTS,
		payload: Object.freeze({ activate: 'relatedTarget' }),
		cancelable: Object.freeze([]),
	}),
	Object.freeze({
		component: 'Sortable list',
		events: VENEER_DRAG_EVENTS,
		payload: Object.freeze({
			start: 'anchor, members',
			move: 'anchor, members, source, from, to, by',
			end: 'anchor, members, outcome',
		}),
		cancelable: Object.freeze(['start', 'move']),
	}),
	Object.freeze({
		component: 'Splitter',
		events: VENEER_SPLITTER_EVENTS,
		payload: Object.freeze({
			start: 'size',
			resize: 'from, to, by',
			change: 'from, to, by',
			end: 'from, to, aborted',
		}),
		cancelable: Object.freeze(['start', 'resize']),
	}),
	Object.freeze({
		component: 'Tab',
		events: BOOTSTRAP_TAB_EVENTS,
		payload: Object.freeze({
			show: 'relatedTarget',
			shown: 'relatedTarget',
			hide: 'relatedTarget',
			hidden: 'relatedTarget',
		}),
		cancelable: Object.freeze(['show', 'hide']),
	}),
	Object.freeze({
		component: 'Timer',
		events: VENEER_TIMER_EVENTS,
		payload: Object.freeze({
			start: 'None',
			pause: 'None',
			resume: 'None',
			lap: 'time, total',
			mark: 'mark',
			end: 'None',
			clear: 'None',
		}),
		cancelable: Object.freeze([]),
	}),
	Object.freeze({
		component: 'Toast',
		events: BOOTSTRAP_TOAST_EVENTS,
		payload: Object.freeze({ show: 'None', shown: 'None', hide: 'None', hidden: 'None' }),
		cancelable: Object.freeze(['show', 'hide']),
	}),
	Object.freeze({
		component: 'Toast queue',
		events: VENEER_TOASTER_EVENTS,
		payload: Object.freeze({ admit: 'toast', release: 'toast, reason' }),
		cancelable: Object.freeze(['admit']),
	}),
	Object.freeze({
		component: 'Tooltip',
		events: BOOTSTRAP_TOOLTIP_EVENTS,
		payload: Object.freeze({
			show: 'None',
			shown: 'None',
			hide: 'None',
			hidden: 'None',
			inserted: 'None',
		}),
		cancelable: Object.freeze(['show', 'hide']),
	}),
	Object.freeze({
		component: 'Tree',
		events: VENEER_TREE_EVENTS,
		payload: Object.freeze({
			request: 'node, signal, respond',
			load: 'node, children',
			error: 'node, error',
			filter: 'query, count, partial',
			move: 'node, members, source, target, level, position, total',
			change: 'node, members, source, target, level, position, total',
			check: 'node, leaves',
		}),
		cancelable: Object.freeze(['request', 'move']),
	}),
	Object.freeze({
		component: 'Wake lock',
		events: VENEER_WAKE_EVENTS,
		payload: Object.freeze({ acquire: 'None', release: 'None', change: 'active', error: 'error' }),
		cancelable: Object.freeze(['acquire', 'release']),
	}),
	Object.freeze({
		component: 'Wizard',
		events: VENEER_WIZARD_EVENTS,
		payload: Object.freeze({ show: 'from, to', change: 'from, to' }),
		cancelable: Object.freeze(['show']),
	}),
])

/**
 * Maps each fragment section id to the markup of its `app/browser/sections/ID.html` file.
 *
 * @remarks
 * Vite reads every matching file at build time, so a section whose file is absent has no entry.
 *
 * @example
 * ```ts
 * Object.hasOwn(FRAGMENTS, 'buttons') // true after app/browser/sections/buttons.html lands
 * ```
 */
export const FRAGMENTS: Readonly<Record<string, string>> = Object.freeze(
	Object.fromEntries(
		Object.entries(
			import.meta.glob<string>(
				['./sections/*.html', '!./sections/settings.html', '!./sections/workspace.html'],
				{
					eager: true,
					query: '?raw',
					import: 'default',
				},
			),
		).map(([path, markup]): readonly [string, string] => [
			path.slice('./sections/'.length, -'.html'.length),
			markup,
		]),
	),
)

/**
 * Holds the data-URI SVG the object-fit specimens fit, drawn at a 2:1 aspect ratio.
 *
 * @remarks
 * The SVG stretches its own content to the box it is given, so `object-fit-fill` shows the circle
 * as an ellipse where `object-fit-contain` letterboxes it; an SVG that keeps its aspect ratio
 * letterboxes itself in a square box and shows both specimens the same.
 *
 * @example
 * ```ts
 * SPECIMEN_IMAGE.startsWith('data:image/svg+xml,') // true
 * ```
 */
export const SPECIMEN_IMAGE =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='80' viewBox='0 0 160 80' preserveAspectRatio='none'%3E%3Crect width='160' height='80' fill='%236c757d'/%3E%3Ccircle cx='80' cy='40' r='28' fill='%23dee2e6'/%3E%3C/svg%3E"

/**
 * Holds the data-URI SVG the `object-fit-scale-down` specimens fit, at half of the specimen
 * image's size.
 *
 * @remarks
 * Scale-down takes the smaller of the image's own size and the size contain draws, so an image
 * that is smaller than its box is what tells it from contain.
 *
 * @example
 * ```ts
 * SPECIMEN_THUMBNAIL.startsWith('data:image/svg+xml,') // true
 * ```
 */
export const SPECIMEN_THUMBNAIL =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='20' viewBox='0 0 40 20' preserveAspectRatio='none'%3E%3Crect width='40' height='20' fill='%236c757d'/%3E%3Ccircle cx='20' cy='10' r='7' fill='%23dee2e6'/%3E%3C/svg%3E"

/**
 * Holds the dialog status sentence of the JavaScript section for each state of its dialog.
 *
 * @example
 * ```ts
 * DIALOG_STATUS.open // 'Dialog is open.'
 * ```
 */
export const DIALOG_STATUS = Object.freeze({ open: 'Dialog is open.', close: 'Dialog is closed.' })

/**
 * Holds the Keep-screen-on toggle's status sentences: the lock's two states, one sentence per
 * refusal reason, the plain refusal, and the failed release.
 *
 * @example
 * ```ts
 * WAKE_STATUS.active // 'Screen stays on'
 * ```
 */
export const WAKE_STATUS = Object.freeze({
	active: 'Screen stays on',
	idle: 'Screen can sleep',
	insecure: "Screen lock refused: this page isn't in a secure context",
	unsupported: 'Screen lock unavailable: this browser has no screen lock',
	framed: 'Screen lock refused: the app showing this page withholds it',
	policy: "Screen lock refused: this page's own policy blocks it",
	hidden: 'Screen lock refused: the page was hidden',
	refused: 'Screen lock refused',
	release: 'Screen lock release failed',
})

/**
 * Holds the Fullscreen preview's status sentence for a request the browser refused, which leaves
 * the preview windowed.
 *
 * @example
 * ```ts
 * FULLSCREEN_STATUS.refused // 'Windowed: the browser refused fullscreen'
 * ```
 */
export const FULLSCREEN_STATUS = Object.freeze({
	refused: 'Windowed: the browser refused fullscreen',
})

/**
 * Lists the folders each lazy tree source answers with; a source with no entry fails its request.
 *
 * @example
 * ```ts
 * TREE_FOLDERS.voyages // ['Baltic sailings', 'North Sea sailings']
 * ```
 */
export const TREE_FOLDERS: Readonly<Record<string, readonly string[]>> = Object.freeze({
	voyages: Object.freeze(['Baltic sailings', 'North Sea sailings']),
})

/** Lists the carriers the Tags input source specimen searches after two letters. */
export const TAGGER_CARRIERS: readonly VeneerListboxOption[] = Object.freeze([
	Object.freeze({ value: 'HARB', label: 'Harborline' }),
	Object.freeze({ value: 'HANS', label: 'Hanseatic Cargo' }),
	Object.freeze({ value: 'NORT', label: 'Northline Freight' }),
	Object.freeze({ value: 'SKAG', label: 'Skagen Cargo' }),
	Object.freeze({ value: 'TERN', label: 'Tern Haulage' }),
])

/** Names the device-local database, object store, and singleton record. */
export const PREFERENCES_DATABASE = 'veneer-workspace-preferences'
export const PREFERENCES_STORE = 'preferences'
export const PREFERENCES_ID = 'workspace'

/** Lists the panes of the Settings slot, in their order in the markup. */
export const SETTINGS_PANES: readonly SettingsPane[] = Object.freeze([
	'rest',
	'summary',
	'failure',
	'unavailable',
	'conflict',
	'recovery',
])

/** Bounds a workspace picture upload at 1 MB in bytes. */
export const PORTRAIT_LIMIT = 1024 * 1024

/** Caps a workspace API key name at 40 characters. */
export const WORKSPACE_KEY_LIMIT = 40

/** Supplies the initial session API keys shown on the Settings page. */
export const WORKSPACE_KEYS: readonly WorkspaceKey[] = Object.freeze([
	Object.freeze({
		id: 'key-1',
		name: 'Warehouse scanner',
		last4: '7F4K',
		created: '2026-12-02',
		used: '2026-12-27',
	}),
	Object.freeze({
		id: 'key-2',
		name: 'Nightly export',
		last4: '3M9P',
		created: '2026-12-15',
	}),
])

/** Owns the Create API key form control and its name validation. */
export const WORKSPACE_KEY_SCHEMA: FormSchema = cloneFormSchema({
	label: 'Create API key',
	fields: [
		{
			name: 'name',
			label: 'Name',
			control: 'text',
			rule: { required: true, minimum: 1, maximum: WORKSPACE_KEY_LIMIT },
		},
	],
})

/** Owns the workspace preference controls and their validation. */
export const PREFERENCES_SCHEMA: FormSchema = cloneFormSchema({
	label: 'Workspace preferences',
	fields: [
		{
			name: 'name',
			label: 'Workspace display name',
			control: 'text',
			default: 'My workspace',
			rule: { required: true, minimum: 1, maximum: 80 },
		},
		{
			name: 'email',
			label: 'Contact email',
			control: 'text',
			rule: { required: true, email: true, maximum: 254 },
		},
		{ name: 'summary', label: 'Summary', control: 'editor', rule: { maximum: 500 } },
		{
			name: 'cadence',
			label: 'Digest cadence',
			control: 'select',
			default: 'weekly',
			choices: [
				{ value: 'daily', label: 'Daily' },
				{ value: 'weekly', label: 'Weekly' },
				{ value: 'never', label: 'Never' },
			],
		},
		{
			name: 'notifications',
			label: 'Notifications',
			control: 'checkbox',
			default: [],
			choices: [
				{ value: 'assignments', label: 'Assignments' },
				{ value: 'mentions', label: 'Mentions' },
			],
		},
		{
			// Each value names a message and its channel. Security by email is locked on, so no answer
			// holds it.
			name: 'messages',
			label: 'Messages',
			control: 'checkbox',
			default: ['delays-email', 'delays-push', 'invoices-email'],
			choices: [
				{ value: 'arrivals-email', label: 'Arrivals by email' },
				{ value: 'arrivals-push', label: 'Arrivals by push' },
				{ value: 'arrivals-text', label: 'Arrivals by text' },
				{ value: 'delays-email', label: 'Delays by email' },
				{ value: 'delays-push', label: 'Delays by push' },
				{ value: 'delays-text', label: 'Delays by text' },
				{ value: 'invoices-email', label: 'Invoices by email' },
				{ value: 'invoices-push', label: 'Invoices by push' },
				{ value: 'invoices-text', label: 'Invoices by text' },
				{ value: 'security-push', label: 'Security by push' },
				{ value: 'security-text', label: 'Security by text' },
			],
		},
	],
})

/** Sets how long the playground waits after a keystroke before the example takes the edit, in
 * milliseconds. */
export const PLAYGROUND_PAUSE = 300

/** Holds the words of an example that no edit changes. */
export const PLAYGROUND_INVITATION = 'Edit the code and the example follows.'

/** Sets the longest attribute value the playground shows whole, in characters. */
export const PLAYGROUND_FOLD = 80

/** Matches the end of an empty SVG shape, which the playground writes as one tag. */
export const PLAYGROUND_SHAPE_END = /><\/(?:path|circle|rect|line|polyline|polygon|use|ellipse)>/gu

/** Lists the attributes that name another element of the page by its id. */
export const PLAYGROUND_REFERENCES: readonly string[] = Object.freeze([
	'for',
	'aria-controls',
	'aria-describedby',
	'aria-labelledby',
	'commandfor',
	'list',
	'popovertarget',
])

/** Lists the elements that take no closing tag. */
export const PLAYGROUND_VOID: ReadonlySet<string> = new Set([
	'area',
	'base',
	'br',
	'col',
	'embed',
	'hr',
	'img',
	'input',
	'link',
	'meta',
	'source',
	'track',
	'wbr',
])

/** Lists every class name declared in Bootstrap and Veneer. */
export const PLAYGROUND_CLASSES: ReadonlySet<string> = new Set(
	JSON.stringify(CLASS_NAMES).match(/(?<=:")[^"]+(?=")/gu) ?? [],
)

/** Selects the elements that an edited example drops, because they reach past it. */
export const PLAYGROUND_REFUSED = 'script, style, link, meta, base'

/** Names the classes of the editor and of the code behind it, so both lay out one text alike. */
export const PLAYGROUND_FIELD =
	'form-control form-control-sm font-monospace min-h-0 border-0 bg-transparent'

/** Names the classes of the box around the editor and of the box around the script. */
export const PLAYGROUND_BOX =
	'form-control form-control-sm syntax-field overflow-auto max-svh-50 p-0'

/**
 * Holds how the playground reads a source: the `source` pass finds each tag, comment, entity, and
 * fold, the `tag` pass reads the parts of one tag, and the `script` pass reads the lines that
 * `renderScript` writes.
 *
 * @remarks
 * Each pattern takes a half-typed text. A tag with no end stops before the next `<`. A quoted value
 * can cross a line where its quote closes before a `<`; an open quote ends with its line. An open
 * comment runs to the end of the text. A template literal is one string, with its expressions.
 *
 * @example
 * ```ts
 * PLAYGROUND_GRAMMARS.tag.families // ['punctuation', 'tag', 'escape', 'string', 'attribute']
 * ```
 */
export const PLAYGROUND_GRAMMARS = Object.freeze({
	source: Object.freeze({
		pattern:
			/(<!--[\s\S]*?(?:-->|$))|(<![^>]*>?)|(<\/?[a-z](?:"(?:[^"\n]*"|[^"<]*"|[^"\n]*)|'(?:[^'\n]*'|[^'<]*'|[^'\n]*)|[^"'<>])*>?)|(&#?\w+;)|(\[(?:path|data) \d+\])|[^<&[]+|[\s\S]/giu,
		families: Object.freeze(['comment', 'comment', 'tag', 'escape', 'escape'] as const),
	}),
	tag: Object.freeze({
		pattern:
			/(<\/?|\/?>|=)|((?<=^<\/?)[^\s/>=]+)|("\[(?:path|data) \d+\]")|("(?:[^"\n]*"|[^"<]*"|[^"\n]*)|'(?:[^'\n]*'|[^'<]*'|[^'\n]*)|(?<==)[^\s"'>]+)|([^\s"'<>/=]+)|\s+|[\s\S]/gu,
		families: Object.freeze(['punctuation', 'tag', 'escape', 'string', 'attribute'] as const),
	}),
	script: Object.freeze({
		pattern:
			/(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\[\s\S])*`)|(?<![.#\w$])(async|await|break|case|catch|class|const|continue|default|delete|do|else|extends|false|finally|for|from|function|get(?= [\w$#]+\()|if|import|in|instanceof|let|new|null|of|return|static|switch|this|throw|true|try|typeof|undefined|void|while)\b|(#?[A-Za-z_$][\w$]*(?=\())|([{}()[\],.:;=>])|[\w$]+|\s+|[\s\S]/gu,
		families: Object.freeze(['comment', 'string', 'keyword', 'function', 'punctuation'] as const),
	}),
}) satisfies Readonly<Record<string, PlaygroundGrammar>>

/** Holds how the Markdown of an edited region takes its colors: a heading, a fence of code, a quote or
 * list mark, strong or emphasized words, and an escape. */
export const MARKDOWN_GRAMMAR: PlaygroundGrammar = Object.freeze({
	pattern:
		/(^#{1,6} [^\n]*)|(^```[^\n]*\n[\s\S]*?^```$)|(^(?:> ?)+|^ *(?:[-*+]|\d+\.) )|(\*{1,3}(?! )[^*\n]+\*{1,3})|(\\[^\w\s])|[^\n*\\]+|[\s\S]/gmu,
	families: Object.freeze(['keyword', 'string', 'punctuation', 'attribute', 'escape'] as const),
})

/** Lists the selectors of a plugin route that name no component by themselves, because a command, a
 * menu, or a host that moves to a small window can belong to another plugin. */
export const PLAYGROUND_SHARED: ReadonlySet<string> = new Set([
	'*',
	'button[command][commandfor]',
	'button[command="--clear"][commandfor]',
	`${BOOTSTRAP_DROPDOWN_TOGGLE}, .dropdown-menu`,
])

/** Pairs each class of `app/browser/sections` with the selector of the elements it runs. */
export const SPECIMEN_HOSTS = Object.freeze([
	['Alerts', '[data-alerts]'],
	['Apps', '[data-apps]'],
	['Badge', '[data-badge]'],
	['Blocks', '[data-blocks]'],
	['ButtonStates', '[data-button-states]'],
	['Buttons', '[data-buttons]'],
	['Calendar', '[data-calendar]'],
	['Cards', '[data-cards]'],
	['Cart', '[data-cart]'],
	['Charts', '[data-charts]'],
	['Choices', '[data-choices]'],
	['Clock', '[data-clock]'],
	['ColorModes', '#color-modes'],
	['CommandPalette', '[data-command-palette]'],
	['Conversation', '[data-conversation]'],
	['Entry', '[data-entry]'],
	['Events', '#events'],
	['Fields', '[data-fields]'],
	['FileDrop', '[data-file-drop]'],
	['Floater', '#floater'],
	['FlushControls', '#flush-controls'],
	['FormState', '[data-form-state]'],
	['Fullscreen', '#fullscreen'],
	['InputGroup', '[data-input-group]'],
	['Layout', '[data-layout]'],
	['ListGroup', '[data-list-group]'],
	['LogTail', '#log-tail'],
	['Media', '[data-media]'],
	['Menus', '[data-menus]'],
	['Modals', '[data-modals]'],
	['Navbar', '[data-navbar]'],
	['Navs', '[data-navs]'],
	['Offers', '[data-offers]'],
	['Options', '[data-options], #options'],
	['Passwords', '[data-passwords]'],
	['Pictures', '[data-pictures]'],
	['Placeholders', '[data-placeholders]'],
	['Planner', '[data-planner]'],
	['Player', '[data-player]'],
	['Popovers', '[data-popovers]'],
	['Print', '[data-print]'],
	['Progress', '[data-progress]'],
	['Questionnaire', '[data-questionnaire]'],
	['Ranges', '#range'],
	['RelativeTimes', '#relative-time'],
	['RichText', '[data-rich-text]'],
	['Rove', '[data-rove]'],
	['ScreenLock', '#wake-lock'],
	['Scrollspy', '#scrollspy'],
	['Search', '[data-search]'],
	['Sortable', '[data-sortable]'],
	['Spinners', '[data-spinners]'],
	['Splitter', '#splitter'],
	['Tables', '[data-tables]'],
	['Timeline', '[data-timeline]'],
	['ToastQueue', '[data-toast-queue]'],
	['Toasts', '[data-toasts]'],
	['Tooltips', '[data-tooltips]'],
	['Tree', '#tree'],
	['Typography', '[data-typography]'],
	['Wizard', '[data-wizard]'],
] as const)

/** Holds the code of the classes of `SPECIMEN_HOSTS`, which the build cuts from their modules. */
export const SPECIMEN_MODULE: SpecimenModule = Object.freeze(
	Object.values(
		import.meta.glob<SpecimenModule>('./sections/index.ts', {
			eager: true,
			query: '?parts',
			import: 'default',
		}),
	).reduce((_, module) => module),
)

/** Holds the longest line, in characters, of a comment in a printed script. */
export const PLAYGROUND_COMMENT_WIDTH = 72

/** Holds the longest line, in characters, that the formatter of the repository writes. */
export const PLAYGROUND_WIDTH = 100

/** Names the plugins of the page that the package does not export. */
export const PLAYGROUND_OWN: ReadonlySet<string> = new Set(['remote'])

/** Names the plugin families of Bootstrap, whose factories carry its name. */
export const PLAYGROUND_BOOTSTRAP: ReadonlySet<string> = new Set(
	createBootstrapPlugins().map(({ name }) => name),
)

/** Pairs each alias of the workspace with the package that a reader installs. */
export const PLAYGROUND_PACKAGES: Readonly<Record<string, string>> = Object.freeze({
	'@src/browser': '@orkestrel/veneer/browser',
	'@src/core': '@orkestrel/veneer',
})

/** Pairs each specifier that the script of an example can import with its module in the showcase. */
export const PLAYGROUND_MODULES: Readonly<Record<string, object>> = Object.freeze({
	'@orkestrel/contract': contract,
	'@orkestrel/form': form,
	'@orkestrel/form/browser': formBrowser,
	'@orkestrel/html': html,
	'@orkestrel/markdown': markdown,
	'@orkestrel/table': table,
	'@orkestrel/table/browser': tableBrowser,
	'@orkestrel/veneer': core,
	'@orkestrel/veneer/browser': browser,
})

/** Matches comments, string literals, and top-level static import statements in JavaScript source. */
export const PLAYGROUND_SCRIPT_IMPORTS =
	/\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\[\s\S])*`|(?<![.\w$])import(?:\s*(?:\*\s+as\s+[\w$]+|\{[^}]*\})\s*from|\s+[\w$]+(?:\s*,\s*(?:\*\s+as\s+[\w$]+|\{[^}]*\}))?\s*from)?\s*(['"])([^'"\n]+)\1\s*;?/gu
