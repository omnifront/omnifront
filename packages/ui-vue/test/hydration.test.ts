import { screen, waitFor } from "@testing-library/dom"
import { createSSRApp, defineComponent, h, nextTick } from "vue"
import { renderToString } from "vue/server-renderer"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Autocomplete, Box, Fade, Grid, NoSsr, Stack, useMediaQuery } from "../src"
import { Button, Dialog, DialogTitle, Menu, MenuItem, Tab, TabContext, TabList, TabPanel, TextField, ThemeProvider, createTheme } from "../src"
import { slot } from "./mount"

afterEach(() => vi.restoreAllMocks())

const app = () =>
	createSSRApp({
		render: () =>
			h(ThemeProvider, { theme: createTheme(), colorScheme: "dark" }, slot(
				h(Button, { variant: "contained", loading: true }, slot("Save")),
				h(TextField, { label: "Name", defaultValue: "Ada", helperText: "Hi" }),
				h(TextField, { label: "Empty", required: true }),
				h(Dialog, { open: true }, slot(h(DialogTitle, null, slot("Delete project?")))),
				h(Menu, { anchorEl: document.body, open: true }, slot(h(MenuItem, null, slot("Profile")))),
				h(TabContext, { defaultValue: "b" }, slot(
					h(TabList, { "aria-label": "Sections" }, slot(h(Tab, { value: "a", label: "A" }), h(Tab, { value: "b", label: "B" }))),
					h(TabPanel, { value: "b" }, slot("Body B")),
				)),
			)),
	})

describe("hydration", () => {
	it("the client takes over the server HTML with no mismatch, then shows the overlays", async () => {
		const html = await renderToString(app())
		expect(html).not.toContain("Delete project?") // overlays are browser-only
		const container = document.createElement("div")
		container.innerHTML = html
		document.body.append(container)
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
		const error = vi.spyOn(console, "error").mockImplementation(() => {})

		app().mount(container)
		await nextTick()

		expect(warn).not.toHaveBeenCalled() // Vue reports hydration mismatches as warnings
		expect(error).not.toHaveBeenCalled()
		expect(container.innerHTML).toContain("Body B")
		expect(await screen.findByRole("dialog", { name: "Delete project?" })).toBeTruthy()
		// (the open modal dialog hides the menu from the accessibility tree, so look it up in the DOM)
		await waitFor(() => expect(document.querySelector('[role="menu"]')).not.toBeNull())
	})
})

/** A window that matches every query, to tell the browser's answer apart from the server's default. */
const matchEverything = () => {
	const real = window.matchMedia
	window.matchMedia = (() => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia
	return () => void (window.matchMedia = real)
}

const Layout = defineComponent({
	setup() {
		const wide = useMediaQuery("(min-width: 900px)")
		return () =>
			h(ThemeProvider, { theme: createTheme() }, slot(
				h(Box, { p: { xs: 1, md: 2 } }, slot("Box")),
				h(Grid, { container: true, spacing: 2 }, slot(h(Grid, { size: 6 }, slot("Half")))),
				h(Stack, { direction: "row", spacing: 1 }, slot(h("span", "A"))),
				h(NoSsr, null, { default: () => h("span", { id: "client" }, "Client only"), fallback: () => h("span", { id: "fallback" }, "Loading") }),
				h("output", wide.value ? "wide" : "narrow"),
				h(Fade, { in: true, timeout: 0 }, slot("Faded")),
				h(Autocomplete as never, { label: "Fruit", options: ["Apple"], defaultValue: "Apple" }),
			))
	},
})

describe("hydration: layout", () => {
	it("NoSsr and useMediaQuery hydrate the server's answer first, then show the browser's", async () => {
		const restore = matchEverything()
		const html = await renderToString(createSSRApp(Layout))
		expect(html).toContain("Loading")
		expect(html).not.toContain("Client only")
		expect(html).toContain("narrow")
		expect(html).toContain('data-status="exited"')
		const container = document.createElement("div")
		container.innerHTML = html
		document.body.append(container)
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
		const error = vi.spyOn(console, "error").mockImplementation(() => {})

		createSSRApp(Layout).mount(container)
		await nextTick()
		await nextTick()

		expect(warn).not.toHaveBeenCalled()
		expect(error).not.toHaveBeenCalled()
		expect(container.querySelector("#client")?.textContent).toBe("Client only")
		expect(container.querySelector("#fallback")).toBeNull()
		expect(container.querySelector("output")?.textContent).toBe("wide")
		expect(container.querySelector(".omni-fade")?.getAttribute("data-status")).toBe("entered")
		expect(html).toContain('role="combobox"')
		expect(container.querySelector<HTMLInputElement>('[role="combobox"]')?.value).toBe("Apple")
		restore()
	})
})
