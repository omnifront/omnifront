import { DOCUMENT, isPlatformBrowser } from "@angular/common"
import {
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	Directive,
	ElementRef,
	EventEmitter,
	Input,
	OnChanges,
	OnInit,
	Output,
	PLATFORM_ID,
	ViewChild,
	afterNextRender,
	booleanAttribute,
	computed,
	inject,
	signal,
	type AfterViewChecked,
	type AfterViewInit,
	type OnDestroy,
} from "@angular/core"
import {
	createDialog,
	createTransition,
	modalContentPart,
	onClickAway,
	popperPart,
	type CloseReason,
	type Dialog,
	type ModalOptions,
	type Part,
	type SlideDirection,
	type Transition,
	type TransitionKind,
	type TransitionTimeout,
} from "@omnifront/ui"
import { autoPosition, type Placement } from "@omnifront/ui/position"
import { bindMachine } from "./machine"
import { OmniPart } from "./part"
import { HostPortal, OmniIds, ThemeScope, injectDefaults } from "./theme"

// ---- Transitions ----

/**
 * What the five transitions share. Angular lifecycle: inputs reach the machine in `ngOnChanges`; the
 * move itself starts after the view is checked (a microtask later, so no signal is written during
 * change detection), when the element is in the page. `DestroyRef` stops the timers.
 */
@Directive()
export abstract class TransitionBase implements OnInit, OnChanges, AfterViewChecked {
	/** Whether the content is meant to be shown. */
	@Input({ transform: booleanAttribute }) in = false
	/** Animate the first time too, when `in` starts true. Default true, except for `omni-collapse`. */
	@Input() appear: boolean | undefined
	@Input() timeout: TransitionTimeout | undefined
	@Input({ transform: booleanAttribute }) unmountOnExit = false
	@Input({ transform: booleanAttribute }) mountOnEnter = false
	@Input() easing: string | undefined
	@Output() readonly enter = new EventEmitter<HTMLElement>()
	@Output() readonly entering = new EventEmitter<HTMLElement>()
	@Output() readonly entered = new EventEmitter<HTMLElement>()
	@Output() readonly exit = new EventEmitter<HTMLElement>()
	@Output() readonly exiting = new EventEmitter<HTMLElement>()
	@Output() readonly exited = new EventEmitter<HTMLElement>()

	protected abstract readonly kind: TransitionKind
	protected abstract readonly componentName: string
	protected extra(): { direction?: SlideDirection | undefined; orientation?: "vertical" | "horizontal" | undefined; collapsedSize?: number | string | undefined } {
		return {}
	}

	private node: HTMLElement | undefined
	@ViewChild("node") set nodeRef(ref: ElementRef<HTMLElement> | undefined) {
		this.node = ref?.nativeElement
	}

	private readonly defaults = injectDefaults()
	private readonly browser = isPlatformBrowser(inject(PLATFORM_ID))
	private readonly destroyRef = inject(DestroyRef)
	protected readonly view = signal<{ mounted: boolean; root: Part } | null>(null)
	private machine: Transition | undefined
	private ran: { node: HTMLElement; in: boolean } | undefined
	private destroyed = false

	private options() {
		const own = this.defaults(this.componentName, {
			appear: this.appear,
			timeout: this.timeout,
			easing: this.easing,
			...this.extra(),
		})
		return {
			...own,
			kind: this.kind,
			in: this.in,
			unmountOnExit: this.unmountOnExit || undefined,
			mountOnEnter: this.mountOnEnter || undefined,
			onEnter: (el: HTMLElement) => this.enter.emit(el),
			onEntering: (el: HTMLElement) => this.entering.emit(el),
			onEntered: (el: HTMLElement) => this.entered.emit(el),
			onExit: (el: HTMLElement) => this.exit.emit(el),
			onExiting: (el: HTMLElement) => this.exiting.emit(el),
			onExited: (el: HTMLElement) => this.exited.emit(el),
		}
	}

	private publish(): void {
		const machine = this.machine
		if (machine) this.view.set({ mounted: machine.getSnapshot().mounted, root: machine.connect().root })
	}

	ngOnInit(): void {
		const machine = (this.machine = createTransition(this.options()))
		const off = machine.subscribe(() => this.publish())
		this.destroyRef.onDestroy(() => {
			this.destroyed = true
			off()
			machine.dispose()
		})
		this.publish()
	}

	ngOnChanges(): void {
		if (!this.machine) return
		this.machine.setProps(this.options())
		this.publish()
	}

	ngAfterViewChecked(): void {
		const node = this.node
		if (!this.browser || !node || (this.ran?.node === node && this.ran.in === this.in)) return
		this.ran = { node, in: this.in }
		queueMicrotask(() => {
			if (!this.destroyed) this.machine?.run(node)
		})
	}
}

// The metadata is written out on each component: the AOT compiler cannot read it from a shared object.
/** Fades its content in and out: `<omni-fade [in]="open">…</omni-fade>`. */
@Component({
	selector: "omni-fade",
	standalone: true,
	imports: [OmniPart],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: "display: contents" },
	template: `@if (view(); as v) {@if (v.mounted) {<div #node [omniPart]="v.root"><ng-content /></div>}}`,
})
export class OmniFade extends TransitionBase {
	protected readonly kind = "fade"
	protected readonly componentName = "OmniFade"
}

/** Fades while growing from a slightly smaller size. */
@Component({
	selector: "omni-grow",
	standalone: true,
	imports: [OmniPart],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: "display: contents" },
	template: `@if (view(); as v) {@if (v.mounted) {<div #node [omniPart]="v.root"><ng-content /></div>}}`,
})
export class OmniGrow extends TransitionBase {
	protected readonly kind = "grow"
	protected readonly componentName = "OmniGrow"
}

/** Scales up from nothing. */
@Component({
	selector: "omni-zoom",
	standalone: true,
	imports: [OmniPart],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: "display: contents" },
	template: `@if (view(); as v) {@if (v.mounted) {<div #node [omniPart]="v.root"><ng-content /></div>}}`,
})
export class OmniZoom extends TransitionBase {
	protected readonly kind = "zoom"
	protected readonly componentName = "OmniZoom"
}

/** Slides in from the edge of the window. */
@Component({
	selector: "omni-slide",
	standalone: true,
	imports: [OmniPart],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: "display: contents" },
	template: `@if (view(); as v) {@if (v.mounted) {<div #node [omniPart]="v.root"><ng-content /></div>}}`,
})
export class OmniSlide extends TransitionBase {
	/** The way it moves while entering. Default `down`. */
	@Input() direction: SlideDirection | undefined
	protected readonly kind = "slide"
	protected readonly componentName = "OmniSlide"
	protected override extra() {
		return { direction: this.direction }
	}
}

/** Folds open and closed, by height or (`orientation="horizontal"`) width. */
@Component({
	selector: "omni-collapse",
	standalone: true,
	imports: [OmniPart],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: "display: contents" },
	template: `@if (view(); as v) {@if (v.mounted) {<div #node [omniPart]="v.root"><div class="omni-collapse__inner"><ng-content /></div></div>}}`,
})
export class OmniCollapse extends TransitionBase {
	@Input() orientation: "vertical" | "horizontal" | undefined
	@Input() collapsedSize: number | string | undefined
	protected readonly kind = "collapse"
	protected readonly componentName = "OmniCollapse"
	protected override extra() {
		return { orientation: this.orientation, collapsedSize: this.collapsedSize }
	}
}

// ---- Modal ----

export type ModalCloseReason = Extract<CloseReason, "escapeKeyDown" | "backdropClick" | "programmatic">
export interface ModalCloseEvent {
	reason: ModalCloseReason
	event: Event | undefined
}

/**
 * The bare modal layer under a Dialog: backdrop, focus trap, scroll lock and Escape, with no paper. It
 * has no role of its own: give `role` and a `label`.
 *
 *     <omni-modal [(open)]="open" role="dialog" label="Share">…</omni-modal>
 *
 * Angular lifecycle: like the dialog, the host element is moved to a portal in `<body>` while it is shown.
 */
@Component({
	selector: "omni-modal",
	standalone: true,
	imports: [OmniPart],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: "display: contents", "[attr.role]": "null" },
	template: `
		@if (clientReady() && (state().mounted || keepMounted)) {
			<div class="omni-modal" [attr.data-inline]="disablePortal ? '' : null" [attr.data-state]="state().open ? 'open' : 'closed'" [attr.hidden]="state().mounted ? null : ''">
				@if (!hideBackdrop) {<div class="omni-modal__backdrop" [omniPart]="parts().backdrop"></div>}
				<div #container class="omni-modal__container" [omniPart]="parts().container">
					<div #content [omniPart]="contentPart()"><ng-content /></div>
				</div>
			</div>
		}
	`,
})
export class OmniModal implements OnInit, OnChanges {
	@Input() open: boolean | undefined
	@Input({ transform: booleanAttribute }) keepMounted = false
	@Input({ transform: booleanAttribute }) disableEscapeKeyDown = false
	@Input({ transform: booleanAttribute }) hideBackdrop = false
	@Input({ transform: booleanAttribute }) disablePortal = false
	@Input() role: string | undefined
	@Input() label: string | undefined
	@Input() labelledBy: string | undefined
	@Input() describedBy: string | undefined
	@Output() openChange = new EventEmitter<boolean>()
	@Output() closed = new EventEmitter<ModalCloseEvent>()

	private content: HTMLElement | undefined
	private container: HTMLElement | undefined
	@ViewChild("content") set contentRef(ref: ElementRef<HTMLElement> | undefined) {
		this.content = ref?.nativeElement
		this.syncDom()
	}
	@ViewChild("container") set containerRef(ref: ElementRef<HTMLElement> | undefined) {
		this.container = ref?.nativeElement
	}

	private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
	private readonly defaults = injectDefaults()
	private readonly browser = isPlatformBrowser(inject(PLATFORM_ID))
	private readonly portal = new HostPortal(this.host, inject(DOCUMENT), inject(ThemeScope, { optional: true }))
	readonly machine: Dialog = createDialog({
		id: inject(OmniIds).create(),
		onOpenChange: (open, reason, event) => {
			this.closed.emit({ reason: reason as ModalCloseReason, event })
			this.openChange.emit(open)
		},
	})
	private readonly bound = bindMachine(this.machine, (m) => m.connect())
	readonly state = this.bound.state
	protected readonly parts = this.bound.parts
	private readonly names = signal<ModalOptions>({})
	protected readonly contentPart = computed(() => modalContentPart(this.parts(), this.names()))
	private detach: (() => void) | undefined
	protected readonly clientReady = signal(false)

	constructor() {
		afterNextRender(() => {
			this.clientReady.set(true)
			this.syncDom()
		})
		const off = this.machine.subscribe(() => this.syncDom())
		inject(DestroyRef).onDestroy(() => {
			off()
			this.detach?.()
			this.portal.leave()
		})
	}

	ngOnInit(): void {
		this.sync()
		this.syncDom()
	}

	ngOnChanges(): void {
		this.sync()
		this.syncDom()
	}

	private sync(): void {
		const p = this.defaults("OmniModal", { role: this.role })
		this.names.set({ role: p.role, label: this.label, labelledBy: this.labelledBy, describedBy: this.describedBy })
		this.machine.setProps({ open: this.open, closeOnEscape: !this.disableEscapeKeyDown })
	}

	private syncDom(): void {
		const { mounted, open } = this.machine.getSnapshot()
		if (this.browser && this.clientReady() && !this.disablePortal) {
			if (mounted || this.keepMounted) this.portal.enter()
			else this.portal.leave()
		}
		const want = open && this.content !== undefined
		if (want && !this.detach && this.content) {
			this.detach = this.machine.attach({ content: this.content, container: this.container })
		} else if (!want && this.detach) {
			this.detach()
			this.detach = undefined
		}
	}
}

// ---- Popper ----

/**
 * A box placed next to an element. Only placement: no role, focus or closing.
 * `<omni-popper [anchorEl]="button" [open]="open">…</omni-popper>`
 */
@Component({
	selector: "omni-popper",
	standalone: true,
	imports: [OmniPart],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: "display: contents" },
	template: `@if (clientReady() && (open || keepMounted)) {<div #node [omniPart]="part()"><ng-content /></div>}`,
})
export class OmniPopper implements OnChanges {
	@Input({ transform: booleanAttribute }) open = false
	@Input() anchorEl: Element | null | undefined
	/** Default `bottom`; it flips when there is no room. */
	@Input() placement: Placement | undefined
	/** Pixels between it and the anchor. */
	@Input() offset: number | undefined
	@Input({ transform: booleanAttribute }) keepMounted = false
	@Input({ transform: booleanAttribute }) disablePortal = false

	private node: HTMLElement | undefined
	@ViewChild("node") set nodeRef(ref: ElementRef<HTMLElement> | undefined) {
		this.node = ref?.nativeElement
		this.syncDom()
	}

	private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
	private readonly defaults = injectDefaults()
	private readonly browser = isPlatformBrowser(inject(PLATFORM_ID))
	private readonly portal = new HostPortal(this.host, inject(DOCUMENT), inject(ThemeScope, { optional: true }))
	protected readonly part = signal<Part>(popperPart({ open: false }))
	protected readonly clientReady = signal(false)
	private stop: (() => void) | undefined

	constructor() {
		afterNextRender(() => {
			this.clientReady.set(true)
			this.syncDom()
		})
		inject(DestroyRef).onDestroy(() => {
			this.stop?.()
			this.portal.leave()
		})
	}

	ngOnChanges(): void {
		this.part.set(popperPart({ open: this.open }))
		this.stop?.()
		this.stop = undefined
		this.syncDom()
	}

	private syncDom(): void {
		if (!this.browser || !this.clientReady()) return
		if (!this.disablePortal) {
			if (this.open || this.keepMounted) this.portal.enter()
			else this.portal.leave()
		}
		if (this.open && this.node && this.anchorEl) {
			if (this.stop) return
			const p = this.defaults("OmniPopper", { placement: this.placement, offset: this.offset })
			this.stop = autoPosition(this.anchorEl, this.node, { placement: p.placement ?? "bottom", offset: p.offset ?? 0 })
		} else {
			this.stop?.()
			this.stop = undefined
		}
	}
}

// ---- ClickAway ----

/**
 * `<div (omniClickAway)="close()">`: emits for a press outside the element. `clickAwayMouseEvent` picks
 * `pointerdown` (default), `click` or `false`; `clickAwayTouch` set to false ignores fingers.
 * Angular lifecycle: it listens from `ngAfterViewInit` (browser only) until it is destroyed.
 */
@Directive({ selector: "[omniClickAway]", standalone: true })
export class OmniClickAway implements AfterViewInit, OnChanges, OnDestroy {
	@Input() clickAwayMouseEvent: "pointerdown" | "click" | false | undefined
	@Input() clickAwayTouch: boolean | undefined
	@Output("omniClickAway") readonly away = new EventEmitter<Event>()

	private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
	private readonly browser = isPlatformBrowser(inject(PLATFORM_ID))
	private off: (() => void) | undefined
	private ready = false

	ngAfterViewInit(): void {
		this.ready = true
		this.listen()
	}

	ngOnChanges(): void {
		if (this.ready) this.listen()
	}

	ngOnDestroy(): void {
		this.off?.()
	}

	private listen(): void {
		if (!this.browser) return
		this.off?.()
		this.off = onClickAway(this.element, (event) => this.away.emit(event), { mouseEvent: this.clickAwayMouseEvent, touch: this.clickAwayTouch })
	}
}
