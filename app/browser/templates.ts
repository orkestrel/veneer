import arrowLeftRight from 'bootstrap-icons/icons/arrow-left-right.svg?raw'
import arrowRight from 'bootstrap-icons/icons/arrow-right.svg?raw'
import bell from 'bootstrap-icons/icons/bell.svg?raw'
import boxSeam from 'bootstrap-icons/icons/box-seam.svg?raw'
import calendarEvent from 'bootstrap-icons/icons/calendar-event.svg?raw'
import checkCircleFill from 'bootstrap-icons/icons/check-circle-fill.svg?raw'
import download from 'bootstrap-icons/icons/download.svg?raw'
import envelope from 'bootstrap-icons/icons/envelope.svg?raw'
import exclamationTriangleFill from 'bootstrap-icons/icons/exclamation-triangle-fill.svg?raw'
import gear from 'bootstrap-icons/icons/gear.svg?raw'
import house from 'bootstrap-icons/icons/house.svg?raw'
import inbox from 'bootstrap-icons/icons/inbox.svg?raw'
import infoCircleFill from 'bootstrap-icons/icons/info-circle-fill.svg?raw'
import plusLg from 'bootstrap-icons/icons/plus-lg.svg?raw'
import search from 'bootstrap-icons/icons/search.svg?raw'
import starFill from 'bootstrap-icons/icons/star-fill.svg?raw'

/**
 * Maps each Bootstrap Icons name the showcase places to its inline `svg.bi` markup.
 *
 * @remarks
 * Each value is the installed `bootstrap-icons/icons/NAME.svg` file with its `bi bi-NAME` class
 * kept, its 16 pixel size replaced by `1em`, and `aria-hidden="true"` and `focusable="false"`
 * added, so the glyph follows the text size and stays out of the accessibility tree. Inline SVG
 * matches Bootstrap's own `.bi` selectors, such as `.icon-link > .bi`, without the icon font's
 * stylesheet.
 *
 * @example
 * ```ts
 * const slot = document.createElement('span')
 * slot.innerHTML = ICONS['info-circle-fill'] ?? ''
 * ```
 */
export const ICONS: Readonly<Record<string, string>> = Object.freeze(
	Object.fromEntries(
		Object.entries({
			'arrow-left-right': arrowLeftRight,
			'arrow-right': arrowRight,
			bell,
			'box-seam': boxSeam,
			'calendar-event': calendarEvent,
			'check-circle-fill': checkCircleFill,
			download,
			envelope,
			'exclamation-triangle-fill': exclamationTriangleFill,
			gear,
			house,
			inbox,
			'info-circle-fill': infoCircleFill,
			'plus-lg': plusLg,
			search,
			'star-fill': starFill,
		}).map(([name, source]): readonly [string, string] => [
			name,
			source.replace(
				' width="16" height="16" ',
				' width="1em" height="1em" aria-hidden="true" focusable="false" ',
			),
		]),
	),
)
