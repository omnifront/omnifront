import { describe, expect, it, vi } from "vitest"
import { createAutocomplete, createFilterOptions, type AutocompleteProps } from "../src"

const fruits = ["Apple", "Banana", "Cherry", "Pineapple"]
const make = (props: Partial<AutocompleteProps<string>> = {}) => createAutocomplete<string>({ id: "a", options: fruits, ...props })
const input = document.createElement("input")
const send = <T>(m: ReturnType<typeof createAutocomplete<T>>, event: Event) => {
	Object.defineProperty(event, "target", { value: input })
	m.connect().input.on[event.type]!(event)
	return event
}
const key = <T>(m: ReturnType<typeof createAutocomplete<T>>, k: string) => send(m, new KeyboardEvent("keydown", { key: k, cancelable: true }))
const type = <T>(m: ReturnType<typeof createAutocomplete<T>>, text: string) => {
	input.value = text
	send(m, new Event("input"))
}

describe("createFilterOptions", () => {
	const run = (config: Parameters<typeof createFilterOptions<string>>[0], inputValue: string) => createFilterOptions<string>(config)(fruits, { inputValue, getOptionLabel: (o) => o })
	it("matches anywhere without case by default, or from the start, up to a limit", () => {
		expect(run({}, " apple ")).toEqual(["Apple", "Pineapple"])
		expect(run({ matchFrom: "start" }, "apple")).toEqual(["Apple"])
		expect(run({ ignoreCase: false }, "apple")).toEqual(["Pineapple"])
		expect(run({ limit: 2 }, "")).toEqual(["Apple", "Banana"])
	})
})

describe("createAutocomplete", () => {
	it("typing opens and filters; the arrows move a highlight; Enter takes it and closes", () => {
		const onChange = vi.fn()
		const m = make({ onChange })
		type(m, "ap")
		expect(m.getSnapshot()).toMatchObject({ open: true, expanded: true, options: ["Apple", "Pineapple"], highlighted: -1 })
		key(m, "ArrowDown")
		key(m, "ArrowDown")
		expect(m.connect().input.attrs["aria-activedescendant"]).toBe("a-option-1")
		key(m, "ArrowDown")
		expect(m.getSnapshot().highlighted).toBe(0)
		key(m, "Enter")
		expect(onChange).toHaveBeenLastCalledWith("Apple", "selectOption", expect.anything())
		expect(m.getSnapshot()).toMatchObject({ open: false, value: "Apple", inputValue: "Apple" })
	})

	it("reopening shows every option with the chosen one highlighted", () => {
		const m = make({ defaultValue: "Cherry" })
		key(m, "ArrowDown")
		expect(m.getSnapshot()).toMatchObject({ options: fruits, highlighted: 2 })
	})

	it("emptying the text clears a single value; blur puts the text back", () => {
		const m = make({ defaultValue: "Banana" })
		type(m, "Ban")
		send(m, new FocusEvent("blur"))
		expect(m.getSnapshot()).toMatchObject({ open: false, inputValue: "Banana", value: "Banana" })
		type(m, "")
		expect(m.getSnapshot().value).toBeNull()
	})

	it("Escape closes, and with clearOnEscape then clears", () => {
		const m = make({ defaultValue: "Apple", clearOnEscape: true })
		key(m, "ArrowDown")
		expect(key(m, "Escape").defaultPrevented).toBe(true)
		expect(m.getSnapshot()).toMatchObject({ open: false, value: "Apple" })
		key(m, "Escape")
		expect(m.getSnapshot()).toMatchObject({ value: null, inputValue: "" })
		expect(key(m, "Escape").defaultPrevented).toBe(false)
	})

	it("multiple toggles, stays open when asked, and Backspace on empty text removes the last", () => {
		const m = make({ multiple: true, disableCloseOnSelect: true })
		key(m, "ArrowDown")
		m.select("Apple")
		m.select("Banana")
		m.select("Apple")
		expect(m.getSnapshot()).toMatchObject({ open: true, values: ["Banana"] })
		key(m, "Backspace")
		expect(m.getSnapshot().values).toEqual([])
	})

	it("freeSolo takes typed text and shows no empty popup", () => {
		const onChange = vi.fn()
		const m = make({ freeSolo: true, onChange })
		type(m, "Kiwi")
		expect(m.getSnapshot().expanded).toBe(false)
		key(m, "Enter")
		expect(onChange).toHaveBeenLastCalledWith("Kiwi", "createOption", expect.anything())
		send(m, new FocusEvent("blur"))
		expect(m.getSnapshot().inputValue).toBe("Kiwi")
	})

	it("autoHighlight and disabled options", () => {
		const m = make({ autoHighlight: true, getOptionDisabled: (o) => o === "Apple" })
		type(m, "a")
		expect(m.getSnapshot().highlighted).toBe(1)
		m.select("Apple")
		expect(m.getSnapshot().value).toBeNull()
	})

	it("controlled value rewrites the text; controlled input is left to the host", () => {
		const m = make({ value: "Apple" })
		expect(m.getSnapshot().inputValue).toBe("Apple")
		m.setProps({ value: "Cherry" })
		expect(m.getSnapshot().inputValue).toBe("Cherry")
		m.select("Banana")
		expect(m.getSnapshot().value).toBe("Cherry")
		const c = make({ inputValue: "x" })
		type(c, "xy")
		expect(c.getSnapshot().inputValue).toBe("x")
	})

	it("groups consecutive options, and objects use their label", () => {
		const m = createAutocomplete({ id: "b", options: [{ label: "A1" }, { label: "A2" }, { label: "B1" }], groupBy: (o) => o.label[0]! })
		expect(m.groups()).toEqual([{ label: "A", start: 0, count: 2 }, { label: "B", start: 2, count: 1 }])
		expect(m.labelOf({ label: "A1" })).toBe("A1")
	})

	it("loading and empty results keep the popup but no listbox", () => {
		const m = make({ loading: true, options: [] })
		key(m, "ArrowDown")
		expect(m.getSnapshot().expanded).toBe(true)
		expect(m.connect().input.attrs["aria-controls"]).toBeUndefined()
	})
})
