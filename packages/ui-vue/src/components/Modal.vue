<script setup lang="ts">
import { createDialog, modalContentPart, type CloseReason } from "@omnifront/ui"
import { computed, mergeProps, ref, useAttrs, watch } from "vue"
import { toVueProps, useMachine, useUid } from "../internal"
import { Portal, useDefaultProps } from "../theme"

/** The bare modal layer under a Dialog: backdrop, focus trap, scroll lock and Escape, with no paper. It has no role of its own: give `role` and a name. */
defineOptions({ name: "OmniModal", inheritAttrs: false })
const raw = defineProps<{
	open: boolean
	keepMounted?: boolean | undefined
	disableEscapeKeyDown?: boolean | undefined
	hideBackdrop?: boolean | undefined
	disablePortal?: boolean | undefined
	role?: string | undefined
}>()
type ModalCloseReason = Extract<CloseReason, "escapeKeyDown" | "backdropClick" | "programmatic">
const emit = defineEmits<{ close: [event: Event | undefined, reason: ModalCloseReason]; "update:open": [open: boolean] }>()
const attrs = useAttrs()
const props = useDefaultProps("OmniModal", () => ({ ...raw }))
const id = useUid()
const { machine, state } = useMachine(
	() => createDialog({ id }),
	() => ({
		id,
		open: props.value.open,
		closeOnEscape: !props.value.disableEscapeKeyDown,
		onOpenChange: (open: boolean, reason: CloseReason, event?: Event) => {
			emit("close", event, reason as ModalCloseReason)
			emit("update:open", open)
		},
	}),
)
const content = ref<HTMLElement | null>(null)
const container = ref<HTMLElement | null>(null)
watch(
	() => [state.value.open, content.value, container.value] as const,
	([open, el, box], _old, onCleanup) => {
		if (open && el) onCleanup(machine.attach({ content: el, container: box ?? undefined }))
	},
	{ flush: "post", immediate: true },
)
// Called while rendering, so the `aria-*` attributes of this render are seen.
function parts() {
	const all = machine.connect()
	const own: Record<string, unknown> = { ...attrs }
	const label = own["aria-label"] as string | undefined
	const labelledBy = own["aria-labelledby"] as string | undefined
	const describedBy = own["aria-describedby"] as string | undefined
	delete own["aria-label"]
	delete own["aria-labelledby"]
	delete own["aria-describedby"]
	return {
		root: mergeProps(own, { class: "omni-modal" }),
		backdrop: mergeProps(toVueProps(all.backdrop), { class: "omni-modal__backdrop" }),
		container: mergeProps(toVueProps(all.container), { class: "omni-modal__container" }),
		content: toVueProps(modalContentPart(all, { role: props.value.role, label, labelledBy, describedBy })),
	}
}
const shown = computed(() => state.value.mounted || props.value.keepMounted === true)
</script>

<template>
	<component :is="props.disablePortal ? 'div' : Portal" :style="props.disablePortal ? 'display: contents' : undefined">
		<div v-if="shown" v-bind="parts().root" :data-inline="props.disablePortal ? '' : undefined" :data-state="state.open ? 'open' : 'closed'" :hidden="state.mounted ? undefined : true">
			<div v-if="!props.hideBackdrop" v-bind="parts().backdrop" />
			<div ref="container" v-bind="parts().container">
				<div ref="content" v-bind="parts().content"><slot /></div>
			</div>
		</div>
	</component>
</template>
