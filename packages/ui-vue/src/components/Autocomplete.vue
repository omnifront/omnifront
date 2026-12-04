<script setup lang="ts" generic="T">
import {
	autocompleteIcons,
	createAutocomplete,
	createField,
	mergeParts,
	type AutocompleteChangeReason,
	type AutocompleteInputReason,
	type AutocompleteProps,
	type CloseReason,
	type FilterState,
} from "@omnifront/ui"
import { autoPosition } from "@omnifront/ui/position"
import { computed, mergeProps, ref, useAttrs, watch } from "vue"
import { toVueProps, useMachine, useUid } from "../internal"
import { Portal, useDefaultProps } from "../theme"
import Chip from "./Chip.vue"

/**
 * A text field that suggests options (the ARIA 1.2 combobox): focus stays in the input, the arrows move
 * through the filtered list, Enter chooses, Escape closes. `v-model:value` and `v-model:input-value`;
 * `multiple` shows chips, `freeSolo` accepts any text. Give it a `label` or an `aria-label`.
 */
defineOptions({ name: "OmniAutocomplete", inheritAttrs: false })
// Vue turns an absent boolean prop into `false`; `open` must stay `undefined` to mean "not controlled".
const raw = withDefaults(
	defineProps<{
		options: readonly T[]
		/** The choice (`null` for none; a list when `multiple`). */
		value?: T | null | readonly T[] | undefined
		defaultValue?: T | null | readonly T[] | undefined
		inputValue?: string | undefined
		defaultInputValue?: string | undefined
		multiple?: boolean | undefined
		freeSolo?: boolean | undefined
		filterOptions?: ((options: readonly T[], state: FilterState<T>) => readonly T[]) | undefined
		getOptionLabel?: ((option: T) => string) | undefined
		getOptionDisabled?: ((option: T) => boolean) | undefined
		isOptionEqualToValue?: ((option: T, value: T) => boolean) | undefined
		groupBy?: ((option: T) => string) | undefined
		disableClearable?: boolean | undefined
		disableCloseOnSelect?: boolean | undefined
		clearOnEscape?: boolean | undefined
		openOnFocus?: boolean | undefined
		autoHighlight?: boolean | undefined
		loading?: boolean | undefined
		loadingText?: string | undefined
		noOptionsText?: string | undefined
		open?: boolean | undefined
		defaultOpen?: boolean | undefined
		disabled?: boolean | undefined
		readOnly?: boolean | undefined
		label?: string | undefined
		placeholder?: string | undefined
		helperText?: string | undefined
		error?: boolean | undefined
		required?: boolean | undefined
		variant?: "outlined" | "filled" | "standard" | undefined
		size?: "small" | "medium" | undefined
		color?: "primary" | "secondary" | "success" | "info" | "warning" | undefined
		fullWidth?: boolean | undefined
		id?: string | undefined
	}>(),
	{ open: undefined },
)
type AutocompleteCloseReason = Extract<CloseReason, "escapeKeyDown" | "outsidePress" | "tab" | "blur" | "select" | "trigger" | "programmatic">
const emit = defineEmits<{
	"update:value": [value: any]
	change: [event: Event | undefined, value: any, reason: AutocompleteChangeReason]
	"update:inputValue": [inputValue: string]
	inputChange: [event: Event | undefined, inputValue: string, reason: AutocompleteInputReason]
	"update:open": [open: boolean]
	openChange: [open: boolean, reason: AutocompleteCloseReason]
}>()
defineSlots<{
	/** What an option looks like in the list. */
	option?: (props: { option: T; selected: boolean; index: number }) => unknown
}>()

const attrs = useAttrs()
const props = useDefaultProps("OmniAutocomplete", () => ({ ...raw }))
const generated = useUid()
const id = computed(() => props.value.id ?? generated)
const hasLabel = computed(() => props.value.label !== undefined && props.value.label !== "")
const hasHelper = computed(() => props.value.helperText !== undefined && props.value.helperText !== "")

function options(): AutocompleteProps<T> {
	const { loadingText: _l, noOptionsText: _n, label: _label, placeholder: _p, helperText: _h, error: _e, required: _r, variant: _v, size: _s, color: _c, fullWidth: _f, id: _id, ...core } = props.value
	return {
		...(core as unknown as AutocompleteProps<T>),
		id: id.value,
		hasLabel: hasLabel.value,
		onChange: (value, reason, event) => {
			emit("change", event, value, reason)
			emit("update:value", value)
		},
		onInputChange: (text, reason, event) => {
			emit("inputChange", event, text, reason)
			emit("update:inputValue", text)
		},
		onOpenChange: (open, reason) => {
			emit("openChange", open, reason as AutocompleteCloseReason)
			emit("update:open", open)
		},
	}
}
const { machine, state } = useMachine(() => createAutocomplete<T>(options()), options)
const { machine: field, state: fieldState } = useMachine(
	() => createField({ id: id.value }),
	() => {
		const chosen = state.value.multiple && state.value.values.length > 0
		return {
			id: id.value,
			disabled: props.value.disabled,
			readOnly: props.value.readOnly,
			error: props.value.error,
			required: props.value.required && !chosen,
			hasHelper: hasHelper.value,
			filled: state.value.filled,
			alwaysShrink: chosen || undefined,
		}
	},
)

const input = ref<HTMLInputElement | null>(null)
const control = ref<HTMLElement | null>(null)
const popup = ref<HTMLElement | null>(null)
watch(
	() => [state.value.expanded, popup.value, control.value] as const,
	([expanded, el, anchor], _old, onCleanup) => {
		if (expanded && el) onCleanup(machine.attach({ popup: el, anchor, position: (a, floating) => autoPosition(a, floating, { matchWidth: true }) }))
	},
	{ flush: "post", immediate: true },
)

// Recomputed whenever either machine's state changes.
const view = computed(() => {
	void state.value
	void fieldState.value
	const parts = machine.connect()
	const f = field.connect()
	return {
		root: toVueProps(f.root),
		label: toVueProps(f.label),
		input: toVueProps(mergeParts(f.input, parts.input)),
		helper: toVueProps(f.helper),
		fieldset: toVueProps(f.fieldset),
		clear: toVueProps(parts.clearButton),
		popupButton: toVueProps(parts.popupButton),
		listbox: toVueProps(parts.listbox),
		groups: machine.groups().map((group, g) => {
			const p = machine.group(g)
			return { ...group, root: toVueProps(p.root), heading: toVueProps(p.label), list: toVueProps(p.list), indices: Array.from({ length: group.count }, (_, i) => group.start + i) }
		}),
		options: state.value.options.map((option, index) => {
			const part = machine.option(index)
			return { option, index, selected: part.attrs["aria-selected"] === "true", bound: toVueProps(part) }
		}),
	}
})
// Attributes are not reactive: read them while rendering.
function inputProps() {
	const { class: _class, style: _style, ...rest } = attrs
	return mergeProps(view.value.input, rest)
}
const chipListeners = (index: number) => (props.value.readOnly ? {} : { delete: () => machine.remove(index) })
const focusInput = () => input.value?.focus()
</script>

<template>
	<div
		v-bind="view.root"
		class="omni-text-field omni-autocomplete"
		:class="attrs.class"
		:style="(attrs.style as string | undefined)"
		:data-variant="props.variant ?? 'outlined'"
		:data-size="props.size ?? 'medium'"
		:data-color="props.color ?? 'primary'"
		:data-full-width="props.fullWidth ? '' : undefined"
		:data-has-label="hasLabel ? '' : undefined"
		:data-multiple="state.multiple ? '' : undefined"
	>
		<label v-if="hasLabel" v-bind="view.label" class="omni-text-field__label">{{ props.label }}<span v-if="props.required" class="omni-text-field__required" aria-hidden="true"> *</span></label>
		<div ref="control" class="omni-text-field__control" @click.self="focusInput">
			<Chip v-for="(chosen, index) in state.values" :key="`${machine.labelOf(chosen as T)}-${index}`" size="small" :label="machine.labelOf(chosen as T)" :disabled="state.disabled" v-on="chipListeners(index)" />
			<input ref="input" v-bind="inputProps()" class="omni-text-field__input" :value="state.inputValue" :placeholder="state.multiple && state.values.length > 0 ? undefined : props.placeholder" />
			<span class="omni-autocomplete__actions">
				<button v-if="state.canClear" v-bind="view.clear" class="omni-autocomplete__button omni-autocomplete__clear-button"><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="autocompleteIcons.clear" /></svg></button>
				<button v-if="!props.freeSolo" v-bind="view.popupButton" class="omni-autocomplete__button omni-autocomplete__popup-button"><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="autocompleteIcons.open" /></svg></button>
			</span>
			<fieldset v-bind="view.fieldset" class="omni-text-field__fieldset">
				<legend class="omni-text-field__legend"><span v-if="hasLabel">{{ props.label }}</span></legend>
			</fieldset>
		</div>
		<p v-if="hasHelper" v-bind="view.helper" class="omni-text-field__helper">{{ props.helperText }}</p>
		<Portal v-if="state.expanded">
			<div ref="popup" class="omni-autocomplete__popup">
				<div v-if="state.loading" class="omni-autocomplete__message" role="status">{{ props.loadingText ?? "Loading…" }}</div>
				<div v-else-if="state.options.length === 0" class="omni-autocomplete__message" role="status">{{ props.noOptionsText ?? "No options" }}</div>
				<ul v-else v-bind="view.listbox" class="omni-autocomplete__listbox">
					<template v-if="props.groupBy">
						<li v-for="(group, g) in view.groups" :key="`group-${g}`" v-bind="group.root" class="omni-autocomplete__group">
							<span v-bind="group.heading" class="omni-autocomplete__group-label">{{ group.label }}</span>
							<ul v-bind="group.list">
								<li v-for="i in group.indices" :key="i" v-bind="view.options[i]!.bound" class="omni-autocomplete__option">
									<slot name="option" :option="view.options[i]!.option as T" :selected="view.options[i]!.selected" :index="i">{{ machine.labelOf(view.options[i]!.option as T) }}</slot>
								</li>
							</ul>
						</li>
					</template>
					<template v-else>
						<li v-for="item in view.options" :key="item.index" v-bind="item.bound" class="omni-autocomplete__option">
							<slot name="option" :option="item.option as T" :selected="item.selected" :index="item.index">{{ machine.labelOf(item.option as T) }}</slot>
						</li>
					</template>
				</ul>
			</div>
		</Portal>
	</div>
</template>
