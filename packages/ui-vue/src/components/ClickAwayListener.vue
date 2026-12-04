<script setup lang="ts">
import { onClickAway } from "@omnifront/ui"
import { ref, watch } from "vue"
import { useDefaultProps } from "../theme"

/** Emits `clickAway` for a press outside its content. The wrapper takes no space. "Outside" is by the DOM: a press in a teleported child counts as outside. */
defineOptions({ name: "OmniClickAwayListener" })
const raw = withDefaults(
	defineProps<{
		mouseEvent?: "pointerdown" | "click" | false | undefined
		/** Also react to a finger. Default true. */
		touch?: boolean | undefined
	}>(),
	{ mouseEvent: undefined, touch: undefined },
)
const emit = defineEmits<{ clickAway: [event: Event] }>()
const props = useDefaultProps("OmniClickAwayListener", () => ({ ...raw }))
const node = ref<HTMLElement | null>(null)
watch(
	() => [node.value, props.value.mouseEvent, props.value.touch] as const,
	([el, mouseEvent, touch], _old, onCleanup) => {
		if (el) onCleanup(onClickAway(el, (event) => emit("clickAway", event), { mouseEvent, touch }))
	},
	{ flush: "post" },
)
</script>

<template>
	<div ref="node" style="display: contents"><slot /></div>
</template>
