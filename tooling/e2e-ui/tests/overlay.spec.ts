import { expect, test, type Locator, type Page } from "@playwright/test"
import { frameworks, open, type Framework } from "./pages"

// Wave 4b with real CSS: the transitions really move, what is out cannot be focused, and the modal,
// popper and click-away behave under a real mouse and keyboard.

const height = (el: Locator): Promise<number> => el.evaluate((node) => node.getBoundingClientRect().height)
const width = (el: Locator): Promise<number> => el.evaluate((node) => node.getBoundingClientRect().width)
const css = (el: Locator, property: string): Promise<string> => el.evaluate((node, name) => getComputedStyle(node).getPropertyValue(name), property)

async function moving(page: Page, framework: Framework, query = "view=overlay&open=closed"): Promise<void> {
	await page.emulateMedia({ reducedMotion: "no-preference" })
	await open(page, framework, query)
}
const toggle = (page: Page): Promise<void> => page.getByRole("button", { name: "Toggle transitions" }).click()

for (const framework of Object.keys(frameworks) as Framework[]) {
	test.describe(`overlay: ${framework}`, () => {
		test("Fade and Zoom pass through the middle on their way in and out", async ({ page }) => {
			await moving(page, framework)
			const fade = page.locator(".omni-fade")
			const zoom = page.locator(".omni-zoom")
			expect(await css(fade, "visibility")).toBe("hidden")
			expect(await css(fade, "opacity")).toBe("0")
			await toggle(page)
			await expect.poll(async () => Number(await css(fade, "opacity"))).toBeGreaterThan(0.05)
			expect(Number(await css(fade, "opacity"))).toBeLessThanOrEqual(1)
			await expect(fade).toHaveAttribute("data-status", "entered")
			await expect.poll(() => css(fade, "opacity")).toBe("1")
			await expect.poll(() => css(zoom, "transform")).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/)
			await toggle(page)
			await expect(fade).toHaveAttribute("data-status", "exiting")
			expect(await css(fade, "visibility")).toBe("visible") // still seen while it leaves
			await expect(fade).toHaveAttribute("data-status", "exited")
			expect(await css(fade, "visibility")).toBe("hidden")
		})

		test("what has left cannot be reached with the keyboard", async ({ page }) => {
			await open(page, framework, "view=overlay&open=closed")
			await page.getByRole("button", { name: "Toggle transitions" }).focus()
			await page.keyboard.press("Tab")
			await expect(page.getByRole("button", { name: "Open modal" })).toBeFocused()
		})

		test("Slide comes from below the window", async ({ page }) => {
			await moving(page, framework)
			const slide = page.locator(".omni-slide")
			const top = (): Promise<number> => slide.evaluate((el) => el.getBoundingClientRect().top)
			const place = await top() // before it has ever moved, it sits (unseen) where it belongs
			await toggle(page)
			// on the way in it is well below that place
			await expect.poll(top, { intervals: [10] }).toBeGreaterThan(place + 50)
			await expect(slide).toHaveAttribute("data-status", "entered")
			await expect.poll(() => css(slide, "transform")).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/)
			expect(Math.abs((await top()) - place)).toBeLessThan(1)
			await toggle(page)
			await expect(slide).toHaveAttribute("data-status", "exited")
			expect(await slide.evaluate((el) => el.getBoundingClientRect().top - window.innerHeight)).toBeGreaterThanOrEqual(-1)
		})

		test("Collapse opens and closes through every height, keeps its collapsed size and folds sideways", async ({ page }) => {
			await moving(page, framework)
			const full = page.locator(".omni-collapse").nth(0)
			const peek = page.locator(".omni-collapse").nth(1)
			const side = page.locator(".omni-collapse").nth(2)
			expect(await height(full)).toBe(0)
			expect(await height(peek)).toBe(24)
			expect(await css(peek, "visibility")).toBe("visible")
			expect(await width(side)).toBe(0)
			await toggle(page)
			await expect.poll(() => height(full)).toBeGreaterThan(5)
			await expect(full).toHaveAttribute("data-status", "entered")
			await expect.poll(() => height(full)).toBe(120)
			await expect.poll(() => height(peek)).toBe(96)
			await expect.poll(() => width(side)).toBe(240)
			await toggle(page)
			// on the way down it is between the two ends, not jumped there
			await expect.poll(async () => {
				const h = await height(full)
				return h > 0 && h < 120
			}, { intervals: [20] }).toBe(true)
			await expect(full).toHaveAttribute("data-status", "exited")
			await expect.poll(() => height(full)).toBe(0)
			await expect.poll(() => height(peek)).toBe(24)
			await expect.poll(() => width(side)).toBe(0)
		})

		test("with reduced motion every move is immediate", async ({ page }) => {
			await open(page, framework, "view=overlay&open=closed")
			await toggle(page)
			await expect(page.locator(".omni-collapse").nth(0)).toHaveAttribute("data-status", "entered", { timeout: 200 })
			expect(await height(page.locator(".omni-collapse").nth(0))).toBe(120)
		})

		test("Modal: focus stays inside, the page does not scroll, Escape closes and focus goes back", async ({ page }) => {
			await open(page, framework, "view=overlay")
			const opener = page.getByRole("button", { name: "Open modal" })
			await opener.click()
			const modal = page.getByRole("dialog", { name: "Share" })
			await expect(modal).toBeVisible()
			expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden")
			for (let i = 0; i < 4; i++) {
				await page.keyboard.press("Tab")
				expect(await modal.evaluate((el) => el.contains(document.activeElement))).toBe(true)
			}
			const box = await modal.boundingBox()
			expect(Math.abs((box?.x ?? 0) + (box?.width ?? 0) / 2 - 500)).toBeLessThan(2) // centred
			await page.keyboard.press("Escape")
			await expect(modal).toHaveCount(0)
			await expect(opener).toBeFocused()
		})

		test("Modal: a click on the backdrop closes it", async ({ page }) => {
			await open(page, framework, "view=overlay&open=modal")
			await page.mouse.click(20, 20)
			await expect(page.getByRole("dialog", { name: "Share" })).toHaveCount(0)
		})

		test("Popper: under its anchor, follows a scroll, and stays until asked", async ({ page }) => {
			await page.setViewportSize({ width: 1000, height: 600 })
			await open(page, framework, "view=overlay")
			const opener = page.getByRole("button", { name: "Toggle popper" })
			// Room below, so it neither flips up nor runs out of page to scroll.
			await page.evaluate(() => (document.body.style.paddingBottom = "1000px"))
			await opener.evaluate((el) => el.scrollIntoView({ block: "center" }))
			await opener.click()
			const popper = page.locator(".omni-popper")
			await expect(popper).toBeVisible()
			const gap = async (): Promise<number> => {
				const [a, b] = await Promise.all([opener.boundingBox(), popper.boundingBox()])
				return Math.round((b?.y ?? 0) - ((a?.y ?? 0) + (a?.height ?? 0)))
			}
			await expect.poll(gap).toBe(8)
			await page.evaluate(() => window.scrollBy(0, 60))
			await expect.poll(gap).toBe(8)
			await page.getByRole("heading", { name: "Transitions" }).click()
			await expect(popper).toBeVisible()
			await opener.click()
			await expect(popper).toHaveCount(0)
		})

		test("ClickAwayListener: the opening click does not close it; inside keeps it, outside closes it", async ({ page }) => {
			await open(page, framework, "view=overlay")
			await page.getByRole("button", { name: "Open panel" }).click()
			const panel = page.locator("#panel")
			await expect(panel).toBeVisible()
			await page.getByRole("button", { name: "Inside panel" }).click()
			await expect(panel).toBeVisible()
			await page.getByRole("heading", { name: "Transitions" }).click()
			await expect(panel).toHaveCount(0)
		})
	})
}
