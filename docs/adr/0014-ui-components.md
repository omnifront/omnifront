# ADR-0014: پکیج‌های UI (کتابخانه‌ی کامپوننت در سطح MUI)

**وضعیت:** Accepted
**تاریخ:** 2026-11-11 (پذیرش: 2026-11-12)

## زمینه

تا امروز omnifront فقط لایه‌ی داده است (`query`، `store`، `api`) و هیچ چیز قابل‌دیدنی ندارد. هدف تازه: یک کتابخانه‌ی کامپوننت با امکانات اصلی MUI (theme، حالت تیره، کامپوننت‌های اصلی، دسترس‌پذیری) که همان قواعد بقیه‌ی پروژه را رعایت کند: در React، Next، Vue و Angular یکسان کار کند و با بقیه‌ی بسته‌ها هماهنگ باشد.

قیدها:

- **قاعده‌ی سخت (ADR-0003):** فقط آداپترها حق import از `react`، `vue` یا `@angular/*` دارند. کامپوننت بدون فریم‌ورک رندر نمی‌شود، پس باید روشن شود منطق مشترک کجاست و مرز کجا می‌افتد.
- **قرارداد `Subscribable` (ADR-0001):** هر چیزی که UI به آن گوش می‌دهد باید همین قرارداد را داشته باشد؛ زمان‌سنج‌ها فقط از راه `Scheduler`.
- **SSR:** Next (App Router و RSC)، Nuxt و Angular SSR پشتیبانی می‌شوند (ADR-0005). موتور CSS-in-JS زمان اجرا (روش MUI با Emotion) در RSC کار نمی‌کند و در Vue و Angular معادل طبیعی ندارد.
- **بودجه:** به گفته‌ی مالک پروژه، حجم برای این بسته‌ها اولویت نیست؛ کامل بودن اولویت است. ادعای «core + query حدود ۵KB» نباید آسیب ببیند.
- **حجم کار:** MUI Core حدود ۶۰ کامپوننت دارد. نوشتن سه‌باره‌ی کامل آن‌ها از کل کار انجام‌شده تا امروز بزرگ‌تر است؛ ریسک «scope creep» در CLAUDE.md همین‌جا فعال می‌شود.

«شبیه MUI» در این ADR یعنی: همان فهرست کامپوننت، همان مدل theme و نام prop‌های آشنا (`variant`، `color`، `size`، `slots`، `slotProps`) تا مهاجرت ساده باشد. کد، نام و نشان MUI کپی نمی‌شود. ظاهر پیش‌فرض از Material Design پیروی می‌کند ولی با توکن‌های خود ما.

## تصمیم

### ۱. معماری سه‌لایه

```
@omnifront/ui            منطق بدون فریم‌ورک: theme، ماشین‌های رفتار، ابزار a11y، و CSS آماده
@omnifront/ui-react      کامپوننت‌های React   (روی ui + react)
@omnifront/ui-vue        کامپوننت‌های Vue     (روی ui + vue)
@omnifront/ui-angular    کامپوننت‌های Angular (روی ui + angular)
```

- **رفتار یک بار نوشته می‌شود.** هر کامپوننت تعاملی (Dialog، Menu، Select، Tabs، Slider، ...) در `@omnifront/ui` یک «ماشین» دارد: `createDialog(options)` یک `Subscribable<DialogState>` به‌علاوه‌ی actionها برمی‌گرداند و تابع `connect(snapshot)` نقشه‌ای خنثی از attributeها و handlerها می‌دهد (`role`، `aria-*`، `data-state`، `onClick`، `onKeydown`). این همان الگوی Zag.js است و دقیقاً روی ADR-0001 می‌نشیند.
- **ظاهر یک بار نوشته می‌شود.** CSS ایستا در `@omnifront/ui` است (بخش ۳). هر سه فریم‌ورک همان کلاس‌ها و همان DOM را تولید می‌کنند.
- **فقط رندر سه بار نوشته می‌شود.** بسته‌های `ui-*` نازک‌اند: ماشین را با سازوکار آداپتر موجود وصل می‌کنند (`useSyncExternalStore` / `shallowRef` + `onScopeDispose` / `signal` + `DestroyRef`) و خروجی `connect` را روی المنت می‌گذارند.
- کامپوننت‌های بدون رفتار (Button، Paper، Typography، Card، Divider، ...) ماشین ندارند؛ فقط CSS مشترک و یک تابع مشترک برای ساختن نام کلاس از propها.

یادداشت‌های مخصوص فریم‌ورک:

- **Angular:** قالب نمی‌تواند یک آبجکت prop را روی المنت پخش کند (معادل `{...props}` ندارد). پس خروجی `connect` با directive و host binding اعمال می‌شود، و `slots` با `ng-content` و `TemplateRef` ساخته می‌شود. کامپوننت‌ها standalone و مبتنی بر signal input هستند.
- **Vue:** `v-bind="api.triggerProps"` مستقیم کار می‌کند؛ `slots` همان slotهای Vue است؛ `v-model` برای مقدار کنترل‌شده.
- **React:** `value` / `onChange` و `slots` / `slotProps` مثل MUI. فایل‌های تعاملی `"use client"` دارند؛ چون CSS ایستاست، در RSC به registry یا provider برای استایل نیاز نیست.

### ۲. قواعد وابستگی (اصلاحیه‌ی ADR-0003 هنگام پذیرش)

```
ui          → core, store
ui-react    → ui, react   (+ peer: react)
ui-vue      → ui, vue     (+ peer: vue)
ui-angular  → ui, angular (+ peer: @angular/core, @angular/common)
```

- `ui` هرگز از `query` یا `api` import نمی‌کند (مثل ADR-0009: هماهنگی ساختاری است).
- بسته‌های `ui-*` در رده‌ی «آداپتر» قرار می‌گیرند و مجازند فریم‌ورک خودشان را import کنند. قاعده‌ی سخت به این شکل می‌ماند: «هیچ بسته‌ای جز آداپترها و `ui-*`».
- `ui` به DOM دست می‌زند (فوکوس، اندازه‌گیری، قفل اسکرول)، ولی فقط بعد از mount و هرگز هنگام import، تا در SSR امن بماند.
- تنها وابستگی خارجی مجاز: `@floating-ui/dom` برای جای‌گذاری Popper، فقط در ورودی `@omnifront/ui/position`.

### ۳. Theme و استایل: CSS ایستا + متغیرهای CSS، بدون موتور زمان اجرا

- **`createTheme(options)`** در `@omnifront/ui` (بدون فریم‌ورک) با همان شکل MUI: `palette` (primary، secondary، error، warning، info، success، grey، text، background، divider، action)، `typography` (variantها)، `spacing`، `breakpoints`، `shape`، `shadows`، `transitions`، `zIndex`، `direction` و `components` (برای `defaultProps` و variantهای سفارشی).
- theme به **متغیرهای CSS** تبدیل می‌شود (`--omni-palette-primary-main` و ...). دو راه خروجی: `themeToCss(theme)` که رشته‌ی CSS می‌دهد (برای SSR و build) و `applyTheme(theme, element)`.
- **حالت روشن و تیره:** `colorSchemes: { light, dark }` و attribute `data-omni-color-scheme` روی ریشه. حالت انتخابی (`light` / `dark` / `system`) در یک `Store` از `@omnifront/store` نگه داشته می‌شود و با همان `useStore` / `injectStore` خوانده می‌شود. برای SSR یک اسکریپت کوچک inline جلوی چشمک زدن را می‌گیرد.
- **theme تودرتو:** `ThemeProvider` در هر فریم‌ورک فقط یک المنت با متغیرهای بازنویسی‌شده می‌سازد (محدوده‌ی CSS)؛ context فقط برای `defaultProps` لازم است.
- **RTL:** همه‌ی CSS با ویژگی‌های منطقی نوشته می‌شود (`margin-inline-start`، `inset-inline-end`)، پس `dir="rtl"` بدون پلاگین کار می‌کند.
- **سفارشی‌سازی:** همه‌ی استایل‌ها در `@layer omnifront` هستند تا CSS کاربر همیشه برنده شود. راه‌های رسمی: متغیرهای CSS، `class`، `slots` / `slotProps`، attributeهای حالت (`data-state`، `data-disabled`) و `theme.components`.
- **`styled()` و `sx` کامل وجود ندارد.** کامپوننت‌های چیدمان (`Box`، `Stack`، `Grid`، `Container`) propهای سیستمی محدود و تایپ‌شده می‌گیرند (`p`، `m`، `gap`، `display`، `color`، ... با مقدار واکنش‌گرا به breakpoint) که به کلاس و متغیر CSS تبدیل می‌شوند، نه به استایل تزریق‌شده.
- `CssBaseline` یک فایل CSS است (`@omnifront/ui/baseline.css`).

### ۴. هماهنگی با بقیه‌ی بسته‌ها

- ماشین‌ها `Subscribable` هستند، اعلان‌هایشان از `notifyManager` می‌گذرد و زمان‌سنج‌ها (تأخیر Tooltip، بسته شدن خودکار Snackbar، انیمیشن خروج) از `Scheduler`؛ پس در تست بدون زمان واقعی اجرا می‌شوند.
- `derive` برای خواندن برشی از حالت ماشین (مثلاً فقط `open`) همان است که برای query و store هست.
- با `query` فقط از راه prop: `<Button loading={mutation.isPending}>`، `<Skeleton>` با `isPending`، `<Pagination>` با کلید کوئری. کامپوننتی که خودش fetch کند وجود ندارد. اگر الگوهای تکراری دیده شد (Autocomplete ناهمگام، Snackbar برای خطای mutation)، در ورودی فرعی `@omnifront/ui-*/query` می‌آیند (ADR-0013 ردیف ۲).
- شناسه‌های پایدار برای SSR: `useId` در React؛ در Vue ≥ 3.5 `useId` و برای ۳.۳ و ۳.۴ شمارنده‌ی provider؛ در Angular شمارنده‌ی تزریق‌شده در سطح اپ.
- پنل devtools (ADR-0012) DOM خام می‌ماند و از این بسته‌ها استفاده نمی‌کند.

### ۵. فهرست کامپوننت‌ها و موج‌ها

هر موج فقط وقتی تمام است که در **هر سه** فریم‌ورک، با تست conformance و مستندات، آماده باشد (ادامه‌ی قاعده‌ی «یک قابلیت، سه آداپتر، یک تغییر»).

| موج | محتوا |
|---|---|
| ۰. پایه | `createTheme`، متغیرهای CSS، حالت تیره، RTL، `ThemeProvider`، `CssBaseline`، ابزارهای مشترک (تله‌ی فوکوس، قفل اسکرول، پشته‌ی لایه‌ها، roving tabindex، Portal، جای‌گذاری). **پنج کامپوننت اثبات:** Button، TextField، Dialog، Menu، Tabs |
| ۱. ورودی‌ها | ButtonGroup، IconButton، Fab، Checkbox، Radio و RadioGroup، Switch، Slider، Rating، ToggleButton، Select، FormControl و FormLabel و FormHelperText، InputAdornment، TextareaAutosize |
| ۲. نمایش و سطح | Typography، Paper، Card، Divider، Avatar، Badge، Chip، List، Table، Tooltip، SvgIcon، Accordion، AppBar، Toolbar |
| ۳. بازخورد و ناوبری | Alert، Snackbar، Backdrop، CircularProgress، LinearProgress، Skeleton، Drawer، Popover، Breadcrumbs، Link، Pagination، Stepper، BottomNavigation، SpeedDial |
| ۴. چیدمان و ابزار | Box، Container، Grid، Stack، ImageList، Modal، Popper، ClickAwayListener، گذارها (Fade، Grow، Collapse، Slide، Zoom)، `useMediaQuery`، NoSsr، Autocomplete |

بیرون از دامنه (معادل MUI X و چیزهای دیگر): DataGrid، انتخابگر تاریخ، نمودار، TreeView، بسته‌ی آیکون، و اعتبارسنجی فرم (غیرهدف v1 در CLAUDE.md؛ ورودی‌ها فقط `error` و `helperText` می‌گیرند).

### ۶. Build، تست و بودجه

- **Build:** `ui` و `ui-react` با `tsup` (مثل بقیه). `ui-angular` با `ng-packagr` (کامپوننت قالب‌دار به کامپایلر Angular نیاز دارد؛ ADR-0002 همین را پیش‌بینی کرده بود). `ui-vue` با SFC و حالت کتابخانه‌ی Vite به‌علاوه‌ی `vue-tsc`.
- **ورودی جدا برای هر کامپوننت** (`@omnifront/ui-react/button`) به‌علاوه‌ی ورودی اصلی؛ CSS هر کامپوننت هم جدا قابل import است و هم یک‌جا (`@omnifront/ui/styles.css`).
- **تست رفتار:** ماشین‌ها در `ui` تست واحد دارند. `packages/conformance` یک مجموعه‌ی UI می‌گیرد: برای هر کامپوننت یک سناریو (صفحه‌کلید، فوکوس، `aria-*`، حالت کنترل‌شده و کنترل‌نشده، `axe`) که روی هر سه فریم‌ورک اجرا می‌شود.
- **تست ظاهر:** چون DOM و CSS مشترک است، یک داستان در سه فریم‌ورک باید تصویر یکسان بدهد؛ مقایسه‌ی تصویری با Playwright همین را در CI چک می‌کند.
- **بودجه:** برای `ui*` در v0 سقف سخت نیست؛ `size-limit` اندازه‌ی هر ورودی را ثبت و گزارش می‌کند و رشد بیش از ۱۰٪ در یک PR باید توضیح داشته باشد. بودجه‌ی بسته‌های موجود دست نمی‌خورد و هیچ‌کدام به `ui` وابسته نمی‌شوند.

## گزینه‌های ردشده

- **Web Components (Lit یا custom element خام) با پوسته‌ی نازک:** یک پیاده‌سازی، ولی SSR به declarative shadow DOM وابسته می‌شود، React 18 (که پشتیبانی می‌کنیم) prop و event المنت سفارشی را درست نمی‌فهمد، ارجاع `aria` از مرز shadow رد نمی‌شود، و `slots` / `slotProps` و theme تودرتو سخت می‌شوند. نتیجه در هیچ فریم‌ورکی «بومی» حس نمی‌شود.
- **سه پیاده‌سازی کاملاً مستقل:** سه برابر کار و سه مجموعه باگ a11y؛ زاویه‌ی تمایز (منطق مشترک بین فریم‌ورک‌ها) از دست می‌رود.
- **کامپایل از یک منبع (Mitosis):** خروجی برای کامپوننت‌های پیچیده (فوکوس، Portal، انیمیشن خروج) قابل‌اعتماد نیست و اشکال‌زدایی روی کد تولیدشده است.
- **CSS-in-JS زمان اجرا (Emotion، مثل MUI):** در RSC کار نمی‌کند، در Vue و Angular سه پیاده‌سازی جدا می‌خواهد، و هزینه‌ی زمان اجرا دارد.
- **Tailwind به‌عنوان لایه‌ی استایل:** وابستگی build به مصرف‌کننده تحمیل می‌کند و مدل theme به سبک MUI را نمی‌دهد.
- **گذاشتن کامپوننت‌ها در آداپترهای موجود** (`@omnifront/react/ui`): چرخه‌ی انتشار و build متفاوت (ng-packagr، SFC) و حجم بسیار بزرگ‌تر؛ طبق ADR-0013 ردیف ۴ بسته‌ی جدا.
- **پوشاندن MUI / Vuetify / Angular Material با یک API مشترک:** سه ظاهر و سه رفتار متفاوت؛ «یکسان در همه‌ی فریم‌ورک‌ها» به دست نمی‌آید.

## پیامدها (مثبت و منفی)

مثبت: رفتار، دسترس‌پذیری و ظاهر یک بار نوشته می‌شوند و فقط رندر تکرار می‌شود؛ تیم چندفریم‌ورکی یک design system واقعی با یک theme می‌گیرد (قوی‌ترین نمونه برای زاویه‌ی تمایز)؛ لایه‌ی بدون UI (`@omnifront/ui`) به‌تنهایی هم قابل‌استفاده است؛ RSC، Nuxt و Angular SSR بدون تنظیم اضافه کار می‌کنند؛ RTL رایگان است.

منفی:
- بزرگ‌ترین گسترش دامنه‌ی پروژه تا امروز؛ هر کامپوننت هنوز سه لایه‌ی رندر، سه مستند و سه مجموعه‌ی تایپ دارد.
- نبود `sx` و `styled` یعنی مهاجرت از MUI «عوض کردن import» نیست؛ راهنمای مهاجرت باید این را صریح بگوید.
- دو pipeline تازه‌ی build (ng-packagr، Vite) و تست تصویری زمان CI را بالا می‌برند و احتمالاً معیار افزودن Turborepo (CLAUDE.md بخش ۲) فعال می‌شود.
- زاویه‌ی «حجم کم» برای این بسته‌ها صدق نمی‌کند و README باید آن را فقط برای لایه‌ی داده ادعا کند.
- اعمال `connect` در Angular با directive پیچیده‌تر از دو فریم‌ورک دیگر است و ممکن است شکل `connect` را عوض کند.

با پذیرش به‌روز شدند: ADR-0003، `.dependency-cruiser.cjs` و `CLAUDE.md` (ساختار، قواعد وابستگی، نقشه‌ی راه). `.size-limit.json` وقتی به‌روز می‌شود که اولین بسته‌ی `ui` خروجی build داشته باشد (ورودی بدون فایل، `size-limit` را در CI می‌شکند).

## تصمیم‌های گرفته‌شده روی پرسش‌های باز (2026-11-12)

پرسش بازی نمانده است.

- **زبان بصری پیش‌فرض: Material Design 2**، همان پایه‌ی theme پیش‌فرض MUI (مقیاس تایپوگرافی، ۲۴ سطح elevation، ripple، گوشه‌ی ۴px، فاصله‌ی ۸px). دو نمونه از هویت بصری خود omnifront (بر پایه‌ی رنگ‌های `docs/brand`) بررسی و رد شد. Material 3 انتخاب نشد چون هدف آشنایی برای کاربر MUI است. رنگ‌های برند فقط در سایت مستندات و مثال‌ها، به شکل یک theme نمونه با `createTheme`، می‌آیند.

- **نام بسته‌ها:** `@omnifront/ui` و `@omnifront/ui-react` / `ui-vue` / `ui-angular` می‌مانند. همان الگوی موجود است (`query` + `react`)، با یک پیشوند قابل‌حدس، و با عرف اکوسیستم می‌خواند (`@ark-ui/react`، `@headlessui/vue`). بسته‌ی جدا با نام `headless` اضافه نمی‌شود تا تعداد نام‌ها کم بماند.
- **`sx`:** propهای سیستمی فقط روی کامپوننت‌های چیدمان (بخش ۳). `sx` روی همه‌ی کامپوننت‌ها فعلاً نه.
- **Vue:** SFC با حالت کتابخانه‌ی Vite و `vue-tsc` (بخش ۶).
- **زمان‌بندی:** کار قبل از فاز ۷ (انتشار) شروع می‌شود؛ فاز ۷ همچنان متوقف است.

## نتیجه‌ی موج ۰ (2026-11-12)

موج ۰ روی شاخه‌ی `feat/ui-wave-0` پیاده شد: `@omnifront/ui`، `ui-react`، `ui-vue` و `ui-angular` با Button، TextField، Dialog، Menu و Tabs، یک مجموعه‌ی conformance مشترک (۲۱ سناریو، روی هر سه فریم‌ورک سبز)، مثال `examples/ui-react` و راهنمای `apps/docs/guide/ui.md`. تصمیم‌های ریز و انحراف از متن بالا:

- **قرارداد ماشین:** `connect()` برای هر المان یک `Part` برمی‌گرداند (`attrs` با نام‌های DOM، `on` با نام رویداد DOM به‌حروف کوچک) و `attach()` سمت DOM را (فوکوس، قفل اسکرول، `aria-hidden`، جای‌گذاری) راه می‌اندازد. callbackها رویداد DOM اصلی را هم می‌گیرند تا `onClose(event, reason)` مثل MUI باشد. برای React، `setProps(props, { silent: true })` در render و `flush()` بعد از commit اضافه شد، چون اعلان در حین render ممنوع است.
- **CSS:** توکن‌های پیش‌فرض در `@layer omnifront-tokens` (کم‌اولویت‌ترین) و استایل کامپوننت‌ها در `@layer omnifront` هستند؛ CSS بدون لایه‌ی کاربر و خروجی `ThemeProvider` همیشه برنده‌اند. انیمیشن‌های ورود و خروج با `@keyframes` و `data-state` است (transition روی المنتی که تازه وارد DOM شده اثر ندارد).
- **ThemeProvider** متغیرها را فقط روی wrapper خودش (`display: contents`) می‌گذارد و overlayها (در portal) همان attribute را کپی می‌کنند. برای تم روی کل صفحه (از جمله `<body>`) prop `global` اضافه شد (تم روی `:root`، scheme روی `<html>`).
- **Angular:** کامپوننت‌ها با selector صفتی روی المان بومی (`button[omni-button]`، `a[omni-button]`، `li[omniMenuItem]`) ساخته شدند تا معنای HTML بماند. Dialog و Menu در Angular برای portal، خود host را به `<body>` منتقل می‌کنند و بعد از اولین رندر در مرورگر ظاهر می‌شوند (مثل React و Vue، پس HTML سرور و hydration یکی است). `@angular/forms` یک peer شد، چون TextField یک `ControlValueAccessor` است. Angular قالب را فقط با AOT (ng-packagr) می‌سازد؛ در تست‌ها JIT است.
- **Vue:** SFC با Vite و `vue-tsc` برای d.ts. Vue boolean prop نبودنش را `false` می‌کند، پس پیش‌فرض‌های `true` (مثل `autoFocus` منو) باید با `withDefaults` گفته شوند.
- **API نسبت به MUI:** منو زیر anchor باز می‌شود (در MUI روی آن)؛ Tabs با شکل MUI Lab (`TabContext` / `TabList` / `Tab` / `TabPanel`)؛ adornment به‌صورت `startAdornment` / `endAdornment`؛ `theme.components` فقط `defaultProps` دارد (custom variants هنوز نه).
- **بودجه (فقط ثبت، بدون سقف سخت):** `ui` ۸.۶KB، `ui/position` ۶.۹KB (floating-ui)، `styles.css` ۵.۴KB، `ui-react` ۳.۸KB، `ui-vue` ۴.۷KB، `ui-angular` ۷.۱KB (gzip). سقف‌های `.size-limit.json` همان اندازه‌ی ثبت‌شده به‌علاوه‌ی حدود ۱۵٪ است.

### تکمیل موج ۰ (2026-11-12، روز دوم)

آنچه در فهرست «انجام‌نشده» بود بسته شد:

- **axe:** در conformance (jsdom، بدون contrast و بدون قاعده‌ی `region`، که مخصوص صفحه‌ی کامل است) و در مرورگر واقعی با `@axe-core/playwright` (WCAG 2.1 AA، contrast هم) روی ۱۵ حالت صفحه، هر سه فریم‌ورک.
- **مقایسه‌ی تصویری:** `tooling/e2e-ui` همان صفحه را در React، Vue و Angular در هشت حالت (روشن، تیره، تم برند، دیالوگ، منو، تب) اسکرین‌شات می‌گیرد و pixel به pixel با React می‌سنجد (حداکثر ۰.۱٪ تفاوت). baseline ذخیره‌شده ندارد، پس به فونت و سیستم‌عامل وابسته نیست. job جدا در CI (`e2e-ui`).
- **مثال Vue و Angular** (`examples/ui-vue`, `examples/ui-angular`) با همان صفحه‌ی مثال React؛ حالت اولیه از URL می‌آید (`?scheme=dark&theme=brand&open=dialog&tab=queries`).
- **hydration واقعی** در هر سه فریم‌ورک: HTML سرور، بعد hydrate در کلاینت؛ بدون mismatch و با استفاده‌ی دوباره از همان DOM (در Angular همان المان `button` حفظ می‌شود).
- **صفحه‌های مرجع API** (`apps/docs/api/ui*.md`) که `check-api.mjs` هم صحتشان را می‌سنجد.
- **`global` روی ThemeProvider** (تم روی `:root` و scheme روی `<html>`) و **`keepMounted`** برای Dialog و Menu.

آزمون مرورگر سه مشکل واقعی پیدا کرد که با jsdom دیده نمی‌شد و رفع شد:

1. **contrast:** `contrastThreshold` پیش‌فرض MUI برابر ۳ است و متن سفید روی `#f44336` (نسبت ۳.۶۸) را مجاز می‌کند. پیش‌فرض ما **۴.۵ (WCAG AA)** شد. فقط رنگ برچسب `warning` و `info` در حالت روشن و `error` در حالت تیره عوض می‌شود (متن تیره به‌جای سفید). با `contrastThreshold: 3` همان انتخاب MUI برمی‌گردد.
2. **focus:** رنگ پس‌زمینه‌ی ۱۲٪ هنگام `:focus-visible` نسبت contrast دکمه‌ی متنی را به ۳.۹ می‌رساند؛ حالا برچسب در همان حالت ۳۰٪ به‌سمت رنگ متن می‌رود (Button و Tab).
3. **Vue:** prop ای که نوعش شامل `false` است (`maxWidth: "sm" | ... | false`) در صورت نبودن، به `false` تبدیل می‌شود (boolean casting) و دیالوگ بدون حداکثر عرض رندر می‌شد. با `withDefaults` رفع شد. همین ریشه را `autoFocus` منو داشت.

باقی‌مانده: hydration فقط با jsdom تست شده (نه مرورگر واقعی)؛ در Vue 3.3 و 3.4 شناسه‌ها شمارنده‌اند و بین سرور و کلاینت پایدار نیستند (Vue 3.5 `useId` دارد)؛ `variants` سفارشی در `theme.components` و دکمه‌های اسکرول Tabs هنوز نیستند؛ مقایسه‌ی تصویری فقط Chromium را پوشش می‌دهد.

## موج ۱: Select (2026-11-12)

اولین قلم موج ۱ ساخته شد: `Select` در `ui` (ماشین `createSelect` و `mergeParts`)، هر سه فریم‌ورک، conformance، مثال‌ها، آزمون مرورگر و مستندات.

- **ساختار:** مثل MUI ظاهرش شبیه TextField است (برچسب شناور، سه variant، متن راهنما، خطا) و فهرستی را در portal باز می‌کند. برای فناوری کمکی `combobox` با `listbox` است: `aria-expanded`، `aria-controls`، و `aria-labelledby` که برچسب و متن خود trigger را با هم می‌خواند. فوکوس واقعی بین گزینه‌ها می‌رود (مثل Menu)، با Enter، Space، فلش‌ها، Home، End و تایپ برای جست‌وجو، و بعد از بسته شدن به trigger برمی‌گردد. ماشین `Field` یک بخش `trigger` گرفت تا حالت فوکوس و خطا برای کنترل‌هایی که `<input>` نیستند هم کار کند.
- **`options` داده است، نه children:** تفاوت آگاهانه با MUI (که `MenuItem` می‌گیرد). علت: متن گزینه‌ی انتخاب‌شده باید وقتی لیست بسته است (و در رندر سرور) نشان داده شود، و در Vue و Angular نمی‌شود children را برای پیدا کردن برچسب بازرسی کرد. با داده، هر سه فریم‌ورک یک رفتار و یک DOM دارند. گزینه‌ی سفارشی (آیکون، گروه‌بندی) در موج بعد با یک slot برای رندر هر گزینه اضافه می‌شود.
- **API:** `onChange(event, value)` و نه رویدادی با `target.value`. فرم: ورودی `hidden` با `name`؛ Angular با `ngModel` و reactive forms؛ Vue با `v-model` و `v-model:open`.
- **ظاهر:** عرض پیش‌فرض ۲۱۰px (یک TextField عرضش را از `<input>` می‌گیرد، یک select چنین چیزی ندارد). آزمون مرورگر همین را نشان داد: بدون آن select‌ها به اندازه‌ی متن جمع می‌شدند و برچسب «Standard» بریده می‌شد.
- **انجام‌نشده برای Select:** چندانتخابی (`multiple`)، گروه‌بندی گزینه‌ها، گزینه‌ی سفارشی و جست‌وجوی داخل لیست. بقیه‌ی قلم‌های موج ۱ (Checkbox، Radio، Switch، Slider، Rating و ...) هنوز شروع نشده‌اند.

## موج ۱: Checkbox و Radio (2026-11-12)

- **کنترل بومی:** `Checkbox` و `Radio` یک `<input type="checkbox">` و `<input type="radio">` واقعی‌اند که روی یک جعبه‌ی کشیده‌شده‌ی CSS قرار می‌گیرند (خود input نامرئی ولی روی همه‌ی ناحیه است). پس Space، فوکوس، فرم، `required` و فناوری کمکی همان رفتار مرورگرند و تکرار نمی‌شوند. حالت `:checked`، `:indeterminate` و `:focus-visible` را CSS می‌خواند؛ تیک و نقطه با CSS کشیده می‌شوند و SVG لازم نیست.
- **ماشین‌ها کوچک‌اند:** `createCheckbox` فقط می‌گوید چه چیزی تیک خورده (کنترل‌شده یا نه) و به شنونده چه بگوید. `createRadioGroup` مقدار انتخاب‌شده و `name` مشترک را نگه می‌دارد و برای هر radio یک `Part` می‌دهد. `formGroupParts` تابع است نه ماشین (حالتی ندارد)، مثل `buttonPart`. جابه‌جایی با فلش بین radioها کار مرورگر است (همان `name`)، پس در jsdom تست نمی‌شود و در Playwright با کلید واقعی تست می‌شود.
- **`indeterminate`** صفت HTML ندارد و مرورگر با کلیک آن را پاک می‌کند؛ هر آداپتر بعد از هر تغییر `input.indeterminate` را روی DOM می‌گذارد. در Angular، `PartBinding` برای `checked` از property استفاده می‌کند (صفت فقط مقدار پیش‌فرض را می‌دهد و نمی‌تواند uncheck کند).
- **`FormGroup`** (fieldset با legend) همان قالب `RadioGroup` است، برای گروه‌بندی چند Checkbox.
- **تفاوت با MUI:** Checkbox خودش `label` دارد (در MUI باید با `FormControlLabel` پیچیده شود)؛ `onChange(event, checked)` و `onChange(event, value)` به‌جای رویداد با `target.checked`. حالت خطا رنگ جعبه را قرمز می‌کند (در MUI فقط برچسب و متن راهنما).
- **دام‌های فریم‌ورک (دوباره):** در Vue، prop ی که ممکن است `undefined` معنی «کنترل‌نشده» بدهد (`modelValue` بولی) با boolean casting به `false` تبدیل می‌شد و `withDefaults` لازم شد. در React، فرزندانی که از بیرون به `RadioGroup` داده می‌شوند با تغییر state دوباره رندر نمی‌شدند تا state هم داخل مقدار context گذاشته شد.
- **بودجه (ثبت، بدون سقف سخت):** `ui` ۹.۵KB، `styles.css` ۶.۲KB، `ui-react` ۵.۲KB، `ui-vue` ۶.۶KB، `ui-angular` ۹.۵KB (gzip)؛ سقف‌های `.size-limit.json` به‌همین اندازه به‌علاوه‌ی حاشیه رفتند.
- **انجام‌نشده:** `Switch`، `Slider`، `Rating`، گروه چک‌باکس با «انتخاب همه» (الگوی indeterminate)، و `Radio` / `Checkbox` با آیکون سفارشی.

## موج ۱: Switch (2026-11-12)

- **همان Checkbox با ظاهر دیگر:** Switch یک `<input type="checkbox" role="switch">` بومی است زیر یک track و یک thumb. ماشین جدیدی لازم نشد: `createCheckbox` یک prop `role: "switch"` گرفت و همان `connect()` را می‌دهد. فقط CSS (`switch.css`) و یک کامپوننت نازک در هر فریم‌ورک اضافه شد. Space، فوکوس، فرم و `required` همان رفتار بومی مرورگرند.
- **ظاهر:** مثل Material 2 و MUI: track با شفافیت، thumb با سایه، halo هنگام hover و فوکوس صفحه‌کلید. جابه‌جایی thumb با `inset-inline-start` است (نه `translateX`)، پس در RTL بدون کد اضافه درست کار می‌کند. اندازه‌ها (`small`، `medium`) فقط چند متغیر CSS‌اند.
- **API:** مثل Checkbox (`onChange(event, checked)`، `v-model`، `[(checked)]`، `ngModel`، reactive forms، `aria-label` برای حالت بدون برچسب)، بدون `indeterminate`.
- **انجام‌نشده در موج ۱:** `Slider` و `Rating`، «انتخاب همه» با `indeterminate`، گزینه‌ی سفارشی و چندانتخابی برای Select.

## موج ۱: دکمه‌ها، Slider، Rating و تکمیل Select و TextField (2026-11-13)

- **دکمه‌ها:** `IconButton`، `Fab` (`circular` و `extended`)، `ButtonGroup` و `ToggleButtonGroup` / `ToggleButton`. ماشین ندارند مگر گروه toggle (`createToggleGroup`: کدام دکمه‌ها فشرده‌اند، `exclusive`)؛ بقیه `Part` خالص‌اند (`iconButtonPart`، `fabPart`، `toggleButtonPart`) مثل `buttonPart`. `ButtonGroup` مقدارهای `variant`، `color`، `size`، `disabled` را به دکمه‌های داخلش می‌دهد (React و Vue با context، Angular با توکن `OMNI_BUTTON_GROUP`)؛ prop خود دکمه برنده است. در Angular «تنظیم‌نشده» با «false» فرق دارد (`optionalBoolean`)؛ تابع باید `function` باشد نه arrow، وگرنه کامپایلر AOT آن را در `transform` نمی‌پذیرد.
- **Slider:** یک `<input type="range">` واقعی زیر track و thumb، پس کشیدن، فلش‌ها، Home و End، Page Up و Down، فرم و فناوری کمکی بومی‌اند (همان راهبرد Checkbox). ماشین فقط مقدار را در بازه نگه می‌دارد و `percent` را برای رنگ track می‌دهد. `marks`، `valueLabelDisplay` (`auto`، `on`، `off`)، `valueLabelFormat`.
- **Rating:** ستاره‌ها radio بومی‌اند (فلش و Tab کار مرورگرند) با `precision` ۱، ۰٫۵ و ۰٫۲۵. حالت `readOnly` عنصر `role="img"` با نام «Rating: 3 out of 5» است (یک تصویر فقط با نامش خوانده می‌شود، پس مقدار باید در نام باشد). تست دسترس‌پذیری نشان داد که `aria-label` کاربر باید به ماشین برسد (prop `label`) نه روی عنصر دیگری.
- **Select چندانتخابی:** `multiple` فهرست را باز نگه می‌دارد و `value` لیست می‌شود (`aria-multiselectable`)؛ متن فیلد برچسب‌ها را با ویرگول نشان می‌دهد. در React نوع `value` با overload جدا (`SingleSelectProps` و `MultipleSelectProps`) و در Vue و Angular با generic است.
- **TextField چندخطی خودکار:** `minRows` و `maxRows` با `attachAutosize` (کد DOM مشترک در `ui`): ارتفاع از `scrollHeight` گرفته می‌شود و از `maxRows` به بعد اسکرول می‌آید. با `ResizeObserver` عرض را هم دنبال می‌کند.
- **باگی که فقط مرورگر واقعی نشان داد:** در Vue، `TextField` کنترل‌نشده بعد از هر رندر مجدد متن تایپ‌شده را پاک می‌کرد، چون Vue هر بار `value` را روی عنصر می‌نویسد و مقدار `defaultValue` بود. تست jsdom این را نمی‌گرفت. حالا بعد از رندر اول مقدار خود عنصر برگردانده می‌شود، و برای آن یک تست واحد هم اضافه شد. (این باگ از موج ۰ بود.)
- **رنگ:** متن ToggleButton فشرده با رنگ `secondary` در تم brand (فیروزه‌ای روشن) از حد AA رد شد؛ درصد مخلوط با رنگ متن از ۳۰ به ۶۰ رفت.
- **آزمون:** conformance به ۵۹ سناریو در هر فریم‌ورک رسید؛ Playwright ۶۴ آزمون (تصویر مشابه، axe و کلید واقعی برای Slider، Rating، toggle، textarea خودکار و Select چندتایی).
- **بودجه (ثبت، بدون سقف سخت):** `ui` ۱۱٫۰KB، `styles.css` ۸٫۹KB، `ui-react` ۷٫۲KB، `ui-vue` ۹٫۰KB، `ui-angular` ۱۲٫۹KB (gzip).
- **انجام‌نشده (آگاهانه):** گروه‌بندی گزینه‌های Select و محتوای سفارشی گزینه، Slider دو‌دستگیره (range) و عمودی، و بررسی CSS اسلایدر در مرورگرهای غیر Chromium. «انتخاب همه» با `indeterminate` با خود `Checkbox` ممکن است و ظاهر آن در مثال‌ها آمده، اما الگوی آماده‌ی جدا ندارد. با این موج، فهرست موج ۱ جز موارد بالا تمام است.

## موج ۱: باقیمانده‌ها (2026-11-16)

- **گروه‌بندی در Select:** `options` حالا `SelectItem[]` است: یا گزینه (`{ value, label }`) یا گروه (`{ label, options }`)؛ گروه تو در تو نمی‌شود. ماشین `group(index)` را می‌دهد (`root` با `role="presentation"`، `label` و `list` با `role="group"` و `aria-labelledby`). مرتب‌سازی، برچسب گزینه‌ی انتخاب‌شده و چندانتخابی روی فهرست تخت (`flattenOptions`) حساب می‌شوند.
- **محتوای سفارشی گزینه:** هر فریم‌ورک با ابزار خودش: `renderOption` در React، اسلات `option` در Vue، `optionTemplate` (یک `TemplateRef`) در Angular. فقط فهرست باز را عوض می‌کند؛ Select بسته و type-ahead همچنان از `label` استفاده می‌کنند (برای همین هر گزینه `data-label` دارد). `renderValue` (محتوای سفارشی در Select بسته) آگاهانه نیامد.
- **Slider دودستگیره (`range`):** دو `<input type="range">` روی هم، با یک rail رسم‌شده و بخش پر شده بین دو دسته. فقط خود thumb‌ها pointer می‌گیرند (`pointer-events: none` روی input و `auto` روی thumb). ماشین دو مقدار مرتب نگه می‌دارد: دسته‌ی پایین از بالایی رد نمی‌شود (`changeAt`) و کنترل بومی که جلو رفته بود به مقدار درست برگردانده می‌شود (در Vue، بدون این، DOM جلوتر از state می‌ماند). وقتی دو دسته روی یک مقدار بعد از وسط‌اند، پایینی `data-front` می‌گیرد تا هنوز قابل گرفتن باشد. نام دسترس‌پذیر: «<aria-label> minimum» و «<aria-label> maximum». در فرم هر دو مقدار با یک `name` می‌روند.
- **Slider عمودی:** همان طرح افقی که یک‌چهارم دور می‌چرخد (`rotate(-90deg)`)؛ کمترین مقدار پایین است، در RTL هم. کشیدن با ماشین و کلیدها بومی مرورگر می‌ماند. `length` ارتفاع را می‌دهد (پیش‌فرض ۲۰۰px). جای مقدار، نشانه‌ها و برچسب نشانه‌ها برای حالت عمودی جدا نوشته شد. در CSS عمداً `left` و `top` فیزیکی‌اند چون چرخش از جهت نوشتن پیروی نمی‌کند.
- **کنترل چندمرورگره:** Playwright حالا سه پروژه دارد: Chromium، Firefox و WebKit (CI هر سه را نصب می‌کند). همه‌ی آزمون‌ها (۷۳ در هر موتور: تصویر یکسان بین سه فریم‌ورک، axe، کلید و ماوس واقعی از جمله کشیدن thumb عمودی) در هر سه می‌گذرند و ظاهر اسلایدر در Firefox و WebKit با چشم هم دیده شد. مقایسه‌ی تصویر فقط بین فریم‌ورک‌ها در یک موتور است، نه بین موتورها.
- **آزمون:** conformance به ۶۷ سناریو در هر فریم‌ورک رسید. `ui` ۱۳۹، `ui-react` ۱۶۷، `ui-vue` ۱۶۶، `ui-angular` ۱۴۴.
- **بودجه (ثبت، بدون سقف سخت):** `ui` ۱۱٫۵KB، `styles.css` ۹٫۳KB، `ui-react` ۷٫۶KB، `ui-vue` ۹٫۶KB، `ui-angular` ۱۳٫۶KB (gzip).
- **هنوز انجام‌نشده:** محتوای سفارشی در Select بسته (`renderValue`)، گروه‌های تو در تو، جهت عمودی با `writing-mode` به‌جای چرخش (چرخش را برای پشتیبانی یکسان انتخاب کردیم)، و thumb تیره‌ی غیرفعال بدون شفافیت (زیر thumb غیرفعال رنگ track دیده می‌شود). بعد از این، موج ۱ تمام است و موج ۲ (نمایش و سطح) در بخش بعد آمده است.

## موج ۲: نمایش و سطح (2026-11-16)

هر ۱۴ قلم موج ساخته شد، در هر سه فریم‌ورک: Typography، Paper، Card (با CardHeader، CardContent، CardActions، CardMedia)، Divider، Avatar، Badge، SvgIcon، AppBar، Toolbar، List (با ListItem، ListItemButton، ListItemIcon، ListItemText، ListSubheader)، Table (با Container، Head، Body، Footer، Row، Cell)، Chip، Accordion (با Summary و Details) و Tooltip.

**چه چیزی ماشین دارد.** قاعده‌ی «ماشین فقط برای حالت یا رفتار واقعی» اجرا شد. بقیه‌ی قلم‌ها فقط CSS و تابع‌های `Part` بدون حالت‌اند (`typographyPart`، `paperPart`، `cardPart`، `dividerPart`، `avatarPart`، `badgeMarkPart` با `badgeState`، `svgIconPart`، `appBarPart`) و یک تابع عمومی `displayPart(class, data)` برای بقیه (Card header و content، List، Table، Toolbar). سه ماشین جدید: `createChip` (نقش و صفحه‌کلید)، `createAccordion` (باز یا بسته، کنترل‌شده یا نه) و `createTooltip` (تأخیر، hover، focus، Escape، `aria-describedby`، جای‌گذاری). همان DOM در هر سه فریم‌ورک تولید می‌شود، با دو استثنای آگاهانه‌ی Angular پایین‌تر.

**تصمیم‌های هر قلم:**

- **Typography:** ظاهر `variant` است و عنصر جدا (`component`)، پس ساختار سند و ظاهر به هم گره نمی‌خورند. در Angular قالب نمی‌تواند تگ را از input انتخاب کند: `omni-typography` یک directive روی `h2` یا `p` یا `span` ی است که کاربر می‌نویسد.
- **Paper و Card:** `elevation` از ۰ تا ۲۴ با `data-elevation`؛ در حالت تیره از ۸ به بالا overlay سفید می‌گیرد (مثل Material) و از ۱۶ overlay قوی‌تر. Card یک Paper است با کلاس `omni-card`. `CardActionArea` ساخته نشد (دکمه‌ای که کل کارت را می‌پوشاند سؤال جداگانه‌ی a11y دارد).
- **Divider:** `<hr>` واقعی. با متن، `div` با `role="separator"`. داخل List یک `li` است که `aria-hidden` می‌گیرد؛ آزمون axe نشان داد `li` با `role="separator"` یا `presentation` داخل `ul` را رد می‌کند («list فقط li می‌گیرد»). MUI همین خط را `role="separator"` می‌گذارد.
- **Avatar:** تصویر، حروف یا آیکون؛ اگر تصویر بالا نیامد، محتوا و بعد آدم عمومی. رنگ حروف سیاه روی grey 400 است (نسبت ۱۱ به ۱) به‌جای سفید Material (۱٫۹ به ۱، زیر AA). در Angular اولین نسخه آدم عمومی را همیشه می‌ساخت و با `:only-child` پنهان می‌کرد، اما متن (گره‌ی text) در `:only-child` شمرده نمی‌شود؛ حالا بعد از `ngAfterContentInit` دیده می‌شود محتوایی هست یا نه.
- **Badge:** `badgeState` متن (`99+`)، مخفی بودن (صفر، خالی) را حساب می‌کند. جابه‌جایی گوشه با `translate` و متغیر `--_dir` است و در RTL برعکس می‌شود (آزمون مرورگر مختصات را در RTL می‌سنجد).
- **SvgIcon:** بدون مجموعه‌ی آیکون (بیرون از دامنه). تزئینی (`aria-hidden`) مگر `titleAccess` بدهند. فرزندانش محتوای SVG است؛ در Angular `svg[omni-svg-icon]` مستقیم روی `<svg>` است.
- **List:** `ListItemButton` یک `<button>` یا `<a>` واقعی داخل `li` است (نه `div role=button` مثل MUI) و `aria-current` می‌گیرد. `List` نمی‌تواند `component="nav"` باشد (`li` مستقیم زیر `nav` نامعتبر است و axe می‌گیرد)؛ فهرست لینک‌ها را داخل `nav` می‌گذارند. کنش ثانویه (`secondaryAction`) در React پراپ، در Vue اسلات، در Angular directive `omniListItemAction` است.
- **Table:** `<table>` بومی. سلول در `thead` و `tfoot` با CSS ساختاری (`thead .omni-table__cell`) شکل می‌گیرد، پس Angular که `th` و `td` را خودش می‌نویسد به context نیاز ندارد؛ در React و Vue `TableHead` یک context می‌دهد تا سلول `th` با `scope="col"` شود. `align="left"` و `"right"` منطقی‌اند (start و end) تا در RTL آینه شوند. `TableSortLabel` و `TablePagination` نیامدند (Pagination در موج ۳ است).
- **Chip:** با `onClick` دکمه می‌شود (`role="button"`، tabindex، Enter روی keydown و Space روی keyup مثل دکمه‌ی بومی؛ ماشین فقط `click()` می‌زند تا handler خود کاربر اجرا شود). با `onDelete` آیکون حذف می‌آید و Backspace یا Delete روی chip فوکوس‌شده حذف می‌کند (`aria-keyshortcuts`). خود آیکون `aria-hidden` و فقط هدف ماوس است؛ مسیر صفحه‌کلید خود chip است، مثل MUI. `aria-disabled` برای هر chip غیرفعال گذاشته می‌شود تا برای فناوری کمکی «در دسترس نیست» باشد (و از بررسی contrast کنار برود). **تفاوت فریم‌ورک‌ها:** Vue وجود شنونده را از vnode می‌خواند (`@click` دکمه می‌کند، `@delete` آیکون می‌آورد)، React از وجود پراپ، و Angular نمی‌تواند بفهمد `(click)` ساده بسته شده یا نه، پس `clickable` لازم است و `(delete)` یک `@Output` است (وجود شنونده با `observed`). `deleteIcon` سفارشی نیامد.
- **Accordion:** `<button>` داخل heading (`headingLevel` پیش‌فرض ۳) با `aria-expanded` و `aria-controls`، و ناحیه‌ی `role="region"` با نام. `<details>` بومی انتخاب نشد: حالت کنترل‌شده (پدر مالک state است) و انیمیشن ارتفاع با آن سخت است و `details` در اسکرین‌ریدرها برای کنترل بیرونی بد می‌خواند. ناحیه همیشه در DOM است و با `grid-template-rows: 0fr` به `1fr` و `visibility: hidden` بعد از پایان انیمیشن بسته می‌شود، پس هم از درخت دسترس‌پذیری و Tab بیرون می‌رود، هم نیازی به تایمر نیست، هم HTML سرور و کلاینت یکی است. با reduced motion گذار صفر است (آزمون مرورگر `transition-duration: 0s` را می‌سنجد). «گروه آکاردئون که فقط یکی باز بماند» نیامد (با `expanded` کنترل‌شده ساخته می‌شود).
- **Tooltip:** توصیف است نه نام (`aria-describedby` فقط تا وقتی باز است، تا به عنصر ناموجود اشاره نکند). با ماوس بعد از `enterDelay` (۱۰۰ms) و با فوکوس صفحه‌کلید بلافاصله باز می‌شود (فوکوس ناشی از کلیک ماوس نه؛ `:focus-visible`)، با خروج، blur و Escape (در سند، هر جا فوکوس باشد) بسته می‌شود، و تا وقتی ماوس روی خود tooltip است می‌ماند (WCAG 1.4.13). لمس باز نمی‌کند. ماشین `attachTrigger(element)` را دارد، پس هر فریم‌ورک فقط «کدام عنصر trigger است» را می‌گوید: React و Vue آن را داخل یک `span` با `display: contents` می‌گذارند و اولین فرزند عنصری‌اش trigger است؛ Angular یک directive روی خود عنصر است (متن‌محور، `omniTooltip="..."`) که پنل را با `ViewContainerRef` می‌سازد و با `ElementPortal` به `<body>` می‌برد. تفاوت DOM: فقط آن `span` بدون ظاهر. `arrow`، محتوای غنی در Angular و لمس نیامد.

**چهار چیز که فقط مرورگر واقعی نشان داد (و تست jsdom نمی‌دید):**

1. **Tooltip در React:** وقتی ماوس از trigger به خود tooltip می‌رود، React `onPointerEnter` را از `pointerout` می‌سازد و آن را *قبل از* `pointerleave` بومی trigger صدا می‌زند؛ پس لغو بستن زودتر از شروع آن می‌رسید و tooltip می‌بست. حالا ماشین «ماوس روی tooltip است» را نگه می‌دارد (و یک tick مهلت هم می‌دهد حتی با `leaveDelay` ۰). Vue و Angular ترتیب دیگری دارند و از اول درست بودند؛ تست واحد هر دو ترتیب را دارد.
2. **axe و `li`:** خط جداکننده‌ی داخل List (بالا، در بخش Divider).
3. **contrast:** دکمه‌ی متنی `primary` روی AppBar با `color="default"` (۴٫۱ به ۱) رد می‌شود؛ مثال از `color="inherit"` استفاده می‌کند. این از طراحی Material می‌آید (همان در MUI)؛ در مستندات نیامده، چون به رنگ‌های کاربر بستگی دارد. رنگ `secondary` در تم brand (فیروزه‌ای) هم روی سفید contrast کافی ندارد، پس `display-brand` فقط مقایسه‌ی تصویری دارد و در axe نیست.
4. **Avatar در Angular:** `:only-child` متن را نمی‌شمارد (بالا، در بخش Avatar).

**آزمون:** conformance به ۹۷ سناریو در هر فریم‌ورک رسید (۳۰ سناریوی تازه، از جمله axe برای سطح‌ها، لیست و جدول، chipها، آکاردئون‌ها و tooltip باز). `ui` ۱۵۵ آزمون واحد (۱۶ تازه برای partها و سه ماشین)، `ui-react` ۱۹۷، `ui-vue` ۱۹۶، `ui-angular` ۱۷۴. مثال‌ها صفحه‌ی `?view=display` گرفتند (همان صفحه در سه فریم‌ورک، بدون تغییر صفحه‌ی قبلی) و Playwright ۱۱۵ آزمون در هر موتور دارد (شش مقایسه‌ی تصویری تازه روی کل صفحه: روشن، تیره، brand، RTL، tooltip باز، آکاردئون باز؛ axe روی پنج حالت؛ و کلید و ماوس واقعی برای tooltip با فوکوس و hover، آکاردئون، chipها، بازگشت avatar، سمت badge در RTL و reduced motion).

**بودجه (ثبت، بدون سقف سخت):** `ui` ۱۳٫۵KB، `styles.css` ۱۳٫۰KB، `ui-react` ۱۰٫۳KB، `ui-vue` ۱۳٫۴KB، `ui-angular` ۱۹٫۳KB (gzip)؛ رشد ۱۸ تا ۴۰ درصد در یک موج با ۱۴ قلم و سه فریم‌ورک است، پس توضیح‌خواه ولی انتظارشده. سقف‌های `.size-limit.json` به‌همین اندازه به‌علاوه‌ی حدود ۱۵٪ رفتند. بسته‌های داده‌ای (`core`، `query`، `api`) دست نخوردند.

**انجام‌نشده (آگاهانه؛ در موج ۳ همه انجام شدند، بخش بعد):** `CardActionArea`، `AvatarGroup`، `TableSortLabel`، `TablePagination`، گروه آکاردئون، `arrow` و لمس برای Tooltip، `deleteIcon` سفارشی برای Chip، محتوای غنی در Tooltip برای Angular (Popover در موج ۳)، ورودی‌های `alignItems` و `ListItemAvatar` در List، و `component` برای Table (عنصرها بومی‌اند و تغییر نمی‌کنند). هیچ‌کدام برای تمام شدن موج لازم نبود و هر کدام یک تصمیم جداگانه می‌خواهد.

## موج ۳: بازخورد و ناوبری (2026-11-16)

دامنه: هر ۱۴ قلم موج (Alert، Snackbar، Backdrop، CircularProgress، LinearProgress، Skeleton، Drawer، Popover، Breadcrumbs، Link، Pagination، Stepper، BottomNavigation، SpeedDial) **به‌علاوه‌ی** نُه موردی که موج ۲ آگاهانه عقب انداخت: `CardActionArea`، `AvatarGroup`، `TableSortLabel`، `TablePagination`، گروه آکاردئون، `arrow` و لمس برای Tooltip، `deleteIcon` سفارشی برای Chip، محتوای غنی Tooltip در Angular، و `ListItemAvatar` با `alignItems`. هر سه فریم‌ورک، همان قاعده‌ی موج ۲: چیزی که حالت یا رفتار ندارد فقط CSS و `Part` است؛ بقیه ماشین می‌گیرند.

**چه چیزی ماشین دارد.** پنج ماشین تازه: `createSnackbar` (باز و بسته با تایمر خودکار از `Scheduler`، مکث با hover و فوکوس)، `createPopover` (باز بودن، Escape، کلیک بیرون، فوکوس، جای‌گذاری)، `createPagination` (صفحه‌ی کنترل‌شده یا نه، فهرست دکمه‌ها با `ellipsis`)، `createAccordionGroup` (کدام پنل باز است) و `createSpeedDial` (باز بودن با hover و کلیک، جهت‌های پیکان، Escape). Drawer ماشین جدید ندارد: `temporary` همان `createDialog` است (تله‌ی فوکوس، قفل اسکرول، Escape)، `persistent` و `permanent` فقط CSS و `data-state`‌اند. Tooltip برای لمس و `arrow` گسترش یافت، نه ماشین جدید. بقیه فقط `Part` و تابع‌های خالص‌اند: `alertPart`، `progressPart`، `skeletonPart`، `linkPart`، `breadcrumbItems`، `stepPart`، `bottomNavigationActionPart` و `tablePaginationState`.

**تصمیم‌های هر قلم:**

- **Alert:** `severity` (پیش‌فرض `success`، مثل MUI)، `variant` (`standard`، `filled`، `outlined`)، `icon` سفارشی یا `false`، `action` و `onClose` (دکمه‌ی بستن با `aria-label="Close"`)، `AlertTitle`. نقش برای `error` و `warning` `alert` و برای `info` و `success` `status` است، تا پیام‌های غیرفوری صفحه‌خوان را قطع نکنند.
- **Snackbar:** `open`، `autoHideDuration` (پیش‌فرض بدون بسته شدن خودکار)، `onClose(event, reason)` با دلیل‌های `timeout`، `outsidePress` و `escapeKeyDown`، `anchorOrigin`، `message`، `action`. تایمر با hover یا فوکوس داخل متوقف می‌شود و پایان مکث نصف مدت را دوباره می‌شمارد (WCAG 2.2.1). بدون صف داخلی: صف‌کردن پیام‌ها کار برنامه است (یک `key` که عوض شود کافی است). محتوا `role="status"` است، چون `alert` برای پیام موقت خیلی تهاجمی است؛ `Alert` داخل Snackbar نقش خود را دارد.
- **Backdrop:** یک `div` تزئینی (`aria-hidden`) با گذار `opacity` و `visibility`، `invisible`، `onClick`. Dialog و Drawer پس‌زمینه‌ی خودشان را دارند و از آن استفاده نمی‌کنند.
- **CircularProgress و LinearProgress:** `role="progressbar"`؛ با `value` قطعی (`aria-valuenow`) و بدون آن نامعین (بدون `aria-valuenow`). `LinearProgress` حالت `buffer` را هم دارد (`valueBuffer`)؛ `query` نیامد. چرخش و حرکت با reduced motion به یک گردش کند تبدیل می‌شود نه ایستا، چون ایستا یعنی «قفل کرده» به نظر می‌آید.
- **Skeleton:** `variant` (`text`، `circular`، `rectangular`، `rounded`)، `animation` (`pulse`، `wave`، `false`)، `width` و `height` به متغیر CSS تبدیل می‌شوند. `aria-hidden`؛ ظاهر خود را با `aria-busy` روی پدر اعلام می‌کند، نه روی Skeleton.
- **Drawer:** `anchor` (چهار جهت منطقی: `start` و `end` در RTL آینه می‌شوند، `top`، `bottom`) و `variant`. `temporary` یک Dialog است (modal، Escape، کلیک روی پس‌زمینه)؛ `persistent` یک `<aside>` است که باز و بسته می‌شود و فوکوس را نمی‌گیرد؛ `permanent` فقط یک `<aside>`.
- **Popover:** عنصر لنگر را کاربر می‌دهد (`anchorEl` در React، `anchor` در Vue و Angular)، `placement`، و غیرمودال است: صفحه قفل نمی‌شود، فقط Escape، کلیک بیرون و فوکوس. `role="dialog"` با `aria-label` اجباری. همین Popover جایگزینی است که ADR موج ۲ برای محتوای غنی Tooltip نام برد.
- **Breadcrumbs:** `<nav aria-label="breadcrumb">` با `ol`، جداکننده‌ی تزئینی، `maxItems` با `itemsBeforeCollapse` و `itemsAfterCollapse` که وسط را زیر یک دکمه‌ی «Show path» جمع می‌کند. آخرین قلم `aria-current="page"` می‌گیرد. جداکننده در RTL آینه می‌شود.
- **Link:** `<a>` بومی با `underline` و `color`؛ بدون ماشین.
- **Pagination:** `<nav aria-label="pagination navigation">` با دکمه‌های واقعی، `aria-current="page"` برای صفحه‌ی فعلی، `aria-label="Go to page 3"`. فهرست دکمه‌ها (`siblingCount`، `boundaryCount`، `showFirstButton`، `showLastButton`، `hidePrevButton`، `hideNextButton`) خروجی `paginationItems` است و در ماشین هر سه فریم‌ورک را یکی می‌کند. `variant` (`text` / `outlined`)، `shape`، `size`، `color`.
- **Stepper:** `ol` از `Step`ها؛ شمارش با اندیس خود Step در والد (React با context، Vue با رندر تابعی که اندیس را به vnodeها می‌دهد، Angular با `contentChildren`). `activeStep`، `orientation`، `alternativeLabel`، `nonLinear`؛ `Step` وقتی `onClick` دارد یک `button` است. آیکون: عدد، تیک (completed) یا علامت خطا. `aria-current="step"` روی گام فعال. `StepContent` جدا نیامد: محتوای گام عمودی فرزند `Step` است.
- **BottomNavigation:** `<nav>` از دکمه‌ها با `aria-current="page"`، `showLabels`، **فقط کنترل‌شده** (`value` و `onChange`): حالت داخلی بدون ماشین و بی‌دلیل بود، چون برنامه همیشه route را نگه می‌دارد.
- **SpeedDial:** دکمه‌ی Fab (`aria-haspopup="menu"`، `aria-expanded`) و فهرست `role="menu"` از `SpeedDialAction` با `role="menuitem"`. با hover و کلیک باز می‌شود؛ Escape می‌بندد و فوکوس را به Fab برمی‌گرداند؛ پیکان‌ها (در جهت چیدمان) بین کنش‌ها می‌روند. برچسب هر کنش `aria-label` و tooltip ایستای CSS است (نه Tooltip ماشینی: داخل یک منوی باز هم‌تراز دو لایه‌ی روی هم لازم نیست).

**موارد موج ۲:**

- **CardActionArea:** یک `<button>` (یا `<a>` با `href`) که محتوای کارت را می‌پوشاند؛ بدون ماشین. فقط وقتی کل کارت یک هدف است، و نباید دکمه‌ی دیگری داخلش باشد (قاعده‌ی HTML، در مستندات).
- **AvatarGroup:** `max` (پیش‌فرض ۵) و `total`؛ بیشتر از آن یک Avatar «+N» می‌شود. React و Vue فرزندهای اضافه را رندر نمی‌کنند؛ Angular نمی‌تواند فرزند طرح‌ریزی‌شده را حذف کند و آن‌ها را `hidden` می‌کند (دیده نمی‌شوند، ولی در DOM می‌مانند؛ تفاوت آگاهانه و بدون اثر دسترس‌پذیری).
- **TableSortLabel:** `<button>` در سلول سرستون با پیکان؛ `TableCell` یک `sortDirection` می‌گیرد و `aria-sort` را می‌نویسد. مرتب‌سازی خود داده کار برنامه است.
- **TablePagination:** سطر پایین جدول: «Rows per page» با `<select>` بومی (نه Select ماشینی: داخل `td` هم‌تراز ساده‌تر و قابل استفاده در موبایل است)، «۱ تا ۱۰ از ۱۰۰» با `aria-live="polite"` و دکمه‌های قبلی و بعدی. همیشه کنترل‌شده (`page`، `rowsPerPage`، `onPageChange`).
- **AccordionGroup:** ماشین `createAccordionGroup` یک `value` (کلید پنل باز) نگه می‌دارد؛ `Accordion` با prop `value` درون گروه می‌آید و `expanded` را از گروه می‌گیرد. `multiple` چندتا را باز نگه می‌دارد. بیرون از گروه رفتار قبلی است.
- **Tooltip `arrow`:** پیکان با middleware `arrow` ی floating-ui (`autoPosition` یک گزینه‌ی `arrow` گرفت) تا با `shift` هم به trigger اشاره کند. **لمس:** نگه‌داشتن روی trigger بعد از `enterTouchDelay` (۷۰۰ms) باز می‌کند و `leaveTouchDelay` (۱۵۰۰ms) بعد از رها کردن می‌بندد؛ ضربه‌ی کوتاه همان رفتار عنصر است و چیزی باز نمی‌کند.
- **Chip `deleteIcon`:** در React پراپ، در Vue اسلات `deleteIcon`، در Angular directive `omniChipDeleteIcon`؛ همان نقش و کلیک آیکون پیش‌فرض را می‌گیرد.
- **Tooltip غنی در Angular:** `omniTooltip` علاوه بر رشته یک `TemplateRef` می‌پذیرد.
- **ListItemAvatar و `alignItems`:** `ListItemAvatar` یک `div` با فاصله‌ی ثابت؛ `alignItems="flex-start"` روی `ListItem` و `ListItemButton` متن چندخطی را از بالا تراز می‌کند.

**آزمون و بودجه:** هر قلم یک سناریوی conformance با axe در هر سه فریم‌ورک دارد و صفحه‌ی `?view=feedback` در مثال‌ها اضافه می‌شود (تصویر یکسان بین فریم‌ورک‌ها در روشن، تیره، برند و RTL، و هر تکه‌ی بازشونده). اعداد نهایی در بخش «نتیجه‌ی موج ۳» پایین ثبت شده‌اند.

### نتیجه‌ی موج ۳ (2026-11-16)

هر ۱۴ قلم موج و هر ۹ قلم عقب‌افتاده‌ی موج ۲ در هر سه فریم‌ورک ساخته شد؛ چیزی جا نماند. تصمیم‌هایی که حین ساخت عوض شد یا اضافه شد:

- **ماشین‌ها `defaultPage` و `defaultValue` را دیر می‌پذیرند.** `createPagination` و `createAccordionGroup` مقدار پیش‌فرض را از props می‌خوانند (نه فقط هنگام ساخت) و تا وقتی کاربر چیزی انتخاب نکرده همان را نشان می‌دهند. Angular ورودی‌ها را بعد از ساخت ماشین می‌رساند؛ بدون این، پیش‌فرض یا باید «بی‌صدا» اعمال می‌شد یا گم می‌شد.
- **Breadcrumbs در Angular الگو می‌گیرد.** projection نمی‌تواند هر فرزند را داخل `li` بپیچد، پس آیتم‌ها `*omniCrumb` (یک `TemplateRef`) هستند. خروجی کلیک `Step` در Angular `(activate)` است، چون `(click)` روی خود `li` برای کل گام شلیک می‌شود. `AvatarGroup` در Angular فرزندهای اضافه را `hidden` می‌کند و حذف نمی‌کند.
- **ترتیب DOM در AvatarGroup:** ترتیب طبیعی (نه معکوس با `row-reverse`)، چون Angular نمی‌تواند فرزندان را جابه‌جا کند؛ آواتار بعدی روی قبلی می‌افتد.
- **SpeedDial بدون انیمیشن خروج.** اولین نسخه `visibility` را با تأخیر گذار می‌داد و مرورگر واقعی نشان داد اکشن‌ها بعد از باز شدن تا پایان تأخیر هنوز قابل فوکوس نیستند (کلید پیکان بی‌اثر بود؛ jsdom CSS ندارد و نمی‌دید). حالا بسته شدن فوری است.
- **`Snackbar` و دلیل بستن:** `outsidePress` (همان واژگان بقیه‌ی ماشین‌ها) به‌جای `clickaway`؛ `CloseReason` یک مقدار تازه گرفت: `timeout`.
- **Drawer با ماشین Dialog.** هیچ ماشین جدیدی برای آن نیامد؛ `container` شفاف تمام‌صفحه کلیک روی خالی را می‌گیرد و `backdropClick` همان Dialog است.

**آزمون:** conformance به ۱۵۴ سناریو در هر فریم‌ورک رسید (۵۷ تازه، همه با axe یا کنار آن). `ui` ۱۸۹ آزمون واحد (۳۴ تازه)، `ui-react` ۲۵۴، `ui-vue` ۲۵۳، `ui-angular` ۲۳۱. مثال‌ها صفحه‌ی `?view=feedback` گرفتند و Playwright به ۲۰۹ آزمون در هر موتور (Chromium، Firefox، WebKit) رسید: ده مقایسه‌ی تصویری تازه (روشن، تیره، برند، RTL، و snackbar، drawer، drawer در RTL، popover، speed dial و arrow tooltip باز)، axe روی نُه حالت تازه، و ۲۱ آزمون کلید و ماوس واقعی (از جمله لمس نگه‌داشته، ترتیب تب داخل drawer، سمت `start` در RTL، پیکان‌های SpeedDial، و وارونه شدن آیکون‌های Pagination در RTL).

**بودجه (ثبت، بدون سقف سخت):** `ui` ۱۷٫۳KB، `styles.css` ۱۷٫۴KB، `ui-react` ۱۴٫۲KB، `ui-vue` ۱۸٫۴KB، `ui-angular` ۲۷٫۵KB (gzip)؛ رشد ۲۸ تا ۴۲ درصد برای ۲۳ قلم در سه فریم‌ورک، پس توضیح‌خواه ولی انتظارشده. سقف‌های `.size-limit.json` به همین اندازه به‌علاوه‌ی حدود ۱۵٪ رفتند.

**انجام‌نشده (آگاهانه):** `StepContent` و `StepConnector` جدا (محتوای گام عمودی فرزند `Step` است)، حالت `query` در LinearProgress، `BottomNavigation` غیرکنترل‌شده، صف داخلی Snackbar، `variant` و `color` برای Skeleton جدا از `variant`، Popover با `anchorPosition` (فقط `anchorEl`)، `Drawer` قابل کشیدن با لمس (SwipeableDrawer)، و `SpeedDial` با Tooltip ماشینی به‌جای برچسب CSS. `TablePagination` همیشه کنترل‌شده است و `<select>` بومی دارد. بعد از این موج ۳ تمام است و موج ۴ (چیدمان و ابزار) مانده.

## موج ۴: چیدمان و ابزار (2026-11-23)

دامنه: Box، Container، Grid، Stack، ImageList، Modal، Popper، ClickAwayListener، پنج گذار (Fade، Grow، Collapse، Slide، Zoom)، `useMediaQuery`، NoSsr و Autocomplete، هر سه فریم‌ورک. چون Autocomplete به‌تنهایی به اندازه‌ی چند قلم کار است، موج سه زیرموج می‌شود که هرکدام جدا ادغام می‌شود و قاعده‌ی «هر سه فریم‌ورک، conformance، مستندات» برای هرکدام جدا اعمال می‌شود:

- **۴الف، چیدمان:** Box، Container، Grid، Stack، ImageList، NoSsr، `useMediaQuery`. بیشتر CSS و `Part` است.
- **۴ب، ابزارهای لایه:** Modal، Popper، ClickAwayListener و گذارها.
- **۴ج، Autocomplete.**

**چه چیزی ماشین دارد.** سه ماشین تازه: `createMediaQuery` (یک `Subscribable` روی `matchMedia`، با `defaultMatches` برای SSR)، `createTransition` (حالت‌های `entering`، `entered`، `exiting`، `exited` با تایمر از `Scheduler`؛ CSS فقط `data-state` را می‌خواند) و `createAutocomplete` (روی منطق فهرست `Select`). Modal همان `createDialog` است و Popper همان `autoPosition`؛ هیچ‌کدام ماشین جدید نمی‌گیرند. ClickAwayListener تابع `onClickAway(element, handler)` در `dom/` است. Box، Container، Grid، Stack و ImageList فقط `Part` و تابع خالص‌اند.

**تصمیم‌های هر قلم:**

- **Box:** `component` (پیش‌فرض `div`) و فقط propهای سیستمی بخش ۳: `m` و `p` (با `x`، `y`، `t`، `r`، `b`، `l`)، `gap`، `display`، `flex`، `alignItems`، `justifyContent`، `width`، `height`، `minWidth`، `maxWidth`، `position`، `bgcolor`، `color`. عدد یعنی ضریب `--omni-spacing` (فقط برای فاصله‌ها)، رشته بدون تغییر می‌ماند، `bgcolor` و `color` مسیر palette می‌گیرند (`primary.main`). بدون `sx`. مقدار واکنش‌گرا (`{ xs, md }`) به متغیر CSS هر نقطه‌ی شکست تبدیل می‌شود و قواعد media-query را CSS تم می‌نویسد، نه یک `<style>` برای هر نمونه؛ پس کار روی سرور و بدون flash است. *باید حین ساخت راستی‌آزمایی شود:* نقطه‌های شکست سفارشی `createTheme` در CSS ایستا نمی‌گنجند و باید در خروجی `themeCss` بیایند.
- **Container:** `maxWidth` (`xs` تا `xl` یا `false`)، `fixed`، `disableGutters`. فقط CSS.
- **Grid:** مدل Grid v2 (CSS grid با ۱۲ ستون): `container`، `size` (عدد یا شیء واکنش‌گرا؛ `auto` و `grow` بعداً حذف شدند، «نتیجه‌ی موج ۴الف» را ببینید)، `offset`، `spacing`، `columnSpacing`، `rowSpacing`. Grid قدیمی (`item xs={6}`) نیامد.
- **Stack:** `direction` (واکنش‌گرا)، `spacing` با `gap` واقعی، `divider` به‌صورت مرز CSS بین فرزندان (`> * + *`) و نه المان تازه، چون Angular نمی‌تواند فرزند projectشده را بپیچد.
- **ImageList:** `variant` (`standard`، `quilted`، `masonry`، `woven`)، `cols`، `gap`، `rowHeight`؛ `ImageListItem` با `cols` و `rows`؛ `ImageListItemBar` با `title`، `subtitle`، `actionIcon`، `position`. masonry با `column-count` است.
- **NoSsr:** فرزند را بعد از mount رندر می‌کند؛ `defer` (بعد از اولین paint) و `fallback`. Angular: `*omniNoSsr`.
- **`useMediaQuery(query)`:** React `useMediaQuery`، Vue `useMediaQuery` (یک `Ref<boolean>`)، Angular `injectMediaQuery` (یک `Signal<boolean>`)، همه روی `createMediaQuery`. گزینه‌ها: `defaultMatches` (پیش‌فرض `false`، همان مقدار روی سرور و هنگام hydrate) و `noSsr`. کوئری می‌تواند تابعی از `theme.breakpoints` باشد (`up('md')`).
- **Modal:** سطح پایین‌تر از Dialog: پس‌زمینه، تله‌ی فوکوس، قفل اسکرول و Escape، بدون Paper و بدون نقش `dialog` پیش‌فرض (`role` را کاربر می‌دهد). `open`، `onClose(event, reason)`، `keepMounted`، `disableEscapeKeyDown`، `hideBackdrop`، `disablePortal`. Dialog و Drawer بازنویسی نمی‌شوند.
- **Popper:** فقط جای‌گذاری، بدون نقش، فوکوس یا بستن: `open`، `anchorEl`، `placement`، `offset`، `keepMounted`، `disablePortal`، `flip` و `shift` را `autoPosition` دارد. گزینه‌ی `modifiers` ی Popper.js نمی‌آید.
- **ClickAwayListener:** یک فرزند؛ `onClickAway`، `mouseEvent` (پیش‌فرض `pointerdown`، یا `click` یا `false`)، `touchEvent`. کلیکی که داخل فرزند شروع شد و بیرون تمام شد «بیرون» نیست. Angular: دایرکتیو `omniClickAway` روی همان المان.
- **گذارها:** `in`، `appear`، `timeout`، `unmountOnExit`، `mountOnEnter`، `onEnter` تا `onExited`، `easing`. Fade و Zoom و Grow با `opacity` و `transform`؛ Slide با `direction` و فاصله‌ای که `attach()` تا لبه‌ی صفحه می‌سنجد (`--omni-slide-x` و `--omni-slide-y`)؛ Collapse با `orientation` و `collapsedSize` و اندازه‌ی سنجیده‌شده (`--omni-collapse-size`). با reduced motion گذار فوری است (در موج ۳ برای SpeedDial و Drawer همین درس را گرفتیم: `visibility` تأخیردار فوکوس را قفل می‌کند). `TransitionGroup` نمی‌آید.
- **Autocomplete:** الگوی combobox در ARIA 1.2 (`role="combobox"` روی input، `aria-activedescendant`، `role="listbox"` و `option`). `options`، `value` و `defaultValue`، `inputValue`، `onChange`، `onInputChange`، `multiple` (مقدارها Chip می‌شوند)، `freeSolo`، `filterOptions` با `createFilterOptions` (پیش‌فرض: شامل‌بودن بدون حساسیت به حروف)، `getOptionLabel`، `isOptionEqualToValue`، `groupBy`، `disableClearable`، `disableCloseOnSelect`، `clearOnEscape`، `openOnFocus`، `autoHighlight`، `loading` و `loadingText`، `noOptionsText`، `disabled`، و رندر سفارشی گزینه (`renderOption` در React، اسلات در Vue، الگو در Angular). ورودی ظاهر TextField را دارد.

**بیرون از دامنه (آگاهانه):** `sx`، `TransitionGroup`، `modifiers` ی Popper، `useAutocomplete` به‌عنوان hook عمومی، مجازی‌سازی فهرست در Autocomplete، بارگذاری ناهمگام جز `loading`، `Grid` قدیمی، `Hidden` و `Unstable_Grid`.

**ترتیب و معیار پایان:** ۴الف، ۴ب، ۴ج، هرکدام با ترتیب موج‌های قبل (ADR، ماشین‌ها و CSS در `ui`، سه آداپتر، سناریوهای conformance با axe، صفحه‌ی مثال و Playwright در سه موتور، مستندات، changeset، سقف‌های `.size-limit.json`). تصمیم‌های عوض‌شده حین ساخت در «نتیجه‌ی موج ۴» ثبت می‌شوند.

### نتیجه‌ی موج ۴الف (2026-11-23)

Box، Container، Grid، Stack، ImageList (با ImageListItem و ImageListItemBar)، NoSsr و `useMediaQuery` در هر سه فریم‌ورک ساخته شد. تصمیم‌هایی که حین ساخت عوض شد:

- **Grid با CSS grid است، نه flex؛ `size="auto"` و `size="grow"` حذف شد.** با flex باید پهنای هر آیتم را از فاصله‌ی والد حساب کرد، و Grid تو در تو که خودش هم آیتم است فاصله‌ی والد را نمی‌بیند (متغیر CSS هر عنصر مال خودش است). با CSS grid فاصله مال خود grid است و محاسبه‌ای نمی‌ماند، ولی «عرض به اندازه‌ی محتوا» و «بقیه‌ی سطر» ممکن نیست. فرزند بدون `size` کل سطر را می‌گیرد (در MUI عرضش به اندازه‌ی محتواست).
- **ریسپانسیو با توکن و متغیر، نه `<style>`.** هر مقدار نقطه‌شکستی یک متغیر `--_نام-bp` و یک توکن `نام@bp` در `data-sx` می‌شود؛ قواعد media-query را `layoutCss(values)` می‌نویسد. `styles.css` و `layout.css` آن را برای نقطه‌های پیش‌فرض دارند و theme با نقطه‌های دیگر خودش `layoutCss` را فرا می‌خواند. همین پرسشی بود که ADR باز گذاشته بود.
- **`Stack divider` یک مرز CSS است و جهت ساده می‌خواهد**؛ با جهت وابسته به نقطه‌ی شکست، سمت مرز معلوم نمی‌شود.
- **Box در Vue ویژگی‌ها را از `attrs` می‌خواند** (`align-items` و `alignItems` هر دو)، و در Angular هر prop سیستمی یک `@Input` است (فهرست باید ایستا باشد تا AOT بفهمدش). عدد در Vue باید با `:` بیاید.
- **`*omniNoSsr` در Angular یک مقدار می‌خواهد:** `*omniNoSsr="true; fallback: tpl"` (ریزنحو نمی‌تواند با `;` شروع شود). جایگزینی در `afterNextRender` است، پس روی سرور و هنگام hydrate همان fallback دیده می‌شود.
- **`createMediaQuery` یک ماشین است** (`defaultMatches` برای سرور و hydrate، `attach()` فقط در مرورگر، `noSsr` برای برنامه‌هایی که هیچ‌وقت روی سرور رندر نمی‌شوند). `useMediaQuery` پرسش را به‌صورت رشته یا تابعی از theme می‌پذیرد.

**آنچه مرورگر واقعی نشان داد** (و jsdom نمی‌دید):

- **Grid:** قاعده‌ی «فرزند بدون `size` کل سطر» خاص‌تر از قاعده‌های `size` بود و آن‌ها را بی‌اثر می‌کرد. حالا کم‌ارزش است (`:where`)، `size` هر دو سر `grid-column` را می‌نویسد، و `offset` خاص‌تر است تا `size` یک نقطه‌ی شکست بزرگ‌تر آن را پاک نکند. `--_columns` روی هر container از نو تعریف می‌شود تا grid تو در تو ستون‌های والد را به ارث نبرد.
- **ImageList:** تصویر با `height: 100%` نوار `below` را از سلول بیرون می‌راند؛ سلول حالا ستون flex است و تصویر جا می‌دهد.
- **`useMediaQuery` در Vue با تابع theme خطا می‌داد:** `toValue` تابع را به‌جای getter صدا می‌زد، بدون theme. conformance حالا شکل تابعی را هم در هر سه فریم‌ورک می‌سنجد.

**محدودیت پذیرفته‌شده:** خط `Stack divider` لبه‌ی آغازین فرزند بعدی است، نه وسط فاصله (مثل `divide-*` در Tailwind، برخلاف MUI). وسط‌چینی یا padding فرزند را می‌نوشت یا روی عنصرهای جایگزین (`img`، `input`) کار نمی‌کرد.

**آزمون:** ۱۰ سناریوی تازه‌ی conformance در هر فریم‌ورک؛ یک آزمون hydration برای NoSsr، `useMediaQuery` و چیدمان در هر سه؛ `ui` ۲۰۰ آزمون، `ui-react` ۲۶۵، `ui-vue` ۲۶۴، `ui-angular` ۲۴۲. مثال‌ها صفحه‌ی `?view=layout` گرفتند و Playwright به ۲۶۶ آزمون در هر موتور (۷۹۸ در سه موتور، همه سبز) رسید: ۱۳ آزمون چیدمان واقعی در هر فریم‌ورک، مقایسه‌ی تصویری (روشن، تیره، برند، RTL، باریک، پهن) و axe. اندازه‌ها (gzip): `ui` ۱۸٫۹۸KB، `styles.css` ۱۹٫۷۵KB (سقف به ۲۲KB رفت)، `ui-react` ۱۴٫۷۵KB، `ui-vue` ۱۹٫۲۳KB، `ui-angular` ۲۹٫۱۸KB.

با این‌ها ۴الف تمام است؛ ۴ب و ۴ج مانده‌اند.

### نتیجه‌ی موج ۴ب (2026-12-04)

Modal، Popper، ClickAwayListener و پنج گذار در هر سه فریم‌ورک ساخته شد. تصمیم‌هایی که حین ساخت دقیق‌تر شد یا عوض شد:

- **گذار المان خودش را می‌کشد** (یک `div` دور محتوا) و فرزند را clone نمی‌کند؛ پس هر محتوایی کار می‌کند. در Angular میزبان `display: contents` است و نمی‌شود به آن `div` کلاس یا استایل داد.
- **`createTransition` دو مرحله دارد:** `setProps` فقط خواسته را ثبت می‌کند و `run(element)` بعد از به‌روز شدن DOM حرکت را شروع می‌کند، تا هیچ تایمر یا callback در حین رندر اجرا نشود. ماشین `data-status` را خودش هم روی المان می‌نویسد، چون نقطه‌ی شروع باید قبل از نقطه‌ی پایان رسم شود.
- **`appear` پیش‌فرض `true` است جز در Collapse** (مثل MUI). با reduced motion هر حرکت فوری است. `timeout="auto"` ی Grow و `TransitionGroup` نیامدند.
- **ClickAwayListener:** به‌جای `touchEvent` یک `touch` بولی دارد، چون `pointerdown` لمس را هم پوشش می‌دهد. پوشش آن `display: contents` است و «بیرون» بر اساس DOM است، پس کلیک در portal فرزند بیرون حساب می‌شود (برخلاف MUI در React). یک tick بعد از وصل شدن گوش می‌دهد تا کلیکی که آن را ساخت شمرده نشود.
- **Modal** همان `createDialog` است به‌علاوه‌ی `modalContentPart` که ویژگی‌های dialog را برمی‌دارد. **Popper** گزینه‌ی گذار ندارد.
- **Angular AOT:** فراداده‌ی مشترک `@Component` از یک شیء خوانده نمی‌شود. آزمون‌های JIT این را نمی‌دیدند و فقط build مثال‌ها دید.

**آزمون:** ۶ سناریوی تازه‌ی conformance در هر فریم‌ورک و گذارها در آزمون hydration؛ صفحه‌ی `?view=overlay` در مثال‌ها؛ Playwright برای حرکت واقعی میانه‌ی گذار، دور ماندن محتوای خارج‌شده از Tab، Modal، Popper و ClickAwayListener، به‌علاوه‌ی مقایسه‌ی تصویری و axe، در سه موتور. سقف‌های `.size-limit.json` برای `ui*` حدود ۱۵٪ بالاتر از اندازه‌ی فعلی رفتند.

نتیجه: `ui` ۲۱۱ آزمون، `ui-react` ۲۷۱، `ui-vue` ۲۷۰، `ui-angular` ۲۴۸ و Playwright ۹۴۲ آزمون در سه موتور، همه سبز.

۴ج (Autocomplete) مانده است.

### نتیجه‌ی موج ۴ج (2026-12-04)

Autocomplete در هر سه فریم‌ورک ساخته شد و با آن همه‌ی قلم‌های جدول موج‌ها (بخش ۵) تمام شد. تصمیم‌هایی که حین ساخت اضافه یا عوض شد:

- **ماشین خودش است، نه روی `Select`.** در Select فوکوس روی گزینه‌ها می‌رود؛ در combobox روی input می‌ماند و فقط `aria-activedescendant` حرکت می‌کند. تنها چیز مشترک `OpenMachine` است.
- **متن فقط بعد از تایپ فیلتر می‌کند:** باز کردن دوباره همه‌ی گزینه‌ها را نشان می‌دهد و گزینه‌ی انتخاب‌شده highlight است.
- **`getOptionDisabled`** به فهرست props اضافه شد، و `CloseReason` مقدار `blur` گرفت. `renderInput` ی MUI نیامد: props فیلد روی خود کامپوننت است.
- **Angular** `defaultInputValue` و `defaultOpen` ندارد (`[(inputValue)]` و `[open]` جای آن‌ها را می‌گیرند).
- **popup** وقتی چیزی برای گفتن ندارد (freeSolo بدون نتیجه) باز نمی‌شود، و متن «No options» و «Loading…» بیرون از listbox و با `role="status"` است.

**باگ‌هایی که آزمون‌ها گرفتند:** در React نام‌های `autocomplete`، `autocapitalize`، `spellcheck` و رویداد `pointermove` به نام React ترجمه نمی‌شدند (hydration و highlight با ماوس خراب بود)؛ و در Chromium گذاشتن popup ارتفاعش را کم می‌کرد و گزینه‌ی highlight‌شده از دید بیرون می‌ماند.

**آزمون:** ۹ سناریوی تازه‌ی conformance در هر فریم‌ورک و Autocomplete در آزمون hydration؛ صفحه‌ی `?view=autocomplete`؛ Playwright برای صفحه‌کلید، ماوس، جای popup، اسکرول فهرست بلند، chipها و متن آزاد، به‌علاوه‌ی مقایسه‌ی تصویری و axe. نتیجه: `ui` ۲۲۲ آزمون، `ui-react` ۲۸۰، `ui-vue` ۲۷۹، `ui-angular` ۲۵۷ و Playwright ۱۰۶۸ آزمون در سه موتور، همه سبز. اندازه‌ها در سقف‌اند ولی `ui` (۲۲٫۴ از ۲۳KB) و `ui-angular` (۳۴٫۵ از ۳۵٫۵KB) نزدیک آن.

## معیار بازبینی

- اگر موج ۰ نشان داد یک ماشین نمی‌تواند در هر سه فریم‌ورک با قرارداد `Subscribable` و `connect` وصل شود (به‌خصوص Dialog یا Menu در Angular)، این ADR و در صورت لزوم ADR-0001 دوباره باز می‌شوند.
- اگر تست تصویری بین سه فریم‌ورک اختلاف پایدار نشان داد، فرض «DOM و CSS یکسان» بازبینی می‌شود.
- اگر موج ۰ (پایه و پنج کامپوننت در سه فریم‌ورک) بیش از شش هفته طول کشید، دامنه کوچک می‌شود (کامپوننت کمتر یا یک فریم‌ورک در هر موج).
- اگر کاربران واقعی نبود `sx` / `styled` را مانع اصلی مهاجرت دانستند، بخش ۳ بازبینی می‌شود.
- اگر CI از حدود ۵ دقیقه گذشت، Turborepo طبق معیار موجود.
