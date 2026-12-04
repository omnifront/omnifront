import {
	autocompleteIcons,
	createAutocomplete,
	createField,
	mergeParts,
	type AutocompleteChangeReason,
	type AutocompleteInputReason,
	type AutocompleteProps as CoreProps,
	type CloseReason,
} from "@omnifront/ui"
import { autoPosition } from "@omnifront/ui/position"
import { forwardRef, useEffect, useId, useRef, useState, type ReactElement, type ReactNode, type Ref } from "react"
import { Chip } from "./chip"
import { cx, toReactProps, useMachine } from "./internal"
import { Portal, useDefaultProps } from "./theme"

export type AutocompleteCloseReason = Extract<CloseReason, "escapeKeyDown" | "outsidePress" | "tab" | "blur" | "select" | "trigger" | "programmatic">

type Core<T> = Pick<
	CoreProps<T>,
	| "options"
	| "inputValue"
	| "defaultInputValue"
	| "freeSolo"
	| "filterOptions"
	| "getOptionLabel"
	| "getOptionDisabled"
	| "isOptionEqualToValue"
	| "groupBy"
	| "disableClearable"
	| "disableCloseOnSelect"
	| "clearOnEscape"
	| "openOnFocus"
	| "autoHighlight"
	| "loading"
	| "disabled"
	| "readOnly"
	| "open"
	| "defaultOpen"
>

interface AutocompleteBaseProps<T> extends Core<T> {
	label?: ReactNode | undefined
	placeholder?: string | undefined
	helperText?: ReactNode | undefined
	error?: boolean | undefined
	required?: boolean | undefined
	variant?: "outlined" | "filled" | "standard" | undefined
	size?: "small" | "medium" | undefined
	color?: "primary" | "secondary" | "success" | "info" | "warning" | undefined
	fullWidth?: boolean | undefined
	loadingText?: ReactNode | undefined
	noOptionsText?: ReactNode | undefined
	renderOption?: ((option: T, state: { selected: boolean; index: number }) => ReactNode) | undefined
	onInputChange?: ((event: Event | undefined, inputValue: string, reason: AutocompleteInputReason) => void) | undefined
	onOpenChange?: ((open: boolean, reason: AutocompleteCloseReason) => void) | undefined
	id?: string | undefined
	className?: string | undefined
	/** Name for the input when there is no visible `label`. */
	"aria-label"?: string | undefined
}

export interface SingleAutocompleteProps<T> extends AutocompleteBaseProps<T> {
	multiple?: false | undefined
	value?: T | null | undefined
	defaultValue?: T | null | undefined
	onChange?: ((event: Event | undefined, value: T | null, reason: AutocompleteChangeReason) => void) | undefined
}

export interface MultipleAutocompleteProps<T> extends AutocompleteBaseProps<T> {
	multiple: true
	value?: readonly T[] | undefined
	defaultValue?: readonly T[] | undefined
	onChange?: ((event: Event | undefined, value: T[], reason: AutocompleteChangeReason) => void) | undefined
}

export type AutocompleteProps<T> = SingleAutocompleteProps<T> | MultipleAutocompleteProps<T>

const icon = (d: string): ReactNode => (
	<svg viewBox="0 0 24 24" aria-hidden="true">
		<path d={d} />
	</svg>
)
const present = (node: ReactNode): boolean => node !== undefined && node !== null && node !== false

function AutocompleteRender<T>(rawProps: AutocompleteProps<T>, ref: Ref<HTMLDivElement>): ReactNode {
	const props = useDefaultProps("OmniAutocomplete", rawProps) as AutocompleteBaseProps<T> & {
		multiple?: boolean | undefined
		value?: T | null | readonly T[] | undefined
		defaultValue?: T | null | readonly T[] | undefined
		onChange?: ((event: Event | undefined, value: T | null | T[], reason: AutocompleteChangeReason) => void) | undefined
	}
	const {
		label, placeholder, helperText, error, required, variant = "outlined", size = "medium", color = "primary", fullWidth,
		loadingText = "Loading…", noOptionsText = "No options", renderOption, onChange, onInputChange, onOpenChange,
		id: idProp, className, "aria-label": ariaLabel, ...core
	} = props
	const generated = useId()
	const id = idProp ?? generated
	const hasLabel = present(label)
	const hasHelper = present(helperText)
	const own: CoreProps<T> = {
		...core,
		id,
		hasLabel,
		onChange: (value, reason, event) => onChange?.(event, value, reason),
		onInputChange: (text, reason, event) => onInputChange?.(event, text, reason),
		onOpenChange: (open, reason) => onOpenChange?.(open, reason as AutocompleteCloseReason),
	}
	const [auto, state] = useMachine(() => createAutocomplete<T>(own), own)
	const [field, fieldState] = useMachine(() => createField({ id }), {
		id, disabled: core.disabled, readOnly: core.readOnly, error, required: required && !(state.multiple && state.values.length > 0), hasHelper, filled: state.filled,
		alwaysShrink: state.multiple && state.values.length > 0 ? true : undefined,
	})
	const parts = auto.connect()
	const fieldParts = field.connect()

	const input = useRef<HTMLInputElement | null>(null)
	const [control, setControl] = useState<HTMLElement | null>(null)
	const [popup, setPopup] = useState<HTMLElement | null>(null)
	useEffect(
		() => (state.expanded && popup && control ? auto.attach({ popup, anchor: control, position: (anchor, floating) => autoPosition(anchor, floating, { matchWidth: true }) }) : undefined),
		[auto, state.expanded, popup, control],
	)

	const item = (index: number): ReactNode => {
		const option = state.options[index] as T
		const part = auto.option(index)
		return (
			<li key={index} {...toReactProps(part)} className="omni-autocomplete__option">
				{renderOption ? renderOption(option, { selected: part.attrs["aria-selected"] === "true", index }) : auto.labelOf(option)}
			</li>
		)
	}
	const groups = auto.groups()

	return (
		<div
			ref={ref}
			{...toReactProps(fieldParts.root)}
			className={cx("omni-text-field", "omni-autocomplete", className)}
			data-variant={variant}
			data-size={size}
			data-color={color}
			data-full-width={fullWidth ? "" : undefined}
			data-has-label={hasLabel ? "" : undefined}
			data-multiple={state.multiple ? "" : undefined}
		>
			{hasLabel ? (
				<label {...toReactProps(fieldParts.label)} className="omni-text-field__label">
					{label}
					{required ? <span className="omni-text-field__required" aria-hidden="true">{" *"}</span> : null}
				</label>
			) : null}
			<div className="omni-text-field__control" ref={setControl} onClick={(e) => e.target === e.currentTarget && input.current?.focus()}>
				{state.values.map((value, index) => (
					<Chip key={`${auto.labelOf(value)}-${index}`} size="small" label={auto.labelOf(value)} disabled={state.disabled} onDelete={core.readOnly ? undefined : () => auto.remove(index)} />
				))}
				<input
					{...toReactProps(mergeParts(fieldParts.input, parts.input))}
					ref={input}
					className="omni-text-field__input"
					value={state.inputValue}
					onChange={() => {}}
					placeholder={state.multiple && state.values.length > 0 ? undefined : placeholder}
					aria-label={ariaLabel}
				/>
				<span className="omni-autocomplete__actions">
					{state.canClear ? (
						<button {...toReactProps(parts.clearButton)} className="omni-autocomplete__button omni-autocomplete__clear-button">{icon(autocompleteIcons.clear)}</button>
					) : null}
					{core.freeSolo ? null : (
						<button {...toReactProps(parts.popupButton)} className="omni-autocomplete__button omni-autocomplete__popup-button">{icon(autocompleteIcons.open)}</button>
					)}
				</span>
				<fieldset {...toReactProps(fieldParts.fieldset)} className="omni-text-field__fieldset">
					<legend className="omni-text-field__legend">{hasLabel ? <span>{label}</span> : null}</legend>
				</fieldset>
			</div>
			{hasHelper ? (
				<p {...toReactProps(fieldParts.helper)} className="omni-text-field__helper" data-error={fieldState.error ? "" : undefined}>
					{helperText}
				</p>
			) : null}
			{state.expanded ? (
				<Portal>
					<div ref={setPopup} className="omni-autocomplete__popup">
						{state.loading ? (
							<div className="omni-autocomplete__message" role="status">{loadingText}</div>
						) : state.options.length === 0 ? (
							<div className="omni-autocomplete__message" role="status">{noOptionsText}</div>
						) : (
							<ul {...toReactProps(parts.listbox)} className="omni-autocomplete__listbox">
								{core.groupBy
									? groups.map((group, g) => {
											const p = auto.group(g)
											return (
												<li key={`group-${g}`} {...toReactProps(p.root)} className="omni-autocomplete__group">
													<span {...toReactProps(p.label)} className="omni-autocomplete__group-label">{group.label}</span>
													<ul {...toReactProps(p.list)}>{Array.from({ length: group.count }, (_, i) => item(group.start + i))}</ul>
												</li>
											)
										})
									: state.options.map((_, index) => item(index))}
							</ul>
						)}
					</div>
				</Portal>
			) : null}
		</div>
	)
}

/**
 * A text field that suggests options (the ARIA 1.2 combobox): focus stays in the input, the arrows
 * move through the filtered list, Enter chooses, Escape closes. Single or `multiple` (chips), and
 * `freeSolo` for any text.
 */
export const Autocomplete = forwardRef(AutocompleteRender) as <T>(props: AutocompleteProps<T> & { ref?: Ref<HTMLDivElement> }) => ReactElement | null
