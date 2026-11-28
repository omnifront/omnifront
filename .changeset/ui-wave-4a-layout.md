---
"@omnifront/ui": minor
"@omnifront/ui-react": minor
"@omnifront/ui-vue": minor
"@omnifront/ui-angular": minor
---

Wave 4a of the UI kit (ADR-0014), "layout", in React, Vue and Angular: Box (system props, also per breakpoint), Container, Grid (12-column CSS grid), Stack, ImageList (`standard`, `quilted`, `masonry`, `woven`) with ImageListItem and ImageListItemBar, NoSsr, and `useMediaQuery` (`injectMediaQuery` in Angular). `@omnifront/ui` adds the `createMediaQuery` machine, `boxPart`, `containerPart`, `gridPart`, `stackPart` and the image list parts, `extractSystemProps`, `layoutCss` (the media queries for custom breakpoints) and `layout.css`.
