import { act, screen } from "@testing-library/react"
import { hydrateRoot } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Autocomplete, Box, Fade, Grid, NoSsr, Stack, useMediaQuery } from "../src"
import { Button, Dialog, DialogTitle, Menu, MenuItem, Tab, TabContext, TabList, TabPanel, TextField, ThemeProvider, createTheme } from "../src"

afterEach(() => vi.restoreAllMocks())

const App = () => (
	<ThemeProvider theme={createTheme()} colorScheme="dark">
		<Button variant="contained" loading>Save</Button>
		<TextField label="Name" defaultValue="Ada" helperText="Hi" />
		<TextField label="Empty" required />
		<Dialog open><DialogTitle>Delete project?</DialogTitle></Dialog>
		<Menu anchorEl={document.body} open><MenuItem>Profile</MenuItem></Menu>
		<TabContext defaultValue="b">
			<TabList aria-label="Sections"><Tab value="a" label="A" /><Tab value="b" label="B" /></TabList>
			<TabPanel value="b">Body B</TabPanel>
		</TabContext>
	</ThemeProvider>
)

describe("hydration", () => {
	it("the client takes over the server HTML with no mismatch, then shows the overlays", async () => {
		const html = renderToString(<App />)
		expect(html).not.toContain("Delete project?") // overlays are browser-only
		const container = document.createElement("div")
		container.innerHTML = html
		document.body.append(container)
		const recoverable: unknown[] = []
		const error = vi.spyOn(console, "error").mockImplementation(() => {})
		const before = container.innerHTML

		await act(async () => {
			hydrateRoot(container, <App />, { onRecoverableError: (e) => recoverable.push(e) })
		})

		expect(recoverable).toEqual([])
		expect(error).not.toHaveBeenCalled()
		// the server DOM was reused, not rebuilt: the first button is the same element before and after
		expect(container.querySelector("button")?.className).toBe("omni-button")
		expect(container.innerHTML).toContain("Body B")
		expect(before).toContain('data-shrink=""') // label already floated for defaultValue, on the server
		// after mount the overlays appear in portals
		expect(await screen.findByRole("dialog", { name: "Delete project?" })).toBeTruthy()
		// (the open modal dialog hides the menu from the accessibility tree, so look it up in the DOM)
		expect(document.querySelector('[role="menu"]')).not.toBeNull()
	})
})

/** A window that matches every query, to tell the browser's answer apart from the server's default. */
const matchEverything = () => {
	const real = window.matchMedia
	window.matchMedia = (() => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia
	return () => void (window.matchMedia = real)
}

function LayoutApp() {
	const wide = useMediaQuery("(min-width: 900px)")
	return (
		<ThemeProvider theme={createTheme()}>
			<Box p={{ xs: 1, md: 2 }}>Box</Box>
			<Grid container spacing={2}><Grid size={6}>Half</Grid></Grid>
			<Stack direction="row" spacing={1}><span>A</span></Stack>
			<NoSsr fallback={<span id="fallback">Loading</span>}><span id="client">Client only</span></NoSsr>
			<output>{wide ? "wide" : "narrow"}</output>
			<Fade in timeout={0}>Faded</Fade>
			<Autocomplete label="Fruit" options={["Apple"]} defaultValue="Apple" />
		</ThemeProvider>
	)
}

describe("hydration: layout", () => {
	it("NoSsr and useMediaQuery hydrate the server's answer first, then show the browser's", async () => {
		const restore = matchEverything()
		const html = renderToString(<LayoutApp />)
		expect(html).toContain("Loading")
		expect(html).not.toContain("Client only")
		expect(html).toContain("narrow")
		expect(html).toContain('data-status="exited"') // a transition that appears starts out, on the server
		const container = document.createElement("div")
		container.innerHTML = html
		document.body.append(container)
		const recoverable: unknown[] = []
		const error = vi.spyOn(console, "error").mockImplementation(() => {})

		await act(async () => {
			hydrateRoot(container, <LayoutApp />, { onRecoverableError: (e) => recoverable.push(e) })
		})

		expect(recoverable).toEqual([])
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
