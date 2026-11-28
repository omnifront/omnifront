import {
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	Directive,
	Input,
	OnChanges,
	PLATFORM_ID,
	Signal,
	TemplateRef,
	ViewContainerRef,
	afterNextRender,
	booleanAttribute,
	effect,
	inject,
	isSignal,
	signal,
	type OnInit,
} from "@angular/core"
import { isPlatformBrowser } from "@angular/common"
import {
	boxPart,
	containerPart,
	createMediaQuery,
	gridPart,
	imageListItemBarPart,
	imageListItemPart,
	imageListPart,
	stackPart,
	type ContainerMaxWidth,
	type Part,
	type Responsive,
	type StackDirection,
	type Theme,
} from "@omnifront/ui"
import { PartHost } from "./display"
import { injectTheme } from "./theme"

/**
 * A `div` (or any element) that takes system props: `<div omni-box [p]="2" [display]="{ xs: 'none', md: 'flex' }" bgcolor="primary.main">`.
 * Angular directives declare every input by hand, so the props are listed here one by one; a number for spacing is a multiple of the theme's unit.
 */
@Directive({ selector: "[omni-box]", standalone: true })
export class OmniBox extends PartHost implements OnChanges {
	@Input() m: Responsive<number | string> | undefined
	@Input() mx: Responsive<number | string> | undefined
	@Input() my: Responsive<number | string> | undefined
	@Input() mt: Responsive<number | string> | undefined
	@Input() mr: Responsive<number | string> | undefined
	@Input() mb: Responsive<number | string> | undefined
	@Input() ml: Responsive<number | string> | undefined
	@Input() p: Responsive<number | string> | undefined
	@Input() px: Responsive<number | string> | undefined
	@Input() py: Responsive<number | string> | undefined
	@Input() pt: Responsive<number | string> | undefined
	@Input() pr: Responsive<number | string> | undefined
	@Input() pb: Responsive<number | string> | undefined
	@Input() pl: Responsive<number | string> | undefined
	@Input() gap: Responsive<number | string> | undefined
	@Input() display: Responsive<string> | undefined
	@Input() flex: Responsive<string | number> | undefined
	@Input() alignItems: Responsive<string> | undefined
	@Input() justifyContent: Responsive<string> | undefined
	@Input() width: Responsive<number | string> | undefined
	@Input() height: Responsive<number | string> | undefined
	@Input() minWidth: Responsive<number | string> | undefined
	@Input() maxWidth: Responsive<number | string> | undefined
	@Input() position: Responsive<string> | undefined
	@Input() bgcolor: Responsive<string> | undefined
	@Input() color: Responsive<string> | undefined

	ngOnChanges(): void {
		this.apply()
	}

	protected part(): Part {
		const own = { m: this.m, mx: this.mx, my: this.my, mt: this.mt, mr: this.mr, mb: this.mb, ml: this.ml, p: this.p, px: this.px, py: this.py, pt: this.pt, pr: this.pr, pb: this.pb, pl: this.pl, gap: this.gap, display: this.display, flex: this.flex, alignItems: this.alignItems, justifyContent: this.justifyContent, width: this.width, height: this.height, minWidth: this.minWidth, maxWidth: this.maxWidth, position: this.position, bgcolor: this.bgcolor, color: this.color }
		return boxPart(this.defaults("OmniBox", own))
	}
}

/** Centres content with a maximum width and side padding: `<div omni-container maxWidth="md">`. */
@Directive({ selector: "[omni-container]", standalone: true })
export class OmniContainer extends PartHost implements OnChanges {
	/** Default `lg`. `false` is no limit. */
	@Input() maxWidth: ContainerMaxWidth | undefined
	@Input({ transform: booleanAttribute }) fixed = false
	@Input({ transform: booleanAttribute }) disableGutters = false

	ngOnChanges(): void {
		this.apply()
	}

	protected part(): Part {
		return containerPart({ ...this.defaults("OmniContainer", { maxWidth: this.maxWidth }), fixed: this.fixed || undefined, disableGutters: this.disableGutters || undefined })
	}
}

/** A grid of 12 columns (`container`) and the items that span them (`size`): `<div omni-grid container [spacing]="2"><div omni-grid [size]="{ xs: 12, md: 6 }">`. */
@Directive({ selector: "[omni-grid]", standalone: true })
export class OmniGrid extends PartHost implements OnChanges {
	@Input({ transform: booleanAttribute }) container = false
	@Input() size: Responsive<number> | undefined
	@Input() offset: Responsive<number> | undefined
	@Input() spacing: Responsive<number> | undefined
	@Input() rowSpacing: Responsive<number> | undefined
	@Input() columnSpacing: Responsive<number> | undefined
	@Input() columns: number | undefined

	ngOnChanges(): void {
		this.apply()
	}

	protected part(): Part {
		const { size, offset, spacing, rowSpacing, columnSpacing, columns } = this
		return gridPart({ ...this.defaults("OmniGrid", { size, offset, spacing, rowSpacing, columnSpacing, columns }), container: this.container || undefined })
	}
}

/** Children in a row or column with an even gap: `<div omni-stack direction="row" [spacing]="2">`. */
@Directive({ selector: "[omni-stack]", standalone: true })
export class OmniStack extends PartHost implements OnChanges {
	@Input() direction: Responsive<StackDirection> | undefined
	@Input() spacing: Responsive<number> | undefined
	@Input({ transform: booleanAttribute }) divider = false

	ngOnChanges(): void {
		this.apply()
	}

	protected part(): Part {
		return stackPart({ ...this.defaults("OmniStack", { direction: this.direction, spacing: this.spacing }), divider: this.divider || undefined })
	}
}

/** A grid of images: `<ul omni-image-list variant="masonry" [cols]="3">`. */
@Directive({ selector: "ul[omni-image-list]", standalone: true })
export class OmniImageList extends PartHost implements OnChanges {
	@Input() variant: "standard" | "quilted" | "masonry" | "woven" | undefined
	@Input() cols: number | undefined
	@Input() gap: number | undefined
	@Input() rowHeight: number | "auto" | undefined

	ngOnChanges(): void {
		this.apply()
	}

	protected part(): Part {
		const { variant, cols, gap, rowHeight } = this
		return imageListPart(this.defaults("OmniImageList", { variant, cols, gap, rowHeight }))
	}
}

/** One cell: `<li omni-image-list-item [cols]="2"><img src="…" alt="…"></li>`. */
@Directive({ selector: "li[omni-image-list-item]", standalone: true })
export class OmniImageListItem extends PartHost implements OnChanges {
	/** Columns it spans in a `quilted` list. */
	@Input() cols: number | undefined
	/** Rows it spans in a `quilted` list. */
	@Input() rows: number | undefined

	ngOnChanges(): void {
		this.apply()
	}

	protected part(): Part {
		return imageListItemPart(this.defaults("OmniImageListItem", { cols: this.cols, rows: this.rows }))
	}
}

/**
 * A caption over (or below) an image: `<div omni-image-list-item-bar title="…"><button omniBarAction aria-label="…">…</button></div>`.
 * Put the action (something at the far end, with its own `aria-label`) inside and mark it `omniBarAction`.
 */
@Component({
	selector: "div[omni-image-list-item-bar]",
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="omni-image-list__bar-text">
			@if (title !== undefined) {<div class="omni-image-list__bar-title">{{ title }}</div>}
			@if (subtitle !== undefined) {<div class="omni-image-list__bar-subtitle">{{ subtitle }}</div>}
		</div>
		<div class="omni-image-list__bar-action"><ng-content select="[omniBarAction]" /></div>
	`,
})
export class OmniImageListItemBar extends PartHost implements OnChanges {
	@Input() title: string | undefined
	@Input() subtitle: string | undefined
	@Input() position: "top" | "bottom" | "below" | undefined
	@Input() actionPosition: "left" | "right" | undefined

	ngOnChanges(): void {
		this.apply()
	}

	protected part(): Part {
		return imageListItemBarPart(this.defaults("OmniImageListItemBar", { position: this.position, actionPosition: this.actionPosition }))
	}
}

/**
 * Draws its template only in the browser, after the first render: `<chart *omniNoSsr="true; fallback: loading">`.
 * The server and the hydration pass draw the fallback, so they match. Angular lifecycle: the swap happens in
 * `afterNextRender` (never on the server); `omniNoSsrDefer` waits one more animation frame.
 */
@Directive({ selector: "[omniNoSsr]", standalone: true })
export class OmniNoSsr implements OnInit {
	private readonly template = inject(TemplateRef<unknown>)
	private readonly container = inject(ViewContainerRef)
	/** The directive's own name, so `*omniNoSsr` can take microsyntax (`; fallback: tpl`). Write `true` there: `*omniNoSsr="true; fallback: tpl"`. */
	@Input() omniNoSsr: unknown
	@Input() omniNoSsrFallback: TemplateRef<unknown> | null = null
	@Input({ transform: booleanAttribute }) omniNoSsrDefer = false

	constructor() {
		afterNextRender(() => {
			const show = (): void => {
				this.container.clear()
				this.container.createEmbeddedView(this.template)
			}
			if (this.omniNoSsrDefer) requestAnimationFrame(show)
			else show()
		})
	}

	ngOnInit(): void {
		if (this.omniNoSsrFallback) this.container.createEmbeddedView(this.omniNoSsrFallback)
	}
}

export interface InjectMediaQueryOptions {
	/** What the server and the hydration pass see. Default `false`. */
	defaultMatches?: boolean | undefined
	/** Read the real value from the first render. Only for apps that never render on the server. */
	noSsr?: boolean | undefined
}

/**
 * Whether a media query matches, as a Signal. Call it in an injection context (a field initializer or constructor).
 * The query is a string (`(min-width:900px)`, or `theme.breakpoints.up("md")`), a function of the theme, or a Signal of either.
 * Angular lifecycle: it follows the window from `afterNextRender` and stops with `DestroyRef`; before that it is `defaultMatches`.
 */
export function injectMediaQuery(query: string | ((theme: Theme) => string) | Signal<string>, options: InjectMediaQueryOptions = {}): Signal<boolean> {
	const theme = injectTheme()
	const read = (): string => {
		const q = isSignal(query) ? query() : query
		return typeof q === "function" ? q(theme) : q
	}
	const machine = createMediaQuery({ query: read(), defaultMatches: options.defaultMatches, noSsr: options.noSsr })
	const matches = signal(machine.getSnapshot().matches)
	const off = machine.subscribe(() => matches.set(machine.getSnapshot().matches))
	let detach: (() => void) | undefined
	if (isPlatformBrowser(inject(PLATFORM_ID))) afterNextRender(() => (detach = machine.attach()))
	// Angular 17 and 18 refuse a signal write inside an effect without the flag; newer versions ignore it (and warn in tests).
	if (isSignal(query)) effect(() => machine.setProps({ query: read() }), { allowSignalWrites: true })
	inject(DestroyRef).onDestroy(() => {
		detach?.()
		off()
		machine.dispose()
	})
	return matches.asReadonly()
}
