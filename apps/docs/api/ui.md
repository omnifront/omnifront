# @omnifront/ui

The framework-free core of the UI kit: a Material-style theme, behaviour machines, DOM utilities and static CSS. About 13.5 KB gzipped (`@omnifront/ui/position` adds floating-ui, about 6.9 KB, and is only loaded by Menu). See the [UI guide](/guide/ui).

CSS entries: `@omnifront/ui/styles.css` (tokens, baseline and every component), or `tokens.css`, `baseline.css`, `button.css`, `text-field.css`, `dialog.css`, `menu.css`, `tabs.css`, `typography.css`, `paper.css`, `list.css`, `table.css`, `chip.css`, `tooltip.css`, `accordion.css`, ... separately (one file per component).

## Theme

### `createTheme`

```ts
createTheme(options?: ThemeOptions): Theme
```

Pass only what you change. `palette` (colours are completed from `main`), `colorSchemes` (`{ light, dark }` overrides for one scheme), `typography`, `spacing` (px, default 8), `breakpoints`, `shape`, `shadows`, `transitions`, `zIndex`, `direction`, `components` (`{ OmniButton: { defaultProps } }`). Both colour schemes are always built; `palette.mode` only picks which one is `theme.palette`.

The result has `palette`, `colorSchemes`, `typography`, `spacing(...factors)`, `breakpoints` (`up`, `down`, `between`, `only`), `shape`, `shadows` (25 entries), `transitions` (`create`), `zIndex`, `direction`, `components`.

### `createPalette`

`createPalette(options?)` builds one scheme's palette. `contrastThreshold` defaults to **4.5** (WCAG AA), where MUI uses 3: it only changes which colours get dark instead of white label text (light `warning` and `info`, dark `error`).

### `createTypography`

`createTypography(options?)`: the Material 2 type scale. `typographyVariants` is the list of variant names (`h1` to `h6`, `subtitle1`, `subtitle2`, `body1`, `body2`, `button`, `caption`, `overline`).

### `resolveProps`

`resolveProps(theme, name, props)`: `theme.components[name].defaultProps` under the props that were given (`undefined` counts as not given). Adapters call it for you.

### `themeToCss`

```ts
themeToCss(theme: Theme, options?: { selector?: string }): string
```

The theme as CSS custom properties (`--omni-palette-primary-main`, `--omni-spacing`, ...). The light palette and the shared tokens go on `selector` (default `:root`); the dark palette applies where the same element has `data-omni-color-scheme="dark"`, or `="system"` while the OS prefers dark. No attribute means light.

### `applyTheme`

`applyTheme(theme, element)`: set the variables (light palette) on one element.

### `COLOR_SCHEME_ATTRIBUTE`

`"data-omni-color-scheme"`. `THEME_ATTRIBUTE` is `"data-omni-theme"`, the attribute that scopes a provider's variables (portals copy it).

### `createColorSchemeStore`

```ts
createColorSchemeStore({ defaultMode?, storageKey?, target? }): Store<ColorSchemeState> & { restore(): void }
```

The user's choice (`light`, `dark`, `system`) as a normal [store](/api/store): read it with `useStore` / `injectStore`. `setMode` also writes `data-omni-color-scheme` on `target()` and saves to `localStorage` under `storageKey`. Call `restore()` after mount to apply a saved choice (hydration-safe). `ColorSchemeState` is `{ mode, setMode }`; `ColorSchemeStoreOptions` is the options type.

### `colorSchemeScript`

`colorSchemeScript({ storageKey, defaultMode? })` returns a small script for an inline `<script>` in `<head>`: it sets the attribute on `<html>` before the first paint.

### Colour helpers

`alpha` (`alpha(color, opacity)`), `darken` and `lighten` (`(color, coefficient)`), `getLuminance` (`(color)`) and `getContrastRatio` (`(a, b)`, 1 to 21): for `#hex`, `rgb()` and `rgba()` strings.

## Machines

A machine is a `Subscribable` (ADR-0001) for one interactive component. `setProps(props)` feeds it the latest props (controlled or not); `connect()` returns a `Part` (`{ attrs, on }`) for each element; `attach(...)` runs the DOM side (focus, scroll lock, positioning) after mount and returns its cleanup; `dispose()` stops timers.

### `Machine`

The base class: `subscribe`, `getSnapshot`, `getServerSnapshot`, `setProps(props, { silent? })`, `flush()` (tell listeners about a silent update), `dispose()`. `OpenMachine` adds open, closing and closed handling (with an exit delay on the injectable scheduler) for Dialog and Menu: `show()`, `hide(reason, event)`, `toggle()`. `OpenProps` / `OpenState` are its props and state types, `CloseReason` the reason union (`escapeKeyDown`, `backdropClick`, `outsidePress`, `select`, `tab`, `closeButton`, `trigger`, `programmatic`).

### `part`

`part(attrs?, on?)` builds a `Part`. `Attrs` is its attribute map (DOM names; `aria-*` and `data-*` are strings, real boolean attributes are booleans) and `Handlers` maps lowercase DOM event names to handlers. Adapters turn a `Part` into props (`class` to `className`, `keydown` to `onKeyDown`, ...).

### `createDialog`

`createDialog(props): Dialog`. Props (`DialogProps`): `id`, `open` / `defaultOpen` / `onOpenChange(open, reason, event)`, `role`, `label`, `closeOnEscape`, `closeOnBackdropClick`, `modal`, `exitDuration` (default 195 ms), `scheduler`. State (`DialogState`): `open`, `mounted`, `status`, `id`. `connect()` gives `DialogParts` (`container`, `backdrop`, `content`, `title`, `description`, `closeTrigger`). `attach({ content, container })` (`DialogElements`) moves focus in, traps it, locks scroll, hides the rest of the page from screen readers and restores everything on cleanup. `Dialog` is the class it returns.

### `createMenu`

`createMenu(props): Menu` (`Menu` is the class). Props (`MenuProps`): the open props plus `id` and `autoFocus`; `exitDuration` defaults to 120 ms. State (`MenuState`): `open`, `mounted`, `status`, `id`. `connect()` returns `trigger`, `content` and `separator`; `item(options)` (`MenuItemOptions`: `disabled`, `closeOnSelect`, `onSelect`) returns one item's part. `attach({ content, anchor, position })` (`MenuElements`) focuses the first item and closes on a press outside; pass `autoPosition` as `position`. Arrow keys, Home, End and type-ahead move real focus; Enter and Space click the item; Escape and Tab close.

### `createTabs`

`createTabs(props): Tabs` (`Tabs` is the class). Props (`TabsProps`): `id`, `value` / `defaultValue` / `onValueChange(value, event)`, `orientation`, `selectionFollowsFocus`. State (`TabsState`): `id`, `value`, `orientation`. `connect()` returns `root` and `list`; `tab(value, options)` (`TabOptions`) and `panel(value)` return per-tab parts; `select(value)`; `attach(listElement)` keeps the indicator variables `--omni-tabs-indicator-start` and `--omni-tabs-indicator-size` up to date.

### `createSelect`

`createSelect(props): Select` (`Select` is the class): a select, that is a `combobox` that opens a `listbox`. Props (`SelectProps`): `id`, `options` (a list of `SelectItem`: a `SelectOption`, `{ value, label, disabled? }`, or a `SelectGroup`, `{ label, options }`; groups do not nest), `value` / `defaultValue` / `onValueChange(value, event)`, `open` / `defaultOpen` / `onOpenChange(open, reason, event)`, `disabled`, `exitDuration` (default 120 ms). Use the same `id` as the field machine so the label links up. `""` as a value means nothing is selected. State (`SelectState`): `open`, `mounted`, `status`, `id`, `value`, `label` (the selected option's label, or `""`), `filled`, `disabled`. `group(index)` returns the `Part`s of the group at that place in `options`: `root` (`role="presentation"`), `label` (the heading) and `list` (`role="group"`, named by the heading). Each option carries its `label` in `data-label`, which type-ahead matches, so an option can show more than its label. `isSelectGroup` (is this item a group?) and `flattenOptions` (every option in display order) are the helpers the adapters use.

`connect()` returns `trigger` and `listbox`. The trigger carries `role="combobox"`, `aria-expanded`, `aria-controls` and `aria-labelledby` (the label, then its own text), and opens on click, Enter, Space and the arrows. `option(option)` returns one option's part (`role="option"`, `aria-selected`, click chooses). `choose(value)` chooses and closes. `attach({ content, trigger, position })` (`SelectElements`) focuses the selected option (else the first), closes on a press outside, and gives focus back to the trigger. In the list the arrows, Home, End and type-ahead move real focus, Enter and Space choose, Escape and Tab close.

### `mergeParts`

`mergeParts(...parts): Part`: combine parts for one element (a select's trigger is both a field control and a combobox). Later attributes win; handlers for the same event all run, in order.

### `createCheckbox`

`createCheckbox(props): Checkbox` (`Checkbox` is the class): the state of a checkbox. The control is a real `<input type="checkbox">`, so the keyboard, focus, forms and assistive technology are the browser's own; the machine decides what is checked and what to tell the listener. Props (`CheckboxProps`): `id`, `checked` / `defaultChecked` / `onCheckedChange(checked, event)`, `indeterminate`, `disabled`, `required`, `error`. State (`CheckboxState`): `id`, `checked`, `indeterminate`, `disabled`. `connect()` returns `input` (the input's attributes and `change` handler); `change(checked)` is what the handler calls. `indeterminate` has no HTML attribute: set `input.indeterminate = state.indeterminate` after every render. `role: "switch"` makes the same native checkbox a switch for assistive technology (the Switch component uses it).

### `createRadioGroup`

`createRadioGroup(props): RadioGroup` (`RadioGroup` is the class): a group of radios, one value chosen at a time. Each radio is a real `<input type="radio">` with the group's `name`, so arrow keys moving the choice and Tab leaving the group are the browser's own. Props (`RadioGroupProps`): `id`, `name` (defaults to `id`), `value` / `defaultValue` / `onValueChange(value, event)`, `disabled`, `required`, `error`, `hasLabel`, `hasHelper`, `row`. State (`RadioGroupState`): `id`, `name`, `value`, `disabled`. `connect()` returns the group's `group`, `label`, `items` and `helper` parts (see `formGroupParts`); `radio(value, options)` (`RadioOptions`: `disabled`) returns one radio's input part; `choose(value)` is what its `change` handler calls.

### `formGroupParts`

`formGroupParts(options: FormGroupOptions): { group, label, items, helper }`: attributes for a `<fieldset>` with a `<legend>` label and helper text (a group of related controls). `FormGroupOptions`: `id`, `role` (`group` or `radiogroup`), `hasLabel`, `hasHelper`, `error`, `disabled`, `row`. No state of its own, so it is a function, not a machine.

### `createField`

`createField(props): Field` (`Field` is the class): the state of a text field. Props (`FieldProps`): `id`, `disabled`, `error`, `required`, `readOnly`, `filled`, `defaultFilled`, `alwaysShrink`, `hasHelper`. State (`FieldState`): `focused`, `filled`, `shrink`, and the flags. `connect()` returns `root`, `label`, `input`, `helper` and `fieldset`, and `trigger`: the state for a control that is not an `<input>` (a select's combobox).

### `buttonPart`

`buttonPart(options?: ButtonOptions): Part`: attributes for a Button (a button has no state of its own, so there is no machine). `ButtonVariant` is `text`, `outlined` or `contained`; `ButtonColor` is `inherit`, `primary`, `secondary`, `success`, `error`, `info` or `warning`; `ButtonSize` is `small`, `medium` or `large`. `ButtonOptions` also takes `fullWidth`, `disableElevation`, `disabled`, `loading`, `as` and `type`.

### `createSlider`

`createSlider(props): Slider` (`Slider` is the class): one value between `min` and `max` in `step`s. The control is a real `<input type="range">`, so dragging, the arrow keys, Home, End, Page Up and Page Down, forms and assistive technology are the browser's own; the machine keeps the value in range and tells the component where the thumb is. Props (`SliderProps`): `id`, `value` / `defaultValue` / `onValueChange(value, event)`, `min` (0), `max` (100), `step` (1), `disabled`, `orientation` (`horizontal` or `vertical`). With `range` there are two thumbs, each its own native input (the first has the `id`, the second `<id>-end`): use `values` / `defaultValues` / `onValuesChange([lower, upper], event)` instead; the lower thumb cannot pass the upper one. State (`SliderState`): `id`, `value` (the lower one for a range), `min`, `max`, `step`, `percent` (0 to 100, where the last thumb is), `start` (0 to 100, where the filled part begins: `0`, or the lower thumb), `disabled`, `range`, `values`, `orientation`. `connect()` returns `input` (the first thumb) and `inputs` (both, for a range); `changeAt(index, value, event)` is what a range thumb's handler calls and returns the value the thumb ended with, so the native control can be put back when it was stopped. When both thumbs share a value past the middle the lower one gets `data-front` so it can still be grabbed.

### `createRating`

`createRating(props): Rating` (`Rating` is the class): a star rating made of native radios (so the arrow keys, Tab and forms work natively) plus a clear radio. Props (`RatingProps`): `id`, `name`, `value` / `defaultValue` / `onValueChange(value, event)` (`0` means no rating), `max` (5), `precision` (`1`, `0.5` or `0.25`), `label`, `readOnly`, `disabled`. State (`RatingState`): `value`, `max`, `precision`, `hover` (the value under the pointer), `focused`, `readOnly`, `disabled`. `stars()` returns what to draw: a list of `RatingStar` (`fill`: how much of the star is filled, and its `radios`, a list of `RatingRadio`). A read-only rating is `role="img"` named "Rating: 3 out of 5"; an interactive one is a `radiogroup`.

### `createToggleGroup`

`createToggleGroup(props): ToggleGroup` (`ToggleGroup` is the class): which buttons of a group are pressed. Props (`ToggleGroupProps`): `id`, `value` / `defaultValue` (a list of values) / `onValueChange(value, event)`, `exclusive` (at most one; pressing it again unpresses it), `disabled`, `orientation`. State (`ToggleGroupState`): `id`, `value`, `exclusive`, `disabled`, `orientation`. `item(value, options?: ToggleItemOptions)` returns the `Part` for one button (`aria-pressed`, `data-selected`, the click handler; its options are `ToggleItemOptions`); a group is `role="group"`, so the buttons keep their Tab order.

### `iconButtonPart`, `fabPart`, `toggleButtonPart`

`iconButtonPart(options?: IconButtonOptions): Part`, `fabPart(options?: FabOptions): Part` and `toggleButtonPart(options?: ToggleButtonOptions): Part`: attributes for an icon button (`IconButtonColor` is the `ButtonColor`s plus `default`; also `size`, `edge`, `disabled`, `as`, `type`), a floating action button (`variant`: `circular` or `extended`; also `color`, `size`, `disabled`, `as`, `type`) and a toggle button (`selected`, `color`, `size`, `disabled`, `as`, `type`). Their options are `IconButtonOptions`, `FabOptions` and `ToggleButtonOptions`. Like `buttonPart` they have no state of their own.

## DOM utilities

Browser only; call them after mount.

| | |
|---|---|
| `createIdGenerator` | `(prefix?)`: a counter-based id source for frameworks with no `useId`. |
| `getTabbables` | `(root)`: the elements Tab can reach inside `root`, in order. |
| `focusInside` | `(root)`: focus `[autofocus]`, else the first tabbable, else `root`. |
| `trapFocus` | `(root, isActive?)`: keep Tab and focus inside `root`. Returns the cleanup. |
| `lockScroll` | `(document?)`: counted page scroll lock. Returns the release function. |
| `pushLayer` | `()`: register an open overlay; `isTop()` says whether it is the top-most. `Layer` is the result type. |
| `hideOthers` | `(keep)`: `aria-hidden` on every other top-level element. Returns the cleanup. |
| `createPortalRoot` | `(attributes?)`: a `div[data-omni-portal]` at the end of `<body>`. `PortalRoot` is the result type. |
| `attachRipple` | `(element, { centered? })`: the Material touch ripple. Returns the cleanup. |

### `displayPart`

`displayPart(className, data?, extra?): Part`: a class and `data-*` attributes (`true` becomes an empty attribute, `false` and `undefined` are left out, camelCase becomes kebab-case). It is how the stateless pieces of wave 2 (Card header and content, List, Table, Toolbar, ...) get their attributes, and what you use for your own element that should look like one of them. The named functions below do the same for the pieces with a few more rules.

### `typographyPart`, `typographyTag`

`typographyPart(options?: TypographyPartOptions): Part` (the options are exported as `TypographyPartOptions`; `TypographyOptions` is the theme's own option type): `variant` (`TypographyVariantName`: `h1` to `h6`, `subtitle1`, `subtitle2`, `body1`, `body2`, `caption`, `overline`, `button`, `inherit`), `align`, `color` (`TypographyColor`: the palette colours and `text.primary`, `text.secondary`, `text.disabled`), `gutterBottom`, `noWrap`, `paragraph`. `typographyTag(variant?, paragraph?)` is the element a variant is drawn with by default (`h1` to `h6`; `h6` for the subtitles; `p` for body text; `span` for `caption`, `overline` and `button`).

### `paperPart`, `cardPart`

`paperPart(options?: PaperOptions): Part` (`PaperOptions`): `elevation` (0 to 24, default 1), `variant` (`elevation` or `outlined`), `square`. `cardPart(options?: CardOptions): Part` (`CardOptions`) is a Paper with the `omni-card` class (`variant`, `raised` for elevation 8).

### `dividerPart`

`dividerPart(options?: DividerOptions): Part` (`DividerOptions`): `orientation`, `variant` (`fullWidth`, `inset`, `middle`), `flexItem`, `textAlign`, `withText`, `as` (`hr`, `li` or `div`). A `div` with text is `role="separator"`; an `li` in a list is `aria-hidden` (a line, not an item: a list may only own list items); an `hr` needs nothing.

### `avatarPart`, `badgeMarkPart`, `badgeState`

`avatarPart(options?: AvatarOptions): Part` (`AvatarOptions`) (`variant`: `circular`, `rounded`, `square`). `badgeMarkPart(options: BadgeOptions): Part` is the number or dot of a Badge: `badgeContent`, `max` (default 99; `120` shows `99+`), `showZero`, `variant` (`standard` or `dot`), `invisible`, `color`, `anchorOrigin` (`{ vertical, horizontal }`), `overlap` (`rectangular` or `circular`). `badgeState(options): BadgeState` says what it shows: `{ text, invisible }` (the `BadgeState` type); the options are `BadgeOptions`.

### `svgIconPart`, `ICON_PATHS`

`svgIconPart(options?: SvgIconOptions): Part` (`SvgIconOptions`) for an `<svg>`: `fontSize` (`small`, `medium`, `large`, `inherit`), `color`, `viewBox`, and `titleAccess` (gives it `role="img"` and that name; without it the icon is `aria-hidden`). `ICON_PATHS` holds the three Material icon paths the components draw themselves (`cancel`, `expandMore`, `person`), 24px grid.

### `appBarPart`

`appBarPart(options?: AppBarOptions): Part` (`AppBarOptions`) for a `<header>`: `position` (`fixed` by default, `absolute`, `sticky`, `static`, `relative`), `color` (`primary`, `secondary`, `default`, `transparent`, `inherit`), `elevation` (default 4).

### `createChip`

`createChip(props?): Chip` (`Chip` is the class): the keyboard and role handling of a chip. Props (`ChipProps`): `clickable`, `deletable`, `disabled`, `onDelete(event)`. State (`ChipState`): `clickable`, `deletable`, `disabled`. `connect()` returns `ChipParts`: `root` (a clickable chip is `role="button"` in the Tab order; Enter presses it, Space presses it on key up like a native button; Backspace or Delete call `onDelete`; Escape blurs; `aria-disabled` when disabled) and `deleteIcon` (a click deletes and does not also press the chip). Pressing means calling `click()` on the element, so the caller's own click handler is the one that runs.

### `createAccordion`

`createAccordion(props): Accordion` (`Accordion` is the class): one collapsible section. Props (`AccordionProps`): `id`, `expanded` / `defaultExpanded` / `onExpandedChange(expanded, event)`, `disabled`. State (`AccordionState`): `id`, `expanded`, `disabled`. `toggle(event?)`. `connect()` returns `AccordionParts`: `root` (`data-state`), `trigger` (a `<button>` with `aria-expanded` and `aria-controls`), `region` (`role="region"` named by the trigger). The region stays in the DOM and is hidden by CSS (`visibility`, after the height has shrunk), so it needs no timer and works the same on the server.

### `createTooltip`

`createTooltip(props): Tooltip` (`Tooltip` is the class): a hint for an element. Props (`TooltipProps`): `id`, `open` / `defaultOpen` / `onOpenChange(open, reason, event)`, `enterDelay` (default 100 ms; keyboard focus opens at once), `leaveDelay` (default 0), `disabled`, `disableInteractive`, `exitDuration`, `scheduler`. State (`TooltipState`): `open`, `mounted`, `status`, `id`; render the tooltip while `mounted`. `connect()` returns `{ tooltip }` (`role="tooltip"`, `id`, `data-state`; while the pointer is on it the close is cancelled). `attachTrigger(element)` wires the trigger (pointer enter and leave, focus and blur; touch is ignored; focus from a mouse click does not count) and keeps its `aria-describedby` in step with the state; it returns the cleanup. `attach({ trigger, tooltip, position })` (`TooltipElements`) places the tooltip (`position` is usually `autoPosition` from `@omnifront/ui/position`) and closes it on Escape wherever the focus is. The pointer gets one tick of grace when it leaves the trigger even with `leaveDelay` 0, so a move onto the tooltip does not close it.

### `attachAutosize`

`attachAutosize(textarea, options?: () => AutosizeOptions): { update(), destroy() }`: makes a `<textarea>` grow and shrink with its text between `minRows` (default 1) and `maxRows` (default no limit; past it the text area scrolls). Call `update()` after a value is set from code; it also follows the element's width where `ResizeObserver` exists. `destroy()` removes what it set. Browser only. Its options are `AutosizeOptions`. The `TextField` components use it for `minRows` and `maxRows`.

## Positioning

`@omnifront/ui/position`:

### `autoPosition`

```ts
autoPosition(anchor: Element, floating: HTMLElement, options?: PositionOptions): () => void
```

Place `floating` next to `anchor` with floating-ui (flip, shift, `position: fixed`) and keep it there while the page scrolls or resizes. `PositionOptions`: `placement` (a floating-ui `Placement`, default `bottom-start`), `offset`, `matchWidth`. Returns the cleanup.

## Types

| | |
|---|---|
| `Theme`, `ThemeOptions` | The theme and what `createTheme` accepts. |
| `Palette`, `PaletteColor`, `PaletteColorOptions`, `PaletteOptions`, `PaletteMode` | Palette types; `PaletteMode` is `light` or `dark`. |
| `ColorSchemeMode` | `light`, `dark` or `system`. |
| `Typography`, `TypographyOptions`, `TypographyStyle`, `TypographyVariant` | Type scale types. |
| `Breakpoints`, `BreakpointKey` | Breakpoint helpers; keys are `xs`, `sm`, `md`, `lg`, `xl`. |
| `Transitions`, `ZIndex`, `ComponentsOptions` | The rest of the theme's parts. |
| `ThemeToCssOptions` | Options of `themeToCss`. |

## Wave 3: feedback and navigation

Machines (`Subscribable`, each with `connect()`; the three that open also have `attach()`):

### `createSnackbar`

`createSnackbar({ open, autoHideDuration, anchorOrigin, closeOnOutsidePress, onOpenChange, scheduler })`: a message that closes itself. The timer runs on the `Scheduler`, pauses on `pointerenter` and `focusin` of `connect().root` and counts half the duration again after `pointerleave` and `focusout`. `attach({ content })` closes on Escape and on a press outside (reasons `escapeKeyDown`, `outsidePress`; the timer's is `timeout`). Types: `Snackbar`, `SnackbarProps`, `SnackbarState`, `SnackbarElements`.

### `createPopover`

`createPopover({ id, label, labelledBy, open, onOpenChange })`: a non-modal panel, `role="dialog"`. `attach({ content, anchor, position })` positions it (pass `autoPosition` from `@omnifront/ui/position`), closes on Escape and on a press outside the content and the anchor, moves focus in and restores it. Types: `Popover`, `PopoverProps`, `PopoverState`, `PopoverElements`.

### `createPagination`, `paginationItems`

`createPagination({ count, page, defaultPage, onPageChange, siblingCount, boundaryCount, showFirstButton, showLastButton, hidePrevButton, hideNextButton, disabled, variant, shape, size, color, label })` keeps a 1-based page (controlled with `page`, otherwise its own, starting at `defaultPage`) and gives the list of buttons; `connect()` gives `root`, `list` and `item(item)` (labels such as "Go to page 3", `aria-current="page"`). `paginationItems(options)` is the same list as a pure function. Types: `Pagination`, `PaginationProps`, `PaginationState`, `PaginationItem`, `PaginationItemType`, `PaginationItemsOptions`.

### `createAccordionGroup`

`createAccordionGroup({ value, defaultValue, multiple, onValueChange })` says which accordions are open (`isExpanded(key)`, `set(key, expanded)`); one at a time unless `multiple`. Types: `AccordionGroup`, `AccordionGroupProps`, `AccordionGroupState`.

### `createSpeedDial`

`createSpeedDial({ id, direction, open, defaultOpen, onOpenChange })`: a button that opens a `menu` of actions. `connect()` gives `root` (hover, focus-out, Escape and arrow keys in the direction of the fan), `trigger`, `actions` and `action`. Types: `SpeedDial`, `SpeedDialProps`, `SpeedDialState`, `SpeedDialParts`.

The tooltip machine also takes `enterTouchDelay` and `leaveTouchDelay`, and `autoPosition` takes `arrow: true` to point the `[data-arrow]` element at the anchor.

Parts without state (each is a class and `data-*` attributes, so all three frameworks draw the same DOM):

- `alertPart`(options): role by severity. Types: `AlertOptions`, `Severity`.
- `circularProgressParts`(options) and `linearProgressParts`(options): `role="progressbar"`, the value as attributes and CSS variables. Types: `CircularProgressOptions`, `CircularProgressParts`, `LinearProgressOptions`, `LinearProgressParts`, `ProgressColor`.
- `skeletonPart`(options) and `linkPart`(options). Types: `SkeletonOptions`, `LinkOptions`.
- `breadcrumbsPart`(label) and `breadcrumbItems`(count, options): which crumbs to draw, with one `"ellipsis"` where the middle folds. Type: `BreadcrumbsOptions`.
- `stepperPart`(options), `stepPart`(options) and `stepState`(options): completed, active, pending or error from the position and `activeStep`. Types: `StepperOptions`, `StepOptions`, `StepState`.
- `bottomNavigationActionPart`(options). Type: `BottomNavigationActionOptions`.
- `sortLabelPart`(options) and `tablePaginationState`(options) (the range text and whether previous and next are possible). Types: `SortLabelOptions`, `TablePaginationOptions`, `TablePaginationState`.
- `avatarGroupState`(count, max, total): how many avatars to draw and the "+N". Type: `AvatarGroupState`.

## Wave 4a: layout

Class names, `data-*` attributes and CSS variables only: `styles.css` (or `layout.css`) does the layout, so the server renders the final page.

### `boxPart`, `extractSystemProps`, `systemPropNames`

`boxPart(options)` turns system props (`p`, `mx`, `gap`, `display`, `width`, `bgcolor`, `color`, ...) into the attributes of a Box. A number for spacing is a multiple of `--omni-spacing`; a number for a size is a fraction (up to 1) or pixels; `bgcolor` and `color` take a palette path (`primary.main`) or a CSS colour. Any value can be one per breakpoint (`{ xs: 1, md: 3 }`). `extractSystemProps(props)` splits a props object into `system` and `rest`; `systemPropNames` lists the system props. Types: `SystemProps`, `BoxOptions`, `Responsive`, `BreakpointName`.

### `containerPart`, `gridPart`, `stackPart`

`containerPart({ maxWidth, fixed, disableGutters })`; `gridPart({ container, size, offset, spacing, rowSpacing, columnSpacing, columns })`, a CSS grid of 12 columns; `stackPart({ direction, spacing, divider })`. Types: `ContainerOptions`, `ContainerMaxWidth`, `GridOptions`, `StackOptions`, `StackDirection`.

### `imageListPart`, `imageListItemPart`, `imageListItemBarPart`

The list (`variant`, `cols`, `gap`, `rowHeight`), a cell (`cols`, `rows` in a `quilted` list) and its caption (`position`, `actionPosition`). Types: `ImageListOptions`, `ImageListItemOptions`, `ImageListItemBarOptions`.

### `layoutCss`, `breakpointNames`, `defaultBreakpointValues`

`layoutCss(values)` writes the media queries that read the responsive values. `styles.css` already holds them for `defaultBreakpointValues` (0, 600, 900, 1200, 1536); a theme with other `breakpoints.values` adds `layoutCss(theme.breakpoints.values)` to its own CSS. `breakpointNames` is `xs` to `xl` in order.

### `createMediaQuery`

`createMediaQuery({ query, defaultMatches, noSsr, matchMedia })`: whether a media query matches, as a `Subscribable`. The server and the first client render see `defaultMatches`; `attach()` (browser only) reads the real value and follows changes. A leading `@media` in the query is dropped. Types: `MediaQuery`, `MediaQueryProps`, `MediaQueryState`.

## Wave 4b: overlay utilities

### `createTransition`

`createTransition({ kind, in, appear, timeout, unmountOnExit, mountOnEnter, easing, direction, orientation, collapsedSize, onEnter, onEntering, onEntered, onExit, onExiting, onExited, scheduler })`: `kind` is `fade`, `grow`, `zoom`, `slide` or `collapse`; the state's `status` is `exited`, `entering`, `entered` or `exiting`, and `connect().root` is the element's attributes. `setProps` starts nothing: call `run(element)` after the DOM is updated. Types: `Transition`, `TransitionProps`, `TransitionState`, `TransitionStatus`, `TransitionKind`, `TransitionTimeout`, `SlideDirection`.

### `onClickAway`

`onClickAway(element, handler, { mouseEvent, touch })` calls `handler` for a press outside the element and returns the cleanup. `mouseEvent` is `pointerdown` (default), `click` or `false`. It starts listening on the next tick. Type: `ClickAwayOptions`.

### `modalContentPart`, `popperPart`

`modalContentPart(dialog.connect(), { role, label, labelledBy, describedBy })`: the content of a Modal, which is the Dialog machine without the dialog attributes. `popperPart({ open })`: a box that is only positioned (use `autoPosition`). Type: `ModalOptions`.

## Wave 4c: autocomplete

### `createAutocomplete`

`createAutocomplete({ id, options, value, defaultValue, onChange, inputValue, defaultInputValue, onInputChange, multiple, freeSolo, filterOptions, getOptionLabel, getOptionDisabled, isOptionEqualToValue, groupBy, disableClearable, disableCloseOnSelect, clearOnEscape, openOnFocus, autoHighlight, loading, disabled, readOnly, hasLabel, open, defaultOpen, onOpenChange })`: the behaviour of a combobox whose focus stays in the input. `connect()` gives `input`, `popupButton`, `clearButton` and `listbox`; `option(index)` and `group(index)` the list. `attach({ popup, anchor, position })` places the popup and closes it on a press outside. Types: `Autocomplete`, `AutocompleteProps`, `AutocompleteState`, `AutocompleteElements`, `AutocompleteGroup`, `AutocompleteChangeReason`, `AutocompleteInputReason`.

### `createFilterOptions`

`createFilterOptions({ ignoreCase, matchFrom, trim, limit, stringify })` makes a `filterOptions` function. Types: `FilterOptionsConfig`, `FilterState`.

### `autocompleteIcons`

The two 24 by 24 paths the component draws: `clear` and `open`.
