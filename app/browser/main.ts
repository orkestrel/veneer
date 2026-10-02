import { Engine, createEngine, createModal, createToast } from '@src/browser'
import 'bootstrap/dist/css/bootstrap.css'

document.body.insertAdjacentHTML(
	'beforeend',
	`<main class="container py-4 py-md-5" id="engine-demo" data-bs-spy="scroll" data-bs-target="#example-navigation" data-bs-smooth-scroll="true">
		<header class="mb-5"><p class="font-monospace mb-2">Veneer / Browser examples</p><h1 class="display-5 fw-semibold">Try the interactions.</h1><p class="lead">Bootstrap markup, powered by the Veneer engine.</p></header>
		<nav id="example-navigation" class="nav nav-pills gap-2 mb-5" aria-label="Examples"><a class="nav-link" href="#feedback">Feedback</a><a class="nav-link" href="#disclosure">Disclosure</a><a class="nav-link" href="#overlays">Overlays</a><a class="nav-link" href="#motion">Motion</a></nav>
		<section id="feedback" class="mb-5" aria-labelledby="feedback-title"><h2 id="feedback-title" class="h3">Feedback</h2><p>Dismiss a notice, toggle a button, or show a notification.</p>
			<div id="example-alert" class="alert alert-info alert-dismissible show" role="alert">This is an example notice.<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Dismiss notice"></button></div>
			<div class="d-flex flex-wrap gap-2 mb-3"><button id="example-button" type="button" class="btn btn-secondary" data-bs-toggle="button" aria-pressed="false">Toggle selection</button><button id="show-notification" type="button" class="btn btn-primary">Show notification</button></div>
			<div id="example-toast" class="toast hide mw-100" role="status" aria-live="polite" aria-atomic="true" data-bs-autohide="false" data-bs-animation="false"><div class="toast-header"><strong class="me-auto">Example notification</strong><button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Dismiss notification"></button></div><div class="toast-body">The notification stays until you dismiss it.</div></div>
		</section>
		<section id="disclosure" class="mb-5" aria-labelledby="disclosure-title"><h2 id="disclosure-title" class="h3">Disclosure</h2><p>Switch panels and expand the details.</p>
			<div class="nav nav-tabs" role="tablist" aria-label="Disclosure examples"><button id="details-tab" class="nav-link active" type="button" role="tab" aria-selected="true" aria-controls="details-pane" data-bs-toggle="tab" data-bs-target="#details-pane">Details</button><button id="notes-tab" class="nav-link" type="button" role="tab" aria-selected="false" aria-controls="notes-pane" data-bs-toggle="tab" data-bs-target="#notes-pane">Notes</button></div>
			<div class="tab-content py-3"><div id="details-pane" class="tab-pane active show" role="tabpanel" aria-labelledby="details-tab" tabindex="0"><button class="btn btn-secondary" type="button" data-bs-toggle="collapse" data-bs-target="#example-collapse" aria-expanded="false" aria-controls="example-collapse">Expand details</button><div id="example-collapse" class="collapse"><p class="p-3 bg-body-tertiary rounded mt-3 mb-0">This panel opens and closes without replacing its content.</p></div></div><div id="notes-pane" class="tab-pane" role="tabpanel" aria-labelledby="notes-tab" tabindex="0"><p>Tab selection keeps the panel and its accessible state together.</p></div></div>
		</section>
		<section id="overlays" class="mb-5" aria-labelledby="overlays-title"><h2 id="overlays-title" class="h3">Overlays</h2><p>Open a dialog with a menu and a hint, or explore a side panel.</p><div class="d-flex flex-wrap gap-2"><button type="button" class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#example-modal">Open dialog</button><button type="button" class="btn btn-secondary" data-bs-toggle="offcanvas" data-bs-target="#example-offcanvas" aria-controls="example-offcanvas">Open side panel</button><button id="example-popover" type="button" class="btn btn-secondary" data-bs-toggle="popover" data-bs-title="More context" data-bs-content="Click this button again to close the example." data-bs-animation="false">More context</button></div><p id="dialog-status" class="mt-3" role="status">Dialog is closed.</p></section>
		<section id="motion" class="mb-5" aria-labelledby="motion-title"><h2 id="motion-title" class="h3">Motion</h2><p>Move between slides at your own pace.</p><div id="example-carousel" class="carousel" aria-label="Example slides"><div class="carousel-inner bg-body-tertiary rounded"><div class="carousel-item active p-5"><h3 class="h4">First slide</h3><p class="mb-0">Navigation starts with a clear next step.</p></div><div class="carousel-item p-5"><h3 class="h4">Second slide</h3><p class="mb-0">Go back whenever you need to.</p></div></div><div class="d-flex gap-2 mt-3"><button type="button" class="btn btn-secondary" data-bs-target="#example-carousel" data-bs-slide="prev">Previous slide</button><button type="button" class="btn btn-primary" data-bs-target="#example-carousel" data-bs-slide="next">Next slide</button></div></div></section>
		<div id="example-modal" class="modal" tabindex="-1" aria-labelledby="dialog-title" aria-hidden="true"><div class="modal-dialog modal-dialog-centered modal-dialog-scrollable"><div class="modal-content"><div class="modal-header"><h2 id="dialog-title" class="modal-title fs-5">Dialog example</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close dialog"></button></div><div class="modal-body"><p>The menu and hint share this dialog.</p><div class="d-flex flex-wrap gap-2"><div class="dropdown"><button id="example-dropdown" class="btn btn-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">Example menu</button><ul class="dropdown-menu"><li><button class="dropdown-item" type="button">Close menu</button></li></ul></div><button id="example-tooltip" class="btn btn-secondary" type="button" data-bs-toggle="tooltip" data-bs-trigger="hover focus click" data-bs-title="A short example hint" data-bs-animation="false">Show hint</button></div></div><div class="modal-footer"><button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Done</button></div></div></div></div>
		<div id="example-offcanvas" class="offcanvas offcanvas-end" tabindex="-1" aria-labelledby="panel-title"><div class="offcanvas-header"><h2 id="panel-title" class="offcanvas-title h5">Side panel example</h2><button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close side panel"></button></div><div class="offcanvas-body"><p>Supporting information stays within reach.</p></div></div>
	</main>`,
)

window.addEventListener('pagehide', createEngine(document).destroy, { once: true })

for (const element of document.querySelectorAll<HTMLElement>('#example-modal'))
	createModal(element, {
		on: {
			open: () => {
				const status = document.getElementById('dialog-status')
				if (status) status.textContent = 'Dialog is open.'
			},
			close: () => {
				const status = document.getElementById('dialog-status')
				if (status) status.textContent = 'Dialog is closed.'
			},
		},
	})

for (const element of document.querySelectorAll<HTMLElement>('#show-notification'))
	element.onclick = () => {
		const toast = document.getElementById('example-toast')
		if (toast) createToast(toast).show()
	}

window.addEventListener(
	'pagehide',
	() => {
		for (const plugin of ['modal', 'toast'] as const) {
			const element = document.getElementById(`example-${plugin}`)
			if (element) Engine.registry(document).component(element, plugin)?.destroy()
		}
		for (const element of document.querySelectorAll<HTMLElement>('#show-notification'))
			element.onclick = null
	},
	{ once: true },
)
