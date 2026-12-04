import { displayPart } from "./display"
import type { DialogParts } from "./machines/dialog"
import type { Part } from "./machines/machine"

export interface ModalOptions {
	/** A modal has no role of its own; say what it is (`dialog`, `alertdialog`). */
	role?: string | undefined
	label?: string | undefined
	labelledBy?: string | undefined
	describedBy?: string | undefined
}

/**
 * Modal is the Dialog machine without the paper: the same backdrop, focus trap, scroll lock and Escape.
 * This swaps the content's dialog attributes for the ones the caller gave.
 */
export function modalContentPart(parts: DialogParts, options: ModalOptions = {}): Part {
	const { id, tabindex, "data-state": state } = parts.content.attrs
	return {
		on: parts.content.on,
		attrs: {
			class: "omni-modal__content",
			id,
			tabindex,
			"data-state": state,
			role: options.role,
			"aria-modal": options.role ? "true" : undefined,
			"aria-label": options.label,
			"aria-labelledby": options.labelledBy,
			"aria-describedby": options.describedBy,
		},
	}
}

/** Attributes for a Popper: a box that is only positioned next to something. */
export function popperPart(options: { open: boolean }): Part {
	return displayPart("omni-popper", { state: options.open ? "open" : "closed" }, { hidden: options.open ? undefined : true })
}
