<script setup lang="ts">
import { gridPart, type Responsive } from "@omnifront/ui"
import { computed } from "vue"
import { toVueProps } from "../internal"
import { useDefaultProps } from "../theme"

/** A grid of 12 columns (`container`) and the items that span them (`size`): `<Grid container :spacing="2"><Grid :size="{ xs: 12, md: 6 }">…`. */
defineOptions({ name: "OmniGrid" })
const raw = defineProps<{
	container?: boolean | undefined
	size?: Responsive<number> | undefined
	offset?: Responsive<number> | undefined
	spacing?: Responsive<number> | undefined
	rowSpacing?: Responsive<number> | undefined
	columnSpacing?: Responsive<number> | undefined
	columns?: number | undefined
	component?: string | undefined
}>()
const props = useDefaultProps("OmniGrid", () => ({ ...raw }))
const bound = computed(() => toVueProps(gridPart({ ...props.value, container: props.value.container || undefined })))
</script>

<template>
	<component :is="props.component ?? 'div'" v-bind="bound"><slot /></component>
</template>
