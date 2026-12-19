---
name: Stint
description: A staff rota drawn as a ship's watch bill, a row per person and a flag per shift told by its shape, with red kept for facts that cannot hold together.
colors:
  blue: "#0b4ea2"
  yellow: "#f2b705"
  red: "#c01f2e"
  ground: "#dfe6e8"
  sheet: "#ffffff"
  sheet-2: "#f1f5f6"
  rule: "#b4c1c6"
  rule-2: "#d8e0e3"
  hatch: "#6f828b"
  ink: "#10202b"
  ink-2: "#3d4f5a"
typography:
  display:
    fontFamily: "'Sofia Sans', system-ui, sans-serif"
    fontSize: "clamp(1.875rem, 1.3rem + 2vw, 2.875rem)"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  wordmark:
    fontFamily: "'Sofia Sans', system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 800
    lineHeight: 1.5
  headline:
    fontFamily: "'Sofia Sans', system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
  count:
    fontFamily: "'Sofia Sans', system-ui, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 400
    lineHeight: 1.5
  title:
    fontFamily: "'Sofia Sans', system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 700
    lineHeight: 1.5
  body:
    fontFamily: "'Sofia Sans', system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "'Sofia Sans', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Sofia Sans', system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  grid:
    fontFamily: "'Sofia Sans Condensed', 'Sofia Sans', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.2
    fontFeature: "tnum"
  grid-strong:
    fontFamily: "'Sofia Sans Condensed', 'Sofia Sans', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.2
    fontFeature: "tnum"
  grid-note:
    fontFamily: "'Sofia Sans Condensed', 'Sofia Sans', system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.2
rounded:
  none: "0"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-5: "24px"
  s-6: "40px"
  control: "44px"
components:
  button:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "44px"
  button-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
  button-main:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.sheet}"
    typography: "{typography.title}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "44px"
  button-disabled:
    textColor: "{colors.ink-2}"
  icon-button:
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    size: "44px"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "4px 8px"
    height: "44px"
  tab:
    backgroundColor: "{colors.sheet-2}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    padding: "0 24px"
    height: "48px"
  tab-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
    typography: "{typography.title}"
  menu:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    width: "23rem"
  menu-item:
    backgroundColor: "{colors.sheet}"
    padding: "12px 16px"
  menu-item-hover:
    backgroundColor: "{colors.sheet-2}"
  cell-menu:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "12px"
    width: "264px"
  choice:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    padding: "0 8px"
    height: "44px"
  choice-hover:
    backgroundColor: "{colors.sheet-2}"
  choice-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
  chip:
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 0 0 8px"
  clash-box:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "16px 24px 24px"
  setup-panel:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "16px 24px 24px"
  bill:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.grid}"
    rounded: "{rounded.none}"
  bill-cell:
    backgroundColor: "{colors.sheet}"
    typography: "{typography.grid-strong}"
    padding: "2px"
    height: "46px"
  bill-cell-weekend:
    backgroundColor: "{colors.sheet-2}"
  bill-name:
    backgroundColor: "{colors.sheet}"
    typography: "{typography.grid-strong}"
    padding: "2px 8px 2px 16px"
    width: "150px"
  bill-foot:
    backgroundColor: "{colors.sheet}"
    typography: "{typography.grid}"
    padding: "2px"
    height: "34px"
  flag:
    width: "24px"
    height: "16px"
  flag-large:
    width: "42px"
    height: "28px"
---

# Design System: Stint

## Overview

**Creative North Star: "The Watch Bill"**

On a merchant ship the watch bill is the sheet that says who stands which watch, and beside it is the flag locker, where every signal is told by how it is divided because colour fades at a distance. Stint is a watch bill whose watches are flags. Each shift flies its own, with its letter under it, so a person's row reads as a hoist. The grid runs across the full width, and everything else on the page serves it.

The world is the chart room by day: pale grey bulkhead paint, white sheets in thin seams, dark ink, and one heavy ink rule under the header instead of a band. Words are Sofia Sans; the grid is Sofia Sans Condensed. The page speaks in plain sentences to someone who writes a rota every few weeks and is not technical. It refuses the usual look of the category, pastel pills in a calendar.

Colour is scarce and has jobs. Blue and yellow are the flag colours; blue also marks the main action and focus. Red is for a clash, the facts that cannot all be kept. What the planner has entered by hand (leave, wishes, fixed cells) is drawn in grey and ink, by shape.

**Key Characteristics:**
- Pale grey ground, white sheets, 1px seams, square corners, and a 4px ink rule under the header.
- The bill: a row per person, a column per day, a flag and its letter for each shift worked.
- Flags in three colours, told apart by how they are divided, never by colour alone.
- Three drawn marks: hatching for leave, an open ring for a wish, a folded corner for a fixed cell.
- One sentence at display size as the answer, red when no rota exists.
- A clash drawn twice: as sentences in a red frame, and as red outlines on the cells it names.
- No shadows, no decorative gradients, no rounded boxes.

## Colors

Ink on white sheets over grey paint, two flag colours, and a red that has to be earned.

### Primary
- **Flag Blue** (blue): the blue parts of every flag and of the wordmark, the main button, the 3px focus outline, the text caret and the checkbox accent.

### Secondary
- **Flag Yellow** (yellow): the yellow parts of flags and of the wordmark, text selection, and the focus outline on the selected tab, where blue would not show against ink.

### Tertiary
- **Clash Red** (red): the verdict when no rota exists, the 2px frame around its reasons, the 3px inset outline of clashing cells and names, the numbers of clashing foot cells, the 2px border of a number out of range and the range written under it, and a failed reading of messages.

### Neutral
- **Bulkhead Grey** (ground): the page and the browser theme colour.
- **Sheet White** (sheet): the bill, the clash box, setup, menus, notes, buttons, inputs, the white of flags, and text on ink or blue.
- **Sheet, Shaded** (sheet-2): weekend columns, unselected tabs, and the hover fill of menu items and choices.
- **Seam** (rule): the border of setup and chips, dividers between tabs, between the two halves of the clash and between groups of choices, the border and icon of disabled controls.
- **Faint Seam** (rule-2): the grid lines of the bill and the lines between facts, changes, examples and messages found.
- **Hatch Grey** (hatch): the diagonal lines of leave, and nothing else. It is darker than a seam so that it reads as a mark.
- **Ink** (ink): text, the header rule, button borders, the bill's frame and structural lines, menu frames, the selected tab and choice, the fixed corner, and the thin edge of every flag.
- **Ink, Second** (ink-2): hints, the footer, skills under a name, "off" in a fixed cell, the ring of a wish, input borders, placeholders and disabled button text.

### Named Rules
**The Red Is a Clash Rule.** On the bill and in the verdict, red means facts that cannot all be kept. Beyond that it marks only an entry that cannot be used. Away, over hours, unmet wishes and "not settled in the time allowed" are never red.

**The Flag Colours Rule.** Yellow is never a surface or a warning. Blue outside the flags means act here or you are here: the main button, focus, the caret, a ticked box.

**The Black and White Rule.** Take the colour away and the page must still say everything. A shift has its shape and its letter, a mark has its form, a clash has its sentence and its outline.

## Typography

**Display and Body Font:** Sofia Sans (with system-ui, sans-serif), weights 400, 700 and 800 loaded.
**Grid Font:** Sofia Sans Condensed (with Sofia Sans, system-ui, sans-serif), weights 400 and 700 loaded.

**Character:** A plain, slightly narrow sans at a generous reading size, with its condensed cut for the grid so that four weeks fit and a name still reads. Figures in the grid are tabular.

### Hierarchy
- **Display** (800, clamp(1.875rem, 1.3rem + 2vw, 2.875rem), 1.1, balanced): the verdict sentence only.
- **Wordmark** (800, 1.375rem): "Stint" beside its flag.
- **Headline** (700, 1.25rem, 1.25): the dates of the bill, "Why", "Changes that make a rota possible".
- **Count** (400, 1.1875rem): the one sentence that explains a shortage by counting, at most 48ch.
- **Title** (700, 1.0625rem): cell menu titles, small headings in setup, buttons, field labels, the selected tab.
- **Body** (400, 1.0625rem, 1.5): running text, facts, changes, inputs, tabs; how even the rota is at 80ch, the footer at 85ch.
- **Body Small** (400, 1rem): hints at 75ch, the key of the bill; the column heads of the setup tables at 700.
- **Label** (400, 0.9375rem): the range under a number that is out of range, the length under a shift's name.
- **Grid** (condensed 400, 1rem, 1.2): weekdays, totals, foot rows and their names.
- **Grid Strong** (condensed 700, 1rem): people, dates, shift letters, and any foot number that was changed or clashes.
- **Grid Note** (condensed 400, 0.875rem): the skills under a name.

### Named Rules
**The One Size Grid Rule.** Inside the bill rank comes from weight and rules, not size. Everything is 1rem condensed, except the skills under a name.

**The Two Cuts Rule.** Condensed belongs to the table of the bill. Its title and key, the menus that open from its cells, and every other table are Sofia Sans.

## Layout

One column, 24px between sections and at the sides, capped at 1680px and centred. The order is fixed: the header, a note if there is one, the verdict with its reasons or how even the rota is, the bill, then setup. The header is a wrapping row with the wordmark, the title of the rota as a quiet field, and the actions, over the 4px ink rule.

The clash box is two columns, 5 to 7: why on the left, the changes on the right. Setup is a bar of tabs over one panel with 16px between its parts. Reading messages is two equal columns 40px apart, the messages and what was found in them.

The bill fills the width. The name column is 150px and stays in place when the rest scrolls sideways. Day columns share what is left; their set width is 62px at two weeks and 36px at three or four. Totals are 64px. Rows are 46px and foot rows 34px, with 2px of cell padding.

At 900px and below the side padding drops to 16px, the clash and the messages become one column with a seam between the halves of the clash, name cells are 112px, and day columns are a fixed 44px in a sheet that scrolls sideways. If a clash lies outside the part that shows, the sheet scrolls to it. At 640px and below each person in setup becomes a block with its labels beside or above the fields; the table of shifts scrolls.

Spacing steps are 4, 8, 12, 16, 24 and 40px (s-1 to s-6). A control is 44px tall; tabs are 48px, and the small remove button inside a chip is 32px.

Printing keeps only the rota's title, the dates, the key and the bill, on one landscape page with 10mm margins. Colours are asked to print as they are, and the shapes carry the meaning if the printer has none.

### Named Rules
**The Full Width Bill Rule.** Nothing sits beside the bill. Anything about one cell opens under that cell, and anything about the plan goes below.

**The Name Stays Rule.** The name column is in view at every width and scroll position.

## Elevation & Depth

Flat. Depth is told by material and line: grey paint, white sheet, shaded sheet for weekends and unselected tabs. The two things that open over the page, the Examples menu and the cell menu, are white sheets with a 2px ink border and no shadow. The box-shadows in the system are inset rings on cells, drawn that way so that the grid does not move.

### Shadow Vocabulary
- **Cell hover** (`box-shadow: inset 0 0 0 2px var(--ink)`): a day or foot cell under the pointer.
- **Clash ring** (`box-shadow: inset 0 0 0 3px var(--red)`): a cell, name or foot number that is part of the clash.

### Named Rules
**The Heavier Line Rule.** What lies on top has a heavier line, not a shadow: 1px for seams and sheets, 2px for what opens over them.

## Shapes

Square everywhere. Line weight carries the structure: 4px under the header; 2px for open menus, the clash box and the line where a week starts; 1px ink for the bill's frame, the edge of the names, the rule under the dates and the rule above the foot rows; 1px seams for the rest.

The flags are the system's silhouettes. Each is 24 by 16px with a 1px ink edge (42 by 28px in setup), drawn flat from white, blue and yellow. Day shifts take them in this order: blue and white halves, a blue band on yellow, a blue and yellow diagonal, a blue cross on white, a white saltire on blue, blue and white quarters. Night shifts start from the dark ones: a yellow square on blue, two yellow stripes on blue, a yellow corner on blue. A shift keeps one flag in the key, the grid, the cell menu and setup, and no two shifts share one.

Three marks say what the planner has entered, each with a 24 by 16px swatch in the key:
- **Away:** the whole cell hatched at 135 degrees, thin grey lines about 7px apart.
- **Would like off:** an 8px open ring with a 2px stroke in the top left corner, the only round shape in the system.
- **Fixed by you:** a 10px ink triangle folded over the top right corner.

The marks have separate places, so one cell can carry all three and a flag. The wordmark is a flag too, blue and yellow halves, which no shift uses.

### Named Rules
**The Division Rule.** A new flag must differ from the others in how it is divided. The same division in other colours is the same flag.

**The Shape First Rule.** A new mark on the bill gets its own form and its own place in the cell before it gets a colour.

## Components

### Buttons
Square, bold and plain, with the verb on them.
- **Shape:** square (0), 44px min height, 0 12px padding, 1px ink border, 8px gap to a 16 or 18px stroke icon.
- **Default:** white with ink text. All header actions, "Use this" beside each change, "Done", "Add a person".
- **Main:** blue with white text, only in Leave from messages ("Read the messages", "Mark these on the rota"). The changes under a clash are equals, so none of them is blue.
- **Hover / Focus:** the fill turns ink and the text white at once, with no transition. Focus is the 3px blue outline at 2px offset that every control has.
- **Link:** "Stop", "Start again", "Keep looking": bold underlined text inside a sentence, 3px offset, thicker line on hover.
- **Icon:** a bare 44px square with an 18px cross; a 1px ink border on hover.
- **Disabled:** seam border, no fill, second-ink text.

### Chips
A person's own rules and dates that differ from the usual week: text in a 1px seam border with a 32px remove button that turns ink on hover. Always removable, never a filter or a status.

### Cards / Containers
- **Corner Style:** square.
- **Background:** white on the grey ground. The verdict, how even the rota is and the footer sit straight on the ground.
- **Shadow Strategy:** none, see Elevation.
- **Border:** 1px ink for the bill and the note, 2px red for the clash box, 1px seam for setup.
- **Internal Padding:** 16px top, 24px sides and bottom (16px sides at 900px and below).

### Inputs / Fields
- **Style:** white, 1px second-ink border, 44px tall, 4px 8px padding, bold label above. Widths follow the content: 13rem for names, 4.75rem for hours, 3.5rem for a day's number.
- **Title of the rota:** no border and no fill until hover or focus, so it reads as a title that can be changed.
- **Checkbox:** 22px, blue accent, in a 44px row with its label.
- **Focus:** the shared 3px blue outline.
- **Error:** a number out of range gets a 2px red border, and "From 0 to 48" under it in red. What is typed stays until the field is left.

### Navigation
The header is the only navigation: wordmark, title, Examples, Undo, Copy link, Spreadsheet, Print, Save, Open. Examples opens a 2px-framed sheet up to 23rem wide; each item is a bold title over its story, split by faint seams and shaded on hover. Setup has four tabs, 48px tall: shaded and regular at rest, underlined on hover, ink with bold white text when selected. On a narrow screen the tab bar scrolls sideways.

### Verdict
One sentence at display size, straight on the ground: "This rota keeps every rule", "No rota can keep all of this", "Not settled in the time allowed". Ink, or red for a clash. While the solver works, a few second-ink words and a Stop link stand beside it, and the last answer stays in place where it can, so the page does not jump. A rota is followed by how fair it is, in a sentence and not in a chart.

### Clash box
A 2px red frame with two halves. "Why" lists the facts one to a line, or gives a shortage as one counting sentence, then a hint on what settles it. "Changes that make a rota possible" lists changes that have been solved, each with its own "Use this" button at the right, under the text on a narrow screen. All text inside is ink; the frame and the verdict carry the red.

### The bill (signature)
A white sheet in a 1px ink frame. Its head has the dates on the left and the key on the right, then the table:
- **Heads:** two letters of the weekday over the date in bold. Weekends are shaded all the way down, and each new week starts with a 2px ink line.
- **Names:** bold, left, with skills in second ink under them, and an ink line on their right edge.
- **A shift worked:** the flag with its letter centred under it. A day off is an empty cell; a day off fixed by hand says "off".
- **Totals:** hours, nights (only if a shift counts as one) and weekends, after a 2px ink line.
- **Foot rows:** how many people each shift needs on each date. A number changed for one date is bold and underlined.
- **Clash:** the cells, names and foot numbers that cannot hold together get the red ring, and foot numbers turn red and bold.
- **Keyboard:** the grid is one tab stop, the arrow keys move, Enter opens the cell. Focus is drawn inside the cell (-3px offset).
- **Motion:** when a duty changes, its flag and letter rise 10px into place over 420ms (`cubic-bezier(0.16, 1, 0.3, 1)`), uncovered from the bottom as if hoisted. Cells that stay the same do not move. This is the only animation, and it runs only for readers who have not asked for less motion.

### Cell menu
Opens under the cell, 264px wide, 2px ink frame. Its title is the person and the date. Then two groups split by a seam: fix a shift, or a day off (each with its flag or mark), and away or would like it off. Choices are 44px rows; the one in force is ink with white text. A foot cell opens the same sheet with number fields for that date only.

## Do's and Don'ts

### Do:
- **Do** give every shift a flag with its own division and its letter beside or under it.
- **Do** say a clash in a sentence wherever it is also drawn in red.
- **Do** keep hatching for leave, the ring for a wish and the folded corner for a fixed cell, wherever they appear.
- **Do** rank things in the grid by weight and line, at one size.
- **Do** mark what is chosen with ink and white text.
- **Do** keep controls at least 44px tall and corners square.
- **Do** check a change to the bill on a black and white print.

### Don't:
- **Don't** show shifts as coloured pills or tinted cells.
- **Don't** use red for leave, an unmet wish, or a search that ran out of time.
- **Don't** use yellow as a background, a highlight or a warning; it is for flags, text selection and focus on ink.
- **Don't** make one of the changes under a clash look recommended.
- **Don't** add shadows, rounded boxes or gradients; the hatching is a mark, and the inset rings on cells are lines.
- **Don't** animate anything but a flag going up.
- **Don't** put a dark band behind the header; its weight is the 4px rule.
