<script setup lang="ts">
import { Button, ClickAwayListener, Collapse, Fade, Grow, Modal, Paper, Popper, Slide, Typography, Zoom } from "@omnifront/ui-vue"
import { onMounted, ref } from "vue"

// Wave 4b ("overlay utilities"). The same page exists for React and Angular; ?view=overlay shows it.
const start = new URLSearchParams(location.search).get("open")
const section = "display: grid; gap: 16px"
const h2 = "font: var(--omni-typography-h6-font); margin: 0"
const row = "display: flex; gap: 16px; flex-wrap: wrap; align-items: flex-start"
const card = "padding: 16px; width: 160px"

const shown = ref(start !== "closed")
const modal = ref(start === "modal")
const anchor = ref<HTMLElement | null>(null)
const panel = ref(false)
onMounted(() => {
	if (start === "popper") anchor.value = document.getElementById("popper-button")
})
const toggle = (event: Event) => (anchor.value = anchor.value ? null : (event.currentTarget as HTMLElement))
</script>

<template>
	<main style="max-width: 880px; margin: 0 auto; padding: 24px; display: grid; gap: 32px; color: var(--omni-palette-text-primary); font: var(--omni-typography-body1-font)">
		<Typography variant="h4" component="h1">omnifront UI: overlay utilities</Typography>

		<section :style="section">
			<h2 :style="h2">Transitions</h2>
			<div :style="row">
				<Button variant="outlined" @click="shown = !shown">Toggle transitions</Button>
			</div>
			<div :style="row">
				<Fade :in="shown" :timeout="400"><Paper :style="card"><Button size="small">Inside fade</Button></Paper></Fade>
				<Grow :in="shown" :timeout="400"><Paper :style="card">Grow</Paper></Grow>
				<Zoom :in="shown" :timeout="400"><Paper :style="card">Zoom</Paper></Zoom>
				<Slide :in="shown" :timeout="400" direction="up"><Paper :style="card">Slide</Paper></Slide>
			</div>
			<Collapse :in="shown" :timeout="400"><Paper variant="outlined" style="padding: 16px; height: 120px; box-sizing: border-box">Collapse</Paper></Collapse>
			<Collapse :in="shown" :timeout="400" :collapsed-size="24"><div style="height: 96px">A collapse that keeps its first line</div></Collapse>
			<div>
				<Collapse :in="shown" :timeout="400" orientation="horizontal"><div style="width: 240px; padding: 8px 0; white-space: nowrap">Sideways collapse</div></Collapse>
			</div>
		</section>

		<section :style="section">
			<h2 :style="h2">Modal, Popper and ClickAwayListener</h2>
			<div :style="row">
				<Button variant="outlined" @click="modal = true">Open modal</Button>
				<Button variant="outlined" id="popper-button" @click="toggle">Toggle popper</Button>
				<Button variant="outlined" @click="panel = true">Open panel</Button>
			</div>
			<Modal v-model:open="modal" role="dialog" aria-label="Share">
				<Paper :elevation="8" style="padding: 24px; display: flex; gap: 8px">
					<Button>Copy link</Button>
					<Button variant="contained" @click="modal = false">Close</Button>
				</Paper>
			</Modal>
			<Popper :open="anchor !== null" :anchor-el="anchor" placement="bottom-start" :offset="8">
				<Paper :elevation="4" style="padding: 16px">Popper body</Paper>
			</Popper>
			<ClickAwayListener v-if="panel" @click-away="panel = false">
				<Paper variant="outlined" style="padding: 16px; width: 240px" id="panel">
					<Button size="small">Inside panel</Button>
				</Paper>
			</ClickAwayListener>
		</section>
	</main>
</template>
