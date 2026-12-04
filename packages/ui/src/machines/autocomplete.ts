import { OpenMachine, part, stableList, type CloseReason, type OpenProps, type OpenState, type Part } from "./machine"

export type AutocompleteChangeReason = "selectOption" | "removeOption" | "createOption" | "clear"
export type AutocompleteInputReason = "input" | "reset" | "clear"

export interface FilterState<T> {
	inputValue: string
	getOptionLabel: (option: T) => string
}

export interface FilterOptionsConfig<T> {
	/** Default true. */
	ignoreCase?: boolean | undefined
	/** `any` (default): the text anywhere. `start`: at the beginning. */
	matchFrom?: "any" | "start" | undefined
	/** Ignore spaces around what was typed. Default true. */
	trim?: boolean | undefined
	/** Show at most this many. */
	limit?: number | undefined
	/** What is searched. Default the option's label. */
	stringify?: ((option: T) => string) | undefined
}

/** A filter for `filterOptions`, MUI's `createFilterOptions`. */
export function createFilterOptions<T>(config: FilterOptionsConfig<T> = {}): (options: readonly T[], state: FilterState<T>) => T[] {
	const { ignoreCase = true, matchFrom = "any", trim = true, limit, stringify } = config
	return (options, { inputValue, getOptionLabel }) => {
		const fold = (s: string): string => (ignoreCase ? s.toLowerCase() : s)
		const query = fold(trim ? inputValue.trim() : inputValue)
		const found = query
			? options.filter((option) => {
					const text = fold((stringify ?? getOptionLabel)(option))
					return matchFrom === "start" ? text.startsWith(query) : text.includes(query)
				})
			: [...options]
		return limit === undefined ? found : found.slice(0, limit)
	}
}

export interface AutocompleteProps<T> extends OpenProps {
	/** Id of the input. Use the same `id` as the field machine so the label and helper text link up. */
	id: string
	options: readonly T[]
	/** Controlled choice (`null` for none); with `multiple` a list. Leave undefined to let the machine keep its own. */
	value?: T | null | readonly T[] | undefined
	defaultValue?: T | null | readonly T[] | undefined
	onChange?: ((value: T | null | T[], reason: AutocompleteChangeReason, event?: Event) => void) | undefined
	/** Controlled text of the input. */
	inputValue?: string | undefined
	defaultInputValue?: string | undefined
	onInputChange?: ((inputValue: string, reason: AutocompleteInputReason, event?: Event) => void) | undefined
	multiple?: boolean | undefined
	/** Any text may be the value, not only an option. */
	freeSolo?: boolean | undefined
	filterOptions?: ((options: readonly T[], state: FilterState<T>) => readonly T[]) | undefined
	/** Default: the option itself when it is a string, otherwise its `label`. */
	getOptionLabel?: ((option: T) => string) | undefined
	getOptionDisabled?: ((option: T) => boolean) | undefined
	/** Default `===`. Needed when values are objects made anew. */
	isOptionEqualToValue?: ((option: T, value: T) => boolean) | undefined
	/** Headings: consecutive options with the same answer share one (sort the options by it). */
	groupBy?: ((option: T) => string) | undefined
	disableClearable?: boolean | undefined
	disableCloseOnSelect?: boolean | undefined
	/** Escape on the closed list clears. */
	clearOnEscape?: boolean | undefined
	openOnFocus?: boolean | undefined
	/** Highlight the first match while typing, so Enter takes it. */
	autoHighlight?: boolean | undefined
	loading?: boolean | undefined
	disabled?: boolean | undefined
	readOnly?: boolean | undefined
	/** There is a visible label with id `${id}-label`: the list is named by it. */
	hasLabel?: boolean | undefined
}

export interface AutocompleteGroup {
	label: string
	/** Index of its first option in `options`, and how many it has. */
	start: number
	count: number
}

export interface AutocompleteState<T> extends OpenState {
	id: string
	inputValue: string
	value: T | null
	values: T[]
	/** What the list shows now, filtered. */
	options: T[]
	/** Index in `options` of the option Enter would take, or -1. */
	highlighted: number
	/** The popup is to be shown (open, and there is something to say). */
	expanded: boolean
	/** Something is chosen or typed. */
	filled: boolean
	canClear: boolean
	multiple: boolean
	loading: boolean
	disabled: boolean
}

export interface AutocompleteElements {
	popup: HTMLElement
	/** The field the popup hangs from. A press on it is not "outside". */
	anchor?: Element | null | undefined
	position?: ((anchor: Element, floating: HTMLElement) => () => void) | undefined
}

/** The two glyphs the component draws (24 by 24). */
export const autocompleteIcons = {
	clear: "M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z",
	open: "M7 10l5 5 5-5z",
} as const

const defaultLabel = (option: unknown): string =>
	typeof option === "string" ? option : String((option as { label?: unknown } | null)?.label ?? option)

/**
 * Behaviour of an autocomplete, the ARIA 1.2 combobox: focus stays in the input, the arrows move a
 * highlight (`aria-activedescendant`) through a filtered listbox, Enter takes it, Escape closes.
 * Value, input text and open state are each controlled or not.
 */
export class Autocomplete<T> extends OpenMachine<AutocompleteProps<T>, AutocompleteState<T>> {
	private ownValue: T | null
	private ownValues: T[]
	private ownInput: string
	private seenValue: T | null
	/** The user typed since the list opened or a choice was made: only then does the text filter. */
	private dirty = false
	private highlight = -1
	private wasOpen = false

	constructor(props: AutocompleteProps<T>) {
		super(props)
		const multiple = props.multiple === true
		const initial = props.value !== undefined ? props.value : props.defaultValue
		this.ownValues = multiple ? [...((initial as readonly T[] | undefined) ?? [])] : []
		this.ownValue = multiple ? null : ((initial as T | null | undefined) ?? null)
		this.seenValue = this.ownValue
		this.ownInput = props.defaultInputValue ?? this.labelOf(this.ownValue)
		this.start()
	}

	/** The label of a value; `""` for none. */
	labelOf(value: T | null | undefined): string {
		if (value === null || value === undefined) return ""
		if (this.props.freeSolo && typeof value === "string") return value
		return (this.props.getOptionLabel ?? defaultLabel)(value)
	}

	private same(option: T, value: T): boolean {
		return this.props.isOptionEqualToValue ? this.props.isOptionEqualToValue(option, value) : option === value
	}

	private single(): T | null {
		if (this.props.multiple) return null
		return this.props.value !== undefined ? (this.props.value as T | null) : this.ownValue
	}

	private many(): readonly T[] {
		if (!this.props.multiple) return []
		return this.props.value !== undefined ? ((this.props.value as readonly T[] | null) ?? []) : this.ownValues
	}

	private selected(option: T): boolean {
		if (this.props.multiple) return this.many().some((v) => this.same(option, v))
		const value = this.single()
		return value !== null && this.same(option, value)
	}

	private blocked(option: T | undefined): boolean {
		return option === undefined || this.props.getOptionDisabled?.(option) === true
	}

	/** The first usable index from `from`, going `step`, wrapping; -1 when there is none. */
	private seek(options: readonly T[], from: number, step: 1 | -1): number {
		for (let n = 0, i = from; n < options.length; n++, i += step) {
			const at = ((i % options.length) + options.length) % options.length
			if (!this.blocked(options[at])) return at
		}
		return -1
	}

	protected compute(): AutocompleteState<T> {
		const multiple = this.props.multiple === true
		const value = this.single()
		// A new choice from outside rewrites the text.
		const changed = value === null || this.seenValue === null ? value !== this.seenValue : !this.same(value, this.seenValue)
		if (changed) {
			this.seenValue = value
			this.ownInput = this.labelOf(value)
			this.dirty = false
		}
		const inputValue = this.props.inputValue ?? this.ownInput
		const open = this.openState()
		const query = this.dirty ? inputValue : ""
		const filter = this.props.filterOptions ?? createFilterOptions<T>()
		const previous = this.peek()
		const options = stableList(previous?.options, [...filter(this.props.options, { inputValue: query, getOptionLabel: (o) => this.labelOf(o) })])
		if (!open.open) this.highlight = -1
		else {
			if (!this.wasOpen) {
				const at = options.findIndex((o) => this.selected(o))
				this.highlight = at >= 0 && !multiple ? at : this.props.autoHighlight ? this.seek(options, 0, 1) : -1
			} else if (options !== previous?.options && previous !== undefined) {
				this.highlight = this.props.autoHighlight ? this.seek(options, 0, 1) : -1
			}
			if (this.highlight >= options.length) this.highlight = -1
		}
		this.wasOpen = open.open
		const values = stableList(previous?.values, [...this.many()])
		const loading = this.props.loading === true
		const disabled = this.props.disabled === true
		const chosen = multiple ? values.length > 0 : value !== null
		return {
			...open,
			id: this.props.id,
			inputValue,
			value,
			values,
			options,
			highlighted: this.highlight,
			expanded: open.open && (options.length > 0 || loading || this.props.freeSolo !== true),
			filled: chosen || inputValue !== "",
			canClear: !this.props.disableClearable && !disabled && !this.props.readOnly && (chosen || inputValue !== ""),
			multiple,
			loading,
			disabled,
		}
	}

	/** The groups of the shown options, when `groupBy` is given. */
	groups(): AutocompleteGroup[] {
		const by = this.props.groupBy
		if (!by) return []
		const out: AutocompleteGroup[] = []
		this.getSnapshot().options.forEach((option, index) => {
			const label = by(option)
			const last = out[out.length - 1]
			if (last && last.label === label) last.count++
			else out.push({ label, start: index, count: 1 })
		})
		return out
	}

	private setInput(text: string, reason: AutocompleteInputReason, event?: Event): void {
		if (text === this.getSnapshot().inputValue) return
		this.ownInput = text
		this.props.onInputChange?.(text, reason, event)
	}

	private setValue(next: T | null | T[], reason: AutocompleteChangeReason, event?: Event): void {
		if (this.props.value === undefined) {
			if (this.props.multiple) this.ownValues = next as T[]
			else {
				this.ownValue = next as T | null
				this.seenValue = this.ownValue
			}
		}
		this.props.onChange?.(next, reason, event)
	}

	private open(reason: CloseReason, event?: Event, typed = false): void {
		if (this.props.disabled || this.props.readOnly || this.getSnapshot().open) return
		this.dirty = typed
		this.request(true, reason, event)
	}

	private close(reason: CloseReason, event?: Event): void {
		this.request(false, reason, event)
	}

	/** Take an option (a click, or Enter on the highlight). With `multiple` it toggles. */
	select = (option: T, event?: Event): void => {
		if (this.props.disabled || this.props.readOnly || this.blocked(option)) return
		this.dirty = false
		if (this.props.multiple) {
			const current = this.many()
			const has = current.some((v) => this.same(option, v))
			this.setInput("", "reset", event)
			this.setValue(has ? current.filter((v) => !this.same(option, v)) : [...current, option], has ? "removeOption" : "selectOption", event)
		} else {
			this.setInput(this.labelOf(option), "reset", event)
			this.setValue(option, "selectOption", event)
		}
		this.refresh()
		if (!this.props.disableCloseOnSelect) this.close("select", event)
	}

	/** Remove one chosen value (a chip's delete), when `multiple`. */
	remove = (index: number, event?: Event): void => {
		if (this.props.disabled || this.props.readOnly) return
		this.setValue(this.many().filter((_, i) => i !== index), "removeOption", event)
		this.refresh()
	}

	clear = (event?: Event): void => {
		if (this.props.disabled || this.props.readOnly) return
		this.dirty = false
		this.setInput("", "clear", event)
		this.setValue(this.props.multiple ? [] : null, "clear", event)
		this.refresh()
	}

	private commitText(event: Event): void {
		const text = this.getSnapshot().inputValue.trim() as unknown as T
		if ((text as unknown) === "") return
		if (this.props.multiple) {
			this.setInput("", "reset", event)
			this.setValue([...this.many(), text], "createOption", event)
		} else this.setValue(text, "createOption", event)
		this.dirty = false
		this.refresh()
		this.close("select", event)
	}

	private move(step: 1 | -1, event: Event): void {
		const s = this.getSnapshot()
		if (!s.open) {
			this.open("trigger", event)
			return
		}
		const from = this.highlight < 0 ? (step === 1 ? 0 : s.options.length - 1) : this.highlight + step
		this.highlight = this.seek(s.options, from, step)
		this.refresh()
		const input = event.target as Element | null
		input?.ownerDocument.getElementById(`${this.props.id}-option-${this.highlight}`)?.scrollIntoView?.({ block: "nearest" })
	}

	private onKeydown = (event: Event): void => {
		const e = event as KeyboardEvent
		const s = this.getSnapshot()
		if (s.disabled || e.isComposing) return
		if (e.key === "ArrowDown" || e.key === "ArrowUp") {
			e.preventDefault()
			this.move(e.key === "ArrowDown" ? 1 : -1, e)
		} else if (e.key === "Enter") {
			const option = s.open ? s.options[s.highlighted] : undefined
			if (option !== undefined) {
				e.preventDefault()
				this.select(option, e)
			} else if (this.props.freeSolo && !this.props.readOnly) {
				e.preventDefault()
				this.commitText(e)
			}
		} else if (e.key === "Escape") {
			if (s.expanded) {
				e.preventDefault()
				e.stopPropagation()
				this.close("escapeKeyDown", e)
			} else if (this.props.clearOnEscape && s.canClear) {
				e.preventDefault()
				e.stopPropagation()
				this.clear(e)
			}
		} else if (e.key === "Tab") {
			this.close("tab", e)
		} else if (e.key === "Backspace" && s.multiple && s.inputValue === "" && s.values.length > 0) {
			this.remove(s.values.length - 1, e)
		}
	}

	private onInput = (event: Event): void => {
		if (this.props.disabled || this.props.readOnly) return
		const text = (event.target as HTMLInputElement).value
		const wasOpen = this.getSnapshot().open
		this.dirty = true
		this.setInput(text, "input", event)
		// Emptying the box of a single choice takes the choice away.
		if (text === "" && !this.props.multiple && !this.props.disableClearable && this.single() !== null) {
			this.seenValue = null
			this.setValue(null, "clear", event)
		}
		this.refresh()
		if (!wasOpen) this.open("trigger", event, true)
	}

	private onBlur = (event: Event): void => {
		this.close("blur", event)
		if (!this.props.freeSolo) {
			this.setInput(this.props.multiple ? "" : this.labelOf(this.single()), "reset", event)
			this.dirty = false
			this.refresh()
		}
	}

	connect(): { input: Part; popupButton: Part; clearButton: Part; listbox: Part } {
		const s = this.getSnapshot()
		const { id } = s
		const keepFocus = (event: Event): void => event.preventDefault()
		const listShown = s.expanded && !s.loading && s.options.length > 0
		return {
			input: part(
				{
					id,
					type: "text",
					role: "combobox",
					"aria-autocomplete": "list",
					"aria-expanded": s.expanded ? "true" : "false",
					"aria-controls": listShown ? `${id}-listbox` : undefined,
					"aria-activedescendant": listShown && s.highlighted >= 0 ? `${id}-option-${s.highlighted}` : undefined,
					autocomplete: "off",
					autocapitalize: "none",
					spellcheck: "false",
				},
				{
					input: this.onInput,
					keydown: this.onKeydown,
					click: (event) => this.open("trigger", event),
					focus: (event) => {
						if (this.props.openOnFocus) this.open("trigger", event)
					},
					blur: this.onBlur,
				},
			),
			popupButton: part(
				{ type: "button", tabindex: -1, "aria-label": s.open ? "Close" : "Open", disabled: s.disabled || undefined, "data-state": s.open ? "open" : "closed" },
				{ mousedown: keepFocus, click: (event) => (this.getSnapshot().open ? this.close("trigger", event) : this.open("trigger", event)) },
			),
			clearButton: part({ type: "button", tabindex: -1, "aria-label": "Clear" }, { mousedown: keepFocus, click: (event) => this.clear(event) }),
			listbox: part(
				{
					id: `${id}-listbox`,
					role: "listbox",
					"aria-labelledby": this.props.hasLabel ? `${id}-label` : undefined,
					"aria-label": this.props.hasLabel ? undefined : "Options",
					"aria-multiselectable": s.multiple ? "true" : undefined,
				},
				{ mousedown: keepFocus },
			),
		}
	}

	/** Attributes and handlers for the option at `index` in the state's `options`. */
	option(index: number): Part {
		const s = this.getSnapshot()
		const option = s.options[index] as T
		const selected = this.selected(option)
		const disabled = this.blocked(option)
		return part(
			{
				id: `${s.id}-option-${index}`,
				role: "option",
				"aria-selected": selected ? "true" : "false",
				"aria-disabled": disabled ? "true" : undefined,
				"data-selected": selected ? "" : undefined,
				"data-disabled": disabled ? "" : undefined,
				"data-highlighted": index === s.highlighted ? "" : undefined,
			},
			{
				mousedown: (event) => event.preventDefault(),
				pointermove: () => {
					if (disabled || this.highlight === index) return
					this.highlight = index
					this.refresh()
				},
				click: (event) => this.select(option, event),
			},
		)
	}

	/** The wrapper, heading and list of a group (`index` among `groups()`). */
	group(index: number): { root: Part; label: Part; list: Part } {
		const labelId = `${this.props.id}-group-${index}`
		return {
			root: part({ role: "presentation" }),
			label: part({ id: labelId, role: "presentation" }),
			list: part({ role: "group", "aria-labelledby": labelId }),
		}
	}

	/** DOM side, while the popup is shown: place it and close on a press outside. Returns the cleanup. */
	attach(elements: AutocompleteElements): () => void {
		const { popup, anchor } = elements
		const doc = popup.ownerDocument
		const cleanups: Array<() => void> = []
		// Placing the popup also limits its height, which can push an already highlighted option out of sight.
		const view = doc.defaultView
		if (view?.MutationObserver) {
			const placed = new view.MutationObserver(() => {
				placed.disconnect()
				popup.querySelector("[data-highlighted], [aria-selected='true']")?.scrollIntoView?.({ block: "nearest" })
			})
			placed.observe(popup, { attributes: true, attributeFilter: ["data-placement"] })
			cleanups.push(() => placed.disconnect())
		}
		if (anchor && elements.position) cleanups.push(elements.position(anchor, popup))
		const onPointerdown = (event: Event): void => {
			const target = event.target as Node
			if (popup.contains(target) || anchor?.contains(target)) return
			this.close("outsidePress", event)
		}
		doc.addEventListener("pointerdown", onPointerdown)
		cleanups.push(() => doc.removeEventListener("pointerdown", onPointerdown))
		return () => {
			for (const c of cleanups) c()
		}
	}
}

export const createAutocomplete = <T>(props: AutocompleteProps<T>): Autocomplete<T> => new Autocomplete<T>(props)
