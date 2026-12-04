<script setup lang="ts">
import type { TransitionTimeout } from "@omnifront/ui"
import TransitionBase from "./TransitionBase.vue"

/** Scales up from nothing. Events: `enter`, `entering`, `entered`, `exit`, `exiting`, `exited`, each with the element. */
defineOptions({ name: "OmniZoom" })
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
	<TransitionBase v-bind="props" kind="zoom" component-name="OmniZoom"><slot /></TransitionBase>
</template>
