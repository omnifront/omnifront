import { displayPart } from "./display"
import type { Part } from "./machines/machine"

/**
 * Wave 4a ("layout"): Box, Container, Grid, Stack and ImageList. Like wave 2, each is a class name plus
 * `data-*` attributes and a little inline CSS (custom properties only), so React, Vue and Angular
 * draw the same DOM. A responsive value (`{ xs: 1, md: 3 }`) becomes one custom property per
 * breakpoint plus a token in `data-sx` (`p@md`); `layoutCss()` writes the media queries that read them.
 * No style engine runs in the browser, so it works on the server and without a flash.
 */

export type BreakpointName = "xs" | "sm" | "md" | "lg" | "xl"
export const breakpointNames: readonly BreakpointName[] = ["xs", "sm", "md", "lg", "xl"]
export const defaultBreakpointValues: Record<BreakpointName, number> = { xs: 0, sm: 600, md: 900, lg: 1200, xl: 1536 }

/** A value, or one value per breakpoint (`{ xs: 1, md: 3 }`; a breakpoint with no value keeps the smaller one's). */
export type Responsive<T> = T | Partial<Record<BreakpointName, T>>

const isMap = (v: unknown): v is Partial<Record<BreakpointName, unknown>> => typeof v === "object" && v !== null

type Kind = "spacing" | "size" | "color" | "raw"

interface SystemDef {
	css: readonly string[]
	kind: Kind
}

const spacingProps = (prefix: string, property: string): Record<string, SystemDef> => ({
	[prefix]: { css: [property], kind: "spacing" },
	[`${prefix}x`]: { css: [`${property}-left`, `${property}-right`], kind: "spacing" },
	[`${prefix}y`]: { css: [`${property}-top`, `${property}-bottom`], kind: "spacing" },
	[`${prefix}t`]: { css: [`${property}-top`], kind: "spacing" },
	[`${prefix}r`]: { css: [`${property}-right`], kind: "spacing" },
	[`${prefix}b`]: { css: [`${property}-bottom`], kind: "spacing" },
	[`${prefix}l`]: { css: [`${property}-left`], kind: "spacing" },
})

/** Every system prop of Box: its name, the CSS properties it sets and how its value is read. */
export const systemPropDefs: Readonly<Record<string, SystemDef>> = {
	...spacingProps("m", "margin"),
	...spacingProps("p", "padding"),
	gap: { css: ["gap"], kind: "spacing" },
	display: { css: ["display"], kind: "raw" },
	flex: { css: ["flex"], kind: "raw" },
	alignItems: { css: ["align-items"], kind: "raw" },
	justifyContent: { css: ["justify-content"], kind: "raw" },
	width: { css: ["width"], kind: "size" },
	height: { css: ["height"], kind: "size" },
	minWidth: { css: ["min-width"], kind: "size" },
	maxWidth: { css: ["max-width"], kind: "size" },
	position: { css: ["position"], kind: "raw" },
	bgcolor: { css: ["background-color"], kind: "color" },
	color: { css: ["color"], kind: "color" },
}

type Len = number | string
type Spacing = Responsive<Len>

/** The system props of Box. A number for spacing is a multiple of the theme's spacing unit; for a size it is a fraction (up to 1) or pixels. */
export interface SystemProps {
	m?: Spacing | undefined
	mx?: Spacing | undefined
	my?: Spacing | undefined
	mt?: Spacing | undefined
	mr?: Spacing | undefined
	mb?: Spacing | undefined
	ml?: Spacing | undefined
	p?: Spacing | undefined
	px?: Spacing | undefined
	py?: Spacing | undefined
	pt?: Spacing | undefined
	pr?: Spacing | undefined
	pb?: Spacing | undefined
	pl?: Spacing | undefined
	gap?: Spacing | undefined
	display?: Responsive<string> | undefined
	flex?: Responsive<string | number> | undefined
	alignItems?: Responsive<string> | undefined
	justifyContent?: Responsive<string> | undefined
	width?: Responsive<Len> | undefined
	height?: Responsive<Len> | undefined
	minWidth?: Responsive<Len> | undefined
	maxWidth?: Responsive<Len> | undefined
	position?: Responsive<string> | undefined
	/** A palette path (`primary.main`, `background.paper`) or any CSS colour. */
	bgcolor?: Responsive<string> | undefined
	/** A palette path (`text.secondary`) or any CSS colour. */
	color?: Responsive<string> | undefined
}

export const systemPropNames = Object.keys(systemPropDefs) as Array<keyof SystemProps>

/** Split a props object into its system props and everything else (what belongs on the element). */
export function extractSystemProps<T extends object>(props: T): { system: SystemProps; rest: Omit<T, keyof SystemProps> } {
	const system: Record<string, unknown> = {}
	const rest: Record<string, unknown> = {}
	for (const [key, value] of Object.entries(props)) {
		if (key in systemPropDefs) {
			if (value !== undefined) system[key] = value
		} else rest[key] = value
	}
	return { system: system as SystemProps, rest: rest as Omit<T, keyof SystemProps> }
}

const spacingOf = (v: Len): string => (typeof v === "number" ? `calc(var(--omni-spacing) * ${v})` : v)
const sizeOf = (v: Len): string => (typeof v === "number" ? (v > 0 && v <= 1 ? `${v * 100}%` : `${v}px`) : v)
/** `primary.main` is the palette variable; anything with a `(`, `#` or a plain word is a CSS colour as written. */
const colorOf = (v: string): string => (/^[a-z]+(\.[a-zA-Z0-9]+)+$/.test(v) ? `var(--omni-palette-${v.replace(/\./g, "-").replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()})` : v)

function convert(kind: Kind, value: unknown): string {
	if (kind === "spacing") return spacingOf(value as Len)
	if (kind === "size") return sizeOf(value as Len)
	if (kind === "color") return colorOf(String(value))
	return String(value)
}

interface Collected {
	tokens: string[]
	vars: string[]
}

/** One responsive value as tokens (`name@bp`) and custom properties (`--_name-bp`). */
function collect(into: Collected, name: string, value: unknown, read: (v: unknown) => string, token = name): void {
	if (value === undefined) return
	const entries: Array<[BreakpointName, unknown]> = isMap(value)
		? breakpointNames.filter((bp) => value[bp] !== undefined).map((bp) => [bp, value[bp]])
		: [["xs", value]]
	for (const [bp, v] of entries) {
		into.tokens.push(`${token}@${bp}`)
		into.vars.push(`--_${name}-${bp}: ${read(v)}`)
	}
}

const finish = (c: Collected): { sx: string | undefined; style: string | undefined } => ({
	sx: c.tokens.length ? c.tokens.join(" ") : undefined,
	style: c.vars.length ? c.vars.join("; ") : undefined,
})

export type BoxOptions = SystemProps

/** Attributes for a Box: a `div` (or any element) that takes system props. */
export function boxPart(options: BoxOptions = {}): Part {
	const c: Collected = { tokens: [], vars: [] }
	for (const [name, def] of Object.entries(systemPropDefs)) collect(c, `sx-${name}`, (options as Record<string, unknown>)[name], (v) => convert(def.kind, v), name)
	const { sx, style } = finish(c)
	return displayPart("omni-box", {}, { "data-sx": sx, style })
}

export type ContainerMaxWidth = "xs" | "sm" | "md" | "lg" | "xl" | false

export interface ContainerOptions {
	/** Default `lg`. `false` is no limit. */
	maxWidth?: ContainerMaxWidth | undefined
	/** Fixed widths that step up with each breakpoint, instead of fluid up to `maxWidth`. */
	fixed?: boolean | undefined
	disableGutters?: boolean | undefined
}

/** Attributes for a Container: centres content with a maximum width and side padding. */
export function containerPart(options: ContainerOptions = {}): Part {
	const { maxWidth = "lg", fixed, disableGutters } = options
	return displayPart("omni-container", { maxWidth: maxWidth === false ? "none" : maxWidth, fixed, disableGutters })
}

export interface GridOptions {
	/** Makes this a grid of `columns` columns whose children are the items. */
	container?: boolean | undefined
	/** How many columns it spans (a number up to `columns`, or one per breakpoint). Default in a container: the whole row. */
	size?: Responsive<number> | undefined
	/** Columns to skip before it. */
	offset?: Responsive<number> | undefined
	/** Gap between items: a multiple of the spacing unit. */
	spacing?: Responsive<number> | undefined
	rowSpacing?: Responsive<number> | undefined
	columnSpacing?: Responsive<number> | undefined
	/** Default 12. */
	columns?: number | undefined
}

/**
 * Attributes for a Grid (MUI's Grid v2 shape, drawn with CSS grid): a container of `columns` columns,
 * and items that span some of them. The gap is the grid's own, so nested grids need no arithmetic.
 */
export function gridPart(options: GridOptions = {}): Part {
	const c: Collected = { tokens: [], vars: [] }
	const num = (v: unknown): string => String(v)
	collect(c, "size", options.size, num)
	collect(c, "offset", options.offset, num)
	collect(c, "spacing", options.spacing, (v) => spacingOf(v as number))
	collect(c, "rspacing", options.rowSpacing, (v) => spacingOf(v as number))
	collect(c, "cspacing", options.columnSpacing, (v) => spacingOf(v as number))
	if (options.columns !== undefined) c.vars.push(`--_columns: ${options.columns}`)
	const { sx, style } = finish(c)
	return displayPart("omni-grid", { container: options.container }, { "data-sx": sx, style })
}

export type StackDirection = "row" | "column" | "row-reverse" | "column-reverse"

export interface StackOptions {
	/** Default `column`. */
	direction?: Responsive<StackDirection> | undefined
	/** Gap between children: a multiple of the spacing unit. */
	spacing?: Responsive<number> | undefined
	/** Draw a line between children. A border, not an element: every framework can do it. Needs a plain `direction`, not one per breakpoint. */
	divider?: boolean | undefined
}

/** Attributes for a Stack: children in a row or column with an even gap. */
export function stackPart(options: StackOptions = {}): Part {
	const c: Collected = { tokens: [], vars: [] }
	collect(c, "direction", options.direction, String)
	collect(c, "spacing", options.spacing, (v) => spacingOf(v as number))
	const { sx, style } = finish(c)
	// The divider's side needs to know the direction, so it follows a plain (not per-breakpoint) one.
	const direction = typeof options.direction === "string" ? options.direction : undefined
	return displayPart("omni-stack", { divider: options.divider, direction }, { "data-sx": sx, style })
}

export interface ImageListOptions {
	/** `standard` equal cells, `quilted` cells that span rows and columns, `masonry` columns of free height, `woven` alternating tall and square. Default `standard`. */
	variant?: "standard" | "quilted" | "masonry" | "woven" | undefined
	/** Default 2. */
	cols?: number | undefined
	/** Pixels. Default 4. */
	gap?: number | undefined
	/** Pixels of one row (`standard`, `quilted`). Default 164. `"auto"` lets images keep their shape. */
	rowHeight?: number | "auto" | undefined
}

/** Attributes for an ImageList. */
export function imageListPart(options: ImageListOptions = {}): Part {
	const { variant = "standard", cols = 2, gap = 4, rowHeight = 164 } = options
	const style = [`--_cols: ${cols}`, `--_gap: ${gap}px`, `--_row: ${rowHeight === "auto" ? "auto" : `${rowHeight}px`}`].join("; ")
	return displayPart("omni-image-list", { variant }, { role: "list", style })
}

export interface ImageListItemOptions {
	/** Columns it spans in a `quilted` list. Default 1. */
	cols?: number | undefined
	/** Rows it spans in a `quilted` list. Default 1. */
	rows?: number | undefined
}

/** Attributes for an ImageListItem. */
export function imageListItemPart(options: ImageListItemOptions = {}): Part {
	const { cols = 1, rows = 1 } = options
	return displayPart("omni-image-list__item", {}, { role: "listitem", style: cols === 1 && rows === 1 ? undefined : `--_span-cols: ${cols}; --_span-rows: ${rows}` })
}

export interface ImageListItemBarOptions {
	/** Where the bar sits over the image. Default `bottom`. */
	position?: "top" | "bottom" | "below" | undefined
	/** The action sits at the start instead of the end. */
	actionPosition?: "left" | "right" | undefined
}

/** Attributes for an ImageListItemBar: a title bar over (or under) the image. */
export function imageListItemBarPart(options: ImageListItemBarOptions = {}): Part {
	const { position = "bottom", actionPosition = "right" } = options
	return displayPart("omni-image-list__bar", { position, actionPosition })
}

const mediaOf = (values: Record<BreakpointName, number>, bp: BreakpointName, body: string): string =>
	bp === "xs" ? body : `@media (min-width:${values[bp]}px){${body}}`

/**
 * The media queries that read what `boxPart`, `gridPart`, `stackPart` and `containerPart` wrote.
 * `styles.css` and `layout.css` already hold it for the default breakpoints. A theme with other
 * `breakpoints.values` calls this with them and adds the result to its own CSS.
 */
export function layoutCss(values: Record<BreakpointName, number> = defaultBreakpointValues): string {
	const out: string[] = []
	for (const bp of breakpointNames) {
		const rules: string[] = []
		for (const [name, def] of Object.entries(systemPropDefs)) {
			rules.push(`.omni-box[data-sx~="${name}@${bp}"]{${def.css.map((p) => `${p}:var(--_sx-${name}-${bp})`).join(";")}}`)
		}
		rules.push(
			// Both ends, so a size from a larger breakpoint also drops the whole-row default; the offset is more specific, so it stays.
			`.omni-grid[data-sx~="size@${bp}"]{grid-column:auto / span var(--_size-${bp})}`,
			`.omni-grid.omni-grid[data-sx~="offset@${bp}"]{grid-column-start:calc(var(--_offset-${bp}) + 1)}`,
			`.omni-grid[data-sx~="spacing@${bp}"]{gap:var(--_spacing-${bp})}`,
			`.omni-grid[data-sx~="rspacing@${bp}"]{row-gap:var(--_rspacing-${bp})}`,
			`.omni-grid[data-sx~="cspacing@${bp}"]{column-gap:var(--_cspacing-${bp})}`,
			`.omni-stack[data-sx~="direction@${bp}"]{flex-direction:var(--_direction-${bp})}`,
			`.omni-stack[data-sx~="spacing@${bp}"]{gap:var(--_spacing-${bp})}`,
		)
		if (bp !== "xs") rules.push(`.omni-container[data-fixed]{max-width:${values[bp]}px}`)
		out.push(mediaOf(values, bp, rules.join("\n")))
	}
	for (const bp of breakpointNames) out.push(`.omni-container[data-max-width="${bp}"]{max-width:${bp === "xs" ? 444 : values[bp]}px}`)
	return out.join("\n")
}
