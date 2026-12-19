# 1. A small SAT solver of our own

A rota is a yes or no question with a few thousand unknowns. There are good solvers for this, compiled to WebAssembly, of one to twenty megabytes.

Stint has its own, about 370 lines. Three things decided it. The page has to explain a "no" in the planner's facts, which needs the list of assumptions behind a contradiction. It has to solve dozens of near-identical plans for the changes, so learned clauses must survive from one question to the next. And it should open quickly on a phone.

The risk is a wrong answer. A wrong "yes" is caught because every rota goes through a checker that shares no code with the solver. A wrong "no" has no such guard while the page runs, so the tests carry it: the solver writes a proof of each "no", and a separate routine checks every step.

It is slower than the large solvers. On 16 people and four weeks it answers in under two seconds, which is enough. At 200 people it would not be.
