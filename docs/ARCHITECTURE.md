# Architecture

Stint is a static page. There is no server, no account and no database. All the solving happens in a web worker in the planner's browser.

```
plan  ->  facts  ->  counting argument  ->  short, with a count
                 ->  SAT solver         ->  a rota, then evened out   ->  checker  ->  shown
                                        ->  a clash, then cut down
                                            clash -> changes, each solved and checked -> shown
```

## The parts

**`core/`** is plain TypeScript with no dependencies.

- `input.ts` and `read.ts`: what a plan is, and the one place where an untrusted plan (a file, a link, saved data) is read. Everything is length and range checked here.
- `facts.ts`: turns a plan into facts a planner would recognise, such as "Amara is away on Fri 25 Dec" or "Night on Mon needs 2". Every later answer is given in these facts.
- `model.ts`: turns facts into clauses for the solver. Each fact has its own switch, so it can be turned off without rebuilding the model.
- `sat.ts`: the solver. It learns clauses, restarts, and can say which switches caused a contradiction. It can also write down a proof.
- `capacity.ts`: the counting argument for shortages.
- `solve.ts`: the order of work. First answer, then evenness or changes.
- `check.ts`: reads a plan and a finished rota and lists every broken rule. It uses nothing from the solver.
- `words.ts`: facts, counts and changes as sentences.
- `share.ts`, `csv.ts`: the link and the spreadsheet.

**`web/`** is React. `useSolver` starts a fresh worker for each version of the plan and ends the old one, so a slow answer to an old plan cannot arrive late. The worker reports as it goes: the first rota at once, better ones after it, and changes one by one.

## Why a clash is worth reading

The solver returns the switches involved in a contradiction, which is usually more than needed. Stint then tries to leave out each fact in turn and keeps it out when the rest still clash. What remains has nothing to spare. The ward example comes down to six facts out of several hundred.

Shortages do not fit that form, because every shift and every person is part of the reason. Those are explained by a count. See [ADR 2](adr/0002-count-before-searching.md).

## What "possible change" means

For each fact in the clash there is a ladder of changes: one person fewer on that shift, one day of leave asked for, four more hours. Each is applied to a copy of the plan, solved and checked. If no single change is enough, Stint solves the clash that is left after one and pairs the two. A change is left out when a smaller one it contains already works. The search has a time limit, and the page says when it ran out.

## Evenness

With a rota in hand, the solver is asked for one that breaks fewer wishes, then one with nights closer to a fair share, then weekends. A fair share is in proportion to the hours each person may work. An aim that has been reached is kept while the next is improved. When a plan is changed, every cell of the last rota is held at first. Each contradiction names the cells in the way, and only those are let go. Once there is an answer, cells that were let go without need are put back. Over 20 tries at fixing one cell in the ward and cafe examples, half changed five cells or fewer; the worst changed 38 of 168, to keep nights fair. A rota that comes from a link, a file or an undo is shown exactly as it was and not solved again.

## How it is tested

- The solver against brute force on 3,000 random formulas. When it says "no", the proof it wrote is checked step by step by a separate routine.
- The whole of Stint against a program that lists every rota, on 50 small random plans: the two agree on whether a rota exists.
- On 40 clashes, removing any one fact makes the rest solvable.
- The checker notices a cell changed to break a rule.

## Security

- **What is read from outside** is a file, a link or saved data. All go through `readPlan`, which rejects anything out of range. Links are limited to 8,000 characters, and unpacking stops at a size limit so that a small link cannot expand without end.
- **Names** are shown as text by React, never as HTML. In the CSV, a cell that starts like a formula gets a quote in front, because spreadsheets run them.
- **The page policy** allows scripts, styles and fonts from the site itself only, and connections only to the site and Gemini.
- **The link** carries the plan in the part after `#`, which browsers do not send to a server. It contains names, and the page says so when it is copied.
- **Gemini** is used only to read pasted messages, with the planner's key sent in a header. The key lasts until the tab closes unless the planner asks to keep it. Text in a message may try to give Gemini orders. The worst it can do is propose a wrong day, which the planner sees next to the quoted words before it counts.

## Limits

30 people, 6 shifts a day, 4 weeks. One shift per person per day. Each period stands alone: the last days of the period before are not known, so rest across that edge is not checked.
