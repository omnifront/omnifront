import {
	boxPart,
	containerPart,
	createMediaQuery,
	extractSystemProps,
	gridPart,
	imageListItemBarPart,
	imageListItemPart,
	imageListPart,
	stackPart,
	type ContainerOptions,
	type GridOptions,
	type ImageListItemBarOptions,
	type ImageListItemOptions,
	type ImageListOptions,
	type Part,
	type StackOptions,
	type SystemProps,
	type Theme,
} from "@omnifront/ui"
import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type ElementType, type ReactNode, type Ref } from "react"
import { mergeProps, toReactProps, useMachine } from "./internal"
import { useDefaultProps, useTheme } from "./theme"

/** The element, with the part's attributes merged under the caller's own props. */
function draw(Tag: ElementType, part: Part, own: Record<string, unknown>, ref?: Ref<unknown>): ReactNode {
	return <Tag {...mergeProps(toReactProps(part), own)} ref={ref} />
}

type Own<T extends keyof React.JSX.IntrinsicElements, Extra extends string = never> = Omit<ComponentPropsWithoutRef<T>, Extra>

export interface BoxProps extends Own<"div", "color" | "width" | "height">, SystemProps {
	component?: ElementType | undefined
}

/** A `div` (or `component`) that takes system props: `<Box p={2} display={{ xs: "none", md: "flex" }} bgcolor="primary.main">`. */
export const Box = forwardRef<HTMLElement, BoxProps>(function Box(rawProps, ref) {
	const { component = "div", ...props } = useDefaultProps("OmniBox", rawProps)
	const { system, rest } = extractSystemProps(props)
	return draw(component, boxPart(system), rest, ref)
})

export interface ContainerProps extends Own<"div">, ContainerOptions {
	component?: ElementType | undefined
}

/** Centres content with a maximum width and side padding. */
export const Container = forwardRef<HTMLElement, ContainerProps>(function Container(rawProps, ref) {
	const { maxWidth, fixed, disableGutters, component = "div", ...rest } = useDefaultProps("OmniContainer", rawProps)
	return draw(component, containerPart({ maxWidth, fixed, disableGutters }), rest, ref)
})

export interface GridProps extends Own<"div">, GridOptions {
	component?: ElementType | undefined
}

/** A grid of 12 columns (`container`) and the items that span them (`size`): `<Grid container spacing={2}><Grid size={{ xs: 12, md: 6 }}>…`. */
export const Grid = forwardRef<HTMLElement, GridProps>(function Grid(rawProps, ref) {
	const { container, size, offset, spacing, rowSpacing, columnSpacing, columns, component = "div", ...rest } = useDefaultProps("OmniGrid", rawProps)
	return draw(component, gridPart({ container, size, offset, spacing, rowSpacing, columnSpacing, columns }), rest, ref)
})

export interface StackProps extends Own<"div">, StackOptions {
	component?: ElementType | undefined
}

/** Children in a row or column with an even gap. */
export const Stack = forwardRef<HTMLElement, StackProps>(function Stack(rawProps, ref) {
	const { direction, spacing, divider, component = "div", ...rest } = useDefaultProps("OmniStack", rawProps)
	return draw(component, stackPart({ direction, spacing, divider }), rest, ref)
})

export interface ImageListProps extends Own<"ul">, ImageListOptions {}

/** A grid of images: `standard`, `quilted`, `masonry` or `woven`. */
export const ImageList = forwardRef<HTMLUListElement, ImageListProps>(function ImageList(rawProps, ref) {
	const { variant, cols, gap, rowHeight, ...rest } = useDefaultProps("OmniImageList", rawProps)
	return draw("ul", imageListPart({ variant, cols, gap, rowHeight }), rest, ref)
})

export interface ImageListItemProps extends Own<"li">, ImageListItemOptions {}

/** One cell. Put an `<img>` (with `alt`) in it, and an `ImageListItemBar` if it needs a caption. */
export const ImageListItem = forwardRef<HTMLLIElement, ImageListItemProps>(function ImageListItem(rawProps, ref) {
	const { cols, rows, ...rest } = useDefaultProps("OmniImageListItem", rawProps)
	return draw("li", imageListItemPart({ cols, rows }), rest, ref)
})

export interface ImageListItemBarProps extends Own<"div", "title">, ImageListItemBarOptions {
	title?: ReactNode | undefined
	subtitle?: ReactNode | undefined
	/** Something at the far end, such as an IconButton. It needs its own `aria-label`. */
	actionIcon?: ReactNode | undefined
}

/** A caption over (or below) an image. */
export const ImageListItemBar = forwardRef<HTMLDivElement, ImageListItemBarProps>(function ImageListItemBar(rawProps, ref) {
	const { title, subtitle, actionIcon, position, actionPosition, ...rest } = useDefaultProps("OmniImageListItemBar", rawProps)
	return draw(
		"div",
		imageListItemBarPart({ position, actionPosition }),
		{
			...rest,
			children: (
				<>
					<div className="omni-image-list__bar-text">
						{title !== undefined && <div className="omni-image-list__bar-title">{title}</div>}
						{subtitle !== undefined && <div className="omni-image-list__bar-subtitle">{subtitle}</div>}
					</div>
					{actionIcon !== undefined && <div className="omni-image-list__bar-action">{actionIcon}</div>}
				</>
			),
		},
		ref,
	)
})

export interface NoSsrProps {
	children?: ReactNode | undefined
	/** What to draw on the server and until mount. */
	fallback?: ReactNode | undefined
	/** Wait for the first paint (after the browser has drawn the fallback), not just the first commit. */
	defer?: boolean | undefined
}

const useBeforePaint = typeof document === "undefined" ? useEffect : useLayoutEffect

/** Draws its children only in the browser, after mount. The server and the hydration pass draw `fallback`, so they match. */
export function NoSsr({ children, fallback = null, defer = false }: NoSsrProps): ReactNode {
	const [mounted, setMounted] = useState(false)
	const latestDefer = useRef(defer)
	latestDefer.current = defer
	useBeforePaint(() => {
		if (!latestDefer.current) setMounted(true)
	}, [])
	useEffect(() => {
		if (latestDefer.current) setMounted(true)
	}, [])
	return mounted ? children : fallback
}

export interface UseMediaQueryOptions {
	/** What the server and the hydration pass see. Default `false`. */
	defaultMatches?: boolean | undefined
	/** Read the real value from the first client render. Only for apps that never render on the server. */
	noSsr?: boolean | undefined
}

/**
 * Whether a media query matches. The query is a string (`(min-width:900px)`, or `theme.breakpoints.up("md")`)
 * or a function of the theme. On the server and while hydrating it is `defaultMatches`, then the real value.
 */
export function useMediaQuery(query: string | ((theme: Theme) => string), options: UseMediaQueryOptions = {}): boolean {
	const theme = useTheme()
	const text = typeof query === "function" ? query(theme) : query
	const [media, state] = useMachine(() => createMediaQuery({ query: text, defaultMatches: options.defaultMatches, noSsr: options.noSsr }), {
		query: text,
		defaultMatches: options.defaultMatches,
	})
	useEffect(() => media.attach(), [media])
	return state.matches
}
