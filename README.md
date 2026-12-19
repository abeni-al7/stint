# Stint

Stint writes a staff rota that keeps every rule you give it. When no such rota exists, it proves it, shows the few facts that clash, and lists changes that it has already solved.

Live: https://stint-rota.vercel.app

![Stint demo](docs/media/stint-demo.gif)

## The problem

Whoever plans the rota for a ward, a cafe or a support desk juggles cover, rest, contract hours and leave. When it does not work out, nobody can tell them why, and they may shuffle shifts for an hour without knowing that no arrangement exists.

## What it does

- Fills one to four weeks for up to 30 people, then evens out nights, weekends and wishes for days off.
- When it cannot be done, says why. In the ward example: three shifts on 25 December each need a charge nurse, and three of the five are away.
- Offers changes, such as "Ask Chidi to work on Fri 25 Dec, and let Bjorn work every weekend". Each one has been solved and checked before it is listed.
- Lets you fix any cell and solves the rest around it, keeping most of the rota as it was.
- Prints in black and white: each shift has its own flag, told apart by shape.
- Reads leave out of pasted messages with your own Gemini key, and shows the words it relied on before anything is marked.

Names and leave stay in your browser. There is no account and no server.

## How it works

The rules become a yes or no problem for a SAT solver written for this project. Every rota it finds goes through a separate checker that shares no code with it. Shortages are found by a counting argument, because search alone is hopeless at them. The tests compare the solver with brute force, check the proofs it writes, and compare whole plans with a program that lists every rota.

[The architecture notes](docs/ARCHITECTURE.md) have the detail.

## Run it

Node 22.18 or newer.

```
npm install
npm run dev
npm test
```

## Limits

Stint keeps the rules you enter. It does not know the employment law where you are. Each period stands alone, so check the rest between the last shift of one rota and the first of the next.

## Documentation

- [Specification](docs/SPEC.md)
- [Architecture](docs/ARCHITECTURE.md)
- Decisions: [our own solver](docs/adr/0001-our-own-solver.md), [count before searching](docs/adr/0002-count-before-searching.md), [changes are solved first](docs/adr/0003-changes-are-solved-first.md), [nothing leaves the browser](docs/adr/0004-nothing-leaves-the-browser.md)
