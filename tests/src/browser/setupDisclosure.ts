import { build } from '@orkestrel/test/browser'

/** Builds tabs with absent roles, a disabled neighbour, and optional pane fades or a dropdown.
 * @param active - If true, seeds the first tab active; if false, leaves selection empty.
 * @param fade - If true, gives the panes Bootstrap fade classes; if false, uses immediate panes.
 * @param dropdown - If true, nests the last tab in a dropdown; if false, uses a plain nav item.
 * @returns Detached fixture element and serialized markup.
 */
export function buildTabs(active = false, fade = false, dropdown = false) {
	const element = build('div', { attributes: { id: 'fixture', tabindex: '-1' } })
	element.style.width = '600px'
	element.innerHTML = `<ul class="nav"><li class="nav-item"><a id="first" class="nav-link${active ? ' active' : ''}" href="#first-pane" data-bs-toggle="tab">First</a></li><li class="nav-item"><button id="disabled" class="nav-link" data-bs-toggle="tab" data-bs-target="#disabled-pane" disabled>Unavailable</button></li><li class="nav-item${dropdown ? ' dropdown' : ''}">${dropdown ? '<button class="nav-link dropdown-toggle">More</button><div class="dropdown-menu">' : ''}<button id="last" class="${dropdown ? 'dropdown-item' : 'nav-link'}" data-bs-toggle="tab" data-bs-target="#last-pane">Last</button>${dropdown ? '</div>' : ''}</li></ul><div class="tab-content"><div id="first-pane" class="tab-pane${fade ? ' fade' : ''}${active ? ' active show' : ''}">First pane</div><div id="disabled-pane" class="tab-pane${fade ? ' fade' : ''}">Unavailable pane</div><div id="last-pane" class="tab-pane${fade ? ' fade' : ''}">Last pane</div></div>`
	return { element, markup: element.outerHTML }
}
