<script setup lang="ts">
import { imageListItemPart } from "@omnifront/ui"
import { computed } from "vue"
import { toVueProps } from "../internal"
import { useDefaultProps } from "../theme"

/** One cell. Put an `<img>` (with `alt`) in it, and an `ImageListItemBar` if it needs a caption. */
defineOptions({ name: "OmniImageListItem" })
const raw = defineProps<{
	/** Columns it spans in a `quilted` list. */
	cols?: number | undefined
	/** Rows it spans in a `quilted` list. */
	rows?: number | undefined
}>()
const props = useDefaultProps("OmniImageListItem", () => ({ ...raw }))
const bound = computed(() => toVueProps(imageListItemPart(props.value)))
</script>

<template>
	<li v-bind="bound"><slot /></li>
</template>
