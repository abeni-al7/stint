# Stint: specification

## The problem

The person who writes the rota for a clinic, a kitchen or a support desk juggles cover, rest, contract hours, leave and fairness in a spreadsheet. When it does not work out, nobody can say why. They move shifts around for an hour without knowing that no arrangement exists. Scheduling software has the same gap: it reports that there is no solution, or fills in a rota with holes.

## What Stint does

Given the people, the shifts, how many are needed and the working rules, Stint does one of two things:

1. It fills in a rota that keeps every rule, then evens out nights, weekends and wishes.
2. It proves that no rota exists, shows the smallest set of facts that clash, and lists the smallest single changes that make a rota possible. Each change has been solved before it is shown.

The planner can fix any cell by hand (this person works this shift, or is off) and solve again around it.

## Inputs

- One to four weeks, starting on a Monday.
- Up to six shifts: name, start, end, and whether it counts as a night.
- Cover: for each shift and weekday, how many people, and how many of them need a named skill.
- Up to 30 people: name, skills, least and most hours a week, days that cannot be worked, days they would like off.
- Rules: least rest between shifts, most days in a row, most nights in a row, weekends off.
- Fixed cells.

## Outputs

- The rota as a grid, people by days, with hours, nights and weekends per person.
- How even it is, and which wishes were not met.
- When impossible: the clash, in sentences, marked on the grid, and changes that resolve it.
- A CSV file, a printable page and a share link.

## What must be true

- A rota that is shown keeps every rule. A separate checker, which shares no code with the solver, says so before it is shown.
- "Impossible" is a proof, not a timeout. If the time limit is reached, the page says that it does not know.
- The clash is minimal: leaving out any one fact in it makes the rest possible.
- Solving runs in a worker and can be stopped.

## Out of scope

Legal advice: the rules are the ones the planner enters. Payroll, clock-in and messaging. Accounts: the data stays in the browser.
