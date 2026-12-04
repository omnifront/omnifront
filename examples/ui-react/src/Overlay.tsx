import { Button, ClickAwayListener, Collapse, Fade, Grow, Modal, Paper, Popper, Slide, Typography, Zoom } from "@omnifront/ui-react"
import { useEffect, useRef, useState } from "react"

// Wave 4b ("overlay utilities"). The same page exists for Vue and Angular; ?view=overlay shows it.
const params = new URLSearchParams(location.search)
const start = params.get("open")
const section = { display: "grid", gap: 16 } as const
const h2 = { font: "var(--omni-typography-h6-font)", margin: 0 } as const
const row = { display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" } as const
const card = { padding: 16, width: 160 } as const

export function Overlay() {
	const [shown, setShown] = useState(start !== "closed")
	const [modal, setModal] = useState(start === "modal")
	const [anchor, setAnchor] = useState<HTMLElement | null>(null)
	const popperButton = useRef<HTMLButtonElement>(null)
	const [panel, setPanel] = useState(false)
	useEffect(() => {
		if (start === "popper") setAnchor(popperButton.current)
	}, [])
	return (
		<main style={{ maxWidth: 880, margin: "0 auto", padding: 24, display: "grid", gap: 32, color: "var(--omni-palette-text-primary)", font: "var(--omni-typography-body1-font)" }}>
			<Typography variant="h4" component="h1">omnifront UI: overlay utilities</Typography>

			<section style={section}>
				<h2 style={h2}>Transitions</h2>
				<div style={row}>
					<Button variant="outlined" onClick={() => setShown((s) => !s)}>Toggle transitions</Button>
				</div>
				<div style={row}>
					<Fade in={shown} timeout={400}><Paper style={card}><Button size="small">Inside fade</Button></Paper></Fade>
					<Grow in={shown} timeout={400}><Paper style={card}>Grow</Paper></Grow>
					<Zoom in={shown} timeout={400}><Paper style={card}>Zoom</Paper></Zoom>
					<Slide in={shown} timeout={400} direction="up"><Paper style={card}>Slide</Paper></Slide>
				</div>
				<Collapse in={shown} timeout={400}><Paper variant="outlined" style={{ padding: 16, height: 120, boxSizing: "border-box" }}>Collapse</Paper></Collapse>
				<Collapse in={shown} timeout={400} collapsedSize={24}><div style={{ height: 96 }}>A collapse that keeps its first line</div></Collapse>
				<div>
					<Collapse in={shown} timeout={400} orientation="horizontal"><div style={{ width: 240, padding: "8px 0", whiteSpace: "nowrap" }}>Sideways collapse</div></Collapse>
				</div>
			</section>

			<section style={section}>
				<h2 style={h2}>Modal, Popper and ClickAwayListener</h2>
				<div style={row}>
					<Button variant="outlined" onClick={() => setModal(true)}>Open modal</Button>
					<Button variant="outlined" ref={popperButton} onClick={(e) => { const el = e.currentTarget; setAnchor((old) => (old ? null : el)) }}>Toggle popper</Button>
					<Button variant="outlined" onClick={() => setPanel(true)}>Open panel</Button>
				</div>
				<Modal open={modal} onClose={() => setModal(false)} role="dialog" aria-label="Share">
					<Paper elevation={8} style={{ padding: 24, display: "flex", gap: 8 }}>
						<Button>Copy link</Button>
						<Button variant="contained" onClick={() => setModal(false)}>Close</Button>
					</Paper>
				</Modal>
				<Popper open={anchor !== null} anchorEl={anchor} placement="bottom-start" offset={8}>
					<Paper elevation={4} style={{ padding: 16 }}>Popper body</Paper>
				</Popper>
				{panel && (
					<ClickAwayListener onClickAway={() => setPanel(false)}>
						<Paper variant="outlined" style={{ padding: 16, width: 240 }} id="panel">
							<Button size="small">Inside panel</Button>
						</Paper>
					</ClickAwayListener>
				)}
			</section>
		</main>
	)
}
