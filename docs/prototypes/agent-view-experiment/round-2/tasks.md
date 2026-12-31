# Tasks

Six tasks on the codebase above. Write code in the syntax of the guide.

1. **Type of `checkout`.** State the full type of `checkout`, in the form `(parameter types) -> Effect<value, [failures], [services]>`.

2. **`buy`.** Write `buy`, which takes a line and a payment. It gets the cost from `lineCost`, then pays it with `pay`, and gives the receipt. Then list, in one line, every failure case a caller of `buy` must handle.

3. **`placeOrNone`.** Write `placeOrNone`, which takes a line and a payment. It is `place` with `handle` arms, so that it can fail with `Declined` and with nothing else. Every failure it handles gives the receipt `"none"`. Write only the arms that are needed.

4. **`ready`.** Name, in one line, the services `trial` still needs. Then write `ready`: `trial` with exactly those services provided, using values from the codebase.

5. **`refund`.** `refund` does not type-check. Say in one line what is wrong. Then write a corrected `refund` that computes what it was meant to.

6. **Announcing lines.** A call of `announce` on the list `[sample, sample]` does not type-check yet. Add the one declaration that makes it type-check. The text for a line is its quantity, then ` x `, then its sku, as in `2 x tea`.
