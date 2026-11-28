import { Box, Container, Grid, IconButton, ImageList, ImageListItem, ImageListItemBar, NoSsr, Paper, Stack, SvgIcon, Typography, useMediaQuery } from "@omnifront/ui-react"

// Wave 4a ("layout"). The same page exists for Vue and Angular; ?view=layout shows it.

/** A plain coloured picture, the same in the three examples, so no file or network is needed. */
const swatch = (color: string, width = 200, height = 200) =>
	`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${color}"/></svg>`)}`
const colors = ["#1565c0", "#2e7d32", "#c62828", "#6a1b9a", "#ef6c00", "#00838f"]
const info = "M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"
const section = { display: "grid", gap: 16 } as const
const h2 = { font: "var(--omni-typography-h6-font)", margin: 0 } as const
const cell = { padding: 8, textAlign: "center" } as const

const Cell = ({ children }: { children: string }) => (
	<Paper variant="outlined" style={cell}>
		{children}
	</Paper>
)

export function Layout() {
	const wide = useMediaQuery((theme) => theme.breakpoints.up("md"))
	return (
		<main style={{ maxWidth: 880, margin: "0 auto", padding: 24, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 32, color: "var(--omni-palette-text-primary)", font: "var(--omni-typography-body1-font)" }}>
			<Typography variant="h4" component="h1">omnifront UI: layout</Typography>

			<section style={section}>
				<h2 style={h2}>Box</h2>
				<div>
					<Box id="box-padded" p={2} bgcolor="primary.main" color="primary.contrastText">Padded box</Box>
					<Box id="box-wide" display={{ xs: "none", md: "block" }} p={1}>Wide screens only</Box>
					<Box id="box-half" width={0.5} mx="auto" mt={1} p={{ xs: 1, md: 3 }} bgcolor="background.paper">Half width, centred</Box>
				</div>
			</section>

			<section style={section}>
				<h2 style={h2}>Container</h2>
				<Container id="container" maxWidth="sm">
					<Cell>Container sm</Cell>
				</Container>
			</section>

			<section style={section}>
				<h2 style={h2}>Grid</h2>
				<Grid id="grid" container spacing={2}>
					<Grid id="g-a" size={{ xs: 12, md: 6 }}><Cell>A</Cell></Grid>
					<Grid id="g-b" size={{ xs: 12, md: 6 }}><Cell>B</Cell></Grid>
					<Grid id="g-c" size={{ xs: 6, md: 3 }} offset={{ md: 3 }}><Cell>C</Cell></Grid>
					<Grid id="g-d" size={{ xs: 6, md: 3 }}><Cell>D</Cell></Grid>
					<Grid id="g-e" size={12}>
						<Grid id="nested" container spacing={1}>
							<Grid id="g-e1" size={6}><Cell>E1</Cell></Grid>
							<Grid id="g-e2" size={6}><Cell>E2</Cell></Grid>
						</Grid>
					</Grid>
					<Grid id="g-f"><Cell>No size</Cell></Grid>
					<Grid id="g-g" size={{ md: 4 }}><Cell>Sized from md</Cell></Grid>
				</Grid>
			</section>

			<section style={section}>
				<h2 style={h2}>Stack</h2>
				<Stack id="stack-responsive" direction={{ xs: "column", sm: "row" }} spacing={2}>
					<Cell>One</Cell>
					<Cell>Two</Cell>
					<Cell>Three</Cell>
				</Stack>
				<Stack id="stack-column" spacing={1} divider>
					<span>Inbox</span>
					<span>Drafts</span>
					<span>Trash</span>
				</Stack>
				<Stack id="stack-row" direction="row" spacing={2} divider>
					<span>Cut</span>
					<span>Copy</span>
					<span>Paste</span>
				</Stack>
			</section>

			<section style={section}>
				<h2 style={h2}>ImageList</h2>
				<ImageList id="images-standard" cols={3} gap={8} rowHeight={120} aria-label="Standard">
					{colors.slice(0, 3).map((color, i) => (
						<ImageListItem key={color}>
							<img src={swatch(color)} alt={`Swatch ${i + 1}`} />
							<ImageListItemBar
								title={`Swatch ${i + 1}`}
								subtitle={color}
								position={i === 2 ? "below" : "bottom"}
								actionIcon={
									i === 0 ? (
										<IconButton aria-label="About swatch 1" color="inherit">
											<SvgIcon>
												<path d={info} />
											</SvgIcon>
										</IconButton>
									) : undefined
								}
							/>
						</ImageListItem>
					))}
				</ImageList>
				<ImageList id="images-quilted" variant="quilted" cols={4} gap={4} rowHeight={80} aria-label="Quilted">
					<ImageListItem cols={2} rows={2}><img src={swatch(colors[0]!)} alt="Large" /></ImageListItem>
					<ImageListItem><img src={swatch(colors[1]!)} alt="Small one" /></ImageListItem>
					<ImageListItem><img src={swatch(colors[2]!)} alt="Small two" /></ImageListItem>
					<ImageListItem cols={2}><img src={swatch(colors[3]!)} alt="Broad" /></ImageListItem>
				</ImageList>
				<ImageList id="images-masonry" variant="masonry" cols={3} gap={8} aria-label="Masonry">
					{[120, 200, 90, 160, 110, 180].map((height, i) => (
						<ImageListItem key={height}><img src={swatch(colors[i]!, 200, height)} alt={`Tile ${i + 1}`} /></ImageListItem>
					))}
				</ImageList>
				<ImageList id="images-woven" variant="woven" cols={4} gap={8} aria-label="Woven">
					{colors.slice(0, 4).map((color, i) => (
						<ImageListItem key={color}><img src={swatch(color)} alt={`Weave ${i + 1}`} /></ImageListItem>
					))}
				</ImageList>
			</section>

			<section style={section}>
				<h2 style={h2}>NoSsr and useMediaQuery</h2>
				<NoSsr fallback={<p id="nossr">Waiting for the browser</p>}>
					<p id="nossr">Rendered in the browser</p>
				</NoSsr>
				<p id="media">{wide ? "Wide viewport" : "Narrow viewport"}</p>
			</section>
		</main>
	)
}
