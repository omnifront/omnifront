<script setup lang="ts">
import type { TransitionTimeout } from "@omnifront/ui"
import TransitionBase from "./TransitionBase.vue"

/** Fades while growing from a slightly smaller size. Events: `enter`, `entering`, `entered`, `exit`, `exiting`, `exited`, each with the element. */
defineOptions({ name: "OmniGrow" })
const props = withDefaults(defineProps<{
	/** Whether the content is meant to be shown. */
	in?: boolean | undefined
	appear?: boolean | undefined
	timeout?: TransitionTimeout | undefined
	unmountOnExit?: boolean | undefined
	mountOnEnter?: boolean | undefined
	easing?: string | undefined
}>(), { appear: undefined })
</script>

<template>
	<TransitionBase v-bind="props" kind="grow" component-name="OmniGrow"><slot /></TransitionBase>
</template>
