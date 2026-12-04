import { ChangeDetectionStrategy, Component, ElementRef, ViewChild, afterNextRender, signal } from "@angular/core"
import { OmniButton, OmniClickAway, OmniCollapse, OmniFade, OmniGrow, OmniModal, OmniPaper, OmniPopper, OmniSlide, OmniTypography, OmniZoom } from "@omnifront/ui-angular"

// Wave 4b ("overlay utilities"). The same page exists for React and Vue; ?view=overlay shows it.
const start = new URLSearchParams(location.search).get("open")

@Component({
	selector: "app-overlay",
	standalone: true,
	imports: [OmniButton, OmniClickAway, OmniCollapse, OmniFade, OmniGrow, OmniModal, OmniPaper, OmniPopper, OmniSlide, OmniTypography, OmniZoom],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<main style="max-width: 880px; margin: 0 auto; padding: 24px; display: grid; gap: 32px; color: var(--omni-palette-text-primary); font: var(--omni-typography-body1-font)">
			<h1 omni-typography variant="h4">omnifront UI: overlay utilities</h1>

			<section [style]="section">
				<h2 [style]="h2">Transitions</h2>
				<div [style]="row">
					<button omni-button variant="outlined" (click)="shown.set(!shown())">Toggle transitions</button>
				</div>
				<div [style]="row">
					<omni-fade [in]="shown()" [timeout]="400"><div omni-paper [style]="card"><button omni-button size="small">Inside fade</button></div></omni-fade>
					<omni-grow [in]="shown()" [timeout]="400"><div omni-paper [style]="card">Grow</div></omni-grow>
					<omni-zoom [in]="shown()" [timeout]="400"><div omni-paper [style]="card">Zoom</div></omni-zoom>
					<omni-slide [in]="shown()" [timeout]="400" direction="up"><div omni-paper [style]="card">Slide</div></omni-slide>
				</div>
				<omni-collapse [in]="shown()" [timeout]="400"><div omni-paper variant="outlined" style="padding: 16px; height: 120px; box-sizing: border-box">Collapse</div></omni-collapse>
				<omni-collapse [in]="shown()" [timeout]="400" [collapsedSize]="24"><div style="height: 96px">A collapse that keeps its first line</div></omni-collapse>
				<div>
					<omni-collapse [in]="shown()" [timeout]="400" orientation="horizontal"><div style="width: 240px; padding: 8px 0; white-space: nowrap">Sideways collapse</div></omni-collapse>
				</div>
			</section>

			<section [style]="section">
				<h2 [style]="h2">Modal, Popper and ClickAwayListener</h2>
				<div [style]="row">
					<button omni-button variant="outlined" (click)="modal.set(true)">Open modal</button>
					<button #popperButton omni-button variant="outlined" (click)="toggle($event)">Toggle popper</button>
					<button omni-button variant="outlined" (click)="panel.set(true)">Open panel</button>
				</div>
				<omni-modal [open]="modal()" (openChange)="modal.set($event)" role="dialog" label="Share">
					<div omni-paper [elevation]="8" style="padding: 24px; display: flex; gap: 8px">
						<button omni-button>Copy link</button>
						<button omni-button variant="contained" (click)="modal.set(false)">Close</button>
					</div>
				</omni-modal>
				<omni-popper [open]="anchor() !== null" [anchorEl]="anchor()" placement="bottom-start" [offset]="8">
					<div omni-paper [elevation]="4" style="padding: 16px">Popper body</div>
				</omni-popper>
				@if (panel()) {
					<div (omniClickAway)="panel.set(false)" style="display: contents">
						<div omni-paper variant="outlined" style="padding: 16px; width: 240px" id="panel">
							<button omni-button size="small">Inside panel</button>
						</div>
					</div>
				}
			</section>
		</main>
	`,
})
export class OverlayComponent {
	readonly section = "display: grid; gap: 16px"
	readonly h2 = "font: var(--omni-typography-h6-font); margin: 0"
	readonly row = "display: flex; gap: 16px; flex-wrap: wrap; align-items: flex-start"
	readonly card = "padding: 16px; width: 160px"
	readonly shown = signal(start !== "closed")
	readonly modal = signal(start === "modal")
	readonly anchor = signal<HTMLElement | null>(null)
	readonly panel = signal(false)
	@ViewChild("popperButton", { read: ElementRef }) popperButton: ElementRef<HTMLElement> | undefined

	constructor() {
		afterNextRender(() => {
			if (start === "popper") this.anchor.set(this.popperButton?.nativeElement ?? null)
		})
	}

	toggle(event: Event): void {
		this.anchor.set(this.anchor() ? null : (event.currentTarget as HTMLElement))
	}
}
