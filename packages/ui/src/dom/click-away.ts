export interface ClickAwayOptions {
	/** What counts as the press. `pointerdown` (default) closes as soon as the press starts; `click` waits for a whole click. `false` listens to nothing. */
	mouseEvent?: "pointerdown" | "click" | false | undefined
	/** Also react to a finger. Default true. */
	touch?: boolean | undefined
}

/**
 * Call `handler` for a press outside `element` (and outside everything inside it in the DOM). A click
 * that started inside and ended outside, as when selecting text, is not outside. Returns the cleanup.
 * It starts listening on the next tick, so the press that put the element there does not count.
 */
export function onClickAway(element: Element, handler: (event: Event) => void, options: ClickAwayOptions = {}): () => void {
	const { mouseEvent = "pointerdown", touch = true } = options
	if (mouseEvent === false) return () => {}
	const doc = element.ownerDocument
	let startedInside = false
	let armed = false
	let fromTouch = false
	const inside = (event: Event): boolean => (event.composedPath ? event.composedPath().includes(element) : element.contains(event.target as Node))
	const down = (event: Event): void => {
		startedInside = inside(event)
		fromTouch = (event as PointerEvent).pointerType === "touch"
		if (mouseEvent === "pointerdown" && armed && !startedInside && (touch || !fromTouch)) handler(event)
	}
	const click = (event: Event): void => {
		const began = startedInside
		startedInside = false
		if (armed && !began && !inside(event) && (touch || !fromTouch)) handler(event)
	}
	doc.addEventListener("pointerdown", down, true)
	if (mouseEvent === "click") doc.addEventListener("click", click, true)
	const timer = setTimeout(() => (armed = true), 0)
	return () => {
		clearTimeout(timer)
		doc.removeEventListener("pointerdown", down, true)
		doc.removeEventListener("click", click, true)
	}
}
