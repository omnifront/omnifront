import { createMediaQuery, type Theme } from "@omnifront/ui"
import { computed, onMounted, onScopeDispose, toValue, type MaybeRefOrGetter, type Ref } from "vue"
import { useMachine } from "./internal"
import { useTheme } from "./theme"

export interface UseMediaQueryOptions {
	/** What the server and the hydration pass see. Default `false`. */
	defaultMatches?: boolean | undefined
	/** Read the real value from the first render. Only for apps that never render on the server. */
	noSsr?: boolean | undefined
}

/**
 * Whether a media query matches, as a ref. The query is a string (`(min-width:900px)`, or `theme.breakpoints.up("md")`)
 * or a function of the theme, and may itself be a ref or getter. Vue lifecycle: it follows the window from `onMounted`
 * and stops with the scope; before that (and on the server) it is `defaultMatches`.
 */
export function useMediaQuery(query: MaybeRefOrGetter<string | ((theme: Theme) => string)>, options: UseMediaQueryOptions = {}): Readonly<Ref<boolean>> {
	const theme = useTheme()
	const text = computed(() => {
		const q = toValue(query)
		return typeof q === "function" ? q(theme.value) : q
	})
	const { machine, state } = useMachine(() => createMediaQuery({ query: text.value, defaultMatches: options.defaultMatches, noSsr: options.noSsr }), () => ({
		query: text.value,
		defaultMatches: options.defaultMatches,
	}))
	let off: (() => void) | undefined
	onMounted(() => {
		off = machine.attach()
	})
	onScopeDispose(() => off?.())
	return computed(() => state.value.matches)
}
