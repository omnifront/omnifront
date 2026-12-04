<script setup lang="ts">
import { createTransition, type TransitionKind, type TransitionTimeout } from "@omnifront/ui"
import { computed, mergeProps, ref, useAttrs, watch } from "vue"
import { toVueProps, useMachine } from "../internal"
import { useDefaultProps } from "../theme"

/**
 * What Fade, Grow, Zoom, Slide and Collapse share. Vue lifecycle: the machine is run from a
 * post-flush watcher, once the element Vue rendered is in the page.
 */
defineOptions({ name: "OmniTransition", inheritAttrs: false })
const raw = withDefaults(
	defineProps<{
		kind: TransitionKind
		componentName: string
		in?: boolean | undefined
		appear?: boolean | undefined
		timeout?: TransitionTimeout | undefined
		unmountOnExit?: boolean | undefined
		mountOnEnter?: boolean | undefined
		easing?: string | undefined
		direction?: "up" | "down" | "left" | "right" | undefined
		orientation?: "vertical" | "horizontal" | undefined
		collapsedSize?: number | string | undefined
	}>(),
	// Vue would cast an absent boolean to false, and `appear` defaults to true for most.
	{ appear: undefined },
)
const emit = defineEmits<{
	enter: [element: HTMLElement]
	entering: [element: HTMLElement]
	entered: [element: HTMLElement]
	exit: [element: HTMLElement]
	exiting: [element: HTMLElement]
	exited: [element: HTMLElement]
}>()
const attrs = useAttrs()
const props = useDefaultProps(raw.componentName, () => ({ ...raw }))
function options() {
	const { componentName: _name, in: shown, ...rest } = props.value
	return {
		...rest,
		in: shown === true,
		onEnter: (el: HTMLElement) => emit("enter", el),
		onEntering: (el: HTMLElement) => emit("entering", el),
		onEntered: (el: HTMLElement) => emit("entered", el),
		onExit: (el: HTMLElement) => emit("exit", el),
		onExiting: (el: HTMLElement) => emit("exiting", el),
		onExited: (el: HTMLElement) => emit("exited", el),
	}
}
const { machine, state } = useMachine(() => createTransition(options()), options)
const node = ref<HTMLElement | null>(null)
watch(
	() => [node.value, state.value.in] as const,
	([element]) => {
		if (element) machine.run(element)
	},
	{ flush: "post" },
)
const bound = computed(() => {
	void state.value
	return mergeProps(toVueProps(machine.connect().root), attrs)
})
</script>

<template>
	<div v-if="state.mounted" ref="node" v-bind="bound">
		<div v-if="props.kind === 'collapse'" class="omni-collapse__inner"><slot /></div>
		<slot v-else />
	</div>
</template>
