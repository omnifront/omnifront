<script setup lang="ts">
import { imageListItemBarPart } from "@omnifront/ui"
import { computed, useSlots } from "vue"
import { toVueProps } from "../internal"
import { useDefaultProps } from "../theme"

/** A caption over (or below) an image. The `actionIcon` slot is something at the far end, such as an IconButton with its own `aria-label`. */
defineOptions({ name: "OmniImageListItemBar" })
const raw = defineProps<{
	title?: string | undefined
	subtitle?: string | undefined
	position?: "top" | "bottom" | "below" | undefined
	actionPosition?: "left" | "right" | undefined
}>()
const props = useDefaultProps("OmniImageListItemBar", () => ({ ...raw }))
const slots = useSlots()
const bound = computed(() => toVueProps(imageListItemBarPart({ position: props.value.position, actionPosition: props.value.actionPosition })))
</script>

<template>
	<div v-bind="bound">
		<div class="omni-image-list__bar-text">
			<div v-if="props.title !== undefined" class="omni-image-list__bar-title">{{ props.title }}</div>
			<div v-if="props.subtitle !== undefined" class="omni-image-list__bar-subtitle">{{ props.subtitle }}</div>
		</div>
		<div v-if="slots['actionIcon']" class="omni-image-list__bar-action"><slot name="actionIcon" /></div>
	</div>
</template>
