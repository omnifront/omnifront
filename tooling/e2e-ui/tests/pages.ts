import type { Page } from "@playwright/test"

export const frameworks = { react: 5181, vue: 5182, angular: 5183 } as const
export type Framework = keyof typeof frameworks

/** The page's starting states, set through the URL (see the examples' App files). */
export const scenarios = [
	{ name: "light", query: "" },
	{ name: "dark", query: "scheme=dark" },
	{ name: "brand", query: "theme=brand" },
	{ name: "brand-dark", query: "theme=brand&scheme=dark" },
	{ name: "tab-queries", query: "tab=queries" },
	{ name: "dialog", query: "open=dialog" },
	{ name: "dialog-dark", query: "open=dialog&scheme=dark" },
	{ name: "menu", query: "open=menu" },
	{ name: "select", query: "open=select" },
	{ name: "select-dark", query: "open=select&scheme=dark" },
	// Wave 2 (display and surface): a long page, so the whole page is compared, not the first screen.
	{ name: "display", query: "view=display", fullPage: true },
	{ name: "display-dark", query: "view=display&scheme=dark", fullPage: true },
	{ name: "display-brand", query: "view=display&theme=brand", fullPage: true },
	{ name: "display-rtl", query: "view=display", fullPage: true, rtl: true },
	{ name: "display-tooltip", query: "view=display&open=tooltip", fullPage: true },
	{ name: "display-accordion", query: "view=display&open=accordion", fullPage: true },
	// Wave 3 (feedback and navigation) and the wave 2 leftovers: one long page, and the pieces that open.
	{ name: "feedback", query: "view=feedback", fullPage: true },
	{ name: "feedback-dark", query: "view=feedback&scheme=dark", fullPage: true },
	{ name: "feedback-brand", query: "view=feedback&theme=brand", fullPage: true },
	{ name: "feedback-rtl", query: "view=feedback", fullPage: true, rtl: true },
	{ name: "feedback-snackbar", query: "view=feedback&open=snackbar" },
	{ name: "feedback-drawer", query: "view=feedback&open=drawer" },
	{ name: "feedback-drawer-rtl", query: "view=feedback&open=drawer", rtl: true },
	{ name: "feedback-popover", query: "view=feedback&open=popover" },
	{ name: "feedback-speeddial", query: "view=feedback&open=speeddial", fullPage: true },
	{ name: "feedback-tooltip-arrow", query: "view=feedback&open=tooltip-arrow", fullPage: true },
	// Wave 4a (layout): wide, and narrow enough for every breakpoint to be below `sm`.
	{ name: "layout", query: "view=layout", fullPage: true },
	{ name: "layout-dark", query: "view=layout&scheme=dark", fullPage: true },
	{ name: "layout-brand", query: "view=layout&theme=brand", fullPage: true },
	{ name: "layout-rtl", query: "view=layout", fullPage: true, rtl: true },
	{ name: "layout-narrow", query: "view=layout", fullPage: true, width: 420 },
	{ name: "layout-wide", query: "view=layout", fullPage: true, width: 1300 },
	// Wave 4b (overlay utilities).
	{ name: "overlay", query: "view=overlay", fullPage: true },
	{ name: "overlay-dark", query: "view=overlay&scheme=dark", fullPage: true },
	{ name: "overlay-rtl", query: "view=overlay", fullPage: true, rtl: true },
	{ name: "overlay-closed", query: "view=overlay&open=closed", fullPage: true },
	{ name: "overlay-modal", query: "view=overlay&open=modal" },
	{ name: "overlay-popper", query: "view=overlay&open=popper" },
	// Wave 4c (autocomplete).
	{ name: "autocomplete", query: "view=autocomplete", fullPage: true },
	{ name: "autocomplete-dark", query: "view=autocomplete&scheme=dark", fullPage: true },
	{ name: "autocomplete-brand", query: "view=autocomplete&theme=brand", fullPage: true },
	{ name: "autocomplete-rtl", query: "view=autocomplete", fullPage: true, rtl: true },
	{ name: "autocomplete-list", query: "view=autocomplete&open=list" },
	{ name: "autocomplete-groups", query: "view=autocomplete&open=groups" },
] as const satisfies ReadonlyArray<{ name: string; query: string; fullPage?: boolean; rtl?: boolean; width?: number }>

export async function open(page: Page, framework: Framework, query: string, options: { rtl?: boolean } = {}): Promise<void> {
	await page.goto(`http://localhost:${frameworks[framework]}/?${query}`)
	await page.locator("h1").waitFor()
	if (options.rtl) await page.evaluate(() => (document.documentElement.dir = "rtl"))
	if (query.includes("open=tooltip")) await page.locator('[role="tooltip"][data-placement]').waitFor()
	if (query.includes("open=dialog")) await page.locator('[role="dialog"]').waitFor()
	if (query.includes("open=menu")) {
		await page.locator('[role="menu"]').waitFor()
		await page.locator('[role="menu"][data-placement]').waitFor() // positioned by floating-ui
	}
	if (query.includes("open=snackbar")) await page.locator(".omni-snackbar").waitFor()
	if (query.includes("open=drawer")) await page.locator(".omni-drawer__paper[role='dialog']").waitFor()
	if (query.includes("open=popover")) await page.locator(".omni-popover[data-placement]").waitFor()
	if (query.includes("open=speeddial")) await page.locator('[role="menu"][data-state="open"]').waitFor()
	if (query.includes("open=select")) await page.locator('[role="listbox"][data-placement]').waitFor()
	if (query.includes("view=layout")) {
		await page.getByText("Rendered in the browser").waitFor()
		// Pictures are data URIs, but still decode asynchronously.
		await page.evaluate(() => Promise.all(Array.from(document.images, (image) => image.decode())))
	}
	if (query.includes("view=overlay")) {
		if (!query.includes("open=closed")) await page.locator('.omni-fade[data-status="entered"]').waitFor()
		if (query.includes("open=modal")) await page.locator(".omni-modal__content[role='dialog']").waitFor()
		if (query.includes("open=popper")) await page.locator(".omni-popper[data-placement]").waitFor()
	}
	if (query.includes("open=list") || query.includes("open=groups")) await page.locator(".omni-autocomplete__popup[data-placement]").waitFor()
	await page.evaluate(() => document.fonts.ready)
	await page.waitForTimeout(300)
}
