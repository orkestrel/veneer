import type {
	CaseTitle,
	EngineRecord,
	InventoryNode,
	InventoryRecord,
	PackageImport,
	ScriptCommand,
	SkillAssertion,
	SkillStatement,
} from './setup.js'
import type { Matrix, MatrixRow, MatrixSubject, MatrixValue, TLACase } from '@orkestrel/test'
import type { NodeScriptResult, ScratchInterface } from '@orkestrel/test/server'
import { execFile, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { isArray, isRecord, isString } from '@orkestrel/contract'
import {
	buildMatrixSubjects,
	describeMatrixFinding,
	requireValue,
	resolveMatrix,
	resolveRoot,
	scanMatrixCases,
	scanMatrixIdle,
	scanMatrixSilent,
	traceMatrix,
} from '@orkestrel/test'
import {
	createScratch,
	executeNodeScript,
	listMatrices,
	readInventory,
	readMatrix,
} from '@orkestrel/test/server'
import type { ESTree } from 'vite'
import { compile, compileString, NodePackageImporter } from 'sass'
import { parseSync, Visitor } from 'vite'
import {
	collectClaimMarks,
	matchesClaimDirection,
	matchesClaimRoute,
	normalizeClaimText,
	readCaseHooks,
	readCaseRegistrations,
	readClaimGrounds,
	readSkillFences,
	readSkillHeadings,
	readSkillSpans,
	readSkillTables,
	renderClaimLead,
	SKILL_ASSERTION_HEAD,
	isEngineRecord,
	isInventoryRecord,
} from './setup.js'

/** Names the workspace directory containing source and built faces. */
export const WORKSPACE_ROOT = fileURLToPath(resolveRoot(import.meta))

/** Names the directory holding the decision matrices. */
export const MATRIX_ROOT = join(WORKSPACE_ROOT, 'tests', 'fixtures', 'matrices')

/** Names the directory holding the TLA-ts specifications. */
export const TLA_DIRECTORY = join(WORKSPACE_ROOT, 'tests', 'fixtures', 'tla')

/** Lists every TLA-ts specification the tree project verifies, with its bounds and planted controls. */
export const TLA_CASES: readonly TLACase[] = Object.freeze([
	Object.freeze({
		name: 'copier',
		subjects: Object.freeze(['src/browser/VeneerCopier.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'keepsNewestCopy',
			'fillsNewestAttempt',
			'alertsWithText',
			'spinsUntilResult',
			'stopsEachSpinner',
			'restoresOnDestroy',
			'reportsWhileLive',
		]),
		states: 1074,
		controls: Object.freeze([
			Object.freeze({
				target: 'keepsNewestCopy',
				from: 'state.newest === attempt && active',
				to: 'active',
			}),
			Object.freeze({
				target: 'fillsNewestAttempt',
				from: '!state.destroyed && state.newest === attempt) {',
				to: '!state.destroyed) {',
			}),
			Object.freeze({
				target: 'alertsWithText',
				from: '	if (!state.text[other]) state.alert[other] = false\n',
				to: '',
			}),
			Object.freeze({
				target: 'spinsUntilResult',
				from: "	state.phase[attempt] = 'waiting'\n",
				to: "	state.phase[attempt] = 'waiting'\n	state.spinner[attempt] = false\n",
			}),
			Object.freeze({
				target: 'stopsEachSpinner',
				from: "	state.phase[attempt] = 'settled'\n	state.spinner[attempt] = false\n",
				to: "	state.phase[attempt] = 'settled'\n",
			}),
			Object.freeze({
				target: 'restoresOnDestroy',
				from: '!state.destroyed && state.newest === attempt) {',
				to: 'state.newest === attempt) {',
			}),
			Object.freeze({
				target: 'reportsWhileLive',
				from: '	if (state.destroyed) return\n	state.reported[attempt]',
				to: '	state.reported[attempt]',
			}),
		]),
	}),
	Object.freeze({
		name: 'floater',
		subjects: Object.freeze(['src/browser/VeneerFloater.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'keepsRestAtIdle',
			'blocksReentrantMove',
			'restoresOnInterrupt',
			'staysSilentAfterDestroy',
			'releasesOnDestroy',
		]),
		states: 50,
		controls: Object.freeze([
			Object.freeze({
				target: 'keepsRestAtIdle',
				from: "		state.dom = state.rest\n		state.aborted = false\n		state.fromGesture = true\n		state.busy = 'end'\n",
				to: "		state.aborted = false\n		state.fromGesture = true\n		state.busy = 'end'\n",
			}),
			Object.freeze({
				target: 'blocksReentrantMove',
				from: "	if (state.busy !== 'none') return\n	if (target === state.rest) return\n",
				to: '	if (target === state.rest) return\n',
			}),
			Object.freeze({
				target: 'restoresOnInterrupt',
				from: '	state.dom = state.rest\n	state.aborted = true\n',
				to: '	state.aborted = true\n',
			}),
			Object.freeze({
				target: 'staysSilentAfterDestroy',
				from: "	state.fromGesture = false\n	state.busy = 'none'\n	state.dom = 'authored'\n",
				to: "	state.fromGesture = false\n	state.dom = 'authored'\n",
			}),
			Object.freeze({
				target: 'releasesOnDestroy',
				from: "	state.destroyed = true\n	state.gesture = 'none'\n	state.captured = false\n",
				to: "	state.destroyed = true\n	state.gesture = 'none'\n",
			}),
		]),
	}),
	Object.freeze({
		name: 'follow',
		subjects: Object.freeze(['src/browser/VeneerFollow.ts']),
		deadlock: false,
		invariants: Object.freeze(['followsTheEnd', 'observesWhileLive']),
		states: 400,
		controls: Object.freeze([
			Object.freeze({
				target: 'followsTheEnd',
				from: '	if (state.measured !== state.end) renew()\n',
				to: '',
			}),
			Object.freeze({
				target: 'followsTheEnd',
				from: '	if (state.destroyed) return\n	state.following = state.end\n	renew()\n',
				to: '	if (state.destroyed) return\n	state.following = state.end\n',
			}),
			Object.freeze({
				target: 'followsTheEnd',
				from: "	state.following = 'in'\n	renew()\n",
				to: "	state.following = 'in'\n",
			}),
			Object.freeze({
				target: 'observesWhileLive',
				from: '	if (state.destroyed) return\n	state.observing = true\n',
				to: '	state.observing = true\n',
			}),
		]),
	}),
	Object.freeze({
		name: 'form',
		subjects: Object.freeze(['src/browser/VeneerForm.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'reportsWhileLive',
			'reportsAfterFocusAndRender',
			'reportsOnlyExternal',
			'dropsOvertakenAbort',
			'clearsOnDestroy',
			'keepsAbortedForCurrent',
		]),
		states: 5000,
		controls: Object.freeze([
			Object.freeze({
				target: 'reportsWhileLive',
				from: '	if (state.destroyed) return\n	const current = state.receipt\n',
				to: '	const current = state.receipt\n',
			}),
			Object.freeze({
				target: 'reportsAfterFocusAndRender',
				from: "\tif (!state.external) {\n\t\tstate.receipt = 'none'\n\t\treturn\n\t}\n",
				to: '\tif (!state.external) {\n\t\treturn\n\t}\n',
			}),
			Object.freeze({
				target: 'reportsOnlyExternal',
				from: '	if (!state.external) return\n	state.reported[slot] = true\n',
				to: '	state.reported[slot] = true\n',
			}),
			Object.freeze({
				target: 'dropsOvertakenAbort',
				from: '	const current = state.receipt\n	if (state.receipt !== slot) return\n	state.aborted = false\n',
				to: '	const current = state.receipt\n	state.aborted = false\n',
			}),
			Object.freeze({
				target: 'clearsOnDestroy',
				from: '	state.aborted = false\n	state.refused = false\n}\n',
				to: '	state.aborted = false\n}\n',
			}),
			Object.freeze({
				target: 'keepsAbortedForCurrent',
				from: "export function reset(): void {\n	if (state.destroyed) return\n	state.open = false\n	state.receipt = 'none'\n	state.aborted = false\n",
				to: "export function reset(): void {\n	if (state.destroyed) return\n	state.open = false\n	state.receipt = 'none'\n",
			}),
		]),
	}),
	Object.freeze({
		name: 'wake',
		subjects: Object.freeze(['src/browser/VeneerWake.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'holdsEveryLock',
			'locksOnlyWithIntent',
			'keepsNewestRequest',
			'releasesOnDestroy',
		]),
		states: 51,
		controls: Object.freeze([
			Object.freeze({
				target: 'holdsEveryLock',
				from: "state.destroyed || state.held !== 'none'",
				to: 'state.destroyed',
			}),
			Object.freeze({
				target: 'locksOnlyWithIntent',
				from: '	if (state.destroyed || state.current !== slot) {\n		state.live[slot] = false\n		return\n	}\n',
				to: '',
			}),
			Object.freeze({
				target: 'keepsNewestRequest',
				from: '	if (state.destroyed || state.current !== slot) return\n',
				to: '',
			}),
			Object.freeze({
				target: 'releasesOnDestroy',
				from: "	state.destroyed = true\n	if (state.held !== 'none') state.live[state.held] = false\n",
				to: '	state.destroyed = true\n',
			}),
		]),
	}),
	Object.freeze({
		name: 'editor',
		subjects: Object.freeze(['src/browser/VeneerEditor.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'holdsTheRegion',
			'keepsTheComposition',
			'keepsTheReset',
			'keepsThePrevented',
			'keepsItsOwnWrite',
		]),
		states: 380,
		controls: Object.freeze([
			Object.freeze({
				target: 'holdsTheRegion',
				from: '	state.region = turn\n	sync()\n',
				to: '	state.region = turn\n',
			}),
			Object.freeze({
				target: 'keepsTheComposition',
				from: '	if (state.composing) return\n	if',
				to: '	if',
			}),
			Object.freeze({
				target: 'keepsTheReset',
				from: "	if (state.waiting || state.reset !== 'none') return\n",
				to: '',
			}),
			Object.freeze({
				target: 'keepsThePrevented',
				from: "	if (answer === 'taken') draw()\n	else if (!state.destroyed) sync()\n",
				to: '	draw()\n',
			}),
			Object.freeze({
				target: 'keepsItsOwnWrite',
				from: '	if (state.control === state.region) return\n	rebuild',
				to: '	rebuild',
			}),
		]),
	}),
	Object.freeze({
		name: 'fullscreen',
		subjects: Object.freeze(['src/browser/VeneerFullscreen.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'keepsOuterSession',
			'relaysPageRefusal',
			'reportsOwnRefusalOnce',
			'runsOneEntryAtATime',
			'projectsActive',
		]),
		states: 184,
		controls: Object.freeze([
			Object.freeze({
				target: 'keepsOuterSession',
				from: '	if (state.exits.first || state.exits.second) return\n',
				to: '',
			}),
			Object.freeze({
				target: 'relaysPageRefusal',
				from: '		state.refusals -= 1\n',
				to: '',
			}),
			Object.freeze({
				target: 'reportsOwnRefusalOnce',
				from: '	state.refusals += 1\n',
				to: '',
			}),
			Object.freeze({
				target: 'runsOneEntryAtATime',
				from: '	if (state.enters.first || state.enters.second) return\n',
				to: '',
			}),
			Object.freeze({
				target: 'projectsActive',
				from: '	state.unrelayed = 0\n	state.pressed = state.active\n',
				to: '	state.unrelayed = 0\n',
			}),
			Object.freeze({
				target: 'projectsActive',
				from: '	if (state.destroyed) return\n	state.pressed = state.active',
				to: '	state.pressed = state.active',
			}),
		]),
	}),
	Object.freeze({
		name: 'history',
		subjects: Object.freeze(['src/browser/VeneerEditor.ts']),
		deadlock: false,
		invariants: Object.freeze(['takesWholeSteps', 'keepsEachBox', 'keepsTheWrite']),
		states: 74,
		controls: Object.freeze([
			Object.freeze({
				target: 'takesWholeSteps',
				from: '	if (state.at === 1) state.first = 2\n	else state.second = 2\n',
				to: '',
			}),
			Object.freeze({
				target: 'keepsEachBox',
				from: '	state.composing = false\n	mend()\n',
				to: '	state.composing = false\n',
			}),
			Object.freeze({
				target: 'keepsTheWrite',
				from: '	if (state.at === 0) return\n	if (state.depth',
				to: '	if (state.depth',
			}),
		]),
	}),
	Object.freeze({
		name: 'modal',
		subjects: Object.freeze([
			'src/browser/bootstrap/BootstrapModal.ts',
			'src/browser/bootstrap/BootstrapBackdrop.ts',
			'src/browser/bootstrap/BootstrapTrap.ts',
		]),
		contract: 'tests/src/browser/bootstrap/BootstrapModal.test.ts:934',
		deadlock: false,
		invariants: Object.freeze([
			'marksBodyWhileVisible',
			'locksWhileVisible',
			'trapsOnlyShown',
			'trapsWhileShown',
			'announcesOnlyLive',
			'restoresOverflow',
			'stopsBounceOnDestroy',
		]),
		states: 756,
		controls: Object.freeze([
			Object.freeze({
				target: 'marksBodyWhileVisible',
				from: "state.phase.second === 'waiting' ||",
				to: '',
			}),
			Object.freeze({
				target: 'locksWhileVisible',
				from: '	state.lock.first = false\n	state.marker = false\n',
				to: '	state.marker = false\n',
			}),
			Object.freeze({
				target: 'trapsOnlyShown',
				from: "	state.phase.first = 'closing'\n	if (state.trap === 'first') pass()\n",
				to: "	state.phase.first = 'closing'\n",
			}),
			Object.freeze({
				target: 'trapsWhileShown',
				from: "held ? 'second' : 'none'",
				to: "'none'",
			}),
			Object.freeze({
				target: 'announcesOnlyLive',
				from: '	if (state.destroyed) return\n	state.lateAt',
				to: '	state.lateAt',
			}),
			Object.freeze({
				target: 'restoresOverflow',
				from: "	state.bounce[attempt] = 'idle'\n	state.overflow = 'authored'\n",
				to: "	state.bounce[attempt] = 'idle'\n",
			}),
			Object.freeze({
				target: 'stopsBounceOnDestroy',
				from: "	state.bounce.late = 'idle'\n",
				to: '',
			}),
		]),
	}),
	Object.freeze({
		name: 'alert',
		subjects: Object.freeze(['src/browser/bootstrap/BootstrapAlert.ts']),
		contract: 'src/browser/bootstrap/BootstrapAlert.ts:138',
		deadlock: false,
		invariants: Object.freeze([
			'removesOneTime',
			'staysAfterDestroy',
			'removesAfterFade',
			'keepsMovedFocus',
		]),
		states: 90,
		controls: Object.freeze([
			Object.freeze({
				target: 'removesOneTime',
				from: '	if (state.aborted[attempt]) return\n',
				to: '',
			}),
			Object.freeze({
				target: 'staysAfterDestroy',
				from: '	if (state.pending[1]) state.aborted[1] = true\n',
				to: '',
			}),
			Object.freeze({
				target: 'removesAfterFade',
				from: '	state.shown = false\n	state.pending',
				to: '	state.pending',
			}),
			Object.freeze({
				target: 'keepsMovedFocus',
				from: "	if (state.focus === 'inside') ",
				to: '	',
			}),
		]),
	}),
	Object.freeze({
		name: 'arrival',
		subjects: Object.freeze(['app/browser/Showcase.ts']),
		contract: 'app/browser/Showcase.ts:606',
		deadlock: false,
		invariants: Object.freeze([
			'arrivesAtAddress',
			'arrivesBesideClosedDrawer',
			'staysSilentAfterDestroy',
			'settlesAtAddress',
		]),
		states: 350,
		controls: Object.freeze([
			Object.freeze({
				target: 'arrivesAtAddress',
				from: '	if (!matchesAddress(visit)) return\n',
				to: '',
			}),
			Object.freeze({
				target: 'arrivesBesideClosedDrawer',
				from: "	if (state.drawer !== 'hidden') return\n",
				to: '',
			}),
			Object.freeze({
				target: 'staysSilentAfterDestroy',
				from: '	if (state.live !== visit) return\n	if (state.drawer',
				to: '	if (state.drawer',
			}),
			Object.freeze({
				target: 'settlesAtAddress',
				from: '	if (matchesAddress(visit)) state.address = state.screen\n',
				to: '',
			}),
		]),
	}),
	Object.freeze({
		name: 'offcanvas',
		subjects: Object.freeze([
			'src/browser/bootstrap/BootstrapOffcanvas.ts',
			'src/browser/bootstrap/BootstrapBackdrop.ts',
			'src/browser/bootstrap/BootstrapTrap.ts',
			'src/browser/bootstrap/BootstrapDropdown.ts',
		]),
		contract: 'src/browser/bootstrap/BootstrapOffcanvas.ts:175',
		deadlock: false,
		invariants: Object.freeze([
			'trapsOnlyVisible',
			'reportsPendingTransition',
			'settlesClosed',
			'settlesOpen',
			'namesOpenDialog',
			'dimsWhileOpen',
			'closesMenuWithPanel',
			'releasesOnDestroy',
		]),
		states: 729,
		controls: Object.freeze([
			Object.freeze({
				target: 'trapsOnlyVisible',
				from: '	if (visible()) state.trap = true\n	state.focusing = turn\n}\n\nexport function announce(turn: 1 | 3): void {\n	if (state.focusing !== turn) return\n	state.focusing = 0\n	if (state.destroyed) return\n',
				to: '	state.focusing = turn\n}\n\nexport function announce(turn: 1 | 3): void {\n	if (state.focusing !== turn) return\n	state.focusing = 0\n	if (state.destroyed) return\n	state.trap = true\n',
			}),
			Object.freeze({
				target: 'namesOpenDialog',
				from: 'if (!visible()) state.dialog = false',
				to: 'state.dialog = false',
			}),
			Object.freeze({
				target: 'reportsPendingTransition',
				from: '	if (!visible()) state.lock = false\n	state.settled = turn\n	if (turn === state.turn) state.resting',
				to: '	if (!visible()) state.lock = false\n	state.settled = turn\n	state.resting',
			}),
			Object.freeze({
				target: 'settlesClosed',
				from: 'state.destroyed || turn < state.settled) return\n	if (visible())',
				to: 'state.destroyed) return\n	if (visible())',
			}),
			Object.freeze({
				target: 'settlesOpen',
				from: 'state.destroyed || turn < state.settled) return\n	state.shown = false',
				to: 'state.destroyed) return\n	state.shown = false',
			}),
			Object.freeze({
				target: 'dimsWhileOpen',
				from: "	else state.backdrop = 'shown'\n",
				to: '',
			}),
			Object.freeze({
				target: 'closesMenuWithPanel',
				from: '	state.menu = false\n',
				to: '',
			}),
			Object.freeze({
				target: 'releasesOnDestroy',
				from: 'state.destroyed || turn < state.settled) return\n	if (visible())',
				to: 'turn < state.settled) return\n	if (visible())',
			}),
		]),
	}),
	Object.freeze({
		name: 'branch',
		subjects: Object.freeze(['src/browser/VeneerTree.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'settlesOnlyLiveRequest',
			'abortsOnlyOwnRequest',
			'marksBusyWhilePending',
			'clearsStaleSentence',
			'speaksBesideHost',
			'releasesOnDestroy',
		]),
		states: 2832,
		controls: Object.freeze([
			Object.freeze({
				target: 'settlesOnlyLiveRequest',
				from: "state.aborted[request] === 'none' && ",
				to: '',
			}),
			Object.freeze({
				target: 'abortsOnlyOwnRequest',
				from: 'if (state.slot === request) ',
				to: '',
			}),
			Object.freeze({
				target: 'marksBusyWhilePending',
				from: "	state.slot = 'none'\n	state.busy = false\n}\n\nexport function expand",
				to: "	state.slot = 'none'\n}\n\nexport function expand",
			}),
			Object.freeze({
				target: 'clearsStaleSentence',
				from: "		if (state.records) state.sentence = 'none'\n",
				to: '',
			}),
			Object.freeze({
				target: 'speaksBesideHost',
				from: "	if (state.seat === 'apart') {\n		state.seat = 'beside'\n		return\n	}\n",
				to: '',
			}),
			Object.freeze({
				target: 'releasesOnDestroy',
				from: "	state.destroyed = true\n	abort('caller')\n",
				to: '	state.destroyed = true\n',
			}),
		]),
	}),
	Object.freeze({
		name: 'outline',
		subjects: Object.freeze(['src/browser/VeneerTree.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'keepsShownStop',
			'stopsAtFocus',
			'takesNoOutsideFocus',
			'releasesOnDestroy',
		]),
		states: 438,
		controls: Object.freeze([
			Object.freeze({
				target: 'keepsShownStop',
				from: "	if (state.stop === 'none' || !shown(state.stop)) state.stop = shown('branch') ? 'branch' : 'none'\n",
				to: '',
			}),
			Object.freeze({ target: 'stopsAtFocus', from: '	state.stop = row\n', to: '' }),
			Object.freeze({ target: 'takesNoOutsideFocus', from: ' && inside', to: '' }),
			Object.freeze({
				target: 'releasesOnDestroy',
				from: "	state.destroyed = true\n	state.stop = 'none'\n",
				to: '	state.destroyed = true\n',
			}),
		]),
	}),
	Object.freeze({
		name: 'drag',
		subjects: Object.freeze(['src/browser/VeneerDrag.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'freesTakenPeer',
			'holdsOneGesture',
			'paintsUnderTouch',
			'movesOnlyLiveHosts',
			'returnsFocus',
			'keepsDivertedFocus',
			'releasesOnDestroy',
		]),
		states: 2292,
		controls: Object.freeze([
			Object.freeze({ target: 'freesTakenPeer', from: "	state.phase.peer = 'idle'\n", to: '' }),
			Object.freeze({
				target: 'holdsOneGesture',
				from: "	if (host === 'source' && state.touch !== 'none') return\n",
				to: '',
			}),
			Object.freeze({
				target: 'paintsUnderTouch',
				from: "	if (state.touch !== 'held' || state.destroyed.peer) return\n	state.painted",
				to: '	state.painted',
			}),
			Object.freeze({
				target: 'movesOnlyLiveHosts',
				from: "	if (host === 'source' && state.taken && state.phase.peer === 'deferred') return\n",
				to: '',
			}),
			Object.freeze({
				target: 'returnsFocus',
				from: "	state.restoredFrom = state.focus\n	state.focus = 'anchor'\n",
				to: '	state.restoredFrom = state.focus\n',
			}),
			Object.freeze({
				target: 'keepsDivertedFocus',
				from: "	if (state.focus === 'field') return\n",
				to: '',
			}),
			Object.freeze({
				target: 'releasesOnDestroy',
				from: '	state.destroyed[host] = true\n	release(host)\n',
				to: '	state.destroyed[host] = true\n',
			}),
		]),
	}),
	Object.freeze({
		name: 'collapse',
		subjects: Object.freeze(['src/browser/bootstrap/BootstrapCollapse.ts']),
		contract: 'tests/src/browser/bootstrap/BootstrapCollapse.test.ts:57',
		deadlock: false,
		invariants: Object.freeze(['opensOnePanel', 'keepsNestedPanel', 'releasesOnDestroy']),
		states: 138,
		controls: Object.freeze([
			Object.freeze({ target: 'opensOnePanel', from: '		close(sibling)\n', to: '' }),
			Object.freeze({
				target: 'keepsNestedPanel',
				from: " || container() === 'collapsing'",
				to: '',
			}),
			Object.freeze({
				target: 'releasesOnDestroy',
				from: '	if (state.destroyed[panel]) return\n	state.phase[panel] = wait',
				to: '	state.phase[panel] = wait',
			}),
		]),
	}),
	Object.freeze({
		name: 'tab',
		subjects: Object.freeze(['src/browser/bootstrap/BootstrapTab.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'selectsOneTab',
			'keepsSelectedPane',
			'hidesDeselectedPane',
			'releasesOnDestroy',
		]),
		states: 586,
		controls: Object.freeze([
			Object.freeze({
				target: 'selectsOneTab',
				from: '	if (selected() !== state.outgoing) return\n',
				to: '',
			}),
			Object.freeze({
				target: 'keepsSelectedPane',
				from: '	if (state.active[pane]) return\n	state.shown[pane] = false\n',
				to: '	state.shown[pane] = false\n',
			}),
			Object.freeze({
				target: 'keepsSelectedPane',
				from: '	if (arriving) settle(pane)\n',
				to: '',
			}),
			Object.freeze({
				target: 'hidesDeselectedPane',
				from: '	if (!state.active[pane]) return\n',
				to: '',
			}),
			Object.freeze({
				target: 'hidesDeselectedPane',
				from: '	if (leaving) settle(other)\n',
				to: '',
			}),
			Object.freeze({
				target: 'releasesOnDestroy',
				from: '	state.leaving[other] = false\n',
				to: '',
			}),
		]),
	}),
	Object.freeze({
		name: 'toast',
		subjects: Object.freeze(['src/browser/bootstrap/BootstrapToast.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'settlesNewestRequest',
			'fadesWhileHiding',
			'holdsWhileHovered',
			'armsOnlyVisible',
			'releasesOnDestroy',
		]),
		states: 52,
		controls: Object.freeze([
			Object.freeze({
				target: 'settlesNewestRequest',
				from: "	discard('hiding')\n	state.intent = 'open'\n",
				to: "	state.intent = 'open'\n",
			}),
			Object.freeze({
				target: 'fadesWhileHiding',
				from: "	discard('showing')\n	state.intent = 'closed'\n",
				to: "	state.intent = 'closed'\n",
			}),
			Object.freeze({
				target: 'holdsWhileHovered',
				from: '	clear()\n	state.timers += 1\n',
				to: '	state.timers += 1\n',
			}),
			Object.freeze({
				target: 'armsOnlyVisible',
				from: "	clear()\n	discard('showing')\n",
				to: "	discard('showing')\n",
			}),
			Object.freeze({
				target: 'armsOnlyVisible',
				from: "	if (state.intent !== 'open') return\n",
				to: '',
			}),
			Object.freeze({
				target: 'releasesOnDestroy',
				from: '	clear()\n	state.destroyed = true\n',
				to: '	state.destroyed = true\n',
			}),
		]),
	}),
	Object.freeze({
		name: 'carousel',
		subjects: Object.freeze(['src/browser/bootstrap/BootstrapCarousel.ts']),
		contract: 'tests/src/browser/bootstrap/BootstrapCarousel.test.ts:645',
		deadlock: false,
		invariants: Object.freeze([
			'settlesNewestSelection',
			'keepsPaused',
			'cyclesAfterResume',
			'releasesOnDestroy',
		]),
		states: 798,
		controls: Object.freeze([
			Object.freeze({
				target: 'settlesNewestSelection',
				from: '		state.selections.push(item)\n',
				to: '',
			}),
			Object.freeze({
				target: 'settlesNewestSelection',
				from: "	if (state.target !== 'none') return\n	state.target = item\n",
				to: '	state.target = item\n',
			}),
			Object.freeze({
				target: 'keepsPaused',
				from: "	state.request = 'pause'\n	state.resumed = false\n",
				to: "	state.request = 'pause'\n	if (state.target !== 'none') state.resumed = false\n",
			}),
			Object.freeze({
				target: 'cyclesAfterResume',
				from: '	if (state.resumed) state.cycling = true\n',
				to: '',
			}),
			Object.freeze({
				target: 'releasesOnDestroy',
				from: '	state.selections = []\n	state.resumed = false\n	state.cycling = false\n}\n',
				to: '	state.selections = []\n	state.resumed = false\n}\n',
			}),
		]),
	}),
	Object.freeze({
		name: 'toaster',
		subjects: Object.freeze(['src/browser/VeneerToaster.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'admitsWithinLimit',
			'drainsQueue',
			'hidesOneTime',
			'restartsDelay',
			'dismissesUnheld',
			'holdsWhileHeld',
			'returnsFocus',
			'releasesOnDestroy',
		]),
		states: 756,
		controls: Object.freeze([
			Object.freeze({
				target: 'admitsWithinLimit',
				from: "	if (active('first') || active('second')) return\n",
				to: '',
			}),
			Object.freeze({
				target: 'drainsQueue',
				from: '		state.held = false\n	}\n	refresh()\n',
				to: '		state.held = false\n	}\n',
			}),
			Object.freeze({
				target: 'hidesOneTime',
				from: "	if (state.stage[toast] === 'shown') fade(toast)",
				to: '	fade(toast)',
			}),
			Object.freeze({
				target: 'restartsDelay',
				from: "	state.spent[toast] = false\n	state.timer[toast] = 'idle'\n",
				to: '	state.spent[toast] = false\n',
			}),
			Object.freeze({
				target: 'dismissesUnheld',
				from: '	state.spent[toast] = false\n',
				to: '',
			}),
			Object.freeze({
				target: 'dismissesUnheld',
				from: '		state.focus = target\n		state.held = false\n',
				to: '		state.focus = target\n',
			}),
			Object.freeze({
				target: 'holdsWhileHeld',
				from: '	state.held = true\n	refresh()\n',
				to: '	state.held = true\n',
			}),
			Object.freeze({
				target: 'returnsFocus',
				from: '		state.focus = target\n',
				to: '',
			}),
			Object.freeze({
				target: 'releasesOnDestroy',
				from: "	state.destroyed = true\n	state.timer.first = 'idle'\n",
				to: '	state.destroyed = true\n',
			}),
		]),
	}),
	Object.freeze({
		name: 'tip',
		subjects: Object.freeze(['src/browser/bootstrap/BootstrapTooltip.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'keepsUnderPointer',
			'showsUnderPointer',
			'removesFadedPanel',
			'closesOneTime',
			'hidesAfterLeave',
			'releasesOnDestroy',
		]),
		states: 189,
		controls: Object.freeze([
			Object.freeze({
				target: 'keepsUnderPointer',
				from: "	if (state.visible) state.timer = 'idle'\n",
				to: '',
			}),
			Object.freeze({
				target: 'showsUnderPointer',
				from: '	if (!state.visible) return\n	if (state.hovered',
				to: '	if (state.hovered',
			}),
			Object.freeze({
				target: 'removesFadedPanel',
				from: '		state.panel = false\n		if (state.withheld)',
				to: '		if (state.withheld)',
			}),
			Object.freeze({
				target: 'closesOneTime',
				from: '		state.withheld = true\n',
				to: '',
			}),
			Object.freeze({
				target: 'closesOneTime',
				from: '		if (state.withheld) state.closes += 1\n',
				to: '		state.closes += 1\n',
			}),
			Object.freeze({
				target: 'hidesAfterLeave',
				from: "	state.hovered = 'no'\n	state.timer = 'hide'\n",
				to: "	state.hovered = 'no'\n",
			}),
			Object.freeze({
				target: 'releasesOnDestroy',
				from: "	state.destroyed = true\n	state.timer = 'idle'\n",
				to: '	state.destroyed = true\n',
			}),
		]),
	}),
	Object.freeze({
		name: 'palette',
		subjects: Object.freeze(['src/browser/VeneerPalette.ts', 'src/browser/VeneerListbox.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'answersShownText',
			'failsOnItsPage',
			'marksLateWhileAsking',
			'asksWhileShown',
			'releasesOnDestroy',
		]),
		states: 644,
		controls: Object.freeze([
			Object.freeze({
				target: 'answersShownText',
				from: "	if (failed) state.asked[state.page] = 'none'\n",
				to: '',
			}),
			Object.freeze({
				target: 'failsOnItsPage',
				from: 'if (failed || state.asked[page] !== text) send()',
				to: 'if (state.asked[page] !== text) send()',
			}),
			Object.freeze({
				target: 'marksLateWhileAsking',
				from: "	state.request = 'none'\n	state.late = false\n",
				to: "	state.request = 'none'\n",
			}),
			Object.freeze({
				target: 'asksWhileShown',
				from: '	state.focused = false\n	interrupt()\n	cancel()\n}\n\nexport function focus',
				to: '	state.focused = false\n	interrupt()\n}\n\nexport function focus',
			}),
			Object.freeze({
				target: 'releasesOnDestroy',
				from: '	state.shown = false\n	state.focused = false\n	cancel()\n',
				to: '	state.shown = false\n	state.focused = false\n',
			}),
		]),
	}),
	Object.freeze({
		name: 'player',
		subjects: Object.freeze(['src/browser/VeneerPlayer.ts']),
		contract: 'src/browser/VeneerPlayer.ts:167',
		deadlock: false,
		invariants: Object.freeze([
			'reportsRefusalOneTime',
			'reportsEachRefusal',
			'staysSilentAfterDestroy',
			'projectsActive',
		]),
		states: 260,
		controls: Object.freeze([
			Object.freeze({
				target: 'reportsRefusalOneTime',
				from: "	if (state.settle === 'broken') return\n",
				to: '',
			}),
			Object.freeze({
				target: 'reportsEachRefusal',
				from: '	state.refusals += 1\n	report()\n',
				to: '	state.refusals += 1\n',
			}),
			Object.freeze({
				target: 'staysSilentAfterDestroy',
				from: '	if (state.destroyed) return\n	state.reports',
				to: '	state.reports',
			}),
			Object.freeze({
				target: 'projectsActive',
				from: '	if (state.destroyed) return\n	state.pressed',
				to: '	state.pressed',
			}),
		]),
	}),
	Object.freeze({
		name: 'playground',
		subjects: Object.freeze(['app/browser/Playground.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'resetsWhatRuns',
			'revokesEveryBlob',
			'checksOnlyCurrent',
			'runsOnlyCurrent',
			'keepsAuthoredOnReset',
			'keepsCustomScript',
			'endsEveryScope',
		]),
		states: 128,
		controls: Object.freeze([
			Object.freeze({
				target: 'checksOnlyCurrent',
				from: '	abortChecks()\n	state.current = slot\n	state.timer = slot\n	state.custom = true\n',
				to: '	state.current = slot\n	state.timer = slot\n	state.custom = true\n',
			}),
			Object.freeze({
				target: 'checksOnlyCurrent',
				from: "	abortChecks()\n	state.current = slot\n	state.timer = slot\n	if (!state.custom) state.script = 'markup'\n",
				to: "	state.current = slot\n	state.timer = slot\n	if (!state.custom) state.script = 'markup'\n",
			}),
			Object.freeze({
				target: 'keepsCustomScript',
				from: "	if (!state.custom) state.script = 'markup'\n",
				to: "	state.script = 'markup'\n",
			}),
			Object.freeze({
				target: 'runsOnlyCurrent',
				from: '	if (state.destroyed || state.current !== slot) return\n',
				to: '	if (state.destroyed) return\n',
			}),
			Object.freeze({
				target: 'keepsAuthoredOnReset',
				from: '	if (state.destroyed || state.current !== slot) {\n		state.scopes[slot] = false\n		return\n	}\n',
				to: '	if (state.destroyed) {\n		state.scopes[slot] = false\n		return\n	}\n',
			}),
			Object.freeze({
				target: 'resetsWhatRuns',
				from: '	state.stage = slot\n}\n\nexport function restore',
				to: '	state.stage = slot\n	state.reset = false\n}\n\nexport function restore',
			}),
			Object.freeze({
				target: 'revokesEveryBlob',
				from: '	state.blob[slot] = false\n',
				to: '',
			}),
			Object.freeze({
				target: 'endsEveryScope',
				from: "	state.destroyed = true\n	state.timer = 'none'\n",
				to: '	state.destroyed = true\n',
			}),
			Object.freeze({
				target: 'endsEveryScope',
				from: '		state.scopes[slot] = false\n		return\n	}\n	state.stage = slot',
				to: '		return\n	}\n	state.stage = slot',
			}),
		]),
	}),
	Object.freeze({
		name: 'popout',
		subjects: Object.freeze(['src/browser/VeneerPopout.ts']),
		contract: 'src/browser/VeneerPopout.ts:216',
		deadlock: false,
		invariants: Object.freeze([
			'keepsLaterWindow',
			'returnsHostAfterWindow',
			'closesWindowOnDestroy',
			'projectsPlace',
			'runsOneEntryAtATime',
			'runsExitDuringEntry',
			'releasesCloseListener',
		]),
		states: 160,
		controls: Object.freeze([
			Object.freeze({
				target: 'runsOneEntryAtATime',
				from: "	if (state.moves[1] !== 'rest' || state.moves[2] !== 'rest') return\n",
				to: '',
			}),
			Object.freeze({
				target: 'runsExitDuringEntry',
				from: '	state.asked = true\n',
				to: "	state.asked = true\n	if (state.moves[1] === 'settling' || state.moves[2] === 'settling') return\n",
			}),
			Object.freeze({
				target: 'returnsHostAfterWindow',
				from: '	state.home = true\n',
				to: '	state.home = state.framed\n',
			}),
			Object.freeze({
				target: 'projectsPlace',
				from: '	state.kept = true\n',
				to: '',
			}),
			Object.freeze({
				target: 'projectsPlace',
				from: '	project(false)\n',
				to: '',
			}),
			Object.freeze({
				target: 'keepsLaterWindow',
				from: '	if (turn === 2) state.notices[1] = false\n',
				to: '',
			}),
			Object.freeze({
				target: 'returnsHostAfterWindow',
				from: '	state.stay = 0\n	state.home = true\n',
				to: '	state.stay = 0\n',
			}),
			Object.freeze({
				target: 'closesWindowOnDestroy',
				from: '		close(turn)\n		return\n',
				to: '		return\n',
			}),
			Object.freeze({
				target: 'projectsPlace',
				from: '	state.kept = true\n	state.home = false\n	change()\n',
				to: '	state.kept = true\n	state.home = false\n',
			}),
			Object.freeze({
				target: 'releasesCloseListener',
				from: '	state.listener = false\n',
				to: '',
			}),
		]),
	}),
	Object.freeze({
		name: 'settings',
		subjects: Object.freeze(['app/browser/Settings.ts']),
		contract: 'app/browser/Settings.ts:312',
		deadlock: false,
		invariants: Object.freeze([
			'readsApartFromSaves',
			'staysSilentAfterDestroy',
			'saysSavedForStored',
			'neverSaysSavedAfterCancel',
		]),
		states: 1090,
		controls: Object.freeze([
			Object.freeze({
				target: 'readsApartFromSaves',
				from: "	if (state.saving !== 'none') return\n",
				to: '',
			}),
			Object.freeze({
				target: 'staysSilentAfterDestroy',
				from: "	state.reading = 'none'\n	if (state.destroyed) return\n",
				to: "	state.reading = 'none'\n",
			}),
			Object.freeze({
				target: 'saysSavedForStored',
				from: '	state.record = revision\n',
				to: '',
			}),
			Object.freeze({
				target: 'neverSaysSavedAfterCancel',
				from: '	if (state.canceled) return\n	state.canceledAt = false\n',
				to: '',
			}),
		]),
	}),
	Object.freeze({
		name: 'splitter',
		subjects: Object.freeze(['src/browser/VeneerSplitter.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'releasesWhenDormant',
			'projectsWhenAwake',
			'dropsCaptureWithoutBox',
			'changesOnlyWithBox',
			'restoresOriginOnAbort',
			'releasesOnDestroy',
		]),
		states: 1200,
		controls: Object.freeze([
			Object.freeze({
				target: 'releasesWhenDormant',
				from: '		if (state.projected) release()\n',
				to: '',
			}),
			Object.freeze({
				target: 'projectsWhenAwake',
				from: "	if (!state.projected) {\n		state.notice = 'none'\n		project()\n	}\n",
				to: '',
			}),
			Object.freeze({
				target: 'dropsCaptureWithoutBox',
				from: '		if (state.captured) checkGeometry()\n',
				to: '',
			}),
			Object.freeze({
				target: 'changesOnlyWithBox',
				from: "export function call(kind: 'resize' | 'collapse' | 'expand'): void {\n	if (state.destroyed || state.captured) return\n	reconcile()\n	if (!state.box) return\n",
				to: "export function call(kind: 'resize' | 'collapse' | 'expand'): void {\n	if (state.destroyed || state.captured) return\n	reconcile()\n",
			}),
			Object.freeze({
				target: 'restoresOriginOnAbort',
				from: '		state.size = state.origin\n',
				to: '',
			}),
			Object.freeze({
				target: 'releasesOnDestroy',
				from: '	state.abortedAt = false\n	release()\n',
				to: '	state.abortedAt = false\n',
			}),
		]),
	}),
	Object.freeze({
		name: 'suggestions',
		subjects: Object.freeze(['src/browser/VeneerCombobox.ts', 'src/browser/VeneerListbox.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'asksForFieldText',
			'abortsSuperseded',
			'marksBusyWhilePending',
			'opensForTypedText',
			'rereadsEveryReset',
			'releasesOnDestroy',
		]),
		states: 996,
		controls: Object.freeze([
			Object.freeze({
				target: 'asksForFieldText',
				from: "	if (state.text !== 'committed') collapse()\n",
				to: '',
			}),
			Object.freeze({
				target: 'abortsSuperseded',
				from: "	if (live(query)) state.request[query] = 'aborted'\n",
				to: '',
			}),
			Object.freeze({
				target: 'marksBusyWhilePending',
				from: '	state.busy = false\n	if (live(query))',
				to: '	if (live(query))',
			}),
			Object.freeze({
				target: 'opensForTypedText',
				from: '	abort()\n	state.expanded = false\n',
				to: '	abort()\n',
			}),
			Object.freeze({
				target: 'rereadsEveryReset',
				from: "	if (state.destroyed || state.reset[turn] !== 'none') return\n",
				to: '	if (state.destroyed) return\n',
			}),
			Object.freeze({
				target: 'releasesOnDestroy',
				from: '	state.destroyed = true\n	collapse()\n',
				to: '	state.destroyed = true\n',
			}),
		]),
	}),
	Object.freeze({
		name: 'scope',
		subjects: Object.freeze(['src/browser/Veneer.ts', 'src/browser/VeneerRegistry.ts']),
		contract: 'tests/src/browser/Veneer.test.ts:618',
		deadlock: false,
		invariants: Object.freeze([
			'keepsOneLive',
			'endsOnlyItsOwn',
			'leavesNothing',
			'endsPeerAfterThrow',
			'runsNoLateCallback',
			'findsFromBoth',
			'admitsItsDocument',
			'freesHostOfFailure',
		]),
		states: 7000,
		controls: Object.freeze([
			Object.freeze({
				target: 'keepsOneLive',
				from: "	if (state.entry !== 'none') return\n	const slot",
				to: '	const slot',
			}),
			Object.freeze({
				target: 'endsOnlyItsOwn',
				from: "state.life.first === 'live' && state.owner.first === 'inner'",
				to: "state.life.first === 'live'",
			}),
			Object.freeze({
				target: 'leavesNothing',
				from: "	if ((creator === 'outer' || creator === 'inner') && !serves(creator)) return\n",
				to: '',
			}),
			Object.freeze({
				target: 'endsPeerAfterThrow',
				from: '	if (state.leaving.peer) return\n',
				to: '',
			}),
			Object.freeze({
				target: 'runsNoLateCallback',
				from: '	if (!serves(scope)) return\n',
				to: '',
			}),
			Object.freeze({
				target: 'findsFromBoth',
				from: 'state.origin === from || standing() === from',
				to: 'state.origin === from',
			}),
			Object.freeze({
				target: 'admitsItsDocument',
				from: " && state.seat === 'home') return 'inner'",
				to: ") return 'inner'",
			}),
			Object.freeze({
				target: 'freesHostOfFailure',
				from: "	state.entry = 'none'\n	state.origin = 'home'\n",
				to: '',
			}),
		]),
	}),
	Object.freeze({
		name: 'interval',
		subjects: Object.freeze(['src/browser/VeneerInterval.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'holdsGap',
			'projectsValues',
			'stopsHeldEvent',
			'reportsMovedChange',
			'clearsOnDestroy',
		]),
		states: 5000,
		controls: Object.freeze([
			Object.freeze({
				target: 'holdsGap',
				from: "\tconst low: Level = thumb === 'low' ? clampLow(asked, high) : state.domLow === 2 ? 1 : state.domLow\n",
				to: "\tconst low: Level = thumb === 'low' ? asked : state.domLow === 2 ? 1 : state.domLow\n",
			}),
			Object.freeze({
				target: 'projectsValues',
				from: '\tstate.committedLow = low\n\tstate.committedHigh = high\n\tproject()\n}',
				to: '\tstate.committedLow = low\n\tstate.committedHigh = high\n}',
			}),
			Object.freeze({
				target: 'stopsHeldEvent',
				from: '\tconst passes = held !== prior\n\tif (passes && held === prior)',
				to: '\tconst passes = true\n\tif (passes && held === prior)',
			}),
			Object.freeze({
				target: 'reportsMovedChange',
				from: '\tconst prior = commit ? committed : live\n',
				to: '\tconst prior = live\n',
			}),
			Object.freeze({
				target: 'clearsOnDestroy',
				from: "\tstate.destroyed = true\n\tstate.reread[1] = 'idle'\n\tstate.reread[2] = 'idle'\n",
				to: '\tstate.destroyed = true\n',
			}),
		]),
	}),
	Object.freeze({
		name: 'vue',
		subjects: Object.freeze(['src/vue/helpers.ts']),
		deadlock: false,
		invariants: Object.freeze([
			'holdsOneEngine',
			'endsWithComponent',
			'servesPresentHost',
			'namesLiveEngine',
			'callsOneTime',
		]),
		states: 2000,
		controls: Object.freeze([
			Object.freeze({
				target: 'holdsOneEngine',
				from: "\tif (state.held !== 'none' && state.held !== next) return\n",
				to: '',
			}),
			Object.freeze({
				target: 'endsWithComponent',
				from: "\tif (state.held !== 'none') end()\n",
				to: '',
			}),
			Object.freeze({
				target: 'endsWithComponent',
				from: "\tif (liveHost() !== next) {\n\t\tstate.held = 'none'\n\t\tstate.live[next] = false\n\t\treturn\n\t}\n",
				to: '',
			}),
			Object.freeze({
				target: 'servesPresentHost',
				from: '\t\tstate.leaveQueued = true\n\t\tstate.enterQueued = true\n\t}\n\tstate.node = node\n',
				to: '\t\tstate.enterQueued = true\n\t}\n\tstate.node = node\n',
			}),
			Object.freeze({
				target: 'servesPresentHost',
				from: "\tif (state.held !== 'none' && next !== state.held) drop()\n",
				to: '',
			}),
			Object.freeze({
				target: 'namesLiveEngine',
				from: "\tstate.ref = 'none'\n",
				to: '',
			}),
			Object.freeze({
				target: 'callsOneTime',
				from: '\tif (state.held === next) return\n',
				to: '',
			}),
		]),
	}),
])

/** Lists every decision-matrix scope proved under {@link MATRIX_ROOT}. */
export const MATRIX_SCOPES = Object.freeze([
	'attach',
	'autocomplete',
	'calendar',
	'caret',
	'clock',
	'closer',
	'collapse',
	'combobox',
	'confirm',
	'contents',
	'copier',
	'drag',
	'dropdown',
	'editor',
	'floater',
	'form',
	'intake',
	'interval',
	'listbox',
	'menu',
	'mode',
	'mount',
	'overflow',
	'pages',
	'palette',
	'password',
	'player',
	'playground',
	'pressed',
	'progress',
	'regain',
	'reset',
	'resizer',
	'return',
	'rove',
	'scope',
	'script',
	'sidebars',
	'splitter',
	'state',
	'status',
	'table',
	'tagger',
	'tile',
	'time',
	'timer',
	'tip',
	'toaster',
	'tree',
	'vue',
	'wizard',
] as const)

/** Names the directory holding the part catalogs the reconciliation matrices rule on. */
export const PARTS_ROOT = join(WORKSPACE_ROOT, 'tests', 'fixtures', 'parts')

/** Lists every reconciliation scope: one catalog under {@link PARTS_ROOT} and one matrix under {@link MATRIX_ROOT}. */
export const PART_SCOPES = Object.freeze([
	'uicookies',
	'chromium',
	'applications',
	'drafts',
] as const)

// Reads every script under a directory as one text, with its comments removed.
function readScripts(directory: string): string {
	return readdirSync(directory, { recursive: true, encoding: 'utf8' })
		.filter((name) => name.endsWith('.ts'))
		.toSorted((left, right) => left.localeCompare(right, 'en'))
		.map((name) => readFileSync(join(directory, name), 'utf8'))
		.join('\n')
		.replaceAll(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gmu, '')
}

// Compiles each public sheet entry a workspace holds into one text, so a Sass construct reads as no CSS feature.
function readSheets(root: string): string {
	return ['src/bootstrap/index.scss', 'src/styles/index.scss', 'src/styles/themes/index.scss']
		.map((entry) => join(root, entry))
		.filter((entry) => existsSync(entry))
		.map((entry) => compile(entry, { style: 'expanded' }).css)
		.join('\n')
}

// Quotes a text for use inside a regular expression.
function quotePattern(text: string | undefined): string {
	return (text ?? '').replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`)
}

// Reads a catalog cell as text, with `unset` for a cell that holds no string; `none` is a matrix operator.
function readCell(value: unknown): string {
	return isString(value) && value !== 'none' ? value : 'unset'
}

// Lists the first capture of a pattern over each file name of a directory.
function listStems(directory: string, pattern: RegExp): readonly string[] {
	return readdirSync(directory, 'utf8').flatMap((name) => pattern.exec(name)?.[1] ?? [])
}

/**
 * Reads whether a text uses the web platform feature a compatibility key names.
 * @param key - A compatibility key of a CSS property, property value, at-rule, at-rule feature, selector, or function, of an interface, or of a global attribute.
 * @param sheets - The compiled stylesheet text to search for a CSS key.
 * @param scripts - The script source to search for an interface or an attribute.
 * @returns `true` when the text holds the token the key names; `false` for a key of any other form.
 * @example
 * ```ts
 * readPlatformUse('css.properties.field-sizing', 'textarea { field-sizing: content; }', '') // true
 * readPlatformUse('api.CloseWatcher', '', 'new ResizeObserver(report)') // false
 * ```
 */
export function readPlatformUse(key: string, sheets: string, scripts: string): boolean {
	const [domain, kind, name, value, detail] = key.split('.')
	// A deeper key names one behavior of a value or a selector, which no token shows.
	if (detail !== undefined || (kind === 'selectors' && value !== undefined)) return false
	if (domain === 'css' && kind === 'properties')
		return new RegExp(
			value === undefined
				? String.raw`(?:^|[\s;{(])${quotePattern(name)}\s*:`
				: String.raw`(?:^|[\s;{(])${quotePattern(name)}\s*:[^;{}]*(?<![\w-])${quotePattern(value.replaceAll('_', '-'))}(?![\w-])`,
			'mu',
		).test(sheets)
	if (domain === 'css' && kind === 'at-rules')
		return new RegExp(
			value === undefined
				? `@${quotePattern(name)}(?![\\w-])`
				: `@${quotePattern(name)}(?![\\w-])[^{;]*(?<![\\w-])${quotePattern(value)}(?![\\w-])`,
			'u',
		).test(sheets)
	if (domain === 'css' && kind === 'selectors')
		return new RegExp(`::?${quotePattern(name)}(?![\\w-])`, 'u').test(sheets)
	// A type whose name ends in `-value` holds keywords, and each of its properties shows them.
	if (domain === 'css' && kind === 'types' && name?.endsWith('-value')) return false
	if (domain === 'css' && kind === 'types')
		return new RegExp(`(?<![\\w.-])${quotePattern(value ?? name)}\\(`, 'u').test(sheets)
	if (domain === 'api' && name === undefined)
		return new RegExp(`\\b${quotePattern(kind)}\\b`, 'u').test(scripts)
	if (domain === 'html' && kind === 'global_attributes')
		return new RegExp(`['"\`\\[]${quotePattern(name)}['"\`=\\]]`, 'u').test(`${scripts}\n${sheets}`)
	return false
}

/**
 * Reads the subjects of one reconciliation scope from its catalog under {@link PARTS_ROOT}.
 * @param scope - A member of {@link PART_SCOPES}.
 * @param root - The workspace whose compiled public sheets and `src/` scripts decide the `used` cell of a `chromium` subject. Default: {@link WORKSPACE_ROOT}.
 * @param directory - The directory holding the catalog. Default: {@link PARTS_ROOT}.
 * @returns One subject for each catalog part: `family` and `part` for `uicookies`; `source`, `kind`, and `part` for `applications` and `drafts`; `floor`, `domain`, `group`, `used`, and `part` for `chromium`.
 * @throws Thrown when the catalog is not an object holding a `parts` list of records with a string `part`.
 * @example
 * ```ts
 * readPartSubjects('uicookies')[0] // { family: '3d-effects', part: '3d-button-press-effects' }
 * ```
 */
export function readPartSubjects(
	scope: string,
	root = WORKSPACE_ROOT,
	directory = PARTS_ROOT,
): readonly MatrixSubject[] {
	const catalog: unknown = JSON.parse(readFileSync(join(directory, `${scope}.json`), 'utf8'))
	if (!isRecord(catalog) || !isArray(catalog.parts))
		throw new Error(`Expected the ${scope} catalog to hold a parts list`)
	const floor = typeof catalog.floor === 'number' ? catalog.floor : Number.POSITIVE_INFINITY
	const sheets = scope === 'chromium' ? readSheets(root) : ''
	const scripts = scope === 'chromium' ? readScripts(join(root, 'src')) : ''
	return catalog.parts.map((entry: unknown): MatrixSubject => {
		if (!isRecord(entry) || !isString(entry.part))
			throw new Error(`Expected every ${scope} part to be a record with a string part`)
		if (scope === 'uicookies') return { family: readCell(entry.family), part: entry.part }
		if (scope === 'applications' || scope === 'drafts')
			return { source: readCell(entry.source), kind: readCell(entry.kind), part: entry.part }
		const keys = isArray(entry.keys) ? entry.keys.filter(isString) : []
		return {
			floor: typeof entry.chrome !== 'number' ? 'absent' : entry.chrome <= floor ? 'at' : 'after',
			domain: readCell(entry.domain),
			group: readCell(entry.group),
			used: keys.some((key) => readPlatformUse(key, sheets, scripts)) ? 'yes' : 'no',
			part: entry.part,
		}
	})
}

/**
 * Collects every home a `held` row of a reconciliation matrix can name.
 * @param root - The workspace to read. Default: {@link WORKSPACE_ROOT}.
 * @returns `src`, each section fragment's stem under `app/browser/sections`, each page module's stem under `app/browser`, and each engine module's stem under `src/browser` and `src/browser/bootstrap`.
 * @example
 * ```ts
 * collectPartHomes().includes('pagination') // true
 * collectPartHomes().includes('VeneerTable') // true
 * ```
 */
export function collectPartHomes(root = WORKSPACE_ROOT): readonly string[] {
	return [
		'src',
		...listStems(join(root, 'app/browser/sections'), /^([a-z0-9-]+)\.html$/u),
		...listStems(join(root, 'app/browser'), /^([A-Z][A-Za-z]+)\.ts$/u),
		...listStems(join(root, 'src/browser'), /^(Veneer[A-Z][A-Za-z]+)\.ts$/u),
		...listStems(join(root, 'src/browser/bootstrap'), /^([A-Z][A-Za-z]+)\.ts$/u),
	]
}

/**
 * Runs the parity entry with a scratch workspace as its working directory.
 * @param files - The scratch files by workspace-relative path.
 * @returns The entry's output; the promise rejects with the exit code and stderr when the entry exits nonzero.
 * @example
 * ```ts
 * await runParity({ 'guides/veneer.md': guide, 'tmp/captures/states/registry.json': registry })
 * ```
 */
export async function runParity(files: Readonly<Record<string, string>>) {
	const scratch = createScratch({ files })
	try {
		return await promisify(execFile)(
			process.execPath,
			['--experimental-strip-types', resolve(WORKSPACE_ROOT, 'tests/fixtures/parity.ts')],
			{ cwd: scratch.path, encoding: 'utf8', windowsHide: true },
		)
	} finally {
		await scratch.destroy()
	}
}

/**
 * Reads TypeScript test titles from disk and separates todo and nonliteral titles.
 * @param root - Workspace containing the tests directory. Default: WORKSPACE_ROOT.
 * @returns Matchable, excluded, and todo titles with workspace-relative files and title lines.
 * @throws Thrown when the test inventory cannot be read or a registration file yields no lexed titles.
 * @example
 * readCaseTitles().titles.some(({ title }) => title === 'guides') // true
 */
export function readCaseTitles(root = WORKSPACE_ROOT): {
	readonly titles: readonly CaseTitle[]
	readonly excluded: readonly CaseTitle[]
	readonly todo: readonly CaseTitle[]
} {
	const titles: CaseTitle[] = []
	const excluded: CaseTitle[] = []
	const todo: CaseTitle[] = []
	for (const [file, text] of Object.entries(
		readInventory(root, ['tests'], { extensions: ['.ts'] }),
	)) {
		const registrations = readCaseRegistrations(text)
		if (registrations.heads > 0 && registrations.titles.length === 0)
			throw new Error(`lexed: ${file}: registration heads yielded no titles`)
		for (const title of registrations.titles) {
			const record: CaseTitle = { ...title, file }
			if (record.modifiers.includes('todo')) todo.push(record)
			else if (record.matcher === undefined) excluded.push(record)
			else titles.push(record)
		}
	}
	return { titles, excluded, todo }
}

/**
 * Collects the rows of a matrix whose `proof` or `-proof` outcome names no test case that runs.
 * @param matrix - Matrix whose rows that hold each name the title of their proving case.
 * @param root - Workspace containing the tests directory. Default: WORKSPACE_ROOT.
 * @returns The IDs of the rows without a proving case, in matrix order.
 * @example
 * collectUnprovenRows(readMatrix(MATRIX_ROOT, 'scope')) // []
 */
export function collectUnprovenRows(matrix: Matrix, root = WORKSPACE_ROOT): readonly string[] {
	const titles = new Set(
		readCaseTitles(root)
			.titles.filter(({ modifiers }) => !modifiers.includes('skip'))
			.map(({ title }) => title),
	)
	return matrix.rows
		.filter(({ state }) => state === 'holds')
		.filter(
			({ outcomes }) =>
				!outcomes.some(
					({ key, value }) => /^(?:.+-)?proof$/.test(key) && titles.has(String(value)),
				),
		)
		.map(({ id }) => id)
}

function matchesSkippedCall(node: ESTree.Expression | ESTree.Super): boolean {
	const parts: string[] = []
	const stack: Array<ESTree.Expression | ESTree.Super> = [node]
	for (const current of stack) {
		if (current.type === 'Identifier') parts.push(current.name)
		else if (current.type === 'CallExpression') stack.push(current.callee)
		else if (current.type === 'MemberExpression' && !current.computed) {
			parts.push(current.property.name)
			stack.push(current.object)
		}
	}
	const root = parts.at(-1)
	return (
		(root === 'describe' || root === 'it' || root === 'test') &&
		(parts.includes('skip') || parts.includes('todo'))
	)
}

function blankExcludedSource(file: string, text: string): string {
	const parsed = parseSync(file, text)
	const spans: Array<{ readonly start: number; readonly end: number }> = parsed.comments.map(
		({ start, end }) => ({ start, end }),
	)
	new Visitor({
		CallExpression(node) {
			if (matchesSkippedCall(node.callee)) spans.push({ start: node.start, end: node.end })
		},
	}).visit(parsed.program)
	if (spans.length === 0) return text
	const ordered = spans.toSorted((left, right) => left.start - right.start || left.end - right.end)
	const merged: Array<{ readonly start: number; readonly end: number }> = []
	for (const span of ordered) {
		const last = merged.at(-1)
		if (last === undefined || span.start > last.end) merged.push(span)
		else merged[merged.length - 1] = { start: last.start, end: Math.max(last.end, span.end) }
	}
	const chunks: string[] = []
	for (const [index, span] of merged.entries()) {
		const previous = merged[index - 1]?.end ?? 0
		chunks.push(text.slice(previous, span.start))
		chunks.push(text.slice(span.start, span.end).replaceAll(/[^\n]/gu, ' '))
	}
	chunks.push(text.slice(merged.at(-1)?.end ?? 0))
	return chunks.join('')
}

/**
 * Reads the table of a matrix file that names the test that drives each of its rows.
 * @param scope - Scope of the matrix file.
 * @param root - Workspace containing the tests directory. Default: WORKSPACE_ROOT.
 * @returns The ID of each row of the table with the title of its test, and none where the file or its table is absent.
 * @example
 * readMatrixProofs('table') // []
 */
export function readMatrixProofs(
	scope: string,
	root = WORKSPACE_ROOT,
): ReadonlyArray<{ readonly row: string; readonly test: string }> {
	const file = resolve(root, 'tests/fixtures/matrices', `${scope}.md`)
	if (!existsSync(file)) return []
	return readSkillTables(readFileSync(file, 'utf8'))
		.flat()
		.flatMap(({ row, test }) => (row === undefined || test === undefined ? [] : [{ row, test }]))
}

/**
 * Collects the rows that hold in a matrix and that no case under `tests/src` and `tests/app` reads.
 * @param matrices - Matrices whose rows a case must read.
 * @param root - Workspace containing the tests directory. Default: WORKSPACE_ROOT.
 * @returns The IDs of the rows without a case, in matrix order.
 * @remarks A case reads a row in one of four ways: it filters the parsed matrix by the section of the
 * row, it hands the whole matrix to `scanMatrixCases`, it names the ID of the row, or the table that
 * {@link readMatrixProofs} reads names the title of the case, which runs. Where the filter takes the
 * section from a variable, each section that the file quotes counts. Comments, skipped
 * suites, and skipped cases read none. The scan leaves out a row that names its case in a `proof` cell,
 * which {@link collectUnprovenRows} reads, and a row whose one outcome is a `ruling` or `fail`, because
 * no state reaches its pair.
 * @example
 * collectUndrivenRows([readMatrix(MATRIX_ROOT, 'table')]) // []
 */
export function collectUndrivenRows(
	matrices: readonly Matrix[],
	root = WORKSPACE_ROOT,
): readonly string[] {
	const files = Object.entries(
		readInventory(root, ['tests/src', 'tests/app'], { extensions: ['.ts'] }),
	).map(([file, text]) => blankExcludedSource(file, text))
	const titles = new Set(
		readCaseTitles(root)
			.titles.filter(({ modifiers }) => !modifiers.includes('skip'))
			.map(({ title }) => title),
	)
	const named = new Set([
		...files.flatMap((text) => text.match(/\b[a-z]+-\d+\b/gu) ?? []),
		...matrices.flatMap(({ scope }) =>
			readMatrixProofs(scope, root)
				.filter(({ test }) => titles.has(test))
				.map(({ row }) => row),
		),
	])
	return matrices.flatMap(({ scope, rows }) => {
		// The match ends where the block or the call around the parse closes.
		const call = new RegExp(
			String.raw`^(\t*)(?:const (\w+) = |.*)parseMatrix\(\s*(?:'${scope}'|scope),[^]*?(?=\n(?!\1)\t*[^\t\n]|$(?![^]))`,
			'gmu',
		)
		const readers = files
			.filter((text) =>
				new RegExp(String.raw`(?:parseMatrix\(\s*|scope: )'${scope}'`, 'u').test(text),
			)
			.flatMap((text) =>
				[...text.matchAll(call)].map(([body, , name]) => ({
					quoted: /\.section === \w/u.test(body) ? text : body,
					whole:
						name !== undefined &&
						new RegExp(String.raw`scanMatrixCases\(\s*${name}\b`, 'u').test(body),
				})),
			)
		return rows
			.filter(({ state }) => state === 'holds')
			.filter(({ outcomes }) => !outcomes.some(({ key }) => /^(?:.+-)?proof$/u.test(key)))
			.filter(({ outcomes }) =>
				outcomes.some(({ key, value }) => key !== 'ruling' && value !== 'fail'),
			)
			.filter(
				({ id, section }) =>
					!named.has(id) &&
					!readers.some(({ quoted, whole }) => whole || quoted.includes(`'${section}'`)),
			)
			.map(({ id }) => id)
	})
}

/**
 * Loads the Sass and TypeScript source population of the styles faces.
 * Retains TypeScript files for S46's Oxlint proof and a later TypeScript reader,
 * though the Sass reader ignores them.
 * @param root - Workspace directory to read. Default: WORKSPACE_ROOT.
 * @returns Workspace-relative path keys and exact disk contents under the styles faces.
 * @example
 * readStyleSources().get('src/styles/index.scss')
 */
export function readStyleSources(root: string = WORKSPACE_ROOT): ReadonlyMap<string, string> {
	return new Map(
		Object.entries(
			readInventory(root, ['src/bootstrap', 'src/styles', 'src/onehalf', 'src/highcontrast'], {
				extensions: ['.scss', '.ts'],
			}),
		),
	)
}

/** Lists the workspace targets whose TypeScript makes up the test toolchain. */
export const TOOLCHAIN_TARGETS: readonly string[] = Object.freeze([
	'tests',
	'configs',
	'vite.config.ts',
])

/**
 * Reads what the test toolchain imports from one package, grouped by the specifier it imports.
 * @param name - Package name whose bare specifier and subpath specifiers are read.
 * @param root - Workspace directory to read. Default: WORKSPACE_ROOT.
 * @returns One row per matching specifier, sorted by specifier, each with sorted value names, type-only names, and workspace-relative files.
 * @throws Thrown when a toolchain target is missing or a TypeScript file does not parse.
 * @remarks A specifier matches when it is the name or opens with the name and a slash, so a sibling
 * package that shares the name's prefix is not read. A name is the exported name, never the local
 * alias, and a default import reads as `default`. A namespace import, a side-effect import, a
 * re-export of every name, and a dynamic import whose result is not destructured claim the specifier
 * and add no name. A name imported anywhere as a value is a value, so `types` holds only names every
 * import takes as a type.
 * @example
 * readPackageImports('@orkestrel/capture').map(({ specifier }) => specifier) // ['@orkestrel/capture', '@orkestrel/capture/server']
 */
export function readPackageImports(name: string, root = WORKSPACE_ROOT): readonly PackageImport[] {
	const claims = Object.entries(
		readInventory(root, TOOLCHAIN_TARGETS, { extensions: ['.ts', '.mts', '.cts', '.tsx'] }),
	).flatMap(([file, text]) => {
		const parsed = parseSync(file, text)
		const [failure] = parsed.errors
		if (failure !== undefined) throw new Error(`Unreadable imports at ${file}: ${failure.message}`)
		const found: Array<{
			readonly specifier: string
			readonly name: string | undefined
			readonly type: boolean
		}> = []
		new Visitor({
			ImportDeclaration(node) {
				const specifier = node.source.value
				if (node.specifiers.length === 0) found.push({ specifier, name: undefined, type: false })
				for (const entry of node.specifiers) {
					if (entry.type === 'ImportNamespaceSpecifier')
						found.push({ specifier, name: undefined, type: false })
					else if (entry.type === 'ImportDefaultSpecifier')
						found.push({ specifier, name: 'default', type: node.importKind === 'type' })
					else
						found.push({
							specifier,
							name:
								entry.imported.type === 'Identifier'
									? entry.imported.name
									: String(entry.imported.value),
							type: node.importKind === 'type' || entry.importKind === 'type',
						})
				}
			},
			ExportNamedDeclaration(node) {
				if (node.source === null) return
				const specifier = node.source.value
				if (node.specifiers.length === 0) found.push({ specifier, name: undefined, type: false })
				for (const entry of node.specifiers)
					found.push({
						specifier,
						name: entry.local.type === 'Identifier' ? entry.local.name : String(entry.local.value),
						type: node.exportKind === 'type' || entry.exportKind === 'type',
					})
			},
			ExportAllDeclaration(node) {
				found.push({ specifier: node.source.value, name: undefined, type: false })
			},
			ImportExpression(node) {
				if (node.source.type === 'Literal' && typeof node.source.value === 'string')
					found.push({ specifier: node.source.value, name: undefined, type: false })
			},
			VariableDeclarator(node) {
				const source =
					node.init?.type === 'AwaitExpression' && node.init.argument.type === 'ImportExpression'
						? node.init.argument.source
						: undefined
				if (
					source?.type !== 'Literal' ||
					typeof source.value !== 'string' ||
					node.id.type !== 'ObjectPattern'
				)
					return
				for (const property of node.id.properties)
					if (
						property.type === 'Property' &&
						!property.computed &&
						property.key.type === 'Identifier'
					)
						found.push({ specifier: source.value, name: property.key.name, type: false })
			},
		}).visit(parsed.program)
		return found.map((claim) => ({ ...claim, file }))
	})
	const matched = claims.filter(
		({ specifier }) => specifier === name || specifier.startsWith(`${name}/`),
	)
	return [...new Set(matched.map(({ specifier }) => specifier))].sort().map((specifier) => {
		const rows = matched.filter((claim) => claim.specifier === specifier)
		const values = new Set(
			rows.flatMap((row) => (row.name === undefined || row.type ? [] : [row.name])),
		)
		return {
			specifier,
			values: [...values].sort(),
			types: [
				...new Set(
					rows.flatMap((row) =>
						row.name === undefined || !row.type || values.has(row.name) ? [] : [row.name],
					),
				),
			].sort(),
			files: [...new Set(rows.map((row) => row.file))].sort(),
		}
	})
}

/**
 * Reads the commands an installed package manifest registers, with each entry's absolute path.
 * @param directory - Installed package directory holding the manifest.
 * @returns Entry paths keyed by command; a string `bin` is keyed by the unscoped package name, and an absent `bin` reads as an empty record.
 * @throws Thrown when the manifest names no package, or its `bin` is neither a path nor a record of paths.
 * @example
 * readPackageBins('node_modules/@orkestrel/capture').capture // '<directory>/dist/bin/main.js'
 */
export function readPackageBins(directory: string): Readonly<Record<string, string>> {
	const manifest: unknown = JSON.parse(readFileSync(resolve(directory, 'package.json'), 'utf8'))
	if (!isRecord(manifest) || !isString(manifest.name))
		throw new Error(`The manifest in ${directory} names no package`)
	const bin = manifest.bin
	if (bin === undefined) return {}
	if (isString(bin)) return { [manifest.name.replace(/^@[^/]+\//u, '')]: resolve(directory, bin) }
	if (!isRecord(bin))
		throw new Error(`The manifest in ${directory} declares a bin that is not a path or a record`)
	return Object.fromEntries(
		Object.entries(bin).map(([command, path]) => {
			if (!isString(path))
				throw new Error(`The manifest in ${directory} declares no path for the ${command} command`)
			return [command, resolve(directory, path)]
		}),
	)
}

/**
 * Reads the package scripts whose opening command is one of the named commands.
 * @param bins - Command names to match against each script's opening command.
 * @param root - Workspace directory holding the manifest. Default: WORKSPACE_ROOT.
 * @returns One row per matching script, in manifest order, with the token after the command as its subcommand.
 * @throws Thrown when the manifest declares no record of string scripts.
 * @remarks Only the opening command of a script line is read: a command chained after `&&`, piped,
 * or run through another runner is not a match.
 * @example
 * readScriptCommands(['capture']).find(({ script }) => script === 'journey') // { script: 'journey', bin: 'capture', subcommand: 'journey' }
 */
export function readScriptCommands(
	bins: readonly string[],
	root = WORKSPACE_ROOT,
): readonly ScriptCommand[] {
	const manifest: unknown = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
	if (!isRecord(manifest) || !isRecord(manifest.scripts))
		throw new Error(`The manifest in ${root} declares no scripts`)
	return Object.entries(manifest.scripts).flatMap(([script, line]) => {
		if (!isString(line)) throw new Error(`The manifest in ${root} declares no text for ${script}`)
		const [bin, subcommand] = line.trim().split(/\s+/u)
		return bin !== undefined && bins.includes(bin) ? [{ script, bin, subcommand }] : []
	})
}

/** Names the built Bootstrap stylesheet. */
export const BOOTSTRAP_SHEET_PATH = resolve(WORKSPACE_ROOT, 'dist/src/bootstrap/index.css')

/** Names the command that builds the Bootstrap stylesheet. */
export const BOOTSTRAP_BUILD_SCRIPT = 'npm run build:src:bootstrap'

/** Names the built browser engine entry. */
export const BROWSER_SURFACE_PATH = resolve(WORKSPACE_ROOT, 'dist/src/browser/index.js')

/** Names the command that builds the browser engine entry. */
export const BROWSER_BUILD_SCRIPT = 'npm run build:src:browser'

const SHEET_CACHE = new Map<string, string>()
const KEYS_CACHE = new Map<string, readonly string[]>()
const INVENTORY_CACHE = new Map<string, InventoryRecord>()

/** Pins the bundled Bootstrap 5.3.8 SHA-256 used by the conformance proof. */
export const BOOTSTRAP_DIGEST = '4a50207b956a4ab943640ee993118b554a34e96a23261cfe58b9aa1807a7849b'

/**
 * Reads the engine fixture and verifies every cited file against installed Bootstrap.
 * @param path - The fixture path relative to the workspace or absolute. Default: the committed engine fixture.
 * @returns The guarded record with verified version and file digests.
 * @throws Thrown when the fixture is malformed or an installed source differs from its pin.
 * @example
 * ```ts
 * readBootstrapEngine().version // '5.3.8'
 * ```
 */
export function readBootstrapEngine(path = 'tests/fixtures/bootstrap/engine.json'): EngineRecord {
	const record: unknown = JSON.parse(readFileSync(resolve(WORKSPACE_ROOT, path), 'utf8'))
	if (!isEngineRecord(record)) throw new Error('The Bootstrap engine fixture is malformed')
	if (record.version !== readBootstrapVersion())
		throw new Error('The Bootstrap engine version does not match')
	for (const [file, digest] of Object.entries(record.files)) {
		if (
			createHash('sha256')
				.update(readFileSync(resolve(WORKSPACE_ROOT, file)))
				.digest('hex') !== digest
		)
			throw new Error(`The Bootstrap engine digest does not match: ${file}`)
	}
	return record
}

/**
 * Reads the sample partial's expected drop-in and layered outputs from their JSON fixture.
 * @param path - The fixture path. Default: the committed samples fixture.
 * @returns The two expected CSS texts, held in JSON so the formatter never canonicalises them.
 * @throws Thrown when the fixture is malformed.
 * @example
 * ```ts
 * readBootstrapSamples().dropin.includes('.hazards') // true
 * ```
 */
export function readBootstrapSamples(
	path = resolve(WORKSPACE_ROOT, 'tests/fixtures/bootstrap/samples.json'),
): { readonly dropin: string; readonly layered: string } {
	const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'))
	if (!isRecord(parsed) || !isString(parsed.dropin) || !isString(parsed.layered))
		throw new Error('The Bootstrap samples fixture is malformed')
	return { dropin: parsed.dropin, layered: parsed.layered }
}

/**
 * Projects CSS text into statement tokens without parsing its grammar.
 * @param css - The CSS text, including comments and repeated statements.
 * @returns Tokens in encounter order, with comments removed, whitespace collapsed, and lone closing braces omitted.
 * @example
 * ```ts
 * collectStatements('.sample { color: red; }') // ['.sample {', 'color: red;']
 * ```
 */
export function collectStatements(css: string): readonly string[] {
	return css
		.replace(/\/\*[\s\S]*?\*\//gu, '')
		.replace(/\s+/gu, ' ')
		.split(/(?<=[;{}])/u)
		.map((statement) => statement.trim())
		.filter((statement) => statement.length > 0 && statement !== '}')
}

/**
 * Compares CSS statement tokens at each source position.
 * @param before - The CSS text before the change.
 * @param after - The CSS text after the change.
 * @returns Differing indices and both texts; a missing side reads as an empty string.
 * @example
 * ```ts
 * diffStatements('color: red;', 'color: blue;') // [{ index: 0, before: 'color: red;', after: 'color: blue;' }]
 * ```
 */
export function diffStatements(
	before: string,
	after: string,
): ReadonlyArray<{
	readonly index: number
	readonly before: string
	readonly after: string
}> {
	const prior = collectStatements(before)
	const later = collectStatements(after)
	return Array.from({ length: Math.max(prior.length, later.length) }, (_, index) => ({
		index,
		before: prior[index] ?? '',
		after: later[index] ?? '',
	})).filter((pair) => pair.before !== pair.after)
}

/**
 * Projects literal bundled regions into the authored modules that emit them.
 * @param record - The inventory supplying regions in source order.
 * @returns Frozen module entries with ordered partials, excluding the utilities API region.
 * @example
 * ```ts
 * collectBootstrapPartials(readBootstrapInventory())[0]?.module // 'src/bootstrap/_tokens.scss'
 * ```
 */
export function collectBootstrapPartials(record: InventoryRecord): ReadonlyArray<{
	readonly module: string
	readonly partials: readonly string[]
}> {
	const modules = new Map<string, string[]>()
	for (const { partial } of record.regions) {
		if (partial === 'scss/utilities/_api.scss') continue
		const module =
			partial === 'scss/mixins/_banner.scss' || partial === 'scss/_root.scss'
				? 'src/bootstrap/_tokens.scss'
				: partial === 'scss/_reboot.scss'
					? 'src/bootstrap/_reset.scss'
					: `src/bootstrap/components/${basename(partial)}`
		const partials = modules.get(module) ?? []
		partials.push(partial)
		modules.set(module, partials)
	}
	return Object.freeze(
		[...modules].map(([module, partials]) =>
			Object.freeze({ module, partials: Object.freeze(partials) }),
		),
	)
}

/**
 * Loads and validates an inventory against the installed, digest-pinned Bootstrap bundle.
 * @param path - The inventory path relative to the workspace or absolute. Default: the committed oracle.
 * @returns The validated record, cached by absolute path after a successful read.
 * @throws Thrown when the record is malformed or its source identity differs from the bundled pin.
 * @remarks The optional path lets proofs exercise refusal through real scratch files without changing the committed fixture.
 * @example
 * ```ts
 * readBootstrapInventory().version // '5.3.8'
 * ```
 */
export function readBootstrapInventory(
	path = 'tests/fixtures/bootstrap/oracle.json',
): InventoryRecord {
	const target = resolve(WORKSPACE_ROOT, path)
	const cached = INVENTORY_CACHE.get(target)
	if (cached !== undefined) return cached
	const record: unknown = JSON.parse(readFileSync(target, 'utf8'))
	if (!isInventoryRecord(record)) throw new Error('The Bootstrap inventory is malformed')
	const bytes = readFileSync(
		createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css'),
	)
	if (
		record.digest !== BOOTSTRAP_DIGEST ||
		createHash('sha256').update(bytes).digest('hex') !== BOOTSTRAP_DIGEST ||
		record.source !== 'node_modules/bootstrap/dist/css/bootstrap.css' ||
		record.version !== readBootstrapVersion() ||
		record.bytes !== bytes.length ||
		record.lines !==
			bytes
				.toString('utf8')
				.replace(/\n$/u, '')
				.split(/\r\n|\n/u).length
	) {
		throw new Error('The Bootstrap inventory does not match the bundled source pin')
	}
	const queue: unknown[] = [record]
	while (queue.length > 0) {
		const value = queue.pop()
		if (isArray(value) || isRecord(value)) {
			for (const child of Object.values(value)) queue.push(child)
			Object.freeze(value)
		}
	}
	INVENTORY_CACHE.set(target, record)
	return record
}

/**
 * Serializes inventory nodes as expanded CSS without reading or parsing CSS text.
 * @param nodes - Ordered records, retaining declaration occurrences and verbatim comments.
 * @param depth - The nesting depth used for two-space indentation. Default: 0.
 * @returns Expanded CSS with no trailing newline.
 * @remarks Selector fields retain the inventory's whitespace normalization; blank lines separate top-level blocks. Exact byte layout is not retained by the inventory.
 * @example
 * ```ts
 * renderNodes([{ kind: 'statement', line: 1, text: '@charset "UTF-8";' }])
 * ```
 */
export function renderNodes(nodes: readonly InventoryNode[], depth = 0): string {
	const indent = '  '.repeat(depth)
	return nodes
		.map((node, index) => {
			const previous = nodes[index - 1]
			const separator =
				index === 0
					? ''
					: depth === 0 && previous?.kind !== 'comment' && previous?.kind !== 'statement'
						? '\n\n'
						: '\n'
			if (node.kind === 'comment' || node.kind === 'statement')
				return `${separator}${indent}${node.text}`
			if (node.kind === 'rule') {
				const declarations = node.declarations
					.map(
						({ property, value, important }) =>
							`${indent}  ${property}: ${value}${important ? ' !important' : ''};`,
					)
					.join('\n')
				return `${separator}${indent}${node.selector} {\n${declarations}${declarations.length > 0 ? '\n' : ''}${indent}}`
			}
			const header =
				node.kind === 'group'
					? `@${node.name}${node.params.length > 0 ? ` ${node.params}` : ''}`
					: `@keyframes ${node.name}`
			const children = renderNodes(node.kind === 'group' ? node.nodes : node.frames, depth + 1)
			return `${separator}${indent}${header} {\n${children}${children.length > 0 ? '\n' : ''}${indent}}`
		})
		.join('')
}

/**
 * Reads a recorded region's raw lines from the digest-pinned bundled stylesheet.
 * @param record - The inventory carrying the bundled digest and region boundaries.
 * @param partial - The exact partial name in the region table.
 * @returns Inclusive region lines joined with newline characters.
 * @throws Thrown when the digest differs, the region is missing, or its bounds are invalid.
 * @example
 * ```ts
 * readInventoryRegion(readBootstrapInventory(), 'scss/_root.scss')
 * ```
 */
export function readInventoryRegion(record: InventoryRecord, partial: string): string {
	const bytes = readFileSync(
		createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css'),
	)
	if (
		record.digest !== BOOTSTRAP_DIGEST ||
		createHash('sha256').update(bytes).digest('hex') !== BOOTSTRAP_DIGEST
	)
		throw new Error('The Bootstrap region source does not match the bundled digest')
	const region = requireValue(
		record.regions.find((entry) => entry.partial === partial),
		`The inventory region ${partial} is missing`,
	)
	const lines = bytes.toString('utf8').split(/\r\n|\n/u)
	if (
		!Number.isSafeInteger(region.firstLine) ||
		!Number.isSafeInteger(region.lastLine) ||
		region.firstLine < 1 ||
		region.lastLine < region.firstLine ||
		region.lastLine > record.lines
	)
		throw new Error('The inventory region bounds are invalid')
	return lines.slice(region.firstLine - 1, region.lastLine).join('\n')
}

/**
 * Projects the utility region into its base pass and ordered top-level groups.
 * @param record - The bundled inventory supplying boundaries and ordered nodes.
 * @returns Passes with source bounds, rendered nodes, and occurrence-qualified names.
 * @throws Thrown when the utility region or its base pass is absent.
 * @example
 * ```ts
 * collectUtilityPasses(readBootstrapInventory())[0]?.name // 'base'
 * ```
 */
export function collectUtilityPasses(record: InventoryRecord): ReadonlyArray<{
	readonly name: string
	readonly first: number
	readonly last: number
	readonly nodes: readonly InventoryNode[]
}> {
	const region = requireValue(
		record.regions.find((entry) => entry.partial === 'scss/utilities/_api.scss'),
		'The utilities region is missing',
	)
	const nodes = record.nodes.filter(
		(node) => node.line >= region.firstLine && node.line <= region.lastLine,
	)
	const boundary = nodes.findIndex((node) => node.kind === 'group')
	const base = boundary < 0 ? nodes : nodes.slice(0, boundary)
	const first = requireValue(
		base.find((node) => node.kind === 'rule'),
		'The utilities base pass is missing',
	)
	const occurrences = new Map<string, number>()
	return Object.freeze([
		Object.freeze({
			name: 'base',
			first: first.line,
			last: (nodes[boundary]?.line ?? region.lastLine + 1) - 1,
			nodes: Object.freeze(base),
		}),
		...nodes.flatMap((node, index) => {
			if (node.kind !== 'group') return []
			const header = `@${node.name} ${node.params}`
			const occurrence = (occurrences.get(header) ?? 0) + 1
			occurrences.set(header, occurrence)
			return [
				Object.freeze({
					name: header + (occurrence === 1 ? '' : ` #${occurrence}`),
					first: node.line,
					last: (nodes[index + 1]?.line ?? region.lastLine + 1) - 1,
					nodes: Object.freeze([node]),
				}),
			]
		}),
	])
}

/**
 * Compiles a scratch Sass entry string with workspace-relative module resolution.
 * @param text - The Sass entry text.
 * @returns Expanded CSS emitted by the installed compiler.
 * @throws Thrown when compilation fails, including an unresolved module.
 * @example
 * ```ts
 * compileEntry('$color: red;\n.sample { color: $color; }')
 * ```
 */
export function compileEntry(text: string): string {
	return compileString(text, { loadPaths: [WORKSPACE_ROOT], style: 'expanded' }).css
}

/**
 * Creates a scratch directory under the workspace's `tmp`, which a fresh clone does not hold.
 * @returns The scratch directory; the caller destroys it.
 * @example
 * const scratch = createWorkspaceScratch()
 */
export function createWorkspaceScratch(): ScratchInterface {
	const parent = join(WORKSPACE_ROOT, 'tmp')
	mkdirSync(parent, { recursive: true })
	return createScratch({ parent })
}

/**
 * Compiles a consumer's package imports against the workspace manifest and Sass sources.
 * @param text - Consumer Sass using the pkg: scheme.
 * @returns Expanded CSS from the real Node package importer.
 * @example
 * compilePublicSass("@use 'pkg:@orkestrel/veneer/bootstrap/scss' with ($layered: false);")
 */
export function compilePublicSass(text: string): string {
	const scratch = createWorkspaceScratch()
	try {
		scratch.write(
			'node_modules/@orkestrel/veneer/package.json',
			readFileSync(resolve(WORKSPACE_ROOT, 'package.json'), 'utf8'),
		)
		for (const face of ['styles', 'bootstrap'])
			scratch.link(
				`node_modules/@orkestrel/veneer/src/${face}`,
				resolve(WORKSPACE_ROOT, 'src', face),
			)
		return compileString(text, {
			importers: [new NodePackageImporter(scratch.path)],
			style: 'expanded',
		}).css
	} finally {
		scratch.destroy()
	}
}

/** Names the driver a child Node process runs to print a built module's export names. */
export const MODULE_DRIVER_SOURCE = `const entry = await import(process.argv[2])
process.stdout.write(JSON.stringify(Object.keys(entry).sort()))
`

/**
 * Names the driver a child Node process runs to cross every packed core copy's error guard with
 * every copy's errors.
 *
 * @remarks
 * The driver takes the installed package specifier and the path of a copied `import` target. It
 * loads three copies, the installed `import` entry, the installed `require` entry, and the copy,
 * and prints the count of distinct `VeneerError` classes they hold, whether each copy keys its
 * brand `Symbol.for('@orkestrel/veneer.VeneerError')`, and one verdict record per guard and error
 * copy pair: an error, a subclass instance, a same-code look-alike without the brand, a transparent
 * `Proxy` over the error, and a plain object carrying only the brand.
 */
export const GUARD_DRIVER_SOURCE = `import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
const [specifier, copy] = process.argv.slice(2)
const copies = Object.entries({
	import: await import(specifier),
	require: createRequire(import.meta.url)(specifier),
	copy: await import(pathToFileURL(copy).href),
})
const readVerdict = (guard, origin) => {
	const error = new origin.VeneerError('Hidden', { code: 'TIP_HIDDEN' })
	const subclass = Reflect.construct(origin.VeneerError, ['Hidden', { code: 'TIP_HIDDEN' }], class extends origin.VeneerError {})
	const lookalike = Object.assign(Object.create(origin.VeneerError.prototype), { code: 'TIP_HIDDEN', message: 'Hidden' })
	const plain = { code: 'TIP_HIDDEN' }
	Object.defineProperty(plain, origin.VENEER_ERROR_BRAND, { value: plain })
	return {
		error: guard.isVeneerError(error),
		subclass: guard.isVeneerError(subclass),
		lookalike: guard.isVeneerError(lookalike),
		proxy: guard.isVeneerError(new Proxy(error, {})),
		plain: guard.isVeneerError(plain),
	}
}
process.stdout.write(JSON.stringify({
	classes: new Set(copies.map(([, entry]) => entry.VeneerError)).size,
	keyed: copies.every(([, entry]) => entry.VENEER_ERROR_BRAND === Symbol.for('@orkestrel/veneer.VeneerError')),
	verdicts: Object.fromEntries(copies.flatMap(([guard, guarding]) => copies.map(([origin, originating]) => [guard + ' guard, ' + origin + ' error', readVerdict(guarding, originating)]))),
}))
`

/**
 * Reads a stylesheet from disk on every call.
 *
 * @param path - The file path, resolved against the workspace root.
 * @param script - The command that produces the file.
 * @returns The file's exact text.
 * @throws Thrown when the file is missing, naming the build command, or a read fails.
 * @example
 * ```ts
 * readSheet(BOOTSTRAP_SHEET_PATH, BOOTSTRAP_BUILD_SCRIPT)
 * ```
 */
export function readSheet(path: string, script: string): string {
	const target = resolve(WORKSPACE_ROOT, path)
	if (!existsSync(target)) throw new Error(`The built file ${target} is missing; run \`${script}\``)
	return readFileSync(target, 'utf8')
}

/**
 * Loads a stylesheet and caches its text by absolute path.
 *
 * @param path - The file path, resolved against the workspace root.
 * @param script - The command that produces the file.
 * @returns The text from the first successful load.
 * @throws Thrown when the uncached file cannot be read; a missing file names the build command.
 * @example
 * ```ts
 * loadSheet(BOOTSTRAP_SHEET_PATH, BOOTSTRAP_BUILD_SCRIPT)
 * ```
 */
export function loadSheet(path: string, script: string): string {
	const target = resolve(WORKSPACE_ROOT, path)
	const cached = SHEET_CACHE.get(target)
	if (cached !== undefined) return cached
	const sheet = readSheet(target, script)
	SHEET_CACHE.set(target, sheet)
	return sheet
}

/**
 * Drives a built ES module in a child Node process and caches its sorted export names by
 * absolute path.
 *
 * @param path - The module path, resolved against the workspace root.
 * @param script - The command that produces the module.
 * @returns The export names from the first successful drive, sorted.
 * @throws Thrown when the uncached file is missing, naming the build command, or when the child
 *   process fails or prints no name list.
 * @remarks
 * A real runtime loads the artifact, the way the distribution proof drives an installed entry, so
 * the reading is what a consumer's Node receives rather than what this process's module loader
 * would resolve. The driver lives in a scratch directory for the length of the call.
 * @example
 * ```ts
 * readModuleKeys(BROWSER_SURFACE_PATH, BROWSER_BUILD_SCRIPT).includes('createBootstrapPlugins') // true
 * ```
 */
export function readModuleKeys(path: string, script: string): readonly string[] {
	const target = resolve(WORKSPACE_ROOT, path)
	const cached = KEYS_CACHE.get(target)
	if (cached !== undefined) return cached
	if (!existsSync(target)) throw new Error(`The built file ${target} is missing; run \`${script}\``)
	const scratch = createWorkspaceScratch()
	try {
		const driver = scratch.write('drive.mjs', MODULE_DRIVER_SOURCE)
		const result = spawnSync(process.execPath, [driver, pathToFileURL(target).href], {
			cwd: WORKSPACE_ROOT,
			encoding: 'utf8',
			windowsHide: true,
		})
		if (result.status !== 0) {
			throw new Error(`The module ${target} failed to load in Node: ${result.stderr.trim()}`)
		}
		const keys: unknown = JSON.parse(result.stdout)
		if (!isArray(keys) || !keys.every(isString)) {
			throw new Error(`The module ${target} printed no export name list`)
		}
		KEYS_CACHE.set(target, keys)
		return keys
	} finally {
		scratch.destroy()
	}
}

/**
 * Reads the installed Bootstrap version from its manifest.
 *
 * @returns The version string the package declares.
 * @throws Thrown when the manifest is missing, invalid, or carries no version string.
 * @example
 * ```ts
 * readBootstrapVersion() // '5.3.8'
 * ```
 */
export function readBootstrapVersion(): string {
	const path = createRequire(import.meta.url).resolve('bootstrap/package.json')
	const manifest: unknown = JSON.parse(readFileSync(path, 'utf8'))
	if (!isRecord(manifest)) throw new Error('bootstrap/package.json is not a JSON object')
	if (!isString(manifest.version))
		throw new Error('bootstrap/package.json carries no version string')
	return manifest.version
}

/**
 * Normalizes CSS through the installed Sass compiler without CSSOM declaration loss.
 * @param css - The CSS source text.
 * @returns Compressed CSS with ordinary comments removed.
 * @remarks Compare one pass on each side, never a pass over a pass; the banner can change on a second pass.
 * @example
 * ```ts
 * roundTrip('.sample { color: red; }') // '.sample{color:red}'
 * ```
 */
export function roundTrip(css: string): string {
	return compileString(css, { syntax: 'css', style: 'compressed' }).css
}

/**
 * Compiles a Sass entry with the installed compiler in expanded style.
 * @param entry - The entry path relative to the workspace or absolute.
 * @returns Expanded CSS emitted by the installed Sass compiler.
 * @example
 * ```ts
 * compileSass('src/bootstrap/index.scss')
 * ```
 */
export function compileSass(entry: string): string {
	return compile(resolve(WORKSPACE_ROOT, entry), { style: 'expanded' }).css
}

/**
 * Compiles a probe rule that requires one contrast bar of the styles mixins.
 * @param color - Sass color expression the probe holds against the bar.
 * @param surface - Optional Sass color expression of the surface the color is read on; `#fafafa` when omitted.
 * @param alpha - Optional Sass number that composites a translucent ink over the surface.
 * @returns Expanded CSS of the probe rule.
 * @example
 * compileContrastProbe('#0177a9') // contains '--probe: #0177a9;'
 */
export function compileContrastProbe(color: string, surface = '#fafafa', alpha?: string): string {
	return compileEntry(
		`@use 'src/styles/mixins' as *; .probe { --probe: #{require-contrast('--bs-primary-text-emphasis', ${color}, ${surface}, 4.5${alpha === undefined ? '' : `, ${alpha}`})}; }`,
	)
}

/**
 * Compiles a probe rule that steps a hue toward black until every bar clears.
 * @param token - Token name the step reports on refusal.
 * @param start - Sass color expression the step begins from.
 * @param bars - Sass list of surface and bar pairs.
 * @param alpha - Optional Sass number that composites a translucent ink over each surface.
 * @returns Expanded CSS of the probe rule.
 * @example
 * compileStepProbe('--bs-primary', '#0184bc', '((#fff 4),)') // contains '--probe: #0184bc;'
 */
export function compileStepProbe(
	token: string,
	start: string,
	bars: string,
	alpha?: string,
): string {
	return compileEntry(
		`@use 'src/styles/mixins' as *; .probe { --probe: #{step('${token}', ${start}, #000, ${bars}${alpha === undefined ? '' : `, ${alpha}`})}; }`,
	)
}

/**
 * Compiles Sass text as though it were the file at a path.
 * @param text - Sass source text.
 * @param path - Absolute path the text is resolved as.
 * @returns Compiled CSS.
 * @example
 * compileSassAs('.a { b: c }', resolve(WORKSPACE_ROOT, 'src/styles/_a.scss')) // contains 'b: c'
 */
export function compileSassAs(text: string, path: string): string {
	return compileString(text, { loadPaths: [WORKSPACE_ROOT], url: pathToFileURL(path) }).css
}

/**
 * Reads the Markdown files of the `enterprise-veneer` skill a workspace or an installed package holds.
 * @param root - Absolute path of the directory that holds `skills/`.
 * @returns Each file's text with `\n` line ends, keyed by its path relative to the skill's directory.
 * @example
 * readSkill(WORKSPACE_ROOT)['SKILL.md']?.includes('# Enterprise Veneer') // true
 */
export function readSkill(root: string): Readonly<Record<string, string>> {
	const directory = 'skills/enterprise-veneer'
	return Object.fromEntries(
		Object.entries(readInventory(root, [directory], { extensions: ['.md'] })).map(
			([path, text]) => [path.slice(directory.length + 1), text.replaceAll('\r\n', '\n')],
		),
	)
}

/**
 * Collects each icon that the cards, the tables, and the fences of the skill name.
 * @param skill - The files of the skill, as {@link readSkill} returns them.
 * @returns The names in the `Symbols` rows, in the cells of each `Icon` column, and in each `use`, each one time, in alphabetical order.
 * @example
 * collectSkillSymbols({ 'references/engines.md': '| Symbols | `eye`, `copy` |' }) // ['copy', 'eye']
 */
export function collectSkillSymbols(skill: Readonly<Record<string, string>>): readonly string[] {
	const names = Object.values(skill).flatMap((text) => [
		...[...text.matchAll(/^\| Symbols .*$/gmu)].flatMap(([row]) =>
			[...row.matchAll(/`([^`]+)`/gu)].map(([, name = '']) => name),
		),
		...readSkillTables(text)
			.flat()
			.flatMap(({ Icon = '' }) => [...Icon.matchAll(/`([^`]+)`/gu)].map(([, name = '']) => name)),
		...[...text.matchAll(/<use href="#([a-z0-9-]+)"/gu)].map(([, name = '']) => name),
	])
	return [...new Set(names)].toSorted()
}

/**
 * Renders one file of Bootstrap Icons as the `symbol` that a page draws from.
 * @param name - The name of the file, without its extension.
 * @returns The `symbol` with the name as its `id`, and the parts of the picture in it, on one line.
 * @throws Thrown when the installed set holds no file of the name.
 * @example
 * renderSkillSymbol('list').startsWith('<symbol id="list" viewBox="0 0 16 16">') // true
 */
export function renderSkillSymbol(name: string): string {
	const file = join(WORKSPACE_ROOT, 'node_modules/bootstrap-icons/icons', `${name}.svg`)
	const picture = /<svg[^>]*viewBox="([^"]+)"[^>]*>([\s\S]*)<\/svg>/u.exec(
		readFileSync(file, 'utf8'),
	)
	const parts = requireValue(picture?.[2])
		.split('\n')
		.map((line) => line.trim())
	return `<symbol id="${name}" viewBox="${requireValue(picture?.[1])}">${parts.join('')}</symbol>`
}

/**
 * Compiles the assertions of the skill's cards against the workspace types and reports each false one.
 * @param assertions - The assertions, each on one line, as `buildSkillAssertions` returns them.
 * @returns The label of each assertion that does not compile, with the compiler's message.
 * @example
 * inspectSkillAssertions([{ column: 'Detail', label: 'planted', code: ';(true) satisfies false' }])
 */
export function inspectSkillAssertions(assertions: readonly SkillAssertion[]): readonly string[] {
	return compileWorkspaceModules({
		skill: [SKILL_ASSERTION_HEAD, ...assertions.map(({ code }) => code), ''].join('\n'),
	}).map(
		// The head takes line 1, so the first assertion stands on line 2.
		({ line, message }) => `${assertions[line - 2]?.label ?? 'head'}: ${message}`,
	)
}

/** Describes one call that sends an event, with the wire event and the veto that its arguments resolve to. */
export interface EventEmission {
	readonly file: string
	readonly line: number
	/** The wire event, absent where no registry member resolves. */
	readonly event: string | undefined
	/** Whether a prevented event stops what follows, absent where the call states no literal. */
	readonly cancelable: boolean | undefined
}

/** Describes one name of a source file: the range that reads it, and where its value comes from. */
interface EmissionBinding {
	readonly file: string
	readonly name: string
	readonly start: number
	readonly end: number
	/** The value of a constant or a getter. */
	readonly value: ESTree.Node | undefined
	/** The member that a pattern takes from the value. */
	readonly key: string | undefined
	/** The function that a parameter belongs to, and its place among the parameters. */
	readonly owner: string | undefined
	readonly index: number
}

/** Describes one call of a named function. */
interface EmissionCall {
	readonly file: string
	readonly name: string
	readonly node: ESTree.CallExpression
}

/** Holds what the emission scan reads names from. */
interface EmissionSource {
	readonly bindings: readonly EmissionBinding[]
	readonly calls: readonly EmissionCall[]
	readonly registries: Readonly<Record<string, Readonly<Record<string, string>>>>
}

type EmissionValue = string | Readonly<Record<string, string>> | undefined

function readCallName(node: ESTree.CallExpression): string | undefined {
	return node.callee.type === 'MemberExpression'
		? readKeyText(node.callee.property)
		: readKeyText(node.callee)
}

function findEmissionBinding(
	source: EmissionSource,
	file: string,
	name: string,
	place: number,
): EmissionBinding | undefined {
	return source.bindings
		.filter(
			(entry) =>
				entry.file === file && entry.name === name && entry.start <= place && place < entry.end,
		)
		.toSorted((left, right) => left.end - left.start - (right.end - right.start))[0]
}

function resolveEmissionValue(
	source: EmissionSource,
	file: string,
	node: ESTree.Node | null | undefined,
	trail: ReadonlySet<EmissionBinding> = new Set(),
): readonly EmissionValue[] {
	if (node === null || node === undefined) return [undefined]
	if (node.type === 'Literal') return [typeof node.value === 'string' ? node.value : undefined]
	if (node.type === 'ConditionalExpression')
		return [node.consequent, node.alternate].flatMap((branch) =>
			resolveEmissionValue(source, file, branch, trail),
		)
	const held = node.type === 'MemberExpression' && node.object.type === 'ThisExpression'
	if (node.type === 'MemberExpression' && !held) {
		const keys = node.computed
			? resolveEmissionValue(source, file, node.property, trail)
			: [readKeyText(node.property)]
		return resolveEmissionValue(source, file, node.object, trail).flatMap((registry) =>
			keys.map((key) =>
				typeof registry === 'object' && typeof key === 'string' ? registry[key] : undefined,
			),
		)
	}
	const name = node.type === 'MemberExpression' ? readKeyText(node.property) : readKeyText(node)
	if (name === undefined) return [undefined]
	const binding = findEmissionBinding(source, file, name, node.start)
	if (binding === undefined) return [source.registries[name]]
	if (trail.has(binding)) return [undefined]
	const reached = new Set([...trail, binding])
	if (binding.owner !== undefined) {
		// A private method answers its own class alone, so its callers stand in the same file.
		const calls = source.calls.filter(
			(call) => call.name === binding.owner && (call.file === file || !call.name.startsWith('#')),
		)
		const values = calls.flatMap((call) =>
			resolveEmissionValue(source, call.file, call.node.arguments[binding.index], reached),
		)
		return values.length === 0
			? [undefined]
			: values.map((value) => pickEmissionKey(value, binding))
	}
	return resolveEmissionValue(source, file, binding.value, reached).map((value) =>
		pickEmissionKey(value, binding),
	)
}

function pickEmissionKey(value: EmissionValue, { key }: EmissionBinding): EmissionValue {
	if (key === undefined) return value
	return typeof value === 'object' ? value[key] : undefined
}

function collectEmissionCalls(node: ESTree.Node | null | undefined): readonly number[] {
	if (node === null || node === undefined) return []
	if (node.type === 'CallExpression') return [node.start]
	if (node.type === 'ConditionalExpression')
		return [node.consequent, node.alternate].flatMap(collectEmissionCalls)
	return []
}

/**
 * Collects each call of `emitVeneerEvent` and `emitBootstrapEvent`, with the event and the veto it states.
 *
 * @remarks
 * The name argument resolves through the exported registries, a conditional, a constant, a pattern,
 * a getter, and a parameter, whose value comes from each call of its function. An
 * `emitVeneerEvent` call states its veto as a boolean literal. An `emitBootstrapEvent` call sends
 * every event as cancelable, as Bootstrap does, so its veto is whether the source reads
 * `defaultPrevented` of the event it returns.
 *
 * @param files - The text of each source file, keyed by path.
 * @param registries - The exported event registries, keyed by name.
 * @returns One entry for each event that a call can send, in source order.
 * @example
 * collectEventEmissions({ 'src/a.ts': "emitVeneerEvent(host, MAP.end, null, false)" }, { MAP: { end: 'end.vn.a' } })
 * // [{ file: 'src/a.ts', line: 1, event: 'end.vn.a', cancelable: false }]
 */
export function collectEventEmissions(
	files: Readonly<Record<string, string>>,
	registries: Readonly<Record<string, Readonly<Record<string, string>>>>,
): readonly EventEmission[] {
	const bindings: EmissionBinding[] = []
	const calls: EmissionCall[] = []
	const vetoed = new Set<string>()
	for (const [file, code] of Object.entries(files)) {
		const { program } = parseSync(file, code)
		const scopes: Array<{ readonly start: number; readonly end: number }> = [program]
		const constants: ESTree.VariableDeclarator[] = []
		const functions: Array<
			readonly [string | undefined, ESTree.Function | ESTree.ArrowFunctionExpression]
		> = []
		const methods = new Set<ESTree.Node>()
		const prevented: ESTree.Node[] = []
		new Visitor({
			MethodDefinition(node) {
				const name = readKeyText(node.key)
				methods.add(node.value)
				functions.push([name, node.value])
				const statement = node.value.body?.body[0]
				if (node.kind === 'get' && name !== undefined && statement?.type === 'ReturnStatement')
					bindings.push({
						file,
						name,
						start: 0,
						end: code.length,
						value: statement.argument ?? undefined,
						key: undefined,
						owner: undefined,
						index: 0,
					})
			},
			FunctionDeclaration(node) {
				functions.push([node.id?.name, node])
			},
			FunctionExpression(node) {
				if (!methods.has(node)) functions.push([undefined, node])
			},
			ArrowFunctionExpression(node) {
				functions.push([undefined, node])
			},
			VariableDeclarator(node) {
				constants.push(node)
			},
			CallExpression(node) {
				const name = readCallName(node)
				if (name !== undefined) calls.push({ file, name, node })
			},
			MemberExpression(node) {
				if (readKeyText(node.property) === 'defaultPrevented') prevented.push(node.object)
			},
		}).visit(program)
		for (const [owner, node] of functions) {
			scopes.push(node)
			for (const [index, parameter] of node.params.entries())
				for (const { name } of collectPatternNames(parameter))
					bindings.push({
						file,
						name,
						start: node.start,
						end: node.end,
						value: undefined,
						key: undefined,
						// A pattern or an unnamed function hides its callers, so an empty owner resolves to none.
						owner: parameter.type === 'Identifier' ? (owner ?? '') : '',
						index,
					})
		}
		for (const node of constants) {
			const scope = requireValue(
				scopes
					.filter(({ start, end }) => start <= node.start && node.end <= end)
					.toSorted((left, right) => left.end - left.start - (right.end - right.start))[0],
			)
			const range = { file, start: scope.start, end: scope.end, owner: undefined, index: 0 }
			const value = node.init ?? undefined
			if (node.id.type === 'Identifier')
				bindings.push({ ...range, name: node.id.name, value, key: undefined })
			else if (node.id.type === 'ObjectPattern')
				for (const property of node.id.properties)
					if (property.type === 'Property' && property.value.type === 'Identifier')
						bindings.push({
							...range,
							name: property.value.name,
							value,
							key: readKeyText(property.key),
						})
		}
		const source = { bindings, calls, registries }
		for (const object of prevented) {
			const read =
				object.type === 'Identifier'
					? findEmissionBinding(source, file, object.name, object.start)?.value
					: object
			for (const start of collectEmissionCalls(read)) vetoed.add(`${file}:${String(start)}`)
		}
	}
	const source = { bindings, calls, registries }
	return calls
		.filter(({ name }) => name === 'emitVeneerEvent' || name === 'emitBootstrapEvent')
		.flatMap(({ file, name, node }) => {
			const veto = node.arguments[3]
			const literal =
				veto?.type === 'Literal' && typeof veto.value === 'boolean' ? veto.value : undefined
			return resolveEmissionValue(source, file, node.arguments[1]).map((event) => ({
				file,
				line: readLineNumber(requireValue(files[file]), node.start),
				event: typeof event === 'string' ? event : undefined,
				cancelable:
					name === 'emitVeneerEvent' ? literal : vetoed.has(`${file}:${String(node.start)}`),
			}))
		})
}

/**
 * Collects the parameter names of each method that an interface of a declaration file states.
 *
 * @param file - The path of the declaration file.
 * @param code - The text of the declaration file.
 * @returns The names in order, keyed by interface and member, such as `VeneerTreeInterface.move`.
 * @example
 * collectMethodParameters('types.ts', 'interface Lamp { dim(step: number): void }') // { 'Lamp.dim': ['step'] }
 */
export function collectMethodParameters(
	file: string,
	code: string,
): Readonly<Record<string, readonly string[]>> {
	const found: Array<readonly [string, readonly string[]]> = []
	new Visitor({
		TSInterfaceDeclaration(node) {
			for (const member of node.body.body)
				if (member.type === 'TSMethodSignature')
					found.push([
						`${node.id.name}.${readKeyText(member.key) ?? ''}`,
						member.params.flatMap((parameter) =>
							collectPatternNames(parameter).map(({ name }) => name),
						),
					])
		},
	}).visit(parseSync(file, code).program)
	return Object.fromEntries(found)
}

function collectPatternDefaults(
	pattern: ESTree.ObjectPattern,
	code: string,
): ReadonlyArray<readonly [string, string]> {
	return pattern.properties.flatMap((property) => {
		if (property.type !== 'Property' || property.value.type !== 'AssignmentPattern') return []
		const name = readKeyText(property.key)
		const { right } = property.value
		return name === undefined ? [] : [[name, code.slice(right.start, right.end)] as const]
	})
}

/**
 * Collects the default that an engine's file reads for each option.
 *
 * @remarks
 * A default is the second argument of `defaultOption` under the option's key, what follows `??` or
 * `||` after a read of the option, what a pattern over the options or a class member's options
 * parameter gives a leaf, or the function that a conditional calls where a field of the option's name is `undefined`.
 *
 * @param file - The path of the engine's file.
 * @param code - The text of the engine's file.
 * @returns The source text of each default, keyed by option; a nested option takes the key of its own leaf.
 * @example
 * collectOptionDefaults('a.ts', 'resolve({ min: defaultOption(isNumber, 0) })') // { min: ['0'] }
 */
export function collectOptionDefaults(
	file: string,
	code: string,
): Readonly<Record<string, readonly string[]>> {
	const found: Array<readonly [string, string]> = []
	new Visitor({
		Property(node) {
			const name = readKeyText(node.key)
			if (node.value.type !== 'CallExpression' || readCallName(node.value) !== 'defaultOption')
				return
			const value = node.value.arguments[1]
			if (name !== undefined && value !== undefined)
				found.push([name, code.slice(value.start, value.end)])
		},
		LogicalExpression(node) {
			if (node.operator === '&&') return
			// A chain of fallbacks reads the option last before this one.
			const left = node.left.type === 'LogicalExpression' ? node.left.right : node.left
			const read = left.type === 'ChainExpression' ? left.expression : left
			if (read.type !== 'MemberExpression') return
			const name = readKeyText(read.property)
			if (name !== undefined && /options|resolved/iu.test(code.slice(read.start, read.end)))
				found.push([name, code.slice(node.right.start, node.right.end)])
		},
		VariableDeclarator(node) {
			if (
				node.id.type === 'ObjectPattern' &&
				node.init !== null &&
				/^[\w.#]*(?:options|resolved)[\w.?]*$/iu.test(code.slice(node.init.start, node.init.end))
			)
				found.push(...collectPatternDefaults(node.id, code))
		},
		FunctionExpression(node) {
			for (const parameter of node.params) {
				const pattern = parameter.type === 'AssignmentPattern' ? parameter.left : parameter
				if (
					pattern.type === 'ObjectPattern' &&
					/Options\b/u.test(code.slice(pattern.typeAnnotation?.start ?? pattern.end, pattern.end))
				)
					found.push(...collectPatternDefaults(pattern, code))
			}
		},
		ConditionalExpression(node) {
			const [, name = ''] =
				/^(\w+) === undefined$/u.exec(code.slice(node.test.start, node.test.end)) ?? []
			const [, called] =
				/^(compute\w+|describe\w+)\(/u.exec(
					code.slice(node.consequent.start, node.consequent.end),
				) ?? []
			if (name !== '' && called !== undefined) found.push([name, called])
		},
	}).visit(parseSync(file, code).program)
	return Object.fromEntries(
		[...new Set(found.map(([name]) => name))].map((name) => [
			name,
			[...new Set(found.filter(([key]) => key === name).map(([, value]) => value))],
		]),
	)
}

/** Carries one documented TypeScript example and the place it stands. */
export interface DocumentedExample {
	readonly file: string
	readonly line: number
	readonly code: string
}

/**
 * Lists the TypeScript fences of a guide or the `@example` blocks of a source file.
 * @param file - Workspace path; a `.md` path reads its fences, and any other path its doc blocks.
 * @param text - Text of the file.
 * @returns Each example with the line it opens at.
 * @example
 * listDocumentedExamples('guides/veneer.md', guide)
 */
export function listDocumentedExamples(file: string, text: string): readonly DocumentedExample[] {
	if (file.endsWith('.md'))
		return Array.from(text.matchAll(/^```ts[^\n]*\n([\s\S]*?)^```/gmu), (match) => ({
			file,
			line: text.slice(0, match.index).split('\n').length + 1,
			code: match[1] ?? '',
		}))
	return Array.from(text.matchAll(/^[ \t]*\/\*\*([\s\S]*?)\*\//gmu)).flatMap((block) => {
		const body = (block[1] ?? '').replaceAll(/^[ \t]*\* ?/gmu, '')
		return Array.from(
			body.matchAll(/@example[^\n]*\n([\s\S]*?)(?=\n@\w|$(?![\s\S]))/gu),
			(match) => ({
				file,
				line: text.slice(0, block.index).split('\n').length + 1,
				code: /```ts\n([\s\S]*?)```/u.exec(match[1] ?? '')?.[1] ?? match[1] ?? '',
			}),
		).filter(({ code }) => !code.includes('```'))
	})
}

/**
 * Compiles documented examples against the workspace types and reports each name the types do not hold.
 * @param examples - Examples to compile; an exported name an example leaves unimported is imported for it.
 * @returns One line for each missing export, member, option, or event key, with the example's place.
 * @remarks
 * An example can leave its own values undeclared, so an undeclared variable reports nothing. Neither
 * does a member of a string, because an undeclared `status` reads as the string `window.status`.
 * @example
 * findStaleExamples(listDocumentedExamples('guides/veneer.md', guide)) // []
 */
export function findStaleExamples(examples: readonly DocumentedExample[]): readonly string[] {
	const files = readInventory(WORKSPACE_ROOT, ['src'], { extensions: ['.ts'] })
	const [core, browser] = ['src/core/', 'src/browser/']
		.map((root) =>
			Object.entries(files)
				.filter(([path]) => path.startsWith(root))
				.flatMap(([, text]) =>
					Array.from(
						text.matchAll(
							/^export (?:abstract )?(?:async )?(?:function|const|class|interface|type) (\w+)/gmu,
						),
						(match) => match[1] ?? '',
					),
				),
		)
		.map((names) => new Set(names))
	const modules = examples.map(({ code }, index) => {
		const held = new Set(
			[
				...Array.from(code.matchAll(/import (?:type )?\{([^}]*)\}/gu), (match) => match[1] ?? ''),
				...Array.from(
					code.matchAll(/\b(?:const|let|function|class|interface|type) (\w+)/gu),
					(match) => match[1] ?? '',
				),
			].flatMap((names) => names.match(/\w+/gu) ?? []),
		)
		const used = [...new Set(code.match(/\b[A-Za-z_]\w*\b/gu) ?? [])].filter(
			(name) => !held.has(name),
		)
		const own = used.filter((name) => browser?.has(name) === true)
		const shared = used.filter((name) => browser?.has(name) !== true && core?.has(name) === true)
		return [
			`example-${index}`,
			`import { ${own.join(', ')} } from '@orkestrel/veneer/browser'; import { ${shared.join(', ')} } from '@orkestrel/veneer'; ${code}\nexport {}\n`,
		] as const
	})
	return compileWorkspaceModules(Object.fromEntries(modules))
		.filter(
			({ code, message }) =>
				['TS2305', 'TS2339', 'TS2353', 'TS2551', 'TS2561', 'TS2724'].includes(code) &&
				!message.endsWith("on type 'string'."),
		)
		.map(({ module, line, message }) => {
			const example = requireValue(examples[Number(module.replace('example-', ''))])
			return `${example.file}:${example.line + line - 1}: ${message}`
		})
}

/** Carries one line that the compiler reports against a scratch module. */
export interface WorkspaceDiagnostic {
	readonly module: string
	readonly line: number
	readonly code: string
	readonly message: string
}

/**
 * Compiles modules against the workspace types, where a package import resolves to its source entry.
 * @param modules - The text of each module, keyed by its name without an extension.
 * @returns Each located diagnostic, in the order the compiler prints it.
 * @throws Thrown when the compiler does not run, or fails and locates no diagnostic in a module.
 * @example
 * compileWorkspaceModules({ probe: "const size: number = 'wide'\n" })[0]?.code // 'TS2322'
 */
export function compileWorkspaceModules(
	modules: Readonly<Record<string, string>>,
): readonly WorkspaceDiagnostic[] {
	const scratch = createWorkspaceScratch()
	try {
		for (const [name, text] of Object.entries(modules)) scratch.write(`${name}.ts`, text)
		const workspace = relative(scratch.path, WORKSPACE_ROOT).replaceAll('\\', '/')
		const paths = Object.fromEntries(
			['core', 'browser'].flatMap((face) => [
				[`@src/${face}`, [`${workspace}/src/${face}/index.ts`]],
				[
					face === 'core' ? '@orkestrel/veneer' : `@orkestrel/veneer/${face}`,
					[`${workspace}/src/${face}/index.ts`],
				],
			]),
		)
		scratch.write(
			'tsconfig.json',
			JSON.stringify({
				extends: `${workspace}/tsconfig.json`,
				compilerOptions: {
					noEmit: true,
					composite: false,
					incremental: false,
					noUnusedLocals: false,
					noUnusedParameters: false,
					isolatedDeclarations: false,
					verbatimModuleSyntax: false,
					paths,
				},
				include: ['./*.ts'],
				exclude: [],
			}),
		)
		const compiler = join(
			resolve(createRequire(import.meta.url).resolve('typescript/package.json'), '..'),
			'bin',
			'tsc',
		)
		const result = spawnSync(
			process.execPath,
			[compiler, '-p', join(scratch.path, 'tsconfig.json'), '--pretty', 'false'],
			{ cwd: scratch.path, encoding: 'utf8', windowsHide: true, maxBuffer: 2 ** 26 },
		)
		if (result.error !== undefined) throw result.error
		const reported = Array.from(
			result.stdout.matchAll(/^([\w-]+)\.ts\((\d+),\d+\): error (TS\d+): (.*)$/gmu),
			([, module = '', line = '', code = '', message = '']) => ({
				module,
				line: Number(line),
				code,
				message: message.trim(),
			}),
		)
		if (result.status !== 0 && reported.length === 0) throw new Error(result.stdout)
		return reported
	} finally {
		scratch.destroy()
	}
}

/** Describes one word ending in `ing` allowed in any declared name, with the source it mirrors. */
export interface ProgressiveWord {
	readonly word: string
	readonly source: string
}

/** Describes one word ending in `ing` allowed only inside named tokens, with the source it mirrors. */
export interface ProgressiveToken {
	readonly word: string
	readonly tokens: readonly string[]
	readonly source: string
}

/** Supplies the allowed words and token-scoped words that `scanProgressiveNames` admits. */
export interface ProgressiveAllowlist {
	readonly words: readonly ProgressiveWord[]
	readonly tokens: readonly ProgressiveToken[]
}

/** Lists each word ending in `ing` allowed in any declared name, with its source from the ruling. */
export const PROGRESSIVE_WORDS: readonly ProgressiveWord[] = Object.freeze([
	Object.freeze({ word: 'string', source: 'ECMAScript String.' }),
	Object.freeze({ word: 'ring', source: 'Root noun; Bootstrap .focus-ring.' }),
	Object.freeze({ word: 'sibling', source: 'DOM nextElementSibling.' }),
	Object.freeze({ word: 'heading', source: 'HTML heading content; Bootstrap .alert-heading.' }),
	Object.freeze({ word: 'padding', source: 'CSS padding.' }),
	Object.freeze({ word: 'warning', source: 'Bootstrap warning theme color.' }),
	Object.freeze({
		word: 'spacing',
		source: 'Bootstrap --bs-toast-spacing and docs page "Spacing".',
	}),
	Object.freeze({
		word: 'binding',
		source:
			'FormBindingInterface and TableBindingInterface of @orkestrel/form and @orkestrel/table; Vue "binding".',
	}),
	Object.freeze({ word: 'finding', source: 'names.md § Standalone helpers, the result of scan*.' }),
	Object.freeze({ word: 'rating', source: 'ARIA Authoring Practices "Rating" examples.' }),
	Object.freeze({ word: 'setting', source: 'The application page "Settings".' }),
	Object.freeze({ word: 'billing', source: 'Commerce noun the pages show.' }),
	Object.freeze({ word: 'shipping', source: 'Commerce noun the pages show.' }),
	Object.freeze({ word: 'booking', source: 'Commerce noun the pages show.' }),
	Object.freeze({
		word: 'pricing',
		source: 'Commerce noun the pages show; Bootstrap example page.',
	}),
	Object.freeze({
		word: 'morning',
		source: 'Root noun in a setup return type, tests/setupBrowser.ts:10261.',
	}),
])

/** Lists each word ending in `ing` allowed only inside named tokens, with its source from the ruling. */
export const PROGRESSIVE_TOKENS: readonly ProgressiveToken[] = Object.freeze([
	Object.freeze({
		word: 'sliding',
		tokens: Object.freeze(['isSliding']),
		source: 'Bootstrap _isSliding, js/src/carousel.js:98.',
	}),
	Object.freeze({
		word: 'cycling',
		tokens: Object.freeze(['isCycling', 'BootstrapCarousel.ts:cycling']),
		source: 'Bootstrap const isCycling, js/src/carousel.js:336.',
	}),
	Object.freeze({
		word: 'showing',
		tokens: Object.freeze(['composables-showing', 'VisibilityPhase:showing']),
		source: 'Bootstrap classes, js/src/offcanvas.js:33-34.',
	}),
	Object.freeze({
		word: 'hiding',
		tokens: Object.freeze(['composables-hiding', 'VisibilityPhase:hiding']),
		source: 'Bootstrap classes, js/src/offcanvas.js:33-34.',
	}),
	Object.freeze({
		word: 'collapsing',
		tokens: Object.freeze(['composables-collapsing']),
		source: 'Bootstrap classes, js/src/collapse.js:34.',
	}),
	Object.freeze({
		word: 'floating',
		tokens: Object.freeze(['form-floating', 'floating-labels']),
		source: 'Bootstrap .form-floating, dist/css/bootstrap.css:2595.',
	}),
	Object.freeze({
		word: 'sizing',
		tokens: Object.freeze(['field-sizing', 'SKILL_SECTIONS:sizing']),
		source: 'CSS field-sizing; Bootstrap docs "Sizing".',
	}),
	Object.freeze({
		word: 'rendering',
		tokens: Object.freeze(['image-rendering']),
		source: 'CSS image-rendering.',
	}),
	Object.freeze({
		word: 'reading',
		tokens: Object.freeze(['reading-flow']),
		source: 'CSS reading-flow.',
	}),
	Object.freeze({
		word: 'writing',
		tokens: Object.freeze(['writing-mode', 'writing-systems']),
		source: 'CSS writing-mode.',
	}),
	Object.freeze({
		word: 'hanging',
		tokens: Object.freeze(['text-indent-hanging']),
		source: 'CSS text-indent: hanging.',
	}),
	Object.freeze({
		word: 'composing',
		tokens: Object.freeze(['#composing', 'isComposing']),
		source: 'UI Events isComposing.',
	}),
	Object.freeze({
		word: 'ascending',
		tokens: Object.freeze(['VeneerToasterOrder:ascending']),
		source: 'ARIA aria-sort.',
	}),
	Object.freeze({
		word: 'descending',
		tokens: Object.freeze(['VeneerToasterOrder:descending']),
		source: 'ARIA aria-sort.',
	}),
	Object.freeze({
		word: 'bounding',
		tokens: Object.freeze(['getBoundingClientRect']),
		source: 'DOM getBoundingClientRect.',
	}),
	Object.freeze({
		word: 'building',
		tokens: Object.freeze(['templates.ts:building']),
		source: 'Bootstrap Icons building.',
	}),
	Object.freeze({
		word: 'lightning',
		tokens: Object.freeze(['lightningCharge', 'lightning-charge']),
		source: 'Bootstrap Icons lightning-charge.',
	}),
	Object.freeze({
		word: 'clipping',
		tokens: Object.freeze(['clippingParents']),
		source: 'Popper 2 boundary, which Bootstrap documents.',
	}),
	Object.freeze({
		word: 'pending',
		tokens: Object.freeze(['numPendingTests']),
		source: 'Vitest JSON report.',
	}),
	Object.freeze({
		word: 'encoding',
		tokens: Object.freeze(['setupServer.ts:encoding']),
		source: 'Node child process option.',
	}),
	Object.freeze({
		word: 'processing',
		tokens: Object.freeze(['processingInstruction']),
		source: 'Lezer grammar key.',
	}),
	Object.freeze({
		word: 'typing',
		tokens: Object.freeze(['setupStyles.ts:typing']),
		source: 'highlight.js grammar key.',
	}),
])

interface ProgressiveCandidate {
	readonly line: number
	readonly kind: string
	readonly name: string
	readonly words: readonly string[]
	readonly contexts: readonly string[]
}

const CANDIDATE_CACHE = new Map<
	string,
	{ readonly text: string; readonly entries: readonly ProgressiveCandidate[] }
>()

function readVueScript(text: string): string {
	const match = /<script\b[^>]*>([\s\S]*?)<\/script>/u.exec(text)
	if (match === null) return ''
	const prefix = text.slice(0, match.index).replaceAll(/[^\n]/gu, '')
	const tag = match[0].slice(0, match[0].indexOf('>') + 1).replaceAll(/[^\n]/gu, '')
	return `${prefix}${tag}${match[1] ?? ''}`
}

function readLineNumber(code: string, offset: number): number {
	return code.slice(0, offset).split('\n').length
}

function readKeyText(node: ESTree.Node | null | undefined): string | undefined {
	if (node === null || node === undefined) return undefined
	if (node.type === 'Identifier') return node.name
	if (node.type === 'PrivateIdentifier') return `#${node.name}`
	if (node.type === 'Literal' && typeof node.value === 'string') return node.value
	return undefined
}

function splitNameWords(name: string): readonly string[] {
	return name
		.replaceAll(/([a-z])([A-Z])/gu, '$1 $2')
		.replaceAll(/([A-Z]+)([A-Z][a-z])/gu, '$1 $2')
		.split(/[^A-Za-z]+/u)
		.filter((part) => part.length > 0)
		.map((part) => part.toLowerCase().replace(/s$/u, ''))
}

function readObjectExpression(node: ESTree.Node): ESTree.ObjectExpression | undefined {
	if (node.type === 'ObjectExpression') return node
	if (
		node.type === 'TSAsExpression' ||
		node.type === 'TSSatisfiesExpression' ||
		node.type === 'ParenthesizedExpression'
	)
		return readObjectExpression(node.expression)
	if (node.type === 'CallExpression' && node.arguments.length === 1) {
		const argument = node.arguments[0]
		if (argument !== undefined && argument.type !== 'SpreadElement')
			return readObjectExpression(argument)
	}
	return undefined
}

function collectPatternNames(
	pattern: ESTree.BindingPattern | ESTree.ParamPattern | null | undefined,
	sourceMember?: string,
): ReadonlyArray<{
	readonly name: string
	readonly start: number
	readonly contexts: readonly string[]
}> {
	if (pattern === null || pattern === undefined) return []
	if (pattern.type === 'Identifier')
		return [
			{
				name: pattern.name,
				start: pattern.start,
				contexts: sourceMember === undefined ? [] : [`${sourceMember}-${pattern.name}`],
			},
		]
	if (pattern.type === 'AssignmentPattern') return collectPatternNames(pattern.left, sourceMember)
	if (pattern.type === 'RestElement') return collectPatternNames(pattern.argument)
	if (pattern.type === 'TSParameterProperty') return collectPatternNames(pattern.parameter)
	if (pattern.type === 'ArrayPattern')
		return pattern.elements.flatMap((element) => collectPatternNames(element))
	if (pattern.type === 'ObjectPattern')
		return pattern.properties.flatMap((property) =>
			property.type === 'RestElement'
				? collectPatternNames(property.argument)
				: collectPatternNames(property.value, sourceMember),
		)
	return []
}

function appendCandidate(
	entries: ProgressiveCandidate[],
	code: string,
	fileBase: string,
	kind: string,
	name: string | undefined,
	start: number,
	extra: readonly string[] = [],
): void {
	if (name === undefined) return
	const words = splitNameWords(name).filter((word) => word.endsWith('ing'))
	if (words.length === 0) return
	entries.push({
		line: readLineNumber(code, start),
		kind,
		name,
		words,
		contexts: [name, `${fileBase}:${name}`, ...extra],
	})
}

function collectCandidates(path: string, text: string): readonly ProgressiveCandidate[] {
	const cached = CANDIDATE_CACHE.get(path)
	if (cached !== undefined && cached.text === text) return cached.entries
	const code = path.endsWith('.vue') ? readVueScript(text) : text
	const parsed = parseSync(path.endsWith('.vue') ? `${path}.ts` : path, code)
	const entries: ProgressiveCandidate[] = []
	const owners: string[] = []
	const keys: string[] = []
	const patterns: number[] = []
	const fileBase = basename(path)
	new Visitor({
		ObjectPattern() {
			patterns.push(1)
		},
		'ObjectPattern:exit'() {
			patterns.pop()
		},
		VariableDeclarator(node) {
			const owner = readKeyText(node.id)
			owners.push(owner ?? '')
			const member =
				node.init?.type === 'MemberExpression' &&
				!node.init.computed &&
				node.init.property.type === 'Identifier'
					? node.init.property.name
					: undefined
			for (const binding of collectPatternNames(node.id, member))
				appendCandidate(
					entries,
					code,
					fileBase,
					'VariableDeclaration',
					binding.name,
					binding.start,
					binding.contexts,
				)
		},
		'VariableDeclarator:exit'() {
			owners.pop()
		},
		FunctionDeclaration(node) {
			if (node.id !== null)
				appendCandidate(entries, code, fileBase, 'FunctionDeclaration', node.id.name, node.id.start)
			for (const param of node.params)
				for (const binding of collectPatternNames(param))
					appendCandidate(entries, code, fileBase, 'Parameter', binding.name, binding.start)
		},
		FunctionExpression(node) {
			if (node.id !== null)
				appendCandidate(entries, code, fileBase, 'FunctionExpression', node.id.name, node.id.start)
			for (const param of node.params)
				for (const binding of collectPatternNames(param))
					appendCandidate(entries, code, fileBase, 'Parameter', binding.name, binding.start)
		},
		ArrowFunctionExpression(node) {
			for (const param of node.params)
				for (const binding of collectPatternNames(param))
					appendCandidate(entries, code, fileBase, 'Parameter', binding.name, binding.start)
		},
		ClassDeclaration(node) {
			if (node.id !== null)
				appendCandidate(entries, code, fileBase, 'ClassDeclaration', node.id.name, node.id.start)
		},
		ClassExpression(node) {
			if (node.id !== null)
				appendCandidate(entries, code, fileBase, 'ClassExpression', node.id.name, node.id.start)
		},
		MethodDefinition(node) {
			if (!node.computed)
				appendCandidate(
					entries,
					code,
					fileBase,
					'MethodDeclaration',
					readKeyText(node.key),
					node.key.start,
				)
		},
		PropertyDefinition(node) {
			const name = node.computed ? undefined : readKeyText(node.key)
			owners.push(name ?? '')
			if (name !== undefined)
				appendCandidate(entries, code, fileBase, 'PropertyDeclaration', name, node.key.start)
		},
		'PropertyDefinition:exit'() {
			owners.pop()
		},
		AccessorProperty(node) {
			if (!node.computed)
				appendCandidate(
					entries,
					code,
					fileBase,
					'PropertyDeclaration',
					readKeyText(node.key),
					node.key.start,
				)
		},
		Property(node) {
			if (patterns.length > 0 || node.computed) {
				keys.push('')
				return
			}
			const name = readKeyText(node.key)
			keys.push(name ?? '')
			if (name === undefined) return
			const extra: string[] = []
			const active = keys.filter((segment) => segment.length > 0)
			for (let index = 0; index < active.length - 1; index++)
				extra.push(active.slice(index).join('-'))
			const owner = owners.findLast((segment) => segment.length > 0)
			if (owner !== undefined) extra.push(`${owner}:${name}`)
			const object = readObjectExpression(node.value)
			if (object !== undefined && object.properties.length === 1) {
				const sole = object.properties[0]
				if (sole !== undefined && sole.type === 'Property' && !sole.computed) {
					const child = readKeyText(sole.key)
					if (child !== undefined) extra.push(`${name}-${child}`)
				}
			}
			appendCandidate(
				entries,
				code,
				fileBase,
				node.shorthand ? 'ShorthandPropertyAssignment' : 'PropertyAssignment',
				name,
				node.key.start,
				extra,
			)
		},
		'Property:exit'() {
			keys.pop()
		},
		TSInterfaceDeclaration(node) {
			owners.push(node.id.name)
			appendCandidate(entries, code, fileBase, 'InterfaceDeclaration', node.id.name, node.id.start)
		},
		'TSInterfaceDeclaration:exit'() {
			owners.pop()
		},
		TSTypeAliasDeclaration(node) {
			owners.push(node.id.name)
			appendCandidate(entries, code, fileBase, 'TypeAliasDeclaration', node.id.name, node.id.start)
		},
		'TSTypeAliasDeclaration:exit'() {
			owners.pop()
		},
		TSEnumDeclaration(node) {
			appendCandidate(entries, code, fileBase, 'EnumDeclaration', node.id.name, node.id.start)
		},
		TSEnumMember(node) {
			if (!node.computed)
				appendCandidate(entries, code, fileBase, 'EnumMember', readKeyText(node.id), node.id.start)
		},
		TSPropertySignature(node) {
			const name = node.computed ? undefined : readKeyText(node.key)
			owners.push(name ?? '')
			if (name !== undefined)
				appendCandidate(entries, code, fileBase, 'PropertySignature', name, node.key.start)
		},
		'TSPropertySignature:exit'() {
			owners.pop()
		},
		TSMethodSignature(node) {
			if (!node.computed)
				appendCandidate(
					entries,
					code,
					fileBase,
					'MethodSignature',
					readKeyText(node.key),
					node.key.start,
				)
			for (const param of node.params)
				for (const binding of collectPatternNames(param))
					appendCandidate(entries, code, fileBase, 'Parameter', binding.name, binding.start)
		},
		TSFunctionType(node) {
			for (const param of node.params)
				for (const binding of collectPatternNames(param))
					appendCandidate(entries, code, fileBase, 'Parameter', binding.name, binding.start)
		},
		TSConstructorType(node) {
			for (const param of node.params)
				for (const binding of collectPatternNames(param))
					appendCandidate(entries, code, fileBase, 'Parameter', binding.name, binding.start)
		},
		TSCallSignatureDeclaration(node) {
			for (const param of node.params)
				for (const binding of collectPatternNames(param))
					appendCandidate(entries, code, fileBase, 'Parameter', binding.name, binding.start)
		},
		TSConstructSignatureDeclaration(node) {
			for (const param of node.params)
				for (const binding of collectPatternNames(param))
					appendCandidate(entries, code, fileBase, 'Parameter', binding.name, binding.start)
		},
		TSTypeParameter(node) {
			appendCandidate(entries, code, fileBase, 'TypeParameter', node.name.name, node.name.start)
		},
		TSModuleDeclaration(node) {
			appendCandidate(
				entries,
				code,
				fileBase,
				'ModuleDeclaration',
				readKeyText(node.id),
				node.id.start,
			)
		},
		ImportDefaultSpecifier(node) {
			appendCandidate(entries, code, fileBase, 'ImportClause', node.local.name, node.local.start)
		},
		ImportNamespaceSpecifier(node) {
			appendCandidate(entries, code, fileBase, 'NamespaceImport', node.local.name, node.local.start)
		},
		LabeledStatement(node) {
			appendCandidate(
				entries,
				code,
				fileBase,
				'LabeledStatement',
				node.label.name,
				node.label.start,
			)
		},
		TSUnionType(node) {
			const literals = node.types.flatMap((member) =>
				member.type === 'TSLiteralType' &&
				member.literal.type === 'Literal' &&
				typeof member.literal.value === 'string'
					? [{ value: member.literal.value, start: member.literal.start }]
					: [],
			)
			const owner = owners.findLast((segment) => segment.length > 0)
			const visibility =
				literals.length === node.types.length &&
				literals.every(({ value }) => ['hidden', 'showing', 'shown', 'hiding'].includes(value))
			for (const { value, start } of literals) {
				const words = splitNameWords(value).filter((word) => word.endsWith('ing'))
				if (words.length === 0) continue
				entries.push({
					line: readLineNumber(code, start),
					kind: 'UnionLiteral',
					name: `'${value}'`,
					words,
					contexts: [
						value,
						`${fileBase}:${value}`,
						...(owner === undefined ? [] : [`${owner}:${value}`]),
						...(visibility ? [`VisibilityPhase:${value}`] : []),
					],
				})
			}
		},
	}).visit(parsed.program)
	const frozen = Object.freeze(entries)
	CANDIDATE_CACHE.set(path, { text, entries: frozen })
	return frozen
}

/**
 * Scans TypeScript and Vue script sources for declared names and declared union string values
 * that hold a word ending in `ing` outside the allowlist.
 *
 * @param files - Source text keyed by slash-separated file path.
 * @param allowed - Global allowed words and token-scoped allowed words.
 * @returns One finding per declared name or declared union string value that holds a refused word.
 * @example
 * ```ts
 * scanProgressiveNames({ 'sample.ts': 'const loading = 1' }, { words: [], tokens: [] })
 * // ['sample.ts:1: VariableDeclaration loading (loading)']
 * ```
 */
export function scanProgressiveNames(
	files: Readonly<Record<string, string>>,
	allowed: ProgressiveAllowlist,
): readonly string[] {
	const globalWords = new Set(allowed.words.map(({ word }) => word))
	const tokenWords = new Map<string, ReadonlySet<string>>()
	for (const entry of allowed.tokens) {
		const held = new Set(tokenWords.get(entry.word) ?? [])
		for (const token of entry.tokens) held.add(token)
		tokenWords.set(entry.word, held)
	}
	const findings: string[] = []
	for (const [path, text] of Object.entries(files).toSorted(([left], [right]) =>
		left.localeCompare(right, 'en'),
	)) {
		for (const candidate of collectCandidates(path, text)) {
			const refused = candidate.words.filter(
				(word) =>
					!globalWords.has(word) &&
					!candidate.contexts.some((token) => tokenWords.get(word)?.has(token) === true),
			)
			if (refused.length === 0) continue
			findings.push(
				`${path}:${candidate.line}: ${candidate.kind} ${candidate.name} (${refused.join(', ')})`,
			)
		}
	}
	return Object.freeze(findings.toSorted((left, right) => left.localeCompare(right, 'en')))
}

/** Describes one example resolved through the child script and the absent fact that exits 3. */
export interface VeneerMatrixExample {
	readonly facts: readonly string[]
	readonly row: string
	readonly task: string
	readonly absent: string
}

/** Names the row dropped and the conflicting task planted as negative controls for one pair. */
export interface VeneerMatrixControl {
	readonly row: string
	readonly conflict: string
}

/** Describes facts that leave out columns of `Defaults`, the values that the script assumes for them, and the row that it reaches. */
export interface VeneerMatrixDefault {
	readonly facts: readonly string[]
	readonly assumed: readonly string[]
	readonly row: string
}

/** Describes one chained enterprise-veneer matrix pair proven against its enterprise-bootstrap base. */
export interface VeneerMatrixPair {
	readonly defaults: readonly VeneerMatrixDefault[]
	readonly file: string
	readonly scope: string
	readonly base: string
	readonly outcome: string
	readonly subjects: readonly MatrixSubject[]
	readonly example: VeneerMatrixExample
	readonly control: VeneerMatrixControl
}

/** Names the directory holding the installed enterprise-bootstrap decision matrices. */
export const BOOTSTRAP_MATRIX_ROOT = join(
	WORKSPACE_ROOT,
	'node_modules',
	'@orkestrel',
	'scaffold',
	'dist',
	'host',
	'agents',
	'skills',
	'enterprise-bootstrap',
	'references',
)

/** Names the installed enterprise-bootstrap matrix resolver script. */
export const BOOTSTRAP_RESOLVE_SCRIPT = join(
	WORKSPACE_ROOT,
	'node_modules',
	'@orkestrel',
	'scaffold',
	'dist',
	'agents',
	'skills',
	'enterprise-bootstrap',
	'scripts',
	'resolve.js',
)

/** Names the directory holding the enterprise-veneer decision matrices. */
export const VENEER_MATRIX_ROOT = join(WORKSPACE_ROOT, 'skills', 'enterprise-veneer', 'references')

function buildWaysSubjects(): readonly MatrixSubject[] {
	return Object.freeze([
		...buildMatrixSubjects({
			place: ['view'],
			count: [0, 1, 2, 3, 4, 11, 12, 40],
			address: [false, true],
		}),
		...buildMatrixSubjects({
			place: ['view'],
			count: [0, 1, 2, 3, 4, 11, 12, 40],
			address: [false, true],
			varies: [true],
		}),
		...buildMatrixSubjects({ place: ['step'], count: [0, 1, 2, 4] }),
		...buildMatrixSubjects({ place: ['page'], count: [0, 1, 12, 40] }),
		...buildMatrixSubjects({
			place: ['page'],
			count: [2, 3, 4, 11],
			product: ['site', 'application'],
		}),
		...buildMatrixSubjects({ place: ['section'], count: [0, 1, 2, 4] }),
		...buildMatrixSubjects({ place: ['slice'] }),
		...buildMatrixSubjects({ place: ['ancestor'], count: [0, 1, 2] }),
		...buildMatrixSubjects({ place: ['record', 'option', 'action'] }),
	])
}

function buildFieldsSubjects(): readonly MatrixSubject[] {
	const barLongest = [5, 6, 8, 9, 15, 16]
	const singleChoices = [
		...buildMatrixSubjects({
			answer: ['choice'],
			multiple: [false],
			count: [2, 3],
			longest: [18, 19],
		}),
		...buildMatrixSubjects({ answer: ['choice'], multiple: [false], count: [4, 5, 7] }),
		...buildMatrixSubjects({
			answer: ['choice'],
			multiple: [false],
			place: ['bar'],
			count: [2, 3, 4],
			longest: barLongest,
		}),
		...buildMatrixSubjects({
			answer: ['choice'],
			multiple: [false],
			place: ['bar'],
			count: [5, 7],
		}),
		...buildMatrixSubjects({
			answer: ['choice'],
			multiple: [false],
			place: ['cell'],
			count: [2, 7],
		}),
		...buildMatrixSubjects({ answer: ['choice'], multiple: [false], count: [8, 14] }),
	]
	const multiChoices = [
		...buildMatrixSubjects({ answer: ['choice'], multiple: [true], count: [2, 7] }),
		...buildMatrixSubjects({
			answer: ['choice'],
			multiple: [true],
			place: ['bar'],
			count: [2, 3, 4],
			longest: barLongest,
		}),
		...buildMatrixSubjects({
			answer: ['choice'],
			multiple: [true],
			place: ['bar'],
			count: [5, 7],
		}),
		...buildMatrixSubjects({
			answer: ['choice'],
			multiple: [true],
			place: ['cell'],
			count: [2, 7],
		}),
		...buildMatrixSubjects({ answer: ['choice'], multiple: [true], count: [8, 15, 40] }),
	]
	const markedSingle = [
		...singleChoices,
		...singleChoices.flatMap((subject) => [
			{ ...subject, mark: 'star' },
			{ ...subject, mark: 'color' },
		]),
	]
	const closedLocal = [
		...markedSingle,
		...buildMatrixSubjects({ answer: ['choice'], multiple: [false], count: [15, 40] }),
		...multiChoices,
		...buildMatrixSubjects({ answer: ['choice'], multiple: [false, true], count: [0, 1] }),
	]
	const subjects: readonly MatrixSubject[] = [
		...buildMatrixSubjects({ answer: ['text', 'email', 'phone', 'url', 'search', 'digits'] }),
		...buildMatrixSubjects({
			answer: ['text', 'email', 'phone', 'url', 'search', 'digits'],
			place: ['bar', 'cell'],
		}),
		...buildMatrixSubjects({ answer: ['emails', 'code', 'prose', 'formatted', 'color'] }),
		...buildMatrixSubjects({ answer: ['secret'], fresh: [false, true] }),
		...buildMatrixSubjects({ answer: ['secret'], fresh: [false, true], reveal: [true] }),
		...buildMatrixSubjects({ answer: ['number'] }),
		...buildMatrixSubjects({ answer: ['number'], place: ['bar', 'cell'] }),
		...buildMatrixSubjects({ answer: ['number'], rough: [true] }),
		...buildMatrixSubjects({ answer: ['number'], paired: [true] }),
		...buildMatrixSubjects({ answer: ['number'], rough: [true], paired: [true] }),
		...buildMatrixSubjects({ answer: ['date'] }),
		...buildMatrixSubjects({ answer: ['date'], marked: [true] }),
		...buildMatrixSubjects({ answer: ['date'], place: ['cell'] }),
		...buildMatrixSubjects({ answer: ['date'], paired: [true] }),
		...buildMatrixSubjects({ answer: ['time', 'datetime'] }),
		...buildMatrixSubjects({ answer: ['time', 'datetime'], place: ['cell'] }),
		...buildMatrixSubjects({ answer: ['time', 'datetime'], paired: [true] }),
		...buildMatrixSubjects({ answer: ['files'] }),
		...buildMatrixSubjects({ answer: ['files'], screened: [true] }),
		...buildMatrixSubjects({ answer: ['files'], screened: [true], retained: [false] }),
		...buildMatrixSubjects({ answer: ['flag'] }),
		...buildMatrixSubjects({ answer: ['flag'], instant: [true] }),
		...buildMatrixSubjects({ answer: ['choice'], fetched: [true], multiple: [false, true] }),
		...buildMatrixSubjects({
			answer: ['choice'],
			fetched: [true],
			multiple: [false, true],
			unlisted: ['stated', 'free'],
		}),
		...buildMatrixSubjects({ answer: ['choice'], multiple: [false, true], unlisted: ['free'] }),
		...closedLocal,
		...closedLocal.map((subject) => ({ ...subject, unlisted: 'stated' })),
	]
	// The Autofill table reads `own` for most answers, so a subject without it leaves the fact absent.
	return Object.freeze(subjects.map((subject) => ({ own: false, ...subject })))
}

function buildSurfacesSubjects(): readonly MatrixSubject[] {
	const inlineFlows = [
		...buildMatrixSubjects({
			content: ['words', 'form', 'record', 'media'],
			asked: [false],
		}),
		...buildMatrixSubjects({ content: ['actions'], count: [1, 2, 4] }),
	]
	const dropdownBases = [
		...buildMatrixSubjects({ content: ['actions'], count: [2, 4], repeated: [true] }),
		...buildMatrixSubjects({ content: ['actions'], count: [5, 40] }),
		...buildMatrixSubjects({ content: ['actions'], count: [5, 40], repeated: [true] }),
	]
	return Object.freeze([
		...buildMatrixSubjects({ content: ['name'] }),
		...inlineFlows,
		...inlineFlows.flatMap((subject) => [
			{ ...subject, over: 'work' },
			{ ...subject, over: 'windows' },
		]),
		...buildMatrixSubjects({ content: ['words'], asked: [true] }),
		...buildMatrixSubjects({ content: ['words'], asked: [true], local: [true] }),
		...buildMatrixSubjects({ content: ['words'], asked: [true], long: [true] }),
		...buildMatrixSubjects({ content: ['words'], asked: [true], long: [true], beside: [true] }),
		...buildMatrixSubjects({ content: ['form'], asked: [true], beside: [true] }),
		...buildMatrixSubjects({ content: ['form'], asked: [true], long: [true], beside: [true] }),
		...buildMatrixSubjects({ content: ['form'], asked: [true], long: [true] }),
		...buildMatrixSubjects({ content: ['form'], asked: [true], waits: [false, true] }),
		...buildMatrixSubjects({ content: ['record'], asked: [true] }),
		...buildMatrixSubjects({ content: ['record'], asked: [true], beside: [true] }),
		...buildMatrixSubjects({ content: ['media'], asked: [true] }),
		...buildMatrixSubjects({ content: ['media'], asked: [true], beside: [true] }),
		...buildMatrixSubjects({ content: ['actions'], count: [0] }),
		...buildMatrixSubjects({ content: ['actions'], count: [1, 2, 4], context: [true] }),
		...buildMatrixSubjects({ content: ['actions'], count: [1, 2, 4], global: [true] }),
		...dropdownBases,
		...dropdownBases.flatMap((subject) => [
			{ ...subject, over: 'work' },
			{ ...subject, over: 'windows' },
			{ ...subject, context: true },
			{ ...subject, global: true },
			{ ...subject, global: true, context: true },
		]),
		...buildMatrixSubjects({ content: ['question'], loss: ['safe', 'undone'] }),
		...buildMatrixSubjects({
			content: ['question'],
			loss: ['final'],
			stated: ['word', 'sentence', 'list'],
		}),
	])
}

function buildNoticesSubjects(): readonly MatrixSubject[] {
	return Object.freeze([
		...buildMatrixSubjects({
			tells: ['result'],
			about: ['one', 'region', 'page'],
			owed: [true],
		}),
		...buildMatrixSubjects({
			tells: ['result'],
			about: ['one', 'region'],
			owed: [false],
		}),
		...buildMatrixSubjects({ tells: ['result'], about: ['page'], owed: [false] }),
		...buildMatrixSubjects({ tells: ['result'], about: ['page'], owed: [false], lone: [true] }),
		...buildMatrixSubjects({
			tells: ['state'],
			about: ['one', 'region', 'page'],
			known: [true],
		}),
		...buildMatrixSubjects({
			tells: ['state'],
			about: ['one'],
			late: [false, true],
			says: ['count', 'label', 'stage', 'trend'],
		}),
		...buildMatrixSubjects({ tells: ['state'], about: ['region', 'page'], vacant: [true] }),
		...buildMatrixSubjects({
			tells: ['state'],
			about: ['region', 'page'],
			vacant: [false],
			late: [false, true],
			owed: [false, true],
		}),
		...buildMatrixSubjects({
			tells: ['progress'],
			about: ['one', 'region', 'page'],
			known: [true],
		}),
		...buildMatrixSubjects({ tells: ['progress'], about: ['one'] }),
		...buildMatrixSubjects({
			tells: ['progress'],
			about: ['region', 'page'],
			vacant: [false, true],
		}),
	])
}

function buildRecordsSubjects(): readonly MatrixSubject[] {
	const cardBases = [
		...buildMatrixSubjects({ member: ['record'], holds: ['picture'] }),
		...buildMatrixSubjects({
			member: ['record'],
			holds: ['body'],
			asked: [false],
			compared: [false, true],
		}),
		...buildMatrixSubjects({ member: ['record'], holds: ['fields'], compared: [false] }),
	]
	const groupBase: MatrixSubject = { member: 'record', holds: 'values', compared: false }
	return Object.freeze([
		...buildMatrixSubjects({ member: ['pair'] }),
		...buildMatrixSubjects({ member: ['point'] }),
		...buildMatrixSubjects({ member: ['point'], moved: [true] }),
		...buildMatrixSubjects({ member: ['record'], depth: [1] }),
		...buildMatrixSubjects({ member: ['record'], depth: [1], worked: [true] }),
		...buildMatrixSubjects({ member: ['record'], depth: [1], moved: [true] }),
		...buildMatrixSubjects({ member: ['record'], depth: [1], worked: [true], moved: [true] }),
		...buildMatrixSubjects({ member: ['record'], depth: [2, 40] }),
		...cardBases,
		...cardBases.flatMap((subject) => [
			{ ...subject, order: 'time' },
			{ ...subject, order: 'live' },
			{ ...subject, moved: true },
			{ ...subject, moved: true, order: 'time' },
			{ ...subject, moved: true, order: 'live' },
		]),
		...buildMatrixSubjects({ member: ['record'], holds: ['body'], asked: [true] }),
		...buildMatrixSubjects({ member: ['record'], holds: ['fields'], compared: [true] }),
		...buildMatrixSubjects({ member: ['record'], holds: ['values'], compared: [true] }),
		...buildMatrixSubjects({
			member: ['record'],
			holds: ['values'],
			compared: [true],
			worked: [true],
		}),
		...buildMatrixSubjects({
			member: ['record'],
			holds: ['values'],
			compared: [true],
			moved: [true],
		}),
		...buildMatrixSubjects({
			member: ['record'],
			holds: ['values'],
			compared: [true],
			worked: [true],
			moved: [true],
		}),
		groupBase,
		{ ...groupBase, pressed: true },
		{ ...groupBase, moved: true },
		{ ...groupBase, moved: true, pressed: true },
		{ ...groupBase, order: 'time' },
		{ ...groupBase, order: 'live' },
		{ ...groupBase, order: 'time', moved: true },
		{ ...groupBase, order: 'live', moved: true },
		{ ...groupBase, order: 'time', pressed: true },
		{ ...groupBase, order: 'live', pressed: true },
		{ ...groupBase, order: 'time', moved: true, pressed: true },
		{ ...groupBase, order: 'live', moved: true, pressed: true },
		...buildMatrixSubjects({ member: ['option', 'action'] }),
	])
}

/** Lists each chained enterprise-veneer matrix beside its enterprise-bootstrap base, subject groups, example, and planted control. */
export const VENEER_MATRIX_PAIRS: readonly VeneerMatrixPair[] = Object.freeze([
	Object.freeze({
		file: 'ways.md',
		scope: 'ways',
		base: 'places',
		outcome: 'way',
		subjects: buildWaysSubjects(),
		example: Object.freeze({
			facts: Object.freeze(['place=view', 'count=5', 'address=false']),
			row: 'ways-3',
			task: 'Fit tabs that have no room',
			absent: 'address',
		}),
		defaults: Object.freeze([
			{
				facts: ['place=view', 'count=5', 'address=false'],
				assumed: ['varies=false'],
				row: 'ways-3',
			},
		]),
		control: Object.freeze({
			row: 'ways-2',
			conflict: 'Go to one place',
		}),
	}),
	Object.freeze({
		file: 'fields.md',
		scope: 'fields',
		base: 'inputs',
		outcome: 'control',
		subjects: buildFieldsSubjects(),
		example: Object.freeze({
			facts: Object.freeze(['answer=secret', 'own=true', 'fresh=true']),
			row: 'fields-6',
			task: 'Set a password, or show it',
			absent: 'fresh',
		}),
		defaults: Object.freeze([
			{
				facts: ['answer=secret', 'own=true', 'fresh=true'],
				assumed: ['reveal=false'],
				row: 'fields-6',
			},
			{ facts: ['answer=date', 'own=false'], assumed: ['marked=false'], row: 'fields-12' },
			{ facts: ['answer=files'], assumed: ['screened=false'], row: 'fields-18' },
			{ facts: ['answer=files', 'screened=true'], assumed: ['retained=true'], row: 'fields-19' },
			{
				facts: ['answer=choice', 'multiple=false', 'count=3', 'longest=6', 'own=false'],
				assumed: ['mark=word'],
				row: 'fields-25',
			},
		]),
		control: Object.freeze({
			row: 'fields-1',
			conflict: 'Pick one day',
		}),
	}),
	Object.freeze({
		file: 'surfaces.md',
		scope: 'surfaces',
		base: 'overlays',
		outcome: 'surface',
		subjects: buildSurfacesSubjects(),
		example: Object.freeze({
			facts: Object.freeze(['content=question', 'loss=final', 'stated=word']),
			row: 'surfaces-8',
			task: 'Confirm an action by two presses',
			absent: 'stated',
		}),
		defaults: Object.freeze([
			{
				facts: ['content=actions', 'count=5'],
				assumed: ['global=false', 'context=false'],
				row: 'surfaces-7',
			},
			{ facts: ['content=words', 'asked=false'], assumed: ['over=flow'], row: 'surfaces-20' },
		]),
		control: Object.freeze({
			row: 'surfaces-1',
			conflict: 'Open a menu of actions',
		}),
	}),
	Object.freeze({
		file: 'notices.md',
		scope: 'notices',
		base: 'signals',
		outcome: 'signal',
		subjects: buildNoticesSubjects(),
		example: Object.freeze({
			facts: Object.freeze(['tells=state', 'about=one', 'late=false', 'says=stage']),
			row: 'notices-8',
			task: 'Show a state as a mark',
			absent: 'says',
		}),
		defaults: Object.freeze([
			{
				facts: ['tells=result', 'about=page', 'owed=false'],
				assumed: ['lone=false'],
				row: 'notices-3',
			},
		]),
		control: Object.freeze({
			row: 'notices-1',
			conflict: 'Show that work runs',
		}),
	}),
	Object.freeze({
		file: 'records.md',
		scope: 'records',
		base: 'lists',
		outcome: 'list',
		subjects: buildRecordsSubjects(),
		example: Object.freeze({
			facts: Object.freeze(['member=record', 'holds=values', 'compared=true', 'worked=true']),
			row: 'records-10',
			task: 'Sort, filter, select, or page rows',
			absent: 'compared',
		}),
		defaults: Object.freeze([
			{
				facts: ['member=record', 'holds=values', 'compared=true'],
				assumed: ['worked=false', 'moved=false'],
				row: 'records-12',
			},
			{
				facts: ['member=record', 'holds=values', 'compared=false'],
				assumed: ['moved=false', 'order=value', 'pressed=false'],
				row: 'records-8',
			},
		]),
		control: Object.freeze({
			row: 'records-1',
			conflict: 'Show rows and columns',
		}),
	}),
])

export { readMatrixDefaults } from './setup.js'

/**
 * Reads every Task cell declared in the enterprise-veneer selection tables.
 *
 * @param markdown - Raw Markdown text of `selection.md`.
 * @returns Every Task cell value in document order.
 */
export function readSelectionTasks(markdown: string): readonly string[] {
	return Object.freeze(
		readSkillTables(markdown)
			.flat()
			.flatMap((row) => (row.Task === undefined ? [] : [row.Task])),
	)
}

/**
 * Collects every non-refused value the base matrix concludes for each outcome column that the chained matrix reads.
 *
 * @param base - The parsed enterprise-bootstrap base matrix.
 * @param chained - The parsed enterprise-veneer chained matrix.
 * @returns Each shared outcome column paired with its distinct non-refused values.
 */
export function collectBaseOutcomes(
	base: Matrix,
	chained: Matrix,
): ReadonlyArray<{ readonly column: string; readonly values: readonly MatrixValue[] }> {
	const columns = base.axes
		.filter(
			(axis) =>
				axis.part === 'outcome' &&
				chained.axes.some((other) => other.part === 'condition' && other.column === axis.column),
		)
		.map(({ column }) => column)
	return Object.freeze(
		columns.map((column) => ({
			column,
			values: Object.freeze([
				...new Set(
					base.rows.flatMap((row) =>
						row.state === 'out'
							? []
							: row.outcomes
									.filter(({ key, value }) => key === column && value !== 'refused')
									.map(({ value }) => value),
					),
				),
			]),
		})),
	)
}

/**
 * Collects every distinct task outcome concluded by active rows of a chained matrix.
 *
 * @param matrix - The parsed enterprise-veneer chained matrix.
 * @returns Distinct task strings concluded by active rows.
 */
export function collectChainedTasks(matrix: Matrix): readonly string[] {
	return Object.freeze([
		...new Set(
			matrix.rows.flatMap((row) =>
				row.state === 'out'
					? []
					: row.outcomes.filter(({ key }) => key === 'task').map(({ value }) => String(value)),
			),
		),
	])
}

/**
 * Joins every non-refused base conclusion with both files defaults and each subject facts.
 *
 * @param base - The parsed base matrix.
 * @param outcome - The primary base outcome column checked for `refused`.
 * @param baseDefaults - Column defaults declared by the base file.
 * @param chainedDefaults - Column defaults declared by the chained file.
 * @param subjects - Candidate subjects built over the pair axes.
 * @returns Joined chained subjects for every subject whose base outcome is neither absent nor `refused`.
 */
export function buildChainedSubjects(
	base: Matrix,
	outcome: string,
	baseDefaults: MatrixSubject,
	chainedDefaults: MatrixSubject,
	subjects: readonly MatrixSubject[],
): readonly MatrixSubject[] {
	return Object.freeze(
		subjects.flatMap((subject) => {
			const resolved = resolveMatrix(base, { ...baseDefaults, ...subject }, 'today')
			const value = resolved[outcome]
			if (value === undefined || value === 'refused') return []
			return [Object.freeze({ ...baseDefaults, ...chainedDefaults, ...resolved, ...subject })]
		}),
	)
}

/**
 * Scans joined subjects for any subject that concludes no task, two tasks, or two active rows.
 *
 * @param matrix - The parsed chained matrix.
 * @param subjects - Joined subjects evaluated against the chained matrix.
 * @returns Diagnostic lines for every subject that does not conclude one task from one row with no conflict.
 */
export function scanChainedTasks(
	matrix: Matrix,
	subjects: readonly MatrixSubject[],
): readonly string[] {
	return Object.freeze(
		subjects.flatMap((subject) => {
			const trace = traceMatrix(matrix, subject, 'today')
			const rows = trace.matched.filter((row) => row.outcomes.some(({ key }) => key === 'task'))
			const conflicts = trace.conflicts.map(
				(conflict) =>
					`${JSON.stringify(subject)}: conflict on ${conflict.key} (${conflict.entries
						.map(({ id, value }) => `${id}=${String(value)}`)
						.join(', ')})`,
			)
			const countFault =
				rows.length === 1
					? []
					: [
							`${JSON.stringify(subject)}: matched ${String(rows.length)} task rows (${
								rows.map(({ id }) => id).join(', ') || 'none'
							})`,
						]
			return [...conflicts, ...countFault]
		}),
	)
}

/**
 * Reports every task that does not equal one Task cell of the selection table.
 *
 * @param tasks - Distinct tasks concluded by a chained matrix.
 * @param selection - Every Task cell from `selection.md`.
 * @returns Tasks that appear zero times or more than once in `selection`.
 */
export function scanSelectionTasks(
	tasks: readonly string[],
	selection: readonly string[],
): readonly string[] {
	return Object.freeze(
		tasks.filter((task) => selection.filter((cell) => cell === task).length !== 1),
	)
}

/**
 * Executes the installed enterprise-bootstrap resolve script as a child Node process over a base and chained matrix.
 *
 * @param baseFile - Absolute path of the base matrix file.
 * @param chainedFile - Absolute path of the chained matrix file.
 * @param facts - Fact assignments formatted as `NAME=VALUE`.
 * @returns Exit status and captured output from the child process.
 */
export function executeResolveScript(
	baseFile: string,
	chainedFile: string,
	facts: readonly string[],
): NodeScriptResult {
	return executeNodeScript(BOOTSTRAP_RESOLVE_SCRIPT, {
		directory: WORKSPACE_ROOT,
		arguments: [baseFile, chainedFile, ...facts.flatMap((fact) => ['--fact', fact])],
	})
}

/**
 * Indexes the facts by which a subject reaches each row of a chained matrix, once for each base conclusion of the row, and each refusing row of its base.
 *
 * @param base - The parsed base matrix.
 * @param chained - The parsed chained matrix.
 * @param outcome - The primary base outcome column checked for `refused`.
 * @param baseDefaults - Column defaults declared by the base file.
 * @param chainedDefaults - Column defaults declared by the chained file.
 * @param subjects - Candidate subjects built over the pair axes.
 * @returns For each row and value of `outcome` that a subject reaches, keyed as `ROW VALUE`, the facts of the first such subject, formatted as `NAME=VALUE`.
 */
export function indexRowFacts(
	base: Matrix,
	chained: Matrix,
	outcome: string,
	baseDefaults: MatrixSubject,
	chainedDefaults: MatrixSubject,
	subjects: readonly MatrixSubject[],
): ReadonlyMap<string, readonly string[]> {
	const facts = new Map<string, readonly string[]>()
	for (const subject of subjects) {
		const [joined] = buildChainedSubjects(base, outcome, baseDefaults, chainedDefaults, [subject])
		const { matched } =
			joined === undefined
				? traceMatrix(base, { ...baseDefaults, ...subject }, 'today')
				: traceMatrix(chained, joined, 'today')
		const column = joined === undefined ? outcome : 'task'
		const row = matched.find(({ outcomes }) => outcomes.some(({ key }) => key === column))
		const key = `${row?.id ?? ''} ${String(joined?.[outcome] ?? 'refused')}`
		if (row === undefined || facts.has(key)) continue
		facts.set(
			key,
			Object.entries(subject).map(([name, value]) => `${name}=${String(value)}`),
		)
	}
	return facts
}

function extractRecipeSection(markdown: string, heading: string): string {
	// A comment in a fence can open like a heading, so a copy with the same lines hides each one.
	const lines = markdown
		.replaceAll(/^```[\s\S]*?^```[ \t]*$/gmu, (fence) => fence.replaceAll('#', ' '))
		.split('\n')
	const first = lines.findIndex((line) => /^#+ +(.+?)[ \t]*$/u.exec(line)?.[1] === heading)
	const level = /^#+/u.exec(lines[first] ?? '')?.[0].length ?? 0
	const next = lines.findIndex(
		(line, index) => index > first && (/^(#+) /u.exec(line)?.[1]?.length ?? Infinity) <= level,
	)
	if (first < 0) return ''
	return markdown
		.split('\n')
		.slice(first + 1, next < 0 ? undefined : next)
		.join('\n')
		.trim()
}

/**
 * Scans the text that the resolve script printed for one task against the selection row of that task.
 *
 * @remarks
 * A reference of `Open` that names a file, or a title that heads no file of `files`, owes each of its
 * headings. A reference that names the title of a file of `files` owes one of its headings.
 *
 * @param report - The printed text.
 * @param route - The row of `selection.md`, keyed by column title.
 * @param files - The Markdown text of each file that a `recipe:` line can name, keyed by its base name.
 * @returns A line for a report that does not end its first part in the `Take` cell and the `open:` lines, for each section that is owed and absent, printed twice, or named by no cell, and for each `recipe:` whose text is neither the whole section nor its rows and fences of the names in `Take`.
 */
export function scanRecipeReport(
	report: string,
	route: Readonly<Record<string, string>>,
	files: Readonly<Record<string, string>>,
): readonly string[] {
	const { Take = '', Open = '' } = route
	const [head = '', ...blocks] = report.split(/^(?=recipe: )/mu)
	const opens = Array.from(head.matchAll(/^open: (.+)$/gmu), ([, name = '']) => name)
	const recipes = blocks.map((block) => {
		const [first = '', ...lines] = block.split('\n')
		const [path = '', heading = ''] = first.slice('recipe: '.length).split(' § ')
		return { file: basename(path), heading, body: lines.join('\n').trim() }
	})
	const printed = [...recipes.map(({ file, heading }) => `${file} § ${heading}`), ...opens]
	const titles = new Map(
		Object.entries(files).map(([file, text]) => [readSkillHeadings(text)[0], file]),
	)
	const owed = Open.split(';').flatMap((reference) => {
		const [name = '', ...headings] = reference
			.replaceAll('`', '')
			.trim()
			.split(/,?\s*§\s*/u)
		const file = titles.get(name)
		if (file === undefined || name === file)
			return headings.map((heading) => `${name} § ${heading}`)
		const sections = headings.map((heading) => `${file} § ${heading}`)
		return [sections.find((section) => printed.includes(section)) ?? sections.join(' or ')]
	})
	const names = readSkillSpans(Take).flatMap((span) => span.split(/\s+/u))
	const tail = [`take: ${Take}`, ...opens.map((name) => `open: ${name}`)].join('\n')
	return Object.freeze([
		...(head.trimEnd().endsWith(`\n${tail}`) ? [] : [`ends in no "take: ${Take}"`]),
		...owed.filter((section) => !printed.includes(section)).map((section) => `lacks ${section}`),
		...printed
			.filter((section, index) => !owed.includes(section) || printed.indexOf(section) !== index)
			.map((section) => `adds ${section}`),
		...recipes.flatMap(({ file, heading, body }) => {
			const section = extractRecipeSection(files[file] ?? '', heading)
			if (section !== '' && body === section) return []
			const rows = readSkillTables(section)
				.flat()
				.filter((row) =>
					readSkillSpans(Object.values(row)[0] ?? '')
						.flatMap((span) => span.split(/\s+/u))
						.some((word) => names.includes(word)),
				)
			const fences = readSkillFences(section).filter(({ code }) =>
				names.some((name) =>
					new RegExp(
						String.raw`(?<![\w-])${name.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`)}(?![\w-])`,
						'u',
					).test(code),
				),
			)
			const rest = body.replaceAll(/^```[\s\S]*?^```[ \t]*$|^\|[^\n]*$/gmu, '').trim()
			return rows.length > 0 &&
				rest === '' &&
				JSON.stringify(readSkillTables(body).flat()) === JSON.stringify(rows) &&
				JSON.stringify(readSkillFences(body)) === JSON.stringify(fences)
				? []
				: [`cuts ${file} § ${heading}`]
		}),
	])
}

/** Maps a skill file, or one section of it, to the test files and the directories under `tests/` that can prove its statements. A card has its homes from {@link collectClaimHomes}. */
export const CLAIM_HOMES: Readonly<Record<string, readonly string[]>> = Object.freeze({
	'SKILL.md': ['guides.test.ts', 'tree.test.ts', 'src/browser/', 'src/styles/'],
	'SKILL.md § Install': ['distribution.test.ts'],
	'references/classes.md': ['src/styles/', 'src/bootstrap/', 'src/onehalf/', 'src/highcontrast/'],
	'references/engines-components.md': ['src/browser/'],
	'references/engines-content.md': ['src/browser/'],
	'references/engines-forms.md': ['src/browser/'],
	'references/engines-lists.md': ['src/browser/'],
	'references/engines-platform.md': ['src/browser/'],
	'references/fields.md': ['tree.test.ts', 'guides.test.ts'],
	'references/layout.md': ['src/styles/', 'src/bootstrap/', 'src/onehalf/', 'src/highcontrast/'],
	'references/notices.md': ['tree.test.ts', 'guides.test.ts'],
	'references/paint.md': ['src/styles/', 'src/bootstrap/', 'src/onehalf/', 'src/highcontrast/'],
	'references/patterns.md': ['guides.test.ts', 'src/browser/', 'src/styles/', 'src/vue/'],
	'references/proof.md': ['guides.test.ts', 'src/browser/', 'src/styles/'],
	'references/records.md': ['tree.test.ts', 'guides.test.ts'],
	'references/scope.md': ['src/browser/', 'src/core/'],
	'references/scope.md § Load the sheets': ['distribution.test.ts', 'src/styles/'],
	'references/screen.md': ['guides.test.ts', 'src/browser/', 'src/styles/'],
	'references/selection.md': ['guides.test.ts', 'tree.test.ts', 'src/browser/', 'src/styles/'],
	'references/surfaces.md': ['tree.test.ts', 'guides.test.ts'],
	'references/symbols.md': ['guides.test.ts'],
	'references/vue.md': ['src/vue/', 'src/browser/'],
	'references/ways.md': ['tree.test.ts', 'guides.test.ts'],
})

/** Maps an engine card to the engine it composes, whose cases can prove a statement of the card. */
export const CLAIM_FAMILIES: Readonly<Record<string, readonly string[]>> = Object.freeze({
	VeneerAutocomplete: ['Listbox'],
	VeneerCombobox: ['Listbox'],
	VeneerPalette: ['Listbox'],
	VeneerTagger: ['Listbox'],
})

/** Lists the test files under `tests/` that hold cases of every engine, where a case proves a card only by its family's name. */
export const CLAIM_SHARES: readonly string[] = Object.freeze([
	'src/browser/integration.test.ts',
	'src/browser/helpers.test.ts',
	'src/browser/factories.test.ts',
	'src/browser/plugins.test.ts',
])

/**
 * Infers the matrix scope that holds the rulings of one skill file.
 *
 * @param path - The file's path relative to the skill's directory.
 * @returns `claims` and the file's stem in camel case.
 * @example
 * inferClaimScope('references/engines-lists.md') // 'claimsEnginesLists'
 */
export function inferClaimScope(path: string): string {
	const words = basename(path, '.md').toLowerCase().split('-')
	return [
		'claims',
		...words.map((word) => `${word.slice(0, 1).toUpperCase()}${word.slice(1)}`),
	].join('')
}

/**
 * Computes the digest that binds one statement to its row.
 *
 * @param path - The file's path relative to the skill's directory.
 * @param heading - The heading over the statement.
 * @param subject - What the statement is about, as {@link SkillStatement} holds it.
 * @param text - The statement.
 * @returns A letter and hexadecimal digits, the same for each spelling of the white space.
 */
export function computeClaimDigest(
	path: string,
	heading: string,
	subject: string,
	text: string,
): string {
	const words = [path, heading, subject, text].map((part) => part.replaceAll(/\s+/gu, ' ').trim())
	return `s${createHash('sha256').update(JSON.stringify(words)).digest('hex').slice(0, 12)}`
}

/**
 * Computes the digest of the evidence that a claim cites.
 *
 * @param body - The body of the case.
 * @param rows - The cited matrix rows. Default: none.
 * @returns A letter and hexadecimal digits, which change with the body and with each cited row. Rows are read by their conditions and their outcomes alone.
 */
export function computeEvidenceDigest(body: string, rows: readonly MatrixRow[] = []): string {
	const text = [
		body.replaceAll(/\s+/gu, ' ').trim(),
		...rows.map(({ id, checks, outcomes }) => JSON.stringify([id, checks, outcomes])),
	].join('\n')
	return `p${createHash('sha256').update(text).digest('hex').slice(0, 12)}`
}

/**
 * Reads one cell of a claims row as text.
 *
 * @param row - The row.
 * @param column - The column of the condition or of the outcome.
 * @returns The cell's text, empty where the cell is blank.
 */
export function readClaimCell(row: MatrixRow, column: string): string {
	return String(
		row.checks.find(({ field }) => field === column)?.value ??
			row.outcomes.find(({ key }) => key === column)?.value ??
			'',
	)
}

/**
 * Indexes the statements of one skill file by their digests.
 *
 * @param statements - The statements.
 * @returns Each statement by its {@link computeClaimDigest}; two equal statements of one subject make one entry.
 */
export function indexClaimStatements(
	statements: readonly SkillStatement[],
): ReadonlyMap<string, SkillStatement> {
	return new Map(
		statements.map((statement) => [
			computeClaimDigest(statement.path, statement.heading, statement.subject, statement.text),
			statement,
		]),
	)
}

/**
 * Filters the rows of a claims file to the claims that a person ruled.
 *
 * @param matrix - The claims file.
 * @returns Each row that holds and reads `claim`.
 */
export function filterRuledClaims(matrix: Matrix): readonly MatrixRow[] {
	return matrix.rows.filter(
		(row) => row.state === 'holds' && readClaimCell(row, 'role') === 'claim',
	)
}

/**
 * Collects the test files and the directories that can prove the statements of one section.
 *
 * @param path - The file's path relative to the skill's directory.
 * @param heading - The section's heading.
 * @returns For an engine card, its mirror test, the mirror test of the engine it composes, and {@link CLAIM_SHARES}; for another section, its entries of {@link CLAIM_HOMES}.
 */
export function collectClaimHomes(path: string, heading: string): readonly string[] {
	return path.startsWith('references/engines-') && heading.startsWith('Veneer')
		? [
				...[heading, ...(CLAIM_FAMILIES[heading] ?? []).map((word) => `Veneer${word}`)].map(
					(engine) => `src/browser/${engine}.test.ts`,
				),
				...CLAIM_SHARES,
			]
		: [...(CLAIM_HOMES[path] ?? []), ...(CLAIM_HOMES[`${path} § ${heading}`] ?? [])]
}

/**
 * Reads the helpers that each Veneer engine imports.
 *
 * @param root - The workspace to read. Default: {@link WORKSPACE_ROOT}.
 * @returns The names that each `src/browser/Veneer*.ts` imports from `helpers.ts`, by the engine's name after `Veneer`.
 */
export function readEngineHelpers(root = WORKSPACE_ROOT): ReadonlyMap<string, readonly string[]> {
	return new Map(
		Object.entries(readInventory(root, ['src/browser'], { extensions: ['.ts'] })).flatMap(
			([file, text]): ReadonlyArray<readonly [string, readonly string[]]> => {
				const engine = /^src\/browser\/Veneer(\w+)\.ts$/u.exec(file)?.[1]
				return engine === undefined
					? []
					: [
							[
								engine,
								Array.from(
									text.matchAll(/^import \{([^}]*)\} from '\.\/helpers\.js'$/gmu),
									([, names = '']) =>
										names.match(/(?<=^|,)\s*\w+/gu)?.map((name) => name.trim()) ?? [],
								).flat(),
							],
						]
			},
		),
	)
}

/**
 * Checks whether one case names an engine by a name that no other part of the page can hold.
 *
 * @param registration - The case, with its workspace-relative file.
 * @param engine - The engine's name after `Veneer`, such as `Menu`.
 * @param helpers - The helpers that each engine imports, from {@link readEngineHelpers}.
 * @returns If `true`, the case holds the engine's class, factory, registry, or event, its title cites the engine's matrix, as in `as menu.md rules`, or it stands in the helpers' file and calls a helper that bears the engine's name, such as `readMenuMarkup`, or that the engine imports; if `false`, a word such as `dropdown-menu` at most is there.
 */
export function matchesCaseEngine(
	{ title, body, file = '' }: Pick<CaseTitle, 'title' | 'body' | 'file'>,
	engine: string,
	helpers: ReadonlyMap<string, readonly string[]>,
): boolean {
	const word = engine.toLowerCase()
	return (
		new RegExp(
			String.raw`Veneer${engine}(?![a-z])|\bVENEER_${engine.toUpperCase()}_|\.vn\.${word}\b`,
			'u',
		).test(`${title}\n${body}`) ||
		new RegExp(String.raw`\b${word}\.md\b`, 'u').test(title) ||
		(file.endsWith('/helpers.test.ts') &&
			(new RegExp(String.raw`\b[a-z]+${engine}(?![a-z])\w*\(`, 'u').test(body) ||
				(helpers.get(engine) ?? []).some((name) =>
					new RegExp(String.raw`(?:(?<![\w.])|\bbrowser\.)${name}\(`, 'u').test(body),
				)))
	)
}

/**
 * Checks whether one case can prove a statement of one section.
 *
 * @param statement - The statement.
 * @param registration - The case, with its workspace-relative file.
 * @param helpers - The helpers that each engine imports, from {@link readEngineHelpers}.
 * @returns If `true`, the case stands in a home of the section, and a case of {@link CLAIM_SHARES} also names the engine of the card, or names the engine it composes and constructs no other; if `false`, it proves nothing there.
 */
export function matchesClaimHome(
	{ path, heading }: Pick<SkillStatement, 'path' | 'heading'>,
	{ file = '', title, body }: CaseTitle,
	helpers: ReadonlyMap<string, readonly string[]>,
): boolean {
	const home = file.replace(/^tests\//u, '')
	const admitted = collectClaimHomes(path, heading).some((entry) =>
		entry.endsWith('/') ? home.startsWith(entry) : home === entry,
	)
	if (!admitted || !heading.startsWith('Veneer') || !CLAIM_SHARES.includes(home)) return admitted
	if (matchesCaseEngine({ title, body, file }, heading.slice('Veneer'.length), helpers)) return true
	const composed = CLAIM_FAMILIES[heading] ?? []
	return (
		composed.some((engine) => matchesCaseEngine({ title, body, file }, engine, helpers)) &&
		Array.from(
			body.matchAll(/\b(?:create|new )Veneer([A-Z][a-z]+)/gu),
			([, engine = '']) => engine,
		).every((engine) => composed.includes(engine))
	)
}

/**
 * Finds the cases that a claims row names as its proof.
 *
 * @param row - A claims row.
 * @param cases - The cases of the test tree, those with `skip` or `todo` included.
 * @returns Each case of the row's home whose title reads as the `proof` cell does.
 */
export function filterClaimCases(
	row: MatrixRow,
	cases: readonly CaseTitle[],
): readonly CaseTitle[] {
	const file = `tests/${readClaimCell(row, 'home')}`
	const proof = normalizeClaimText(readClaimCell(row, 'proof'))
	return cases.filter(
		(registration) =>
			registration.file === file && normalizeClaimText(registration.title) === proof,
	)
}

/**
 * Finds the engine-matrix rows that a claims row cites.
 *
 * @param row - A claims row.
 * @param matrices - The engine matrices by scope.
 * @returns Each cited row that a matrix holds, in the order of the `rows` cell.
 */
export function filterClaimRows(
	row: MatrixRow,
	matrices: ReadonlyMap<string, Matrix>,
): readonly MatrixRow[] {
	return readClaimCell(row, 'rows')
		.split(' ')
		.flatMap(
			(id) => matrices.get(id.replace(/-\d+$/u, ''))?.rows.find((each) => each.id === id) ?? [],
		)
}

/**
 * Reads the engine matrices that a test outside `tests/app` reads, by a raw import or by `readMatrix`.
 *
 * @param root - The workspace to read. Default: {@link WORKSPACE_ROOT}.
 * @returns Each parsed matrix by its scope, without the claims files and the part catalogs.
 */
export function readEngineMatrices(root = WORKSPACE_ROOT): ReadonlyMap<string, Matrix> {
	const directory = join(root, 'tests', 'fixtures', 'matrices')
	const source = Object.entries(readInventory(root, ['tests'], { extensions: ['.ts'] }))
		.filter(([file]) => !file.startsWith('tests/app/'))
		.map(([, text]) => text)
		.join('\n')
	const read = new Set(
		Array.from(
			source.matchAll(/matrices\/(\w+)\.md\?raw|readMatrix\(MATRIX_ROOT, '(\w+)'\)/gu),
			([, raw, parsed]) => raw ?? parsed ?? '',
		),
	)
	return new Map(
		listMatrices(directory)
			.filter((scope) => read.has(scope) && !scope.startsWith('claims'))
			.map((scope) => [scope, readMatrix(directory, scope)]),
	)
}

/**
 * Renders the row that a statement with no ruling needs, its rulings blank.
 *
 * @param id - The row's id.
 * @param statement - The statement.
 * @returns The row in the order of the columns of a claims file. No state stands in it, so a pasted row fails until a person rules it.
 */
export function renderClaimRow(id: string, statement: SkillStatement): string {
	const { path, heading, subject, text } = statement
	return `| ${id} | ${computeClaimDigest(path, heading, subject, text)} | "${renderClaimLead(text)}" | | | | | | | | |`
}

/**
 * Scans one claims file and its skill file for a statement with no row, and a row with no statement.
 *
 * @remarks
 * The three matrix scans run at the time `ruled` over the `lead` outcome alone, so an owed row binds too.
 *
 * @param matrix - The claims file.
 * @param statements - The statements of the skill file.
 * @returns One line for each statement that no row binds, with its row to paste; for each row whose first words or section differ from its statement's; and for each row that binds nothing.
 */
export function scanClaimStatements(
	matrix: Matrix,
	statements: readonly SkillStatement[],
): readonly string[] {
	const bound: Matrix = {
		...matrix,
		rows: matrix.rows.map((row) => ({
			...row,
			outcomes: row.outcomes.filter(({ key }) => key === 'lead'),
		})),
	}
	const subjects = indexClaimStatements(statements)
	const last = Math.max(0, ...matrix.rows.map(({ id }) => Number(/\d+$/u.exec(id)?.[0] ?? 0)))
	const entries = [...subjects]
	const silent = entries.filter(
		([digest]) => scanMatrixSilent(bound, [{ statement: digest }], 'lead', 'ruled').length > 0,
	)
	const cases = entries
		.filter((entry) => !silent.includes(entry))
		.map(([digest, { text }]) => ({
			label: text,
			subject: { statement: digest },
			observed: { lead: renderClaimLead(text) },
		}))
	return [
		...silent.map(
			([, statement], index) =>
				`${statement.path} § ${statement.heading}: no row rules "${[statement.subject, statement.text].filter((part) => part !== '').join(' > ')}"\n${renderClaimRow(`${matrix.scope}-${last + index + 1}`, statement)}`,
		),
		...scanMatrixCases(bound, cases, 'ruled').map(describeMatrixFinding),
		...matrix.rows.flatMap((row) => {
			const statement = subjects.get(readClaimCell(row, 'statement'))
			return statement === undefined ||
				normalizeClaimText(row.section ?? '') === normalizeClaimText(statement.heading)
				? []
				: [`${row.id}: stands under ${row.section ?? 'no heading'}, not ${statement.heading}`]
		}),
		...scanMatrixIdle(
			bound,
			[...subjects.keys()].map((statement) => ({ statement })),
			'ruled',
		).map(({ id }) => `${id}: names no statement of the skill`),
	]
}

/**
 * Scans the ruled rows of one claims file for a ruling that its role does not admit.
 *
 * @param matrix - The claims file.
 * @param statements - The statements of the skill file.
 * @param headings - The headings of the skill, by which a route is a direction.
 * @returns One line for each retired row, each row of no role, each claim that lacks a home, a proof, or evidence, and each direction that cites a proof, that {@link matchesClaimDirection} does not admit, or that holds a mark of a behavior.
 */
export function scanClaimRoles(
	matrix: Matrix,
	statements: readonly SkillStatement[],
	headings: readonly string[],
): readonly string[] {
	const subjects = indexClaimStatements(statements)
	return matrix.rows.flatMap((row) => {
		if (row.state === 'owed') return []
		if (row.state === 'out')
			return [`${row.id}: no row of a claims file is out; cut the statement from the skill`]
		const role = readClaimCell(row, 'role')
		if (role === 'claim')
			return ['home', 'proof', 'evidence']
				.filter((column) => readClaimCell(row, column) === '')
				.map((column) => `${row.id}: a claim needs its ${column}`)
		if (role !== 'direction') return [`${row.id}: a row reads claim or direction, not ${role}`]
		const statement = subjects.get(readClaimCell(row, 'statement'))
		const text = statement?.text ?? ''
		// A route names a heading, whose words are no statement.
		const marks = matchesClaimRoute(text, headings) ? [] : collectClaimMarks(text)
		return [
			...['home', 'proof', 'rows', 'evidence']
				.filter((name) => readClaimCell(row, name) !== '')
				.map((name) => `${row.id}: a direction takes no ${name}`),
			...(statement === undefined || matchesClaimDirection(statement, headings)
				? []
				: [`${row.id}: a direction gives no order to the reader; prove it as a claim`]),
			...marks.map((mark) => `${row.id}: a direction holds the mark of a behavior, ${mark}`),
		]
	})
}

/**
 * Scans the claims of one file for a proof that no case of its section gives.
 *
 * @param matrix - The claims file.
 * @param statements - The statements of the skill file.
 * @param cases - The cases of the test tree, those with `skip` or `todo` included.
 * @param helpers - The helpers that each engine imports, from {@link readEngineHelpers}.
 * @returns One line for each `proof` that names no case, several, a suite, or a case that does not run on each host, by its own modifier or by one of a suite around it, and for each case outside the homes of the section.
 */
export function scanClaimProofs(
	matrix: Matrix,
	statements: readonly SkillStatement[],
	cases: readonly CaseTitle[],
	helpers: ReadonlyMap<string, readonly string[]>,
): readonly string[] {
	const subjects = indexClaimStatements(statements)
	return filterRuledClaims(matrix).flatMap((row) => {
		const found = filterClaimCases(row, cases)
		const statement = subjects.get(readClaimCell(row, 'statement'))
		const [registration] = found
		const named = `${readClaimCell(row, 'home')} > ${readClaimCell(row, 'proof')}`
		if (registration === undefined) return [`${row.id}: no case reads ${named}`]
		if (found.length > 1) return [`${row.id}: ${String(found.length)} cases read ${named}`]
		return [
			...(registration.head === 'describe' ? [`${row.id}: a suite, no case, reads ${named}`] : []),
			...[
				...registration.modifiers.map((modifier) => `${registration.head}.${modifier}`),
				...registration.suites.map((modifier) => `describe.${modifier}`),
			]
				.filter((modifier) => /\.(?:runIf|skip|skipIf|todo)$/u.test(modifier))
				.map((modifier) => `${row.id}: ${modifier} can keep the case from its run: ${named}`),
			...(statement !== undefined && !matchesClaimHome(statement, registration, helpers)
				? [`${row.id}: § ${statement.heading} takes no proof from ${named}`]
				: []),
		]
	})
}

/**
 * Scans the claims of one file for a cited matrix row that proves nothing there.
 *
 * @param matrix - The claims file.
 * @param statements - The statements of the skill file.
 * @param matrices - The engine matrices that a running test reads.
 * @returns One line for each cited id that no such matrix holds, whose row does not hold, or whose matrix neither bears the name of the card's engine, or of one it composes, nor names its class in the question.
 */
export function scanClaimRows(
	matrix: Matrix,
	statements: readonly SkillStatement[],
	matrices: ReadonlyMap<string, Matrix>,
): readonly string[] {
	const subjects = indexClaimStatements(statements)
	return filterRuledClaims(matrix).flatMap((row) => {
		const heading = subjects.get(readClaimCell(row, 'statement'))?.heading ?? ''
		const engines = [heading.slice('Veneer'.length), ...(CLAIM_FAMILIES[heading] ?? [])]
		return readClaimCell(row, 'rows')
			.split(' ')
			.filter((id) => id !== '')
			.flatMap((id) => {
				const cited = matrices.get(id.replace(/-\d+$/u, ''))
				const found = cited?.rows.find((each) => each.id === id)
				if (cited === undefined || found === undefined)
					return [`${row.id}: no matrix that a test reads holds ${id}`]
				if (found.state !== 'holds') return [`${row.id}: ${id} reads ${found.state}`]
				return heading.startsWith('Veneer') &&
					!engines.some(
						(engine) =>
							cited.scope === engine.toLowerCase() ||
							new RegExp(String.raw`Veneer${engine}(?![a-z])`, 'u').test(cited.question),
					)
					? [`${row.id}: the matrix of ${id} never names ${heading}`]
					: []
			})
	})
}

/**
 * Scans the claims of one file for evidence that changed after its ruling.
 *
 * @param matrix - The claims file.
 * @param statements - The statements of the skill file.
 * @param cases - The cases of the test tree.
 * @param matrices - The engine matrices that a running test reads.
 * @returns One line for each stale `evidence` cell: the case, the statement to read against it, and the digest to write after that reading. A claim whose case or cited row is absent gets none here, because {@link scanClaimProofs} and {@link scanClaimRows} report it.
 */
export function scanClaimEvidence(
	matrix: Matrix,
	statements: readonly SkillStatement[],
	cases: readonly CaseTitle[],
	matrices: ReadonlyMap<string, Matrix>,
): readonly string[] {
	const subjects = indexClaimStatements(statements)
	return filterRuledClaims(matrix).flatMap((row) => {
		const rows = filterClaimRows(row, matrices)
		const body = filterClaimCases(row, cases)[0]?.body
		const cited = readClaimCell(row, 'rows').split(' ').filter(Boolean)
		if (body === undefined || rows.length < cited.length) return []
		const digest = computeEvidenceDigest(body, rows)
		const statement = subjects.get(readClaimCell(row, 'statement'))
		return readClaimCell(row, 'evidence') === digest
			? []
			: [
					`${row.id}: read "${[statement?.subject, statement?.text].filter(Boolean).join(' > ')}" against ${[readClaimCell(row, 'rows'), `${readClaimCell(row, 'home')} > ${readClaimCell(row, 'proof')}`].filter(Boolean).join(' and ')}, then write ${digest}`,
				]
	})
}

/**
 * Scans the claims of one file for a name that their proof never holds.
 *
 * @param matrix - The claims file.
 * @param statements - The statements of the skill file.
 * @param cases - The cases of the test tree.
 * @param matrices - The engine matrices that a running test reads.
 * @returns One line for each key, error code, call, and event of a claim that neither the body of its case nor a cell of a cited row holds, and one for each claim whose proof holds none of those in its subject. A subject such as `show()` or `hide()` names several, and one of them is enough.
 */
export function scanClaimGrounds(
	matrix: Matrix,
	statements: readonly SkillStatement[],
	cases: readonly CaseTitle[],
	matrices: ReadonlyMap<string, Matrix>,
): readonly string[] {
	const subjects = indexClaimStatements(statements)
	return filterRuledClaims(matrix).flatMap((row) => {
		const { subject = '', text = '' } = subjects.get(readClaimCell(row, 'statement')) ?? {}
		const body = filterClaimCases(row, cases)[0]?.body ?? ''
		const cells = filterClaimRows(row, matrices)
			.flatMap(({ checks, outcomes }) => [
				...checks.flatMap(({ value }) => value),
				...outcomes.map(({ value }) => value),
			])
			.join(' ')
		const hooks = readCaseHooks(body)
		const about = readClaimGrounds(subject)
		const absent = [...about, ...readClaimGrounds(text)].filter(
			({ source, cell, hook }) =>
				!source.test(body) && !cell.test(cells) && !hooks.some((each) => hook?.test(each)),
		)
		return [
			...absent
				.filter((ground) => !about.includes(ground))
				.map(({ name }) => `${row.id}: the proof never holds ${name}`),
			...(about.length > 0 && about.every((ground) => absent.includes(ground))
				? [
						`${row.id}: the proof holds nothing of its subject, ${about.map(({ name }) => name).join(' or ')}`,
					]
				: []),
		]
	})
}
