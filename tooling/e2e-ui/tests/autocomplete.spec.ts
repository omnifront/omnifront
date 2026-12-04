import { expect, test, type Locator, type Page } from "@playwright/test"
import { frameworks, open, type Framework } from "./pages"

// The autocomplete with a real keyboard, mouse and layout.

const box = async (el: Locator): Promise<{ x: number; y: number; width: number; height: number }> => (await el.boundingBox())!
const field = (page: Page, name: string): Locator => page.getByRole("combobox", { name, exact: true })

for (const framework of Object.keys(frameworks) as Framework[]) {
	test.describe(`autocomplete: ${framework}`, () => {
		test.beforeEach(async ({ page }) => {
			await open(page, framework, "view=autocomplete")
		})

		test("type, move with the arrows, choose with Enter; focus never leaves the input", async ({ page }) => {
			const input = field(page, "Fruit")
			await input.click()
			await page.keyboard.type("e")
			await expect(page.getByRole("option")).toHaveText(["Apple", "Cherry", "Date", "Elderberry"])
			await page.keyboard.press("ArrowDown")
			await page.keyboard.press("ArrowDown")
			await expect(page.locator("[data-highlighted]")).toHaveText("Cherry")
			await expect(input).toBeFocused()
			await page.keyboard.press("Enter")
			await expect(input).toHaveValue("Cherry")
			await expect(page.getByRole("listbox")).toHaveCount(0)
			await expect(input).toBeFocused()
		})

		test("the popup hangs under the field, as wide as it", async ({ page }) => {
			await field(page, "Fruit").click()
			const popup = page.locator(".omni-autocomplete__popup")
			await expect(popup).toHaveAttribute("data-placement", /bottom/)
			const control = page.locator(".omni-autocomplete .omni-text-field__control").first()
			const [c, p] = await Promise.all([box(control), box(popup)])
			expect(Math.abs(p.width - c.width)).toBeLessThan(1.5)
			expect(Math.abs(p.x - c.x)).toBeLessThan(1.5)
			expect(Math.abs(p.y - (c.y + c.height))).toBeLessThan(2)
		})

		test("the mouse highlights and chooses without taking focus; a press outside closes and restores the text", async ({ page }) => {
			const input = field(page, "Filled")
			await input.click()
			const date = page.getByRole("option", { name: "Date" })
			await date.hover()
			await expect(date).toHaveAttribute("data-highlighted", "")
			await date.click()
			await expect(input).toHaveValue("Date")
			await expect(input).toBeFocused()
			await input.fill("Dat")
			await page.getByRole("heading", { name: "Variants" }).click()
			await expect(page.getByRole("listbox")).toHaveCount(0)
			await expect(input).toHaveValue("Date")
		})

		test("Tab closes and moves on; Escape closes and keeps focus", async ({ page }) => {
			const input = field(page, "Fruit")
			await input.click()
			await page.keyboard.press("Escape")
			await expect(page.getByRole("listbox")).toHaveCount(0)
			await expect(input).toBeFocused()
			await page.keyboard.press("ArrowDown")
			await expect(page.getByRole("listbox")).toHaveCount(1)
			await page.keyboard.press("Tab")
			await expect(page.getByRole("listbox")).toHaveCount(0)
			await expect(field(page, "Filled")).toBeFocused()
		})

		test("a long list scrolls to keep the highlight in sight", async ({ page }) => {
			await page.setViewportSize({ width: 1000, height: 800 })
			await field(page, "Number").click()
			await page.keyboard.press("ArrowUp") // to the last
			const last = page.getByRole("option", { name: "Item 30" })
			await expect(last).toHaveAttribute("data-highlighted", "")
			const list = page.getByRole("listbox")
			await expect.poll(async () => {
				const [l, o] = await Promise.all([box(list), box(last)])
				return o.y >= l.y - 1 && o.y + o.height <= l.y + l.height + 1
			}).toBe(true)
		})

		test("several values: chips in the field, the list stays open, Backspace removes", async ({ page }) => {
			const input = field(page, "Basket")
			const root = page.locator(".omni-autocomplete[data-multiple]").first()
			await input.click()
			await page.getByRole("option", { name: "Fig" }).click()
			await expect(page.getByRole("listbox")).toHaveCount(1)
			await expect(root.locator(".omni-chip__label")).toHaveText(["Apple", "Cherry", "Fig"])
			// the chips and the input sit inside the outline
			const [outline, chip, text] = await Promise.all([box(root.locator(".omni-text-field__control")), box(root.locator(".omni-chip").first()), box(input)])
			for (const inner of [chip, text]) {
				expect(inner.y).toBeGreaterThanOrEqual(outline.y)
				expect(inner.y + inner.height).toBeLessThanOrEqual(outline.y + outline.height + 0.5)
			}
			await page.keyboard.press("Backspace")
			await expect(root.locator(".omni-chip__label")).toHaveText(["Apple", "Cherry"])
		})

		test("free text is kept", async ({ page }) => {
			const input = field(page, "Anything")
			await input.click()
			await page.keyboard.type("Quince")
			await page.keyboard.press("Enter")
			await page.keyboard.press("Tab")
			await expect(input).toHaveValue("Quince")
		})
	})
}
