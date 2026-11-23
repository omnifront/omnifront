import { Machine } from "./machine"

export interface MediaQueryProps {
	/** A media query: `(min-width:900px)`. A leading `@media` is dropped. */
	query: string
	/** What the server and the first client render (hydration) see. Default `false`. */
	defaultMatches?: boolean | undefined
	/** Read the real value from the first client render. Skip hydration safety; only for apps that never render on the server. */
	noSsr?: boolean | undefined
	/** For tests and unusual windows. Default `window.matchMedia`. */
	matchMedia?: ((query: string) => MediaQueryList) | undefined
}

export interface MediaQueryState {
	matches: boolean
}

const clean = (query: string): string => query.replace(/^@media\s*/, "")

/**
 * Whether a media query matches, as a Subscribable. The server snapshot is `defaultMatches`; `attach()`
 * (browser only, after mount) reads the real value and follows changes. With `noSsr` the real value is
 * there from the first snapshot.
 */
export class MediaQuery extends Machine<MediaQueryProps, MediaQueryState> {
	private list: MediaQueryList | undefined
	private off: (() => void) | undefined
	private attached = false

	constructor(props: MediaQueryProps) {
		super(props)
		if (props.noSsr) this.list = this.open()
		this.start()
	}

	private open(): MediaQueryList | undefined {
		const match = this.props.matchMedia ?? (typeof window !== "undefined" ? window.matchMedia?.bind(window) : undefined)
		return match?.(clean(this.props.query))
	}

	protected compute(): MediaQueryState {
		return { matches: this.list ? this.list.matches : this.props.defaultMatches ?? false }
	}

	override setProps(next: Partial<MediaQueryProps>, options: { silent?: boolean } = {}): void {
		const changed = next.query !== undefined && next.query !== this.props.query
		this.props = { ...this.props, ...next }
		if (changed && (this.attached || this.list)) {
			this.list = this.open()
			if (this.attached) this.listen()
		}
		this.refresh(options.silent)
	}

	private listen(): void {
		this.off?.()
		this.off = undefined
		const list = (this.list ??= this.open())
		if (!list) return
		const onChange = (): void => this.refresh()
		list.addEventListener("change", onChange)
		this.off = () => list.removeEventListener("change", onChange)
	}

	/** Browser only: read the real value and follow changes. Returns the cleanup. */
	attach(): () => void {
		this.attached = true
		this.listen()
		this.refresh()
		return () => {
			this.attached = false
			this.off?.()
			this.off = undefined
		}
	}

	override dispose(): void {
		this.attached = false
		this.off?.()
		this.off = undefined
	}
}

export const createMediaQuery = (props: MediaQueryProps): MediaQuery => new MediaQuery(props)
