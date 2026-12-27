/** Names a screen of the desk. */
export type ScreenName = 'members' | 'compose' | 'board'

/** Names a plan a member can hold. */
export type MemberPlan = 'basic' | 'family' | 'patron'

/** Names a glyph the desk draws. */
export type IconName =
	| 'arrow-clockwise'
	| 'arrow-counterclockwise'
	| 'arrow-down'
	| 'arrow-up'
	| 'check-lg'
	| 'clock'
	| 'code'
	| 'copy'
	| 'envelope'
	| 'file-text'
	| 'grip-vertical'
	| 'kanban'
	| 'list-check'
	| 'list-ol'
	| 'list-ul'
	| 'moon-stars'
	| 'pencil'
	| 'pencil-square'
	| 'people'
	| 'plus-lg'
	| 'question-circle'
	| 'quote'
	| 'search'
	| 'send'
	| 'sun'
	| 'three-dots'
	| 'three-dots-vertical'
	| 'tools'
	| 'trash'
	| 'type-bold'
	| 'type-h2'
	| 'type-italic'
	| 'x-lg'

/** Describes a button that opens a screen. */
export interface Screen {
	readonly name: ScreenName
	readonly label: string
	readonly icon: IconName
}

/** Describes a member of the desk. */
export interface Member {
	/** Identifies the member by the number on the card. */
	readonly card: string
	readonly name: string
	readonly email: string
	readonly plan: MemberPlan
}

/** Describes a plan in the table and in the form. */
export interface Plan {
	readonly value: MemberPlan
	readonly label: string
}

/** Describes a task of the day. */
export interface Task {
	readonly id: string
	readonly title: string
}

/** Describes a button of the note's toolbar. */
export interface Format {
	readonly command: string
	readonly label: string
	readonly icon: IconName
}

/** Describes the opening hours of one day or more. */
export interface Hours {
	readonly days: string
	readonly times: string
}

/** Holds the member an open dialog edits, or none for an invite, and the button that opened it. */
export interface Draft {
	readonly member: Member | undefined
	readonly opener: HTMLElement | undefined
}

/** Shows a receipt, with a way back where the work can be undone. */
export type ReceiptHandler = (text: string, undo?: () => void) => void

/** Takes a member that a screen saves, removes, or writes to. */
export type MemberHandler = (member: Member) => void

/** Opens the dialog on a member from the button that asked. */
export type MemberOpenHandler = (member: Member, opener: HTMLElement) => void
