import { Autocomplete, Typography } from "@omnifront/ui-react"

// Wave 4c. The same page exists for Vue and Angular; ?view=autocomplete shows it.
const start = new URLSearchParams(location.search).get("open")
const fruits = ["Apple", "Banana", "Cherry", "Date", "Elderberry", "Fig"]
const numbered = Array.from({ length: 30 }, (_, i) => `Item ${String(i + 1).padStart(2, "0")}`)
interface City { label: string; country: string }
const cities: City[] = [
	{ label: "Bergen", country: "Norway" },
	{ label: "Oslo", country: "Norway" },
	{ label: "Porto", country: "Portugal" },
	{ label: "Lisbon", country: "Portugal" },
]
const country = (c: City) => c.country
const soldOut = (f: string) => f === "Banana"
const row = { display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" } as const
const h2 = { font: "var(--omni-typography-h6-font)", margin: 0 } as const
const section = { display: "grid", gap: 16 } as const

export function AutocompletePage() {
	return (
		<main style={{ maxWidth: 880, margin: "0 auto", padding: 24, display: "grid", gap: 32, color: "var(--omni-palette-text-primary)", font: "var(--omni-typography-body1-font)" }}>
			<Typography variant="h4" component="h1">omnifront UI: autocomplete</Typography>

			<section style={section}>
				<h2 style={h2}>Variants</h2>
				<div style={row}>
					<Autocomplete label="Fruit" options={fruits} getOptionDisabled={soldOut} helperText="Banana is sold out" defaultOpen={start === "list"} />
					<Autocomplete label="Filled" variant="filled" options={fruits} defaultValue="Cherry" />
					<Autocomplete label="Standard" variant="standard" options={fruits} />
					<Autocomplete label="Small" size="small" options={fruits} defaultValue="Date" />
					<Autocomplete label="Error" error helperText="Pick one" options={fruits} />
					<Autocomplete label="Disabled" disabled options={fruits} defaultValue="Fig" />
				</div>
			</section>

			<section style={section}>
				<h2 style={h2}>Groups, long lists and free text</h2>
				<div style={row}>
					<Autocomplete label="City" options={cities} groupBy={country} defaultOpen={start === "groups"} />
					<Autocomplete label="Number" options={numbered} />
					<Autocomplete label="Anything" freeSolo options={fruits} placeholder="Type and press Enter" />
				</div>
			</section>

			<section style={section}>
				<h2 style={h2}>Several values</h2>
				<Autocomplete label="Basket" multiple fullWidth disableCloseOnSelect options={fruits} defaultValue={["Apple", "Cherry"]} />
				<Autocomplete label="Filled basket" variant="filled" multiple fullWidth options={fruits} defaultValue={["Fig"]} />
			</section>
		</main>
	)
}
