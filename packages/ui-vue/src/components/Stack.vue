<script setup lang="ts">
import { stackPart, type Responsive, type StackDirection } from "@omnifront/ui"
import { computed } from "vue"
import { toVueProps } from "../internal"
import { useDefaultProps } from "../theme"

/** Children in a row or column with an even gap. */
defineOptions({ name: "OmniStack" })
const raw = defineProps<{
	direction?: Responsive<StackDirection> | undefined
	spacing?: Responsive<number> | undefined
	divider?: boolean | undefined
	component?: string | undefined
}>()
const props = useDefaultProps("OmniStack", () => ({ ...raw }))
const bound = computed(() => toVueProps(stackPart({ direction: props.value.direction, spacing: props.value.spacing, divider: props.value.divider || undefined })))
</script>

<template>
	<component :is="props.component ?? 'div'" v-bind="bound"><slot /></component>
</template>
