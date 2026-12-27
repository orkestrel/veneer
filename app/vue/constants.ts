import type { FormSchema } from '@orkestrel/form'
import type { GridSchema } from '@orkestrel/table'
import type { Format, Hours, IconName, Member, Plan, Screen, Task } from './types.js'
import arrowClockwise from 'bootstrap-icons/icons/arrow-clockwise.svg?raw'
import arrowCounterclockwise from 'bootstrap-icons/icons/arrow-counterclockwise.svg?raw'
import arrowDown from 'bootstrap-icons/icons/arrow-down.svg?raw'
import arrowUp from 'bootstrap-icons/icons/arrow-up.svg?raw'
import checkLg from 'bootstrap-icons/icons/check-lg.svg?raw'
import clock from 'bootstrap-icons/icons/clock.svg?raw'
import code from 'bootstrap-icons/icons/code.svg?raw'
import copy from 'bootstrap-icons/icons/copy.svg?raw'
import envelope from 'bootstrap-icons/icons/envelope.svg?raw'
import fileText from 'bootstrap-icons/icons/file-text.svg?raw'
import gripVertical from 'bootstrap-icons/icons/grip-vertical.svg?raw'
import kanban from 'bootstrap-icons/icons/kanban.svg?raw'
import listCheck from 'bootstrap-icons/icons/list-check.svg?raw'
import listOl from 'bootstrap-icons/icons/list-ol.svg?raw'
import listUl from 'bootstrap-icons/icons/list-ul.svg?raw'
import moonStars from 'bootstrap-icons/icons/moon-stars.svg?raw'
import pencil from 'bootstrap-icons/icons/pencil.svg?raw'
import pencilSquare from 'bootstrap-icons/icons/pencil-square.svg?raw'
import people from 'bootstrap-icons/icons/people.svg?raw'
import plusLg from 'bootstrap-icons/icons/plus-lg.svg?raw'
import questionCircle from 'bootstrap-icons/icons/question-circle.svg?raw'
import quote from 'bootstrap-icons/icons/quote.svg?raw'
import search from 'bootstrap-icons/icons/search.svg?raw'
import send from 'bootstrap-icons/icons/send.svg?raw'
import sun from 'bootstrap-icons/icons/sun.svg?raw'
import threeDots from 'bootstrap-icons/icons/three-dots.svg?raw'
import threeDotsVertical from 'bootstrap-icons/icons/three-dots-vertical.svg?raw'
import tools from 'bootstrap-icons/icons/tools.svg?raw'
import trash from 'bootstrap-icons/icons/trash.svg?raw'
import typeBold from 'bootstrap-icons/icons/type-bold.svg?raw'
import typeH2 from 'bootstrap-icons/icons/type-h2.svg?raw'
import typeItalic from 'bootstrap-icons/icons/type-italic.svg?raw'
import xLg from 'bootstrap-icons/icons/x-lg.svg?raw'

/** Holds each Bootstrap Icons file the desk draws, by its name. */
export const ICONS: Readonly<Record<IconName, string>> = Object.freeze({
	'arrow-clockwise': arrowClockwise,
	'arrow-counterclockwise': arrowCounterclockwise,
	'arrow-down': arrowDown,
	'arrow-up': arrowUp,
	'check-lg': checkLg,
	clock,
	code,
	copy,
	envelope,
	'file-text': fileText,
	'grip-vertical': gripVertical,
	kanban,
	'list-check': listCheck,
	'list-ol': listOl,
	'list-ul': listUl,
	'moon-stars': moonStars,
	pencil,
	'pencil-square': pencilSquare,
	people,
	'plus-lg': plusLg,
	'question-circle': questionCircle,
	quote,
	search,
	send,
	sun,
	'three-dots': threeDots,
	'three-dots-vertical': threeDotsVertical,
	tools,
	trash,
	'type-bold': typeBold,
	'type-h2': typeH2,
	'type-italic': typeItalic,
	'x-lg': xLg,
})

/** Lists the screens in the order of their buttons. */
export const SCREENS: readonly Screen[] = Object.freeze([
	{ name: 'members', label: 'Members', icon: 'people' },
	{ name: 'compose', label: 'Compose', icon: 'pencil-square' },
	{ name: 'board', label: 'Board', icon: 'kanban' },
])

/** Lists the plans in the order the table sorts them. */
export const PLANS: readonly Plan[] = Object.freeze([
	{ value: 'basic', label: 'Basic' },
	{ value: 'family', label: 'Family' },
	{ value: 'patron', label: 'Patron' },
])

/** Lists the fictional members the desk opens with. */
export const MEMBERS: readonly Member[] = Object.freeze([
	{ card: '1042', name: 'Amara Okafor', email: 'amara@fernhall.example', plan: 'family' },
	{ card: '1043', name: 'Bruno Silva', email: 'bruno@fernhall.example', plan: 'basic' },
	{ card: '1047', name: 'Chiara Conti', email: 'chiara@fernhall.example', plan: 'patron' },
	{ card: '1051', name: 'Dev Sharma', email: 'dev@fernhall.example', plan: 'basic' },
	{ card: '1053', name: 'Elin Berg', email: 'elin@fernhall.example', plan: 'family' },
	{ card: '1058', name: 'Farid Haddad', email: 'farid@fernhall.example', plan: 'basic' },
	{ card: '1060', name: 'Grace Moyo', email: 'grace@fernhall.example', plan: 'patron' },
])

/** Declares the columns of the members table; the headers of the table repeat it. */
export const MEMBER_GRID: GridSchema = Object.freeze<GridSchema>({
	key: 'card',
	columns: [
		{ key: 'name', cell: 'text', label: 'Name' },
		{ key: 'email', cell: 'text', label: 'Email' },
		{ key: 'card', cell: 'text', label: 'Card' },
		{ key: 'plan', cell: 'choice', label: 'Plan', choices: PLANS },
	],
})

/** Declares the fields of the member dialog. */
export const MEMBER_FORM: FormSchema = Object.freeze<FormSchema>({
	fields: [
		{ control: 'text', name: 'name', label: 'Name', rule: { required: true } },
		{ control: 'text', name: 'email', label: 'Email', rule: { required: true, email: true } },
		{ control: 'select', name: 'plan', label: 'Plan', default: 'basic', choices: PLANS },
	],
})

/** Words the refusals of the member dialog. */
export const MEMBER_MESSAGES = Object.freeze({
	required: 'Fill in this field.',
	email: 'Enter a full email address.',
})

/** Lists the tasks of the day in their first order. */
export const TASKS: readonly Task[] = Object.freeze([
	{ id: 'open', title: 'Open the desk' },
	{ id: 'drills', title: 'Shelve the drills' },
	{ id: 'cards', title: 'Print two cards' },
	{ id: 'ladder', title: 'Check the long ladder' },
	{ id: 'till', title: 'Count the till' },
])

/** Lists the opening hours. */
export const HOURS: readonly Hours[] = Object.freeze([
	{ days: 'Monday to Friday', times: '09:00 to 18:00' },
	{ days: 'Saturday', times: '10:00 to 14:00' },
	{ days: 'Sunday', times: 'Closed' },
])

/** Lists the rules of the desk. */
export const RULES: readonly string[] = Object.freeze([
	'A tool goes out for seven days.',
	'A family card takes four tools.',
	'A late tool stops the next loan.',
])

/** Lists the buttons of the note's toolbar, in the order they fold behind More from the end. */
export const FORMATS: readonly Format[] = Object.freeze([
	{ command: '--bold', label: 'Bold', icon: 'type-bold' },
	{ command: '--italic', label: 'Italic', icon: 'type-italic' },
	{ command: '--list', label: 'List', icon: 'list-ul' },
	{ command: '--ordered', label: 'Numbers', icon: 'list-ol' },
	{ command: '--heading', label: 'Heading', icon: 'type-h2' },
	{ command: '--quote', label: 'Quote', icon: 'quote' },
	{ command: '--code', label: 'Code', icon: 'code' },
	{ command: '--undo', label: 'Undo', icon: 'arrow-counterclockwise' },
	{ command: '--redo', label: 'Redo', icon: 'arrow-clockwise' },
])

/** Holds the note that the Sample button writes. */
export const SAMPLE_NOTE =
	'<p>Your <strong>drill</strong> is ready.</p><ul><li>Bring your card.</li><li>Come before 18:00.</li></ul>'

/**
 * Holds the inside of the `template` that a plain receipt clones.
 *
 * @remarks
 * A `template` element keeps its parts in a fragment of its own, and Vue appends the children it
 * renders to the element itself. The markup therefore reaches the element through `v-html`.
 */
export const RECEIPT_TOAST =
	'<div class="toast bg-body" aria-atomic="true"><div class="d-flex align-items-center"><div class="toast-body me-auto" data-vn-toast-text></div><button class="btn-close me-2" type="button" data-bs-dismiss="toast" aria-label="Close" title="Close"></button></div></div>'

/** Holds the inside of the `template` that a receipt with an Undo button clones. */
export const UNDO_TOAST = `<div class="toast bg-body" aria-atomic="true"><div class="d-flex align-items-center gap-2"><div class="toast-body me-auto" data-vn-toast-text></div><button class="btn btn-body btn-sm d-inline-flex align-items-center gap-2 my-2" type="button" data-bs-dismiss="toast" data-desk-undo>${arrowCounterclockwise}Undo</button><button class="btn-close me-2" type="button" data-bs-dismiss="toast" aria-label="Close" title="Close"></button></div></div>`
