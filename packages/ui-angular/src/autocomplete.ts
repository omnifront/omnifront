import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from "@angular/common"
import {
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	ElementRef,
	EventEmitter,
	Input,
	OnChanges,
	OnInit,
	Output,
	PLATFORM_ID,
	TemplateRef,
	ViewChild,
	afterNextRender,
	booleanAttribute,
	computed,
	forwardRef,
	inject,
	signal,
} from "@angular/core"
import { NG_VALUE_ACCESSOR, type ControlValueAccessor } from "@angular/forms"
import {
	autocompleteIcons,
	createAutocomplete,
	createField,
	mergeParts,
	type AutocompleteChangeReason,
	type AutocompleteInputReason,
	type CloseReason,
	type FilterState,
} from "@omnifront/ui"
import { autoPosition } from "@omnifront/ui/position"
import { OmniChip } from "./chip"
import { bindMachine } from "./machine"
import { OmniPart } from "./part"
import { ElementPortal, OmniIds, ThemeScope, injectDefaults } from "./theme"

export type AutocompleteCloseReason = Extract<CloseReason, "escapeKeyDown" | "outsidePress" | "tab" | "blur" | "select" | "trigger" | "programmatic">
export interface AutocompleteChange {
	value: unknown
	reason: AutocompleteChangeReason
	event: Event | undefined
}
export interface AutocompleteInputChange {
	inputValue: string
	reason: AutocompleteInputReason
	event: Event | undefined
}
export interface AutocompleteCloseEvent {
	reason: AutocompleteCloseReason
	event: Event | undefined
}
/** What `optionTemplate` receives: the option (`let-option`), `selected` and `index`. */
export interface AutocompleteOptionContext {
	$implicit: unknown
	selected: boolean
	index: number
}

/**
 * A text field that suggests options (the ARIA 1.2 combobox): focus stays in the input, the arrows move
 * through the filtered list, Enter chooses, Escape closes. Works with `ngModel`, reactive forms or
 * `[(value)]`; `multiple` shows chips and `freeSolo` accepts any text. Give it a `label` or an `aria-label`.
 *
 *     <omni-autocomplete label="Fruit" [options]="fruits" [(value)]="fruit" />
 *
 * Angular lifecycle: the popup is moved to a portal at the end of `<body>` while it is shown, and only
 * exists after the first render in the browser.
 */
@Component({
	selector: "omni-autocomplete",
	standalone: true,
	imports: [OmniPart, OmniChip, NgTemplateOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OmniAutocomplete), multi: true }],
	host: {
		class: "omni-text-field omni-autocomplete",
		"[attr.id]": "null",
		"[attr.aria-label]": "null",
		"[attr.data-variant]": "variant ?? 'outlined'",
		"[attr.data-size]": "size ?? 'medium'",
		"[attr.data-color]": "color ?? 'primary'",
		"[attr.data-full-width]": "fullWidth ? '' : null",
		"[attr.data-has-label]": "label ? '' : null",
		"[attr.data-multiple]": "multiple ? '' : null",
		"[attr.data-focused]": "fieldState().focused ? '' : null",
		"[attr.data-filled]": "fieldState().filled ? '' : null",
		"[attr.data-shrink]": "fieldState().shrink ? '' : null",
		"[attr.data-error]": "fieldState().error ? '' : null",
		"[attr.data-disabled]": "fieldState().disabled ? '' : null",
	},
	template: `
		@if (label) {
			<label class="omni-text-field__label" [omniPart]="fieldParts().label">{{ label }}@if (required) {<span class="omni-text-field__required" aria-hidden="true">&thinsp;*</span>}</label>
		}
		<div #control class="omni-text-field__control" (click)="focusFromControl($event)">
			@for (chosen of state().values; track $index) {
				@if (readOnly) {
					<div omni-chip size="small" [label]="labelOf(chosen)" [disabled]="state().disabled"></div>
				} @else {
					<div omni-chip size="small" [label]="labelOf(chosen)" [disabled]="state().disabled" (delete)="auto.remove($index, $event)"></div>
				}
			}
			<input #input class="omni-text-field__input" [omniPart]="view().input" [value]="state().inputValue" [attr.aria-label]="ariaLabel || null" [attr.placeholder]="multiple && state().values.length ? null : (placeholder ?? null)" />
			<span class="omni-autocomplete__actions">
				@if (state().canClear) {
					<button class="omni-autocomplete__button omni-autocomplete__clear-button" [omniPart]="view().clear"><svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.clear" /></svg></button>
				}
				@if (!freeSolo) {
					<button class="omni-autocomplete__button omni-autocomplete__popup-button" [omniPart]="view().popupButton"><svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons.open" /></svg></button>
				}
			</span>
			<fieldset class="omni-text-field__fieldset" [omniPart]="fieldParts().fieldset"><legend class="omni-text-field__legend">@if (label) {<span>{{ label }}</span>}</legend></fieldset>
		</div>
		@if (helperText) {
			<p class="omni-text-field__helper" [omniPart]="fieldParts().helper">{{ helperText }}</p>
		}
		@if (clientReady() && state().expanded) {
			<div #popup class="omni-autocomplete__popup">
				@if (state().loading) {
					<div class="omni-autocomplete__message" role="status">{{ loadingText ?? "Loading…" }}</div>
				} @else if (state().options.length === 0) {
					<div class="omni-autocomplete__message" role="status">{{ noOptionsText ?? "No options" }}</div>
				} @else {
					<ul class="omni-autocomplete__listbox" [omniPart]="view().listbox">
						@if (groupBy) {
							@for (group of view().groups; track $index) {
								<li class="omni-autocomplete__group" [omniPart]="group.root">
									<span class="omni-autocomplete__group-label" [omniPart]="group.heading">{{ group.label }}</span>
									<ul [omniPart]="group.list">
										@for (item of group.items; track item.index) {
											<li class="omni-autocomplete__option" [omniPart]="item.part">
												@if (optionTemplate) {<ng-container [ngTemplateOutlet]="optionTemplate" [ngTemplateOutletContext]="item.context" />} @else {{{ item.text }}}
											</li>
										}
									</ul>
								</li>
							}
						} @else {
							@for (item of view().items; track item.index) {
								<li class="omni-autocomplete__option" [omniPart]="item.part">
									@if (optionTemplate) {<ng-container [ngTemplateOutlet]="optionTemplate" [ngTemplateOutletContext]="item.context" />} @else {{{ item.text }}}
								</li>
							}
						}
					</ul>
				}
			</div>
		}
	`,
})
export class OmniAutocomplete<T = unknown> implements ControlValueAccessor, OnInit, OnChanges {
	@Input() options: readonly T[] = []
	/** The choice (`null` for none; a list when `multiple`). */
	@Input() set value(v: T | null | readonly T[] | undefined) {
		if (v !== undefined) this.store(v)
	}
	/** The value an uncontrolled autocomplete starts with. */
	@Input() set defaultValue(v: T | null | readonly T[] | undefined) {
		if (!this.touchedValue && v !== undefined) this.store(v)
	}
	@Input() inputValue: string | undefined
	@Input({ transform: booleanAttribute }) multiple = false
	@Input({ transform: booleanAttribute }) freeSolo = false
	@Input() filterOptions: ((options: readonly T[], state: FilterState<T>) => readonly T[]) | undefined
	@Input() getOptionLabel: ((option: T) => string) | undefined
	@Input() getOptionDisabled: ((option: T) => boolean) | undefined
	@Input() isOptionEqualToValue: ((option: T, value: T) => boolean) | undefined
	@Input() groupBy: ((option: T) => string) | undefined
	@Input({ transform: booleanAttribute }) disableClearable = false
	@Input({ transform: booleanAttribute }) disableCloseOnSelect = false
	@Input({ transform: booleanAttribute }) clearOnEscape = false
	@Input({ transform: booleanAttribute }) openOnFocus = false
	@Input({ transform: booleanAttribute }) autoHighlight = false
	@Input({ transform: booleanAttribute }) loading = false
	@Input() loadingText: string | undefined
	@Input() noOptionsText: string | undefined
	@Input() open: boolean | undefined
	@Input({ transform: booleanAttribute }) disabled = false
	@Input({ transform: booleanAttribute }) readOnly = false
	@Input() label: string | undefined
	@Input() placeholder: string | undefined
	@Input() helperText: string | undefined
	@Input({ transform: booleanAttribute }) error = false
	@Input({ transform: booleanAttribute }) required = false
	@Input() variant: "outlined" | "filled" | "standard" | undefined
	@Input() size: "small" | "medium" | undefined
	@Input() color: "primary" | "secondary" | "success" | "info" | "warning" | undefined
	@Input({ transform: booleanAttribute }) fullWidth = false
	/** What an option looks like in the list: `<ng-template let-option let-selected="selected">`. */
	@Input() optionTemplate: TemplateRef<AutocompleteOptionContext> | undefined
	@Input() id: string | undefined
	@Input("aria-label") ariaLabel: string | undefined
	// `any`, so `[(value)]` accepts the host's own type, a list or `null`.
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	@Output() valueChange = new EventEmitter<any>()
	@Output() changed = new EventEmitter<AutocompleteChange>()
	@Output() inputValueChange = new EventEmitter<string>()
	@Output() inputChanged = new EventEmitter<AutocompleteInputChange>()
	@Output() openChange = new EventEmitter<boolean>()
	/** The list closed; `reason` tells why. */
	@Output() closed = new EventEmitter<AutocompleteCloseEvent>()

	protected readonly icons = autocompleteIcons
	private current: T | null = null
	private currentList: readonly T[] = []
	private touchedValue = false
	private onChange: (value: unknown) => void = () => {}
	onTouched: () => void = () => {}

	@ViewChild("control", { static: true }) private controlRef!: ElementRef<HTMLElement>
	@ViewChild("input", { static: true }) private inputRef!: ElementRef<HTMLInputElement>
	private popup: HTMLElement | undefined
	@ViewChild("popup") set popupRef(ref: ElementRef<HTMLElement> | undefined) {
		this.popup = ref?.nativeElement
		this.syncDom()
	}

	private readonly defaults = injectDefaults()
	private readonly browser = isPlatformBrowser(inject(PLATFORM_ID))
	private readonly portal = new ElementPortal(inject(DOCUMENT), inject(ThemeScope, { optional: true }))
	private readonly fieldId = inject(OmniIds).create()
	readonly auto = createAutocomplete<T>({
		id: this.fieldId,
		options: [],
		onChange: (value, reason, event) => {
			this.touchedValue = true
			this.store(value as T | null | T[])
			this.sync() // the machine is always controlled by this component: hand it the new value
			this.onChange(value)
			this.changed.emit({ value, reason, event })
			this.valueChange.emit(value)
		},
		onInputChange: (inputValue, reason, event) => {
			this.inputChanged.emit({ inputValue, reason, event })
			this.inputValueChange.emit(inputValue)
		},
		onOpenChange: (open, reason, event) => {
			this.openChange.emit(open)
			if (!open) {
				if (reason === "blur") this.onTouched()
				this.closed.emit({ reason: reason as AutocompleteCloseReason, event })
			}
		},
	})
	private readonly field = createField({ id: this.fieldId })
	private readonly autoBound = bindMachine(this.auto, (m) => m.connect())
	private readonly fieldBound = bindMachine(this.field, (m) => m.connect())
	readonly state = this.autoBound.state
	readonly fieldState = this.fieldBound.state
	protected readonly fieldParts = this.fieldBound.parts
	/** Everything the template draws from the two machines, rebuilt only when their state changes. */
	protected readonly view = computed(() => {
		const parts = this.autoBound.parts()
		const state = this.state()
		const items = state.options.map((option, index) => {
			const part = this.auto.option(index)
			return { index, part, text: this.auto.labelOf(option), context: { $implicit: option, selected: part.attrs["aria-selected"] === "true", index } }
		})
		return {
			input: mergeParts(this.fieldParts().input, parts.input),
			clear: parts.clearButton,
			popupButton: parts.popupButton,
			listbox: parts.listbox,
			items,
			groups: this.auto.groups().map((group, g) => {
				const p = this.auto.group(g)
				return { label: group.label, root: p.root, heading: p.label, list: p.list, items: items.slice(group.start, group.start + group.count) }
			}),
		}
	})
	protected readonly clientReady = signal(false)
	private detach: (() => void) | undefined

	constructor() {
		afterNextRender(() => {
			this.clientReady.set(true)
			this.syncDom()
		})
		const off = this.auto.subscribe(() => {
			this.syncField()
			this.syncDom()
		})
		inject(DestroyRef).onDestroy(() => {
			off()
			this.detach?.()
			this.portal.leave()
		})
	}

	ngOnInit(): void {
		this.sync()
	}

	ngOnChanges(): void {
		this.sync()
	}

	protected labelOf(value: unknown): string {
		return this.auto.labelOf(value as T)
	}

	protected focusFromControl(event: Event): void {
		if (event.target === event.currentTarget) this.focus()
	}

	focus(): void {
		this.inputRef.nativeElement.focus()
	}

	private store(v: T | null | readonly T[]): void {
		if (this.multiple || Array.isArray(v)) this.currentList = [...((v as readonly T[] | null) ?? [])]
		else this.current = v as T | null
	}

	private sync(): void {
		const p = this.defaults("OmniAutocomplete", { variant: this.variant })
		this.variant = p.variant
		this.auto.setProps({
			id: this.id ?? this.fieldId,
			options: this.options,
			value: this.multiple ? this.currentList : this.current,
			inputValue: this.inputValue,
			multiple: this.multiple || undefined,
			freeSolo: this.freeSolo || undefined,
			filterOptions: this.filterOptions,
			getOptionLabel: this.getOptionLabel,
			getOptionDisabled: this.getOptionDisabled,
			isOptionEqualToValue: this.isOptionEqualToValue,
			groupBy: this.groupBy,
			disableClearable: this.disableClearable || undefined,
			disableCloseOnSelect: this.disableCloseOnSelect || undefined,
			clearOnEscape: this.clearOnEscape || undefined,
			openOnFocus: this.openOnFocus || undefined,
			autoHighlight: this.autoHighlight || undefined,
			loading: this.loading || undefined,
			open: this.open,
			disabled: this.disabled || undefined,
			readOnly: this.readOnly || undefined,
			hasLabel: !!this.label,
		})
		this.syncField()
	}

	private syncField(): void {
		const s = this.auto.getSnapshot()
		const chosen = s.multiple && s.values.length > 0
		this.field.setProps({
			id: this.id ?? this.fieldId,
			disabled: this.disabled || undefined,
			readOnly: this.readOnly || undefined,
			error: this.error || undefined,
			required: (this.required && !chosen) || undefined,
			hasHelper: !!this.helperText,
			filled: s.filled,
			alwaysShrink: chosen || undefined,
		})
	}

	private syncDom(): void {
		const { expanded } = this.auto.getSnapshot()
		const want = expanded && this.popup !== undefined && this.browser
		if (want && !this.detach && this.popup) {
			this.portal.enter(this.popup)
			this.detach = this.auto.attach({ popup: this.popup, anchor: this.controlRef.nativeElement, position: (anchor, floating) => autoPosition(anchor, floating, { matchWidth: true }) })
		} else if (!want && this.detach) {
			this.detach()
			this.detach = undefined
		}
		if (!this.popup && !this.detach) this.portal.leave()
	}

	// ControlValueAccessor: how Angular forms read and write the value.
	writeValue(value: unknown): void {
		this.touchedValue = true
		if (this.multiple || Array.isArray(value)) this.currentList = [...((value as readonly T[] | null | undefined) ?? [])]
		else this.current = (value as T | null | undefined) ?? null
		this.sync()
	}

	registerOnChange(fn: (value: unknown) => void): void {
		this.onChange = fn
	}

	registerOnTouched(fn: () => void): void {
		this.onTouched = fn
	}

	setDisabledState(isDisabled: boolean): void {
		this.disabled = isDisabled
		this.sync()
	}
}
