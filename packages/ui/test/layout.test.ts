import { describe, expect, it } from "vitest"
import { boxPart, containerPart, createMediaQuery, extractSystemProps, gridPart, imageListItemPart, imageListPart, layoutCss, stackPart } from "../src"

describe("boxPart", () => {
	it("turns spacing numbers into the theme unit and keeps strings", () => {
		const { attrs } = boxPart({ p: 2, mx: "auto", width: 0.5, bgcolor: "primary.main", color: "text.secondary" })
		expect(attrs["data-sx"]).toBe("mx@xs p@xs width@xs bgcolor@xs color@xs")
		const style = String(attrs.style)
		expect(style).toContain("--_sx-p-xs: calc(var(--omni-spacing) * 2)")
		expect(style).toContain("--_sx-mx-xs: auto")
		expect(style).toContain("--_sx-width-xs: 50%")
		expect(style).toContain("--_sx-bgcolor-xs: var(--omni-palette-primary-main)")
		expect(style).toContain("--_sx-color-xs: var(--omni-palette-text-secondary)")
	})

	it("writes one token and variable per breakpoint of a responsive value", () => {
		const { attrs } = boxPart({ display: { xs: "none", md: "block" } })
		expect(attrs["data-sx"]).toBe("display@xs display@md")
		expect(attrs.style).toBe("--_sx-display-xs: none; --_sx-display-md: block")
	})

	it("has no style or tokens without props", () => {
		const { attrs } = boxPart()
		expect(attrs).toEqual({ class: "omni-box" })
	})

	it("splits system props from the rest", () => {
		const { system, rest } = extractSystemProps({ p: 1, id: "x", color: "red" })
		expect(system).toEqual({ p: 1, color: "red" })
		expect(rest).toEqual({ id: "x" })
	})
})

describe("container, grid, stack, image list", () => {
	it("container data", () => {
		expect(containerPart({ maxWidth: false, disableGutters: true }).attrs).toMatchObject({ "data-max-width": "none", "data-disable-gutters": "" })
		expect(containerPart().attrs["data-max-width"]).toBe("lg")
	})
	it("grid item and container", () => {
		const item = gridPart({ size: { xs: 12, md: 6 }, offset: 2 }).attrs
		expect(item["data-sx"]).toBe("size@xs size@md offset@xs")
		expect(item.style).toContain("--_size-md: 6")
		const container = gridPart({ container: true, spacing: 2, columns: 6 }).attrs
		expect(container["data-container"]).toBe("")
		expect(container.style).toContain("--_columns: 6")
	})
	it("stack", () => {
		const a = stackPart({ direction: "row", spacing: 1, divider: true }).attrs
		expect(a["data-direction"]).toBe("row")
		expect(a["data-divider"]).toBe("")
		expect(stackPart({ direction: { xs: "column", sm: "row" } }).attrs["data-direction"]).toBeUndefined()
	})
	it("image list", () => {
		expect(imageListPart({ variant: "masonry", cols: 3, gap: 8 }).attrs.style).toBe("--_cols: 3; --_gap: 8px; --_row: 164px")
		expect(imageListItemPart().attrs.style).toBeUndefined()
		expect(imageListItemPart({ cols: 2, rows: 2 }).attrs.style).toBe("--_span-cols: 2; --_span-rows: 2")
	})
})

describe("layoutCss", () => {
	it("writes a media query per breakpoint from the given values", () => {
		const css = layoutCss({ xs: 0, sm: 500, md: 800, lg: 1100, xl: 1400 })
		expect(css).toContain("@media (min-width:800px)")
		expect(css).toContain('.omni-box[data-sx~="p@md"]{padding:var(--_sx-p-md)}')
		expect(css).toContain('.omni-box[data-sx~="mx@xs"]{margin-left:var(--_sx-mx-xs);margin-right:var(--_sx-mx-xs)}')
		expect(css).toContain('.omni-container[data-max-width="lg"]{max-width:1100px}')
	})
})

describe("createMediaQuery", () => {
	const fake = (initial: boolean) => {
		const listeners = new Set<() => void>()
		const list = { matches: initial, addEventListener: (_: string, l: () => void) => listeners.add(l), removeEventListener: (_: string, l: () => void) => listeners.delete(l) }
		return { list: list as unknown as MediaQueryList, set: (m: boolean) => { list.matches = m; listeners.forEach((l) => l()) }, listeners }
	}

	it("starts with defaultMatches, then follows the real query after attach", () => {
		const f = fake(true)
		const mq = createMediaQuery({ query: "@media (min-width:900px)", defaultMatches: false, matchMedia: () => f.list })
		expect(mq.getSnapshot().matches).toBe(false)
		const seen: boolean[] = []
		mq.subscribe(() => seen.push(mq.getSnapshot().matches))
		const off = mq.attach()
		expect(mq.getSnapshot().matches).toBe(true)
		f.set(false)
		expect(mq.getSnapshot().matches).toBe(false)
		expect(mq.getServerSnapshot().matches).toBe(false)
		expect(seen).toEqual([true, false])
		off()
		expect(f.listeners.size).toBe(0)
	})

	it("noSsr reads the real value at once, and a new query re-reads", () => {
		const a = fake(true)
		const b = fake(false)
		const mq = createMediaQuery({ query: "a", noSsr: true, matchMedia: (q) => (q === "a" ? a.list : b.list) })
		expect(mq.getSnapshot().matches).toBe(true)
		const off = mq.attach()
		mq.setProps({ query: "b" })
		expect(mq.getSnapshot().matches).toBe(false)
		expect(a.listeners.size).toBe(0)
		expect(b.listeners.size).toBe(1)
		off()
	})
})
