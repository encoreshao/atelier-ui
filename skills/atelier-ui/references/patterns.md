# Patterns

Contents: app patterns (tables · filters · charts · dense forms · settings · page shell) · web patterns (landing · landing structures by goal · pricing)

App patterns come first: they are where most product work happens.

## App patterns (Operate)

### Data tables

- Left-align text, right-align numbers, `tabular-nums` on numbers; units in the header, not every cell.
- Row height 32 to 40px for data-heavy products, 44 to 52px for relaxed ones. Zebra stripes or row dividers, not both.
- Sticky header for long tables; sticky first column when rows are identified by it.
- Sort on the column header (button with `aria-sort`); the active sort is visible.
- Row actions: one primary inline action at most, the rest in an overflow menu. Bulk actions appear in a toolbar when rows are selected, with the count.
- Empty: explain why (no data yet vs no results for these filters) and offer the next action (create, or clear filters).
- Loading: skeleton rows with the table's real column widths. Pagination or virtualisation past a few hundred rows.
- Narrow screens: horizontal scroll inside the table container, or a stacked-row layout for fewer than about 5 columns. The page itself never scrolls sideways.
- Status: a text label plus color (badge), never color alone.

### Filters and search

- Search first, then the 2 to 4 most-used filters inline, the rest behind "More filters".
- Active filters visible as removable chips, with "Clear all".
- Filter state lives in the URL so it survives reload and can be shared.
- Apply instantly for cheap queries; use an explicit Apply for expensive ones, and say which.
- Result count updates with filters and is announced (`aria-live="polite"`).

### Charts

Choose the chart for the question the user is asking:

| Question | Chart | Avoid when | Accessible fallback |
|---|---|---|---|
| How did it change over time? | Line (area only for a single cumulative series) | Fewer than ~5 points (use a table or bars) | Table of values; summary sentence of the trend |
| Which category is bigger? | Horizontal bar, sorted | More than ~15 categories (show top N plus "Other") | Sorted table |
| What share of the whole? | Stacked bar or 100% bar; donut only for 2 to 3 parts | Parts that need precise comparison | Table with percentages |
| How is it distributed? | Histogram, box plot | Small samples (show the points) | Summary stats (median, range) |
| Do two measures move together? | Scatter | Over ~5,000 points without density treatment | Correlation in words; notable outliers listed |
| Where is it concentrated? | Heatmap (sequential scale) | Values need exact reading | Table with the top cells |
| Where geographically? | Choropleth or point map | Region size distorts importance | Ranked table by region |
| Where do people drop off? | Funnel or step bar | Steps are not sequential | Table of steps with conversion |
| Are we on target? | Bullet chart, progress bar with target mark | Gauges and dials | "72% of target (£36k of £50k)" |
| What is happening right now? | Sparkline plus current value; line with a moving window | Animating every update | Current value and last change, announced politely |
| What made up the change? | Waterfall | Many small contributors | Ordered list of contributors |

- Label series directly where possible instead of a legend.
- Axis starts at zero for bars. Gridlines light, few.
- Categorical colors from the token set; status colors only for status. Check contrast of series against the background.
- Every chart has a text alternative: a summary sentence or the underlying table.
- Tooltips show exact values; never the only way to read a value.

### Dense forms

- One column, labels above fields. Group related fields with a heading; long forms get sections with a sticky section nav.
- Field width reflects expected input length (postcode short, address long).
- Optional fields marked "Optional" instead of required fields starred, when most are required.
- Validate on blur, not on every keystroke; errors inline below the field, in words, with the fix.
- Primary action at the end of the form and, for long forms, in a sticky footer. Secondary action as a text or ghost button.
- Preserve input on error; warn before leaving with unsaved changes.

### Settings pages

- Left nav of sections on desktop, a list then detail on mobile.
- Each setting: label, one-line description, control. Toggles apply immediately; text fields save explicitly with a visible saved state.
- Destructive settings grouped last, in a "Danger zone" with confirmation that names the thing being destroyed.

### Page shell

- Title and primary action on one line; breadcrumbs above only when hierarchy is deep.
- Toolbar (search, filters, view switches) directly above the content it controls.
- No dashboard "welcome" banners or hero metrics unless the number drives the user's next action.

## Web patterns (Persuade)

### Landing page

Order the argument:

1. **What it is and for whom**, in one specific sentence, next to the product itself (a real screenshot, an interactive demo, a real artifact). Not an abstract illustration.
2. **Proof:** real customers, real numbers, real quotes, with names. If none exist, show the product working instead. Never invent them.
3. **How it works:** three steps only if it really is a sequence.
4. **Objections:** pricing clarity, security, migration, whatever stops the reader.
5. **One call to action**, repeated at the end.

For the hero itself, choose an archetype in [composition.md](composition.md).

### Landing structures by goal

| Goal | Section order | Notes |
|---|---|---|
| Explain a product people can see | Hero with real screenshot → the three jobs it does → proof → objections → action | The default for B2B software |
| Show a physical or visual product | Full-bleed imagery hero → featured items with real data → how buying works → action | Property, hospitality, retail |
| Convert on comparison | Hero → comparison table against the real alternative (spreadsheet, incumbent) → migration → action | Be fair; name what the alternative does well |
| Collect sign-ups before launch | Short promise → what it will do (one visual) → sign-up form → what happens next | No invented waitlist numbers |
| Drive a single event | What, when, where above the fold → agenda → speakers (real) → register | Date and time zone always visible |
| Developer adoption | Code sample or terminal in the hero → install in one line → docs links → pricing | Copyable code; dark and light both readable |
| Long consideration (enterprise) | Outcome headline → proof by named customers → security and compliance → talk to sales | A real contact path, not only a form |

Vary section layout and rhythm; alternate dense and open sections. Let typography carry identity. One distinctive move (the signature element in `DESIGN.md`) beats five decorative ones.

### Pricing

- Two to four plans; recommend one with a label, not glow.
- Feature comparison as a real table with the same rows per plan; ✓ marks have text alternatives.
- Monthly/annual toggle states the saving in numbers.
- Enterprise or custom plan with a clear contact action.
