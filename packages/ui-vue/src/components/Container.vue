<script setup lang="ts">
import { containerPart } from "@omnifront/ui"
import { computed } from "vue"
import { toVueProps } from "../internal"
import { useDefaultProps } from "../theme"

/** Centres content with a maximum width and side padding. */
defineOptions({ name: "OmniContainer" })
const raw = withDefaults(
	defineProps<{
		/** Default `lg`. `false` is no limit. */
		maxWidth?: "xs" | "sm" | "md" | "lg" | "xl" | false | undefined
		fixed?: boolean | undefined
		disableGutters?: boolean | undefined
		component?: string | undefined
	}>(),
	{ maxWidth: undefined },
)
const props = useDefaultProps("OmniContainer", () => ({ ...raw }))
const bound = computed(() => toVueProps(containerPart({ maxWidth: props.value.maxWidth, fixed: props.value.fixed || undefined, disableGutters: props.value.disableGutters || undefined })))
</script>

<template>
	<component :is="props.component ?? 'div'" v-bind="bound"><slot /></component>
</template>
