/** Reserves the Dispatch page lifecycle for its behavior lane. */
export class Dispatch {
	/**
	 * Accepts the shell-owned document and page stage before shared engine discovery.
	 * @param _document - The owning document.
	 * @param _stage - The mounted page stage.
	 */
	constructor(_document: Document, _stage: HTMLElement) {}

	/** Reserves the visibility refresh hook for the page controller. */
	reveal(): void {}

	/** Reserves the teardown hook for page-owned resources. */
	destroy(): void {}
}
