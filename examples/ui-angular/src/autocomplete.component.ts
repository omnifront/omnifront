import { ChangeDetectionStrategy, Component, signal } from "@angular/core"
import { OmniAutocomplete, OmniTypography } from "@omnifront/ui-angular"

// Wave 4c. The same page exists for React and Vue; ?view=autocomplete shows it.
const start = new URLSearchParams(location.search).get("open")
interface City { label: string; country: string }

@Component({
	selector: "app-autocomplete",
	standalone: true,
	imports: [OmniAutocomplete, OmniTypography],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<main style="max-width: 880px; margin: 0 auto; padding: 24px; display: grid; gap: 32px; color: var(--omni-palette-text-primary); font: var(--omni-typography-body1-font)">
			<h1 omni-typography variant="h4">omnifront UI: autocomplete</h1>

			<section [style]="section">
				<h2 [style]="h2">Variants</h2>
				<div [style]="row">
					<omni-autocomplete label="Fruit" [options]="fruits" [getOptionDisabled]="soldOut" helperText="Banana is sold out" [open]="listOpen()" (openChange)="listOpen() === undefined || listOpen.set($event)" />
					<omni-autocomplete label="Filled" variant="filled" [options]="fruits" defaultValue="Cherry" />
					<omni-autocomplete label="Standard" variant="standard" [options]="fruits" />
					<omni-autocomplete label="Small" size="small" [options]="fruits" defaultValue="Date" />
					<omni-autocomplete label="Error" error helperText="Pick one" [options]="fruits" />
					<omni-autocomplete label="Disabled" disabled [options]="fruits" defaultValue="Fig" />
				</div>
			</section>

			<section [style]="section">
				<h2 [style]="h2">Groups, long lists and free text</h2>
				<div [style]="row">
					<omni-autocomplete label="City" [options]="cities" [groupBy]="country" [open]="groupsOpen()" (openChange)="groupsOpen() === undefined || groupsOpen.set($event)" />
					<omni-autocomplete label="Number" [options]="numbered" />
					<omni-autocomplete label="Anything" freeSolo [options]="fruits" placeholder="Type and press Enter" />
				</div>
			</section>

			<section [style]="section">
				<h2 [style]="h2">Several values</h2>
				<omni-autocomplete label="Basket" multiple fullWidth disableCloseOnSelect [options]="fruits" [defaultValue]="basket" />
				<omni-autocomplete label="Filled basket" variant="filled" multiple fullWidth [options]="fruits" [defaultValue]="filledBasket" />
			</section>
		</main>
	`,
})
export class AutocompletePageComponent {
	readonly fruits = ["Apple", "Banana", "Cherry", "Date", "Elderberry", "Fig"]
	readonly numbered = Array.from({ length: 30 }, (_, i) => `Item ${String(i + 1).padStart(2, "0")}`)
	readonly cities: City[] = [
		{ label: "Bergen", country: "Norway" },
		{ label: "Oslo", country: "Norway" },
		{ label: "Porto", country: "Portugal" },
		{ label: "Lisbon", country: "Portugal" },
	]
	readonly basket = ["Apple", "Cherry"]
	readonly filledBasket = ["Fig"]
	readonly row = "display: flex; gap: 16px; flex-wrap: wrap; align-items: flex-start"
	readonly h2 = "font: var(--omni-typography-h6-font); margin: 0"
	readonly section = "display: grid; gap: 16px"
	/** Controlled only when the URL asks for an open list; `undefined` leaves it to the component. */
	readonly listOpen = signal<boolean | undefined>(start === "list" ? true : undefined)
	readonly groupsOpen = signal<boolean | undefined>(start === "groups" ? true : undefined)
	readonly country = (c: City) => c.country
	readonly soldOut = (f: string) => f === "Banana"
}
