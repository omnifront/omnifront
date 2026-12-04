<script setup lang="ts">
import { Autocomplete, Typography } from "@omnifront/ui-vue"

// Wave 4c. The same page exists for React and Angular; ?view=autocomplete shows it.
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
const row = "display: flex; gap: 16px; flex-wrap: wrap; align-items: flex-start"
const h2 = "font: var(--omni-typography-h6-font); margin: 0"
const section = "display: grid; gap: 16px"
</script>

<template>
	<main style="max-width: 880px; margin: 0 auto; padding: 24px; display: grid; gap: 32px; color: var(--omni-palette-text-primary); font: var(--omni-typography-body1-font)">
		<Typography variant="h4" component="h1">omnifront UI: autocomplete</Typography>

		<section :style="section">
			<h2 :style="h2">Variants</h2>
			<div :style="row">
				<Autocomplete label="Fruit" :options="fruits" :get-option-disabled="soldOut" helper-text="Banana is sold out" :default-open="start === 'list'" />
				<Autocomplete label="Filled" variant="filled" :options="fruits" default-value="Cherry" />
				<Autocomplete label="Standard" variant="standard" :options="fruits" />
				<Autocomplete label="Small" size="small" :options="fruits" default-value="Date" />
				<Autocomplete label="Error" error helper-text="Pick one" :options="fruits" />
				<Autocomplete label="Disabled" disabled :options="fruits" default-value="Fig" />
			</div>
		</section>

		<section :style="section">
			<h2 :style="h2">Groups, long lists and free text</h2>
			<div :style="row">
				<Autocomplete label="City" :options="cities" :group-by="country" :default-open="start === 'groups'" />
				<Autocomplete label="Number" :options="numbered" />
				<Autocomplete label="Anything" free-solo :options="fruits" placeholder="Type and press Enter" />
			</div>
		</section>

		<section :style="section">
			<h2 :style="h2">Several values</h2>
			<Autocomplete label="Basket" multiple full-width disable-close-on-select :options="fruits" :default-value="['Apple', 'Cherry']" />
			<Autocomplete label="Filled basket" variant="filled" multiple full-width :options="fruits" :default-value="['Fig']" />
		</section>
	</main>
</template>
