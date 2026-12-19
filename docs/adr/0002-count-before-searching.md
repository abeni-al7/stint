# 2. Count before searching

The most common reason for an impossible rota is too few people. It is also the worst case for a SAT solver. With 63 shifts to fill and 60 possible, the solver tried one arrangement after another and had no answer after five seconds.

So Stint counts first. For each person alone it works out the most shifts they can do within their own rules, and adds these up. If that is less than the cover needs, no rota exists. This takes milliseconds and reads like something a manager would say: "The cover needs 40 shifts filled. Within their limits, everyone together can work 36."

Plain counting misses cases where one kind of shift is scarce. For those, each place gets a price and the same sum is done in prices, which are moved towards the places that come up short. The final comparison is in whole numbers, so it is a proof and not an estimate.

When counting finds nothing, the solver takes over. Counting alone can never say that a rota exists.
