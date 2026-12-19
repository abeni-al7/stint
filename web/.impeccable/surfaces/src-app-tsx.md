---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

# Stint web app

Scope: the single page at web/src/App.tsx. Mode: Operate. Audience: the person who writes the rota for a ward, a cafe or a support desk; not technical. Job: get a fair rota that keeps every rule, or learn exactly why none exists and which change makes one possible. Content: the verdict, the rota grid (signature), the clash and its changes, the setup (people, shifts and cover, rules), leave from messages, files and links.

Owner away ("continue without stopping"); direction taken from the roll unattended, no decision page served.

## Direction contract

THESIS: A watch bill is the sheet on a merchant ship that says who stands which watch. Beside it is the flag locker, where every signal is told by its shape because colour fades at a distance. Stint is a watch bill whose watches are flags: each shift has its own flag, divided by geometry, so a row reads as a hoist. Refuses the category default: pastel pills in a calendar.

OWN-WORLD: The chart room by day. Pale grey bulkhead paint (#dfe6e8), white sheets (#ffffff), ink (#10202b). Flag blue (#0b4ea2) and flag yellow (#f2b705) belong to the flags and the main action. Red (#c01f2e) is only for a clash: the facts that cannot hold together. A heavy ink rule under the header; no dark band. Square corners, 1px seams, no shadows, no gradients. Sofia Sans for words, Sofia Sans Condensed for the grid.

STORY: The planner reads one sentence (there is a rota, or there is none and why), sees the facts that clash marked on the bill itself, uses a change that has already been solved, and watches the hoists fill in. Then they fix a cell by hand and the bill settles around it.

FIRST VIEWPORT: Header: wordmark, plan title, Examples, Undo, file and share actions. Then the verdict sentence at display size. Then the clash beside its changes, or how even the rota is. Then the bill across the full width.

FORM: Merchant ship's watch bill with signal flags, candidate 3 of 7, seed:63de091bc4bb5818. Signature move: the bill. One row per person, one column per day, a flag for each shift with its letter under it; leave is hatched; a fixed cell has a pin corner; the foot rows say how many each shift needs; a clash outlines its cells, names and foot cells in red. Raises: one type size in the grid with rank carried by weight and rule (from the slide rack timetable, taken only for the grid); very tight modules that still keep their seams (from the high-density site, taken only for four-week bills). Rail map, specimen, video feed and ticket wallet declined.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
