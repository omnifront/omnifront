import type { Scheduler } from "@omnifront/core"
import { describe, expect, it, vi } from "vitest"
import { createDialog, createTransition, modalContentPart, onClickAway, popperPart } from "../src"

const manual = () => {
	let next = 0
	const jobs = new Map<number, () => void>()
	const scheduler = {
		setTimeout: (fn: () => void) => (jobs.set(++next, fn), next),
		clearTimeout: (id: number) => void jobs.delete(id),
	} as unknown as Scheduler
	return { scheduler, jobs, run: () => { const all = [...jobs.values()]; jobs.clear(); all.forEach((f) => f()) } }
}
const el = () => {
	const e = document.createElement("div")
	e.append(document.createElement("div"))
	document.body.append(e)
	return e
}

describe("createTransition", () => {
	it("enters and leaves through the four statuses, calling back in order", () => {
		const t = manual()
		const log: string[] = []
		const m = createTransition({
			kind: "fade", in: false, scheduler: t.scheduler,
			onEnter: () => log.push("enter"), onEntering: () => log.push("entering"), onEntered: () => log.push("entered"),
			onExit: () => log.push("exit"), onExiting: () => log.push("exiting"), onExited: () => log.push("exited"),
		})
		const node = el()
		m.run(node)
		expect(m.getSnapshot().status).toBe("exited")
		m.setProps({ in: true })
		expect(log).toEqual([]) // setting props starts nothing
		m.run(node)
		expect(m.getSnapshot().status).toBe("entering")
		t.run()
		expect(m.getSnapshot().status).toBe("entered")
		m.setProps({ in: false })
		m.run(node)
		expect(node.getAttribute("data-status")).toBe("exiting")
		t.run()
		expect(log).toEqual(["enter", "entering", "entered", "exit", "exiting", "exited"])
	})

	it("appears by default, except a collapse", () => {
		expect(createTransition({ kind: "fade", in: true }).getSnapshot().status).toBe("exited")
		expect(createTransition({ kind: "collapse", in: true }).getSnapshot().status).toBe("entered")
		expect(createTransition({ kind: "fade", in: true, appear: false }).getSnapshot().status).toBe("entered")
	})

	it("mountOnEnter and unmountOnExit decide when the content exists", () => {
		const t = manual()
		const m = createTransition({ kind: "zoom", in: false, mountOnEnter: true, scheduler: t.scheduler })
		expect(m.getSnapshot().mounted).toBe(false)
		m.setProps({ in: true })
		expect(m.getSnapshot().mounted).toBe(true)
		const node = el()
		m.run(node)
		t.run()
		m.setProps({ in: false })
		m.run(node)
		t.run()
		expect(m.getSnapshot().mounted).toBe(true)
		m.setProps({ unmountOnExit: true })
		expect(m.getSnapshot().mounted).toBe(false)
	})

	it("turning back midway cancels the first move; a lost timer is started again", () => {
		const t = manual()
		const onEntered = vi.fn()
		const m = createTransition({ kind: "grow", in: false, scheduler: t.scheduler, onEntered })
		const node = el()
		m.setProps({ in: true })
		m.run(node)
		m.dispose()
		expect(t.jobs.size).toBe(0)
		m.run(node)
		expect(t.jobs.size).toBe(1)
		m.setProps({ in: false })
		m.run(node)
		t.run()
		expect(onEntered).not.toHaveBeenCalled()
		expect(m.getSnapshot().status).toBe("exited")
	})

	it("a timeout of 0 and reduced motion are immediate", () => {
		const m = createTransition({ kind: "fade", in: false, timeout: 0 })
		m.setProps({ in: true })
		m.run(el())
		expect(m.getSnapshot().status).toBe("entered")
		const real = window.matchMedia
		window.matchMedia = (() => ({ matches: true })) as unknown as typeof window.matchMedia
		const slow = createTransition({ kind: "fade", in: false })
		slow.setProps({ in: true })
		slow.run(el())
		expect(slow.getSnapshot().status).toBe("entered")
		window.matchMedia = real
	})

	it("writes timings, direction and measured sizes on the part", () => {
		const t = manual()
		const collapse = createTransition({ kind: "collapse", in: false, collapsedSize: 20, timeout: { enter: 100 }, scheduler: t.scheduler })
		expect(collapse.connect().root.attrs.style).toBe("--_enter: 100ms; --_exit: 300ms; --_collapsed: 20px")
		expect(collapse.connect().root.attrs["data-collapsed"]).toBe("partly")
		collapse.setProps({ in: true })
		collapse.run(el())
		expect(collapse.connect().root.attrs.style).toContain("--_size: 0px")
		const slide = createTransition({ kind: "slide", in: false, direction: "up", scheduler: t.scheduler })
		slide.setProps({ in: true })
		slide.run(el())
		expect(slide.connect().root.attrs["data-direction"]).toBe("up")
		expect(slide.connect().root.attrs.style).toContain("--_offset:")
	})
})

describe("onClickAway", () => {
	const setup = (options?: Parameters<typeof onClickAway>[2]) => {
		vi.useFakeTimers()
		const box = el()
		const outside = el()
		const handler = vi.fn()
		const off = onClickAway(box, handler, options)
		return { box, outside, handler, off, arm: () => vi.advanceTimersByTime(1) }
	}
	const press = (node: Element, type = "pointerdown", init: Record<string, unknown> = {}) => {
		const event = new Event(type, { bubbles: true })
		Object.assign(event, init)
		node.dispatchEvent(event)
	}

	it("ignores the press that created it, then reacts only outside", () => {
		const s = setup()
		press(s.outside)
		expect(s.handler).not.toHaveBeenCalled()
		s.arm()
		press(s.box.firstElementChild!)
		press(s.outside)
		expect(s.handler).toHaveBeenCalledTimes(1)
		s.off()
		press(s.outside)
		expect(s.handler).toHaveBeenCalledTimes(1)
		vi.useRealTimers()
	})

	it("with `click`, a drag that began inside is not outside", () => {
		const s = setup({ mouseEvent: "click" })
		s.arm()
		press(s.box)
		press(s.outside, "click")
		expect(s.handler).not.toHaveBeenCalled()
		press(s.outside)
		press(s.outside, "click")
		expect(s.handler).toHaveBeenCalledTimes(1)
		vi.useRealTimers()
	})

	it("can ignore fingers, or everything", () => {
		const s = setup({ touch: false })
		s.arm()
		press(s.outside, "pointerdown", { pointerType: "touch" })
		expect(s.handler).not.toHaveBeenCalled()
		const none = setup({ mouseEvent: false })
		none.arm()
		press(none.outside)
		expect(none.handler).not.toHaveBeenCalled()
		vi.useRealTimers()
	})
})

describe("modal and popper parts", () => {
	it("a modal's content has only the role it is given", () => {
		const dialog = createDialog({ id: "m", open: true })
		const bare = modalContentPart(dialog.connect()).attrs
		expect(bare.role).toBeUndefined()
		expect(bare["aria-modal"]).toBeUndefined()
		expect(bare["aria-labelledby"]).toBeUndefined()
		expect(modalContentPart(dialog.connect(), { role: "dialog", label: "Share" }).attrs).toMatchObject({ role: "dialog", "aria-modal": "true", "aria-label": "Share" })
	})
	it("a closed popper is hidden", () => {
		expect(popperPart({ open: false }).attrs).toMatchObject({ hidden: true, "data-state": "closed" })
		expect(popperPart({ open: true }).attrs.hidden).toBeUndefined()
	})
})
