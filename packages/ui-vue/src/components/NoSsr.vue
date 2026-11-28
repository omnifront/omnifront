<script setup lang="ts">
import { onMounted, ref } from "vue"

/** Draws its default slot only in the browser, after mount. The server and the hydration pass draw the `fallback` slot, so they match. */
defineOptions({ name: "OmniNoSsr" })
const props = defineProps<{
	/** Wait for the first paint (after the browser has drawn the fallback), not just the mount. */
	defer?: boolean | undefined
}>()
const mounted = ref(false)
onMounted(() => {
	if (props.defer) requestAnimationFrame(() => (mounted.value = true))
	else mounted.value = true
})
</script>

<template>
	<slot v-if="mounted" />
	<slot v-else name="fallback" />
</template>
