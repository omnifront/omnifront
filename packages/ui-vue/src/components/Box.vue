<script setup lang="ts">
import { boxPart, extractSystemProps } from "@omnifront/ui"
import { camelize, useAttrs } from "vue"
import { toVueProps } from "../internal"
import { useDefaultProps } from "../theme"

/**
 * A `div` (or `component`) that takes system props: `<Box p="2" display="flex" :mx="{ xs: 1, md: 3 }">`. Vue lets
 * attributes through as they are, so the system props are read from them (`align-items` and `alignItems` both work).
 * Numbers need `:` (`:p="2"`); a plain `p="2"` is the string "2".
 */
defineOptions({ name: "OmniBox", inheritAttrs: false })
const raw = defineProps<{ component?: string | undefined }>()
const attrs = useAttrs()
const defaults = useDefaultProps("OmniBox", () => ({ ...raw }))

// Called while rendering, so it sees the attributes of this render.
function resolved() {
	const camel: Record<string, unknown> = {}
	for (const [key, value] of Object.entries(attrs)) camel[camelize(key)] = value
	const { system, rest } = extractSystemProps(camel)
	return { tag: defaults.value.component ?? "div", system, rest }
}
</script>

<template>
	<component :is="resolved().tag" v-bind="{ ...resolved().rest, ...toVueProps(boxPart(resolved().system)) }" :class="(attrs as Record<string, unknown>).class" :style="(attrs as Record<string, unknown>).style"><slot /></component>
</template>
