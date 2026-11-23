<script setup lang="ts">
import { imageListPart } from "@omnifront/ui"
import { computed } from "vue"
import { toVueProps } from "../internal"
import { useDefaultProps } from "../theme"

/** A grid of images: `standard`, `quilted`, `masonry` or `woven`. */
defineOptions({ name: "OmniImageList" })
const raw = defineProps<{
	variant?: "standard" | "quilted" | "masonry" | "woven" | undefined
	cols?: number | undefined
	gap?: number | undefined
	rowHeight?: number | "auto" | undefined
}>()
const props = useDefaultProps("OmniImageList", () => ({ ...raw }))
const bound = computed(() => toVueProps(imageListPart(props.value)))
</script>

<template>
	<ul v-bind="bound"><slot /></ul>
</template>
