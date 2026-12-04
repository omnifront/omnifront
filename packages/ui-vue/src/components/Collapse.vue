<script setup lang="ts">
import type { TransitionTimeout } from "@omnifront/ui"
import TransitionBase from "./TransitionBase.vue"

/** Folds open and closed, by height or width. Events: `enter`, `entering`, `entered`, `exit`, `exiting`, `exited`, each with the element. */
defineOptions({ name: "OmniCollapse" })
const props = withDefaults(defineProps<{
	/** Whether the content is meant to be shown. */
	in?: boolean | undefined
	appear?: boolean | undefined
	timeout?: TransitionTimeout | undefined
	unmountOnExit?: boolean | undefined
	mountOnEnter?: boolean | undefined
	easing?: string | undefined
	orientation?: "vertical" | "horizontal" | undefined
	collapsedSize?: number | string | undefined
}>(), { appear: undefined })
</script>

<template>
	<TransitionBase v-bind="props" kind="collapse" component-name="OmniCollapse"><slot /></TransitionBase>
</template>
