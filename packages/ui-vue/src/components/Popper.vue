<script setup lang="ts">
import { popperPart } from "@omnifront/ui"
import { autoPosition, type Placement } from "@omnifront/ui/position"
import { computed, mergeProps, ref, useAttrs, watch } from "vue"
import { toVueProps } from "../internal"
import { Portal, useDefaultProps } from "../theme"

/** A box placed next to an element. Only placement: no role, focus or closing. */
defineOptions({ name: "OmniPopper", inheritAttrs: false })
const raw = defineProps<{
	open: boolean
	anchorEl: Element | null | undefined
	/** Default `bottom`; it flips when there is no room. */
	placement?: Placement | undefined
	offset?: number | undefined
	keepMounted?: boolean | undefined
	disablePortal?: boolean | undefined
}>()
const props = useDefaultProps("OmniPopper", () => ({ ...raw }))
const attrs = useAttrs()
const node = ref<HTMLElement | null>(null)
watch(
	() => [props.value.open, node.value, props.value.anchorEl, props.value.placement, props.value.offset] as const,
	([open, el, anchor, placement, offset], _old, onCleanup) => {
		if (open && el && anchor) onCleanup(autoPosition(anchor, el, { placement: placement ?? "bottom", offset: offset ?? 0 }))
	},
	{ flush: "post", immediate: true },
)
const part = computed(() => toVueProps(popperPart({ open: props.value.open })))
</script>

<template>
	<component :is="props.disablePortal ? 'div' : Portal" :style="props.disablePortal ? 'display: contents' : undefined">
		<div v-if="props.open || props.keepMounted" ref="node" v-bind="mergeProps(part, attrs)"><slot /></div>
	</component>
</template>
