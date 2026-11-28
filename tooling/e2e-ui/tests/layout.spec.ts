import { expect, test, type Page } from "@playwright/test"
import { frameworks, open, type Framework } from "./pages"

// Wave 4a with real layout and real media queries, in every framework. The jsdom tests only see the
// attributes; these check that the CSS makes of them what the docs say.

interface Rect {
	x: number
	y: number
	width: number
	height: number
}

const rect = (page: Page, selector: string): Promise<Rect> =>
	page.locator(selector).first().evaluate((el) => {
		const r = el.getBoundingClientRect()
		return { x: r.x, y: r.y, width: r.width, height: r.height }
	})
const style = (page: Page, selector: string, property: string): Promise<string> =>
	page.locator(selector).first().evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), property)
const close = (actual: number, expected: number): void => expect(Math.abs(actual - expected), `${actual} is not about ${expected}`).toBeLessThan(1.5)

async function show(page: Page, framework: Framework, width: number, options: { rtl?: boolean } = {}): Promise<void> {
	await page.setViewportSize({ width, height: 1200 })
	await open(page, framework, "view=layout", options)
}

for (const framework of Object.keys(frameworks) as Framework[]) {
	test.describe(`layout: ${framework}`, () => {
		test("Box: spacing, colours and a width, from the theme", async ({ page }) => {
			await show(page, framework, 1000)
			expect(await style(page, "#box-padded", "padding-top")).toBe("16px")
			expect(await style(page, "#box-padded", "background-color")).toBe("rgb(25, 118, 210)")
			expect(await style(page, "#box-padded", "color")).toBe("rgb(255, 255, 255)")
			const [padded, half] = await Promise.all([rect(page, "#box-padded"), rect(page, "#box-half")])
			close(half.width, padded.width / 2)
			close(half.x - padded.x, padded.width / 4) // `mx="auto"` centres it
			expect(await style(page, "#box-half", "margin-top")).toBe("8px")
		})

		test("Box: responsive values change at the breakpoint", async ({ page }) => {
			await show(page, framework, 899)
			expect(await style(page, "#box-wide", "display")).toBe("none")
			expect(await style(page, "#box-half", "padding-top")).toBe("8px")
			await page.setViewportSize({ width: 900, height: 1200 })
			await expect.poll(() => style(page, "#box-wide", "display")).toBe("block")
			expect(await style(page, "#box-half", "padding-top")).toBe("24px")
		})

		test("Container: no wider than its maxWidth, centred, with gutters", async ({ page }) => {
			await show(page, framework, 1000)
			const [outer, container] = await Promise.all([rect(page, "#grid"), rect(page, "#container")])
			close(container.width, 600)
			close(container.x - outer.x, (outer.width - 600) / 2)
			expect(await style(page, "#container", "padding-left")).toBe("24px")
			await page.setViewportSize({ width: 420, height: 1200 })
			await expect.poll(() => style(page, "#container", "padding-left")).toBe("16px")
		})

		test("Grid: halves side by side with the gap between them from md, whole rows below", async ({ page }) => {
			await show(page, framework, 1000)
			const [grid, a, b] = await Promise.all([rect(page, "#grid"), rect(page, "#g-a"), rect(page, "#g-b")])
			close(b.y, a.y)
			close(a.width, (grid.width - 16) / 2)
			close(b.x - (a.x + a.width), 16)
			await page.setViewportSize({ width: 600, height: 1200 })
			await expect.poll(async () => (await rect(page, "#g-b")).y > (await rect(page, "#g-a")).y).toBe(true)
			close((await rect(page, "#g-a")).width, (await rect(page, "#grid")).width)
		})

		test("Grid: an offset skips columns, a child with no size takes the row, a size from md applies from md", async ({ page }) => {
			await show(page, framework, 1000)
			const grid = await rect(page, "#grid")
			const column = (grid.width - 11 * 16) / 12
			const [c, d, none, late] = await Promise.all([rect(page, "#g-c"), rect(page, "#g-d"), rect(page, "#g-f"), rect(page, "#g-g")])
			close(c.x - grid.x, 3 * (column + 16))
			close(c.width, 3 * column + 2 * 16)
			close(d.y, c.y)
			close(d.x - (c.x + c.width), 16)
			close(none.width, grid.width)
			close(late.width, 4 * column + 3 * 16)
			close(late.x, grid.x)
			await page.setViewportSize({ width: 600, height: 1200 })
			await expect.poll(async () => Math.round((await rect(page, "#g-g")).width)).toBe(Math.round((await rect(page, "#grid")).width))
			const [narrow, c2, d2] = await Promise.all([rect(page, "#grid"), rect(page, "#g-c"), rect(page, "#g-d")])
			close(c2.x, narrow.x) // the offset starts at md
			close(d2.y, c2.y)
			close(c2.width, (narrow.width - 16) / 2)
		})

		test("Grid: a nested grid keeps its own gap and fills its item", async ({ page }) => {
			await show(page, framework, 1000)
			const [grid, nested, e1, e2] = await Promise.all([rect(page, "#grid"), rect(page, "#nested"), rect(page, "#g-e1"), rect(page, "#g-e2")])
			close(nested.width, grid.width)
			close(e2.x - (e1.x + e1.width), 8)
			close(e1.width, (nested.width - 8) / 2)
		})

		test("Stack: a column on narrow screens, a row from sm, with the same gap", async ({ page }) => {
			await show(page, framework, 599)
			const cells = page.locator("#stack-responsive > *")
			const boxes = async (): Promise<Rect[]> => Promise.all([0, 1].map(async (i) => (await cells.nth(i).boundingBox()) as Rect))
			let [one, two] = (await boxes()) as [Rect, Rect]
			close(two.y - (one.y + one.height), 16)
			close(two.x, one.x)
			await page.setViewportSize({ width: 600, height: 1200 })
			await expect.poll(() => style(page, "#stack-responsive", "flex-direction")).toBe("row")
			;[one, two] = (await boxes()) as [Rect, Rect]
			close(two.y, one.y)
			close(two.x - (one.x + one.width), 16)
		})

		test("Stack: the divider is on the side the children meet, also right to left", async ({ page }) => {
			await show(page, framework, 1000)
			expect(await style(page, "#stack-column > :nth-child(2)", "border-top-width")).toBe("1px")
			expect(await style(page, "#stack-column > :nth-child(1)", "border-top-width")).toBe("0px")
			expect(await style(page, "#stack-row > :nth-child(2)", "border-left-width")).toBe("1px")
			expect(await style(page, "#stack-row > :nth-child(2)", "border-top-width")).toBe("0px")
			await page.evaluate(() => (document.documentElement.dir = "rtl"))
			await expect.poll(() => style(page, "#stack-row > :nth-child(2)", "border-right-width")).toBe("1px")
			expect(await style(page, "#stack-row > :nth-child(2)", "border-left-width")).toBe("0px")
		})

		test("ImageList standard: equal cells in a row; a bar below leaves the picture the rest of the row", async ({ page }) => {
			await show(page, framework, 1000)
			const items = page.locator("#images-standard > li")
			const boxes = await Promise.all([0, 1, 2].map(async (i) => (await items.nth(i).boundingBox()) as Rect))
			const list = await rect(page, "#images-standard")
			for (const box of boxes) {
				close(box.width, (list.width - 16) / 3)
				close(box.height, 120)
				close(box.y, boxes[0]!.y)
			}
			const over = (await items.nth(0).locator("img").boundingBox()) as Rect
			close(over.height, 120)
			const picture = (await items.nth(2).locator("img").boundingBox()) as Rect
			const bar = (await items.nth(2).locator(".omni-image-list__bar").boundingBox()) as Rect
			expect(bar.height).toBeGreaterThanOrEqual(47)
			close(picture.height + bar.height, 120)
			close(bar.y, picture.y + picture.height)
		})

		test("ImageList quilted: cells span columns and rows", async ({ page }) => {
			await show(page, framework, 1000)
			const list = await rect(page, "#images-quilted")
			const column = (list.width - 3 * 4) / 4
			const items = page.locator("#images-quilted > li")
			const [large, small, , broad] = (await Promise.all([0, 1, 2, 3].map((i) => items.nth(i).boundingBox()))) as [Rect, Rect, Rect, Rect]
			close(large.width, 2 * column + 4)
			close(large.height, 2 * 80 + 4)
			close(small.width, column)
			close(small.height, 80)
			close(broad.width, 2 * column + 4)
			close(broad.y, small.y + 84)
		})

		test("ImageList masonry and woven: free heights in columns; alternating shapes", async ({ page }) => {
			await show(page, framework, 1000)
			const tiles = await page.locator("#images-masonry > li").evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map((r) => ({ x: Math.round(r.x), width: r.width, height: r.height })))
			expect(new Set(tiles.map((t) => t.x)).size).toBe(3)
			// each keeps the picture's shape: 120 and 200 tall on a 200 wide picture
			close(tiles[0]!.height, tiles[0]!.width * 0.6)
			close(tiles[1]!.height, tiles[1]!.width)
			const woven = await page.locator("#images-woven > li").evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map((r) => ({ width: r.width, height: r.height })))
			close(woven[0]!.height, (woven[0]!.width * 4) / 3)
			close(woven[1]!.height, woven[1]!.width)
		})

		test("useMediaQuery follows the window", async ({ page }) => {
			await show(page, framework, 1000)
			await expect(page.locator("#media")).toHaveText("Wide viewport")
			await page.setViewportSize({ width: 600, height: 1200 })
			await expect(page.locator("#media")).toHaveText("Narrow viewport")
			await page.setViewportSize({ width: 900, height: 1200 })
			await expect(page.locator("#media")).toHaveText("Wide viewport")
		})

		test("nothing overflows sideways on a phone", async ({ page }) => {
			await show(page, framework, 360)
			expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
		})
	})
}
