<script setup lang="ts">
import type { TransitionTimeout } from "@omnifront/ui"
import TransitionBase from "./TransitionBase.vue"

/** Slides in from the edge of the window. Events: `enter`, `entering`, `entered`, `exit`, `exiting`, `exited`, each with the element. */
defineOptions({ name: "OmniSlide" })
const props = withDefaults(defineProps<{
	/** Whether the content is meant to be shown. */
	in?: boolean | undefined
	appear?: boolean | undefined
	timeout?: TransitionTimeout | undefined
	unmountOnExit?: boolean | undefined
	mountOnEnter?: boolean | undefined
	easing?: string | undefined
	/** The way it moves while entering. Default `down`. */
	direction?: "up" | "down" | "left" | "right" | undefined
}>(), { appear: undefined })
</script>

<template>
	<TransitionBase v-bind="props" kind="slide" component-name="OmniSlide"><slot /></TransitionBase>
</template>
