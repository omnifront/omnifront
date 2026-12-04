import type { Scheduler, TimerHandle } from "@omnifront/core"
import { defaultScheduler } from "@omnifront/core"
import { Machine, part, type Part } from "./machine"

export type TransitionKind = "fade" | "grow" | "zoom" | "slide" | "collapse"
export type TransitionStatus = "exited" | "entering" | "entered" | "exiting"
export type SlideDirection = "up" | "down" | "left" | "right"
export type TransitionTimeout = number | { enter?: number | undefined; exit?: number | undefined }

export interface TransitionProps {
	kind: TransitionKind
	/** Whether the content is meant to be shown. */
	in: boolean
	/** Animate the first time too, when `in` starts true. Default true, except for `collapse`. */
	appear?: boolean | undefined
	/** Milliseconds, or one number for each way. Default 225 in and 195 out (300 for `collapse`). */
	timeout?: TransitionTimeout | undefined
	/** Remove the content once it has left. */
	unmountOnExit?: boolean | undefined
	/** Do not create the content before the first time it enters. */
	mountOnEnter?: boolean | undefined
	/** A CSS easing for both ways. Default the theme's ease-in-out. */
	easing?: string | undefined
	/** `slide`: the way it moves while entering (`up` comes from below). Default `down`. */
	direction?: SlideDirection | undefined
	/** `collapse`: default `vertical`. */
	orientation?: "vertical" | "horizontal" | undefined
	/** `collapse`: what stays visible while closed. Pixels or a CSS length. Default 0. */
	collapsedSize?: number | string | undefined
	onEnter?: ((element: HTMLElement) => void) | undefined
	onEntering?: ((element: HTMLElement) => void) | undefined
	onEntered?: ((element: HTMLElement) => void) | undefined
	onExit?: ((element: HTMLElement) => void) | undefined
	onExiting?: ((element: HTMLElement) => void) | undefined
	onExited?: ((element: HTMLElement) => void) | undefined
	scheduler?: Scheduler | undefined
}

export interface TransitionState {
	in: boolean
	status: TransitionStatus
	/** Render the content while this is true. */
	mounted: boolean
	/** Measured size of a `collapse`, as a CSS length. */
	size: string | undefined
	/** Measured way out of a `slide`: how far to the edge of the window. */
	offset: string | undefined
}

const lengthOf = (v: number | string): string => (typeof v === "number" ? `${v}px` : v)

/**
 * The life of something that fades, grows, zooms, slides or folds: `exited`, `entering`, `entered`,
 * `exiting`. The CSS reads `data-status`; a timer from the Scheduler ends each move. `setProps` only
 * records what is wanted; `run(element)`, called after the DOM is updated, does the moving, so no
 * callback or timer starts during a render. With reduced motion every move is immediate.
 */
export class Transition extends Machine<TransitionProps, TransitionState> {
	private phase: TransitionStatus
	private everShown: boolean
	private timer: TimerHandle | undefined
	private size: string | undefined
	private offset: string | undefined

	constructor(props: TransitionProps) {
		super(props)
		const appear = props.appear ?? props.kind !== "collapse"
		this.phase = props.in && !appear ? "entered" : "exited"
		this.everShown = props.in
		this.start()
	}

	protected compute(): TransitionState {
		const { in: wanted, unmountOnExit, mountOnEnter } = this.props
		if (wanted) this.everShown = true
		const gone = !wanted && this.phase === "exited" && (unmountOnExit === true || (mountOnEnter === true && !this.everShown))
		return { in: wanted, status: this.phase, mounted: !gone, size: this.size, offset: this.offset }
	}

	private get scheduler(): Scheduler {
		return this.props.scheduler ?? defaultScheduler
	}

	private duration(way: "enter" | "exit"): number {
		const { timeout, kind } = this.props
		const fallback = kind === "collapse" ? 300 : way === "enter" ? 225 : 195
		if (typeof timeout === "number") return timeout
		return timeout?.[way] ?? fallback
	}

	connect(): { root: Part } {
		const { kind, easing, direction = "down", orientation = "vertical", collapsedSize = 0 } = this.props
		const { status, size, offset } = this.getSnapshot()
		const style = [`--_enter: ${this.duration("enter")}ms`, `--_exit: ${this.duration("exit")}ms`]
		if (easing) style.push(`--_easing: ${easing}`)
		if (kind === "collapse") {
			style.push(`--_collapsed: ${lengthOf(collapsedSize)}`)
			if (size) style.push(`--_size: ${size}`)
		}
		if (kind === "slide" && offset) style.push(`--_offset: ${offset}`)
		return {
			root: part({
				class: `omni-transition omni-${kind}`,
				"data-status": status,
				"data-direction": kind === "slide" ? direction : undefined,
				"data-orientation": kind === "collapse" ? orientation : undefined,
				"data-collapsed": kind === "collapse" && collapsedSize !== 0 ? "partly" : undefined,
				style: style.join("; "),
			}),
		}
	}

	/** Browser only. Call after every change of `in`, once the element is in the page. */
	run(element: HTMLElement): void {
		const wanted = this.props.in
		const moving: TransitionStatus = wanted ? "entering" : "exiting"
		const done: TransitionStatus = wanted ? "entered" : "exited"
		if (this.phase === done) return
		// Already on the way; only a timer lost to `dispose` (React's double effects) is started again.
		if (this.phase === moving) {
			if (this.timer === undefined) this.wait(element, wanted)
			return
		}
		// Never shown and no longer wanted: nothing to animate.
		if (!wanted && this.phase === "exited") return
		this.clearTimer()
		const view = element.ownerDocument.defaultView
		const reduced = view?.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
		;(wanted ? this.props.onEnter : this.props.onExit)?.(element)
		this.measure(element, wanted)
		// The browser has to have drawn the starting point before the end point is set.
		void element.offsetHeight
		this.phase = moving
		element.setAttribute("data-status", moving)
		element.style.removeProperty(this.props.orientation === "horizontal" ? "width" : "height")
		;(wanted ? this.props.onEntering : this.props.onExiting)?.(element)
		this.refresh()
		if (reduced || this.duration(wanted ? "enter" : "exit") <= 0) this.finish(element, wanted)
		else this.wait(element, wanted)
	}

	private measure(element: HTMLElement, wanted: boolean): void {
		if (this.props.kind === "collapse") {
			const horizontal = this.props.orientation === "horizontal"
			const inner = (element.firstElementChild ?? element) as HTMLElement
			const box = inner.getBoundingClientRect()
			this.size = `${horizontal ? box.width : box.height}px`
			element.style.setProperty("--_size", this.size)
			// `auto` cannot be moved from, so leaving starts at the measured size.
			if (!wanted) element.style.setProperty(horizontal ? "width" : "height", this.size)
		}
		if (this.props.kind === "slide") {
			const view = element.ownerDocument.defaultView
			const before = element.style.transition
			element.style.transition = "none"
			element.style.setProperty("--_offset", "0px")
			const status = element.getAttribute("data-status")
			element.setAttribute("data-status", "entered")
			const box = element.getBoundingClientRect()
			const width = view?.innerWidth ?? 0
			const height = view?.innerHeight ?? 0
			const way = this.props.direction ?? "down"
			const distance = way === "up" ? height - box.top : way === "down" ? -(box.top + box.height) : way === "left" ? width - box.left : -(box.left + box.width)
			this.offset = `${distance}px`
			element.style.setProperty("--_offset", this.offset)
			if (status !== null) element.setAttribute("data-status", status)
			void element.offsetHeight
			element.style.transition = before
		}
	}

	private wait(element: HTMLElement, wanted: boolean): void {
		this.timer = this.scheduler.setTimeout(() => {
			this.timer = undefined
			this.finish(element, wanted)
		}, this.duration(wanted ? "enter" : "exit"))
	}

	private finish(element: HTMLElement, wanted: boolean): void {
		this.phase = wanted ? "entered" : "exited"
		element.setAttribute("data-status", this.phase)
		;(wanted ? this.props.onEntered : this.props.onExited)?.(element)
		this.refresh()
	}

	private clearTimer(): void {
		if (this.timer !== undefined) this.scheduler.clearTimeout(this.timer)
		this.timer = undefined
	}

	override dispose(): void {
		this.clearTimer()
	}
}

export const createTransition = (props: TransitionProps): Transition => new Transition(props)
