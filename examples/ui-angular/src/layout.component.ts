import { ChangeDetectionStrategy, Component } from "@angular/core"
import { OmniBox, OmniContainer, OmniGrid, OmniIconButton, OmniImageList, OmniImageListItem, OmniImageListItemBar, OmniNoSsr, OmniPaper, OmniStack, OmniSvgIcon, OmniTypography, injectMediaQuery } from "@omnifront/ui-angular"

// Wave 4a ("layout"). The same page exists for React and Vue; ?view=layout shows it.
@Component({
	selector: "app-layout",
	standalone: true,
	imports: [OmniBox, OmniContainer, OmniGrid, OmniIconButton, OmniImageList, OmniImageListItem, OmniImageListItemBar, OmniNoSsr, OmniPaper, OmniStack, OmniSvgIcon, OmniTypography],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<main style="max-width: 880px; margin: 0 auto; padding: 24px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 32px; color: var(--omni-palette-text-primary); font: var(--omni-typography-body1-font)">
			<h1 omni-typography variant="h4">omnifront UI: layout</h1>

			<section [style]="section">
				<h2 [style]="h2">Box</h2>
				<div>
					<div omni-box id="box-padded" [p]="2" bgcolor="primary.main" color="primary.contrastText">Padded box</div>
					<div omni-box id="box-wide" [display]="{ xs: 'none', md: 'block' }" [p]="1">Wide screens only</div>
					<div omni-box id="box-half" [width]="0.5" mx="auto" [mt]="1" [p]="{ xs: 1, md: 3 }" bgcolor="background.paper">Half width, centred</div>
				</div>
			</section>

			<section [style]="section">
				<h2 [style]="h2">Container</h2>
				<div omni-container id="container" maxWidth="sm">
					<div omni-paper variant="outlined" [style]="cell">Container sm</div>
				</div>
			</section>

			<section [style]="section">
				<h2 [style]="h2">Grid</h2>
				<div omni-grid id="grid" container [spacing]="2">
					<div omni-grid id="g-a" [size]="{ xs: 12, md: 6 }"><div omni-paper variant="outlined" [style]="cell">A</div></div>
					<div omni-grid id="g-b" [size]="{ xs: 12, md: 6 }"><div omni-paper variant="outlined" [style]="cell">B</div></div>
					<div omni-grid id="g-c" [size]="{ xs: 6, md: 3 }" [offset]="{ md: 3 }"><div omni-paper variant="outlined" [style]="cell">C</div></div>
					<div omni-grid id="g-d" [size]="{ xs: 6, md: 3 }"><div omni-paper variant="outlined" [style]="cell">D</div></div>
					<div omni-grid id="g-e" [size]="12">
						<div omni-grid id="nested" container [spacing]="1">
							<div omni-grid id="g-e1" [size]="6"><div omni-paper variant="outlined" [style]="cell">E1</div></div>
							<div omni-grid id="g-e2" [size]="6"><div omni-paper variant="outlined" [style]="cell">E2</div></div>
						</div>
					</div>
					<div omni-grid id="g-f"><div omni-paper variant="outlined" [style]="cell">No size</div></div>
					<div omni-grid id="g-g" [size]="{ md: 4 }"><div omni-paper variant="outlined" [style]="cell">Sized from md</div></div>
				</div>
			</section>

			<section [style]="section">
				<h2 [style]="h2">Stack</h2>
				<div omni-stack id="stack-responsive" [direction]="{ xs: 'column', sm: 'row' }" [spacing]="2">
					<div omni-paper variant="outlined" [style]="cell">One</div>
					<div omni-paper variant="outlined" [style]="cell">Two</div>
					<div omni-paper variant="outlined" [style]="cell">Three</div>
				</div>
				<div omni-stack id="stack-column" [spacing]="1" divider>
					<span>Inbox</span>
					<span>Drafts</span>
					<span>Trash</span>
				</div>
				<div omni-stack id="stack-row" direction="row" [spacing]="2" divider>
					<span>Cut</span>
					<span>Copy</span>
					<span>Paste</span>
				</div>
			</section>

			<section [style]="section">
				<h2 [style]="h2">ImageList</h2>
				<ul omni-image-list id="images-standard" [cols]="3" [gap]="8" [rowHeight]="120" aria-label="Standard">
					@for (color of colors.slice(0, 3); track color; let i = $index) {
						<li omni-image-list-item>
							<img [src]="swatch(color)" [alt]="'Swatch ' + (i + 1)" />
							<div omni-image-list-item-bar [title]="'Swatch ' + (i + 1)" [subtitle]="color" [position]="i === 2 ? 'below' : 'bottom'">
								@if (i === 0) {
									<button omniBarAction omni-icon-button aria-label="About swatch 1" color="inherit"><svg omni-svg-icon><path [attr.d]="info" /></svg></button>
								}
							</div>
						</li>
					}
				</ul>
				<ul omni-image-list id="images-quilted" variant="quilted" [cols]="4" [gap]="4" [rowHeight]="80" aria-label="Quilted">
					<li omni-image-list-item [cols]="2" [rows]="2"><img [src]="swatch(colors[0]!)" alt="Large" /></li>
					<li omni-image-list-item><img [src]="swatch(colors[1]!)" alt="Small one" /></li>
					<li omni-image-list-item><img [src]="swatch(colors[2]!)" alt="Small two" /></li>
					<li omni-image-list-item [cols]="2"><img [src]="swatch(colors[3]!)" alt="Broad" /></li>
				</ul>
				<ul omni-image-list id="images-masonry" variant="masonry" [cols]="3" [gap]="8" aria-label="Masonry">
					@for (height of heights; track height; let i = $index) {
						<li omni-image-list-item><img [src]="swatch(colors[i]!, 200, height)" [alt]="'Tile ' + (i + 1)" /></li>
					}
				</ul>
				<ul omni-image-list id="images-woven" variant="woven" [cols]="4" [gap]="8" aria-label="Woven">
					@for (color of colors.slice(0, 4); track color; let i = $index) {
						<li omni-image-list-item><img [src]="swatch(color)" [alt]="'Weave ' + (i + 1)" /></li>
					}
				</ul>
			</section>

			<section [style]="section">
				<h2 [style]="h2">NoSsr and useMediaQuery</h2>
				<ng-template #waiting><p id="nossr">Waiting for the browser</p></ng-template>
				<p *omniNoSsr="true; fallback: waiting" id="nossr">Rendered in the browser</p>
				<p id="media">{{ wide() ? "Wide viewport" : "Narrow viewport" }}</p>
			</section>
		</main>
	`,
})
export class LayoutComponent {
	readonly colors = ["#1565c0", "#2e7d32", "#c62828", "#6a1b9a", "#ef6c00", "#00838f"]
	readonly heights = [120, 200, 90, 160, 110, 180]
	readonly info = "M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"
	readonly section = "display: grid; gap: 16px"
	readonly h2 = "font: var(--omni-typography-h6-font); margin: 0"
	readonly cell = "padding: 8px; text-align: center"
	protected readonly wide = injectMediaQuery((theme) => theme.breakpoints.up("md"))

	/** A plain coloured picture, the same in the three examples, so no file or network is needed. */
	swatch(color: string, width = 200, height = 200): string {
		return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${color}"/></svg>`)}`
	}
}
