import {
	createDialog,
	createTransition,
	modalContentPart,
	onClickAway,
	popperPart,
	type ClickAwayOptions,
	type CloseReason,
	type TransitionKind,
	type TransitionProps as CoreTransitionProps,
} from "@omnifront/ui"
import { autoPosition, type Placement } from "@omnifront/ui/position"
import { forwardRef, useEffect, useId, useRef, useState, type ComponentPropsWithoutRef, type ReactNode, type Ref } from "react"
import { cx, mergeProps, toReactProps, useMachine } from "./internal"
import { Portal, useDefaultProps } from "./theme"

const setRef = <T,>(ref: Ref<T> | undefined, value: T | null): void => {
	if (typeof ref === "function") ref(value)
	else if (ref) (ref as { current: T | null }).current = value
}

// ---- Transitions ----

type Hooks = Pick<CoreTransitionProps, "onEnter" | "onEntering" | "onEntered" | "onExit" | "onExiting" | "onExited">

export interface TransitionProps extends Omit<ComponentPropsWithoutRef<"div">, "children">, Hooks {
	/** Whether the content is meant to be shown. */
	in: boolean
	/** Animate the first time too, when `in` starts true. Default true, except for `Collapse`. */
	appear?: boolean | undefined
	timeout?: CoreTransitionProps["timeout"]
	unmountOnExit?: boolean | undefined
	mountOnEnter?: boolean | undefined
	easing?: string | undefined
	children?: ReactNode | undefined
}

export interface SlideProps extends TransitionProps {
	/** The way it moves while entering. Default `down`. */
	direction?: "up" | "down" | "left" | "right" | undefined
}

export interface CollapseProps extends TransitionProps {
	orientation?: "vertical" | "horizontal" | undefined
	collapsedSize?: number | string | undefined
}

function transition<P extends TransitionProps>(kind: TransitionKind, name: string) {
	const Component = forwardRef<HTMLDivElement, P>(function Transition(rawProps, ref) {
		const props = useDefaultProps(name, rawProps) as P & SlideProps & CollapseProps
		const { in: shown, appear, timeout, unmountOnExit, mountOnEnter, easing, direction, orientation, collapsedSize, onEnter, onEntering, onEntered, onExit, onExiting, onExited, children, ...rest } = props
		const own = { kind, in: shown, appear, timeout, unmountOnExit, mountOnEnter, easing, direction, orientation, collapsedSize, onEnter, onEntering, onEntered, onExit, onExiting, onExited }
		const [machine, state] = useMachine(() => createTransition(own), own)
		const [node, setNode] = useState<HTMLDivElement | null>(null)
		useEffect(() => {
			if (node) machine.run(node)
		}, [machine, node, state.in])
		if (!state.mounted) return null
		return (
			<div
				{...mergeProps(toReactProps(machine.connect().root), rest)}
				ref={(element) => {
					setNode(element)
					setRef(ref, element)
				}}
			>
				{kind === "collapse" ? <div className="omni-collapse__inner">{children}</div> : children}
			</div>
		)
	})
	Component.displayName = name
	return Component
}

/** Fades its content in and out. */
export const Fade = transition<TransitionProps>("fade", "OmniFade")
/** Fades while growing from a slightly smaller size. */
export const Grow = transition<TransitionProps>("grow", "OmniGrow")
/** Scales up from nothing. */
export const Zoom = transition<TransitionProps>("zoom", "OmniZoom")
/** Slides in from the edge of the window. */
export const Slide = transition<SlideProps>("slide", "OmniSlide")
/** Folds open and closed, by height or (`orientation="horizontal"`) width. */
export const Collapse = transition<CollapseProps>("collapse", "OmniCollapse")

// ---- Modal ----

export type ModalCloseReason = Extract<CloseReason, "escapeKeyDown" | "backdropClick" | "programmatic">

export interface ModalProps extends Omit<ComponentPropsWithoutRef<"div">, "children" | "role"> {
	open: boolean
	onClose?: ((event: Event | undefined, reason: ModalCloseReason) => void) | undefined
	children?: ReactNode | undefined
	keepMounted?: boolean | undefined
	disableEscapeKeyDown?: boolean | undefined
	hideBackdrop?: boolean | undefined
	/** Render where it is written, covering the nearest positioned parent. */
	disablePortal?: boolean | undefined
	/** What the content is (`dialog`, `alertdialog`). A modal has no role of its own; give it a name with `aria-label` or `aria-labelledby`. */
	role?: string | undefined
}

/** The bare modal layer under a Dialog: backdrop, focus trap, scroll lock and Escape, with no paper. */
export const Modal = forwardRef<HTMLDivElement, ModalProps>(function Modal(rawProps, ref) {
	const { open, onClose, children, keepMounted, disableEscapeKeyDown, hideBackdrop, disablePortal, role, className, "aria-label": label, "aria-labelledby": labelledBy, "aria-describedby": describedBy, ...rest } = useDefaultProps("OmniModal", rawProps)
	const id = useId()
	const [modal, state] = useMachine(() => createDialog({ id }), {
		id,
		open,
		closeOnEscape: !disableEscapeKeyDown,
		onOpenChange: (_open: boolean, reason: CloseReason, event?: Event) => onClose?.(event, reason as ModalCloseReason),
	})
	const [content, setContent] = useState<HTMLElement | null>(null)
	const [container, setContainer] = useState<HTMLElement | null>(null)
	useEffect(() => (state.open && content ? modal.attach({ content, container: container ?? undefined }) : undefined), [modal, state.open, content, container])
	if (!state.mounted && !keepMounted) return null
	const parts = modal.connect()
	const tree = (
		<div {...rest} ref={ref} className={cx("omni-modal", className)} data-inline={disablePortal ? "" : undefined} data-state={state.open ? "open" : "closed"} hidden={state.mounted ? undefined : true}>
			{hideBackdrop ? null : <div {...mergeProps(toReactProps(parts.backdrop), { className: "omni-modal__backdrop" })} />}
			<div {...mergeProps(toReactProps(parts.container), { className: "omni-modal__container" })} ref={setContainer}>
				<div {...toReactProps(modalContentPart(parts, { role, label, labelledBy, describedBy }))} ref={setContent}>
					{children}
				</div>
			</div>
		</div>
	)
	return disablePortal ? tree : <Portal>{tree}</Portal>
})

// ---- Popper ----

export interface PopperProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
	open: boolean
	anchorEl: Element | null | undefined
	/** Default `bottom`; it flips when there is no room. */
	placement?: Placement | undefined
	/** Pixels between it and the anchor. */
	offset?: number | undefined
	keepMounted?: boolean | undefined
	disablePortal?: boolean | undefined
	children?: ReactNode | undefined
}

/** A box placed next to an element. Only placement: no role, focus or closing; add what your content needs. */
export const Popper = forwardRef<HTMLDivElement, PopperProps>(function Popper(rawProps, ref) {
	const { open, anchorEl, placement = "bottom", offset = 0, keepMounted, disablePortal, children, ...rest } = useDefaultProps("OmniPopper", rawProps)
	const [node, setNode] = useState<HTMLDivElement | null>(null)
	useEffect(() => (open && node && anchorEl ? autoPosition(anchorEl, node, { placement, offset }) : undefined), [open, node, anchorEl, placement, offset])
	if (!open && !keepMounted) return null
	const tree = (
		<div
			{...mergeProps(toReactProps(popperPart({ open })), rest)}
			ref={(element) => {
				setNode(element)
				setRef(ref, element)
			}}
		>
			{children}
		</div>
	)
	return disablePortal ? tree : <Portal>{tree}</Portal>
})

// ---- ClickAwayListener ----

export interface ClickAwayListenerProps {
	onClickAway: (event: Event) => void
	mouseEvent?: ClickAwayOptions["mouseEvent"]
	/** Also react to a finger. Default true. */
	touch?: boolean | undefined
	children?: ReactNode | undefined
}

/**
 * Calls `onClickAway` for a press outside its children. The wrapper takes no space (`display: contents`).
 * "Outside" is by the DOM: a press in a portal rendered by a child counts as outside.
 */
export function ClickAwayListener(rawProps: ClickAwayListenerProps): ReactNode {
	const { onClickAway: handler, mouseEvent, touch, children } = useDefaultProps("OmniClickAwayListener", rawProps)
	const [node, setNode] = useState<HTMLDivElement | null>(null)
	const latest = useRef(handler)
	latest.current = handler
	useEffect(() => (node ? onClickAway(node, (event) => latest.current(event), { mouseEvent, touch }) : undefined), [node, mouseEvent, touch])
	return (
		<div ref={setNode} style={{ display: "contents" }}>
			{children}
		</div>
	)
}
