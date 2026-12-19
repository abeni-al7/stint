# Product

<!-- impeccable:product-schema 1 -->

> Inferred from the owner's brief ("use the default choices"; the owner is away and asked for the work to continue without them); no interview was run. Facts marked (inferred) are open to correction.

## Platform

web

## Stack

delegated: a TypeScript core package (a SAT solver written for this, a counting argument for shortages, a separate rota checker, clash and change search, links, CSV) that runs in a Web Worker and in tests. React + Vite frontend, static, no backend: the plan stays in the browser, and a shared link carries it compressed in the URL fragment.

## Users

The person who writes the rota: a ward manager, a cafe owner, a support team lead. They do it every two to four weeks, often in a spreadsheet, at a desk. They know their people and rules well. They are not technical. (inferred)

## Product Purpose

Stint fills in a rota that keeps every rule and shares nights and weekends fairly. When no rota exists it says exactly which facts clash and which change makes it work. Success: the planner stops moving shifts around for an hour without knowing that nothing can work.

## Positioning

Rota tools fill the grid or leave holes. Stint proves that a rota is impossible, says why in a few plain sentences, and has already solved every change it suggests.

## Operating Context

A laptop at the planner's desk, for twenty minutes every few weeks; a phone to look at the result. The rota is printed and pinned up, or sent as a spreadsheet.

## Capabilities and Constraints

- One to four weeks, up to six shifts and 30 people.
- Rules: rest, days in a row, nights in a row, weekends off, hours a week, days away, skills, fixed cells, wishes.
- If time runs out it says it does not know. It never guesses.
- It knows only the rules that were entered; it does not check employment law.
- Names stay in the browser unless the planner shares a link or saves a file.
- Examples use made-up people.

## Evidence on Hand

No users or testimonials. Behaviour is fixed by tests: 50 random small plans settled by listing every possibility, all in agreement. In the ward example, twelve nurses over Christmas, the clash is six facts about 25 December, found in about half a second.

## Product Principles

1. The rota is the page. Everything else serves it.
2. "Impossible" always comes with the reason and a change that has been solved.
3. Never show a rota that has not passed the checker.
4. The planner decides: a cell fixed by hand stays fixed.

## Accessibility & Inclusion

WCAG 2.2 AA. Shifts are told apart by letter and name, never by colour alone. The grid works with the keyboard. Reduced motion respected. It prints in black and white.
