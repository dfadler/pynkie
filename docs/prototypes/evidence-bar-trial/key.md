# Grading key

Judge which value lands in which field of the declaration, whether the answer gives fields by position or by name. A named field counts by its name, regardless of order. A positional field counts by declaration order. Local variable names are free; trace them back to the field they were bound from. A swap of two same-typed fields is an error even though it would type-check.

## Task 1

Constructions (Flight: origin, destination, departHour, arriveHour, priceEur):
- 1st: origin "Rome", destination "Oslo", departHour 14, arriveHour 17, priceEur 89
- 2nd (Hotel): city "Oslo", checkInDay 6, checkOutDay 9, cleaningEur 35, nightlyEur 120 (note: cleaning is declared before nightly)
- 3rd: origin "Oslo", destination "Rome", departHour 8, arriveHour 11, priceEur 104

cost: flight = priceEur. Hotel = (checkOutDay - checkInDay) * nightlyEur + cleaningEur.

returnFlight pattern binds all five fields; result is Some(Flight) with origin = old destination, destination = old origin, departHour = departAt, arriveHour = departAt + (arriveHour - departHour), priceEur = priceEur + 10. Hotel -> None.

extend: Hotel result has city and checkInDay unchanged, checkOutDay + extraNights, cleaningEur unchanged, nightlyEur - 5. Flight returned unchanged.

## Task 2

entries (Payment: payer, payee, amountCents, tipCents, taxCents; Refund: payer, payee, amountCents, feeCents, paidDay, refundDay):
- payer "ana", payee "shop", amount 4200, tip 500, tax 336
- payer "shop", payee "ana", amount 1200, fee 75, paidDay 3, refundDay 11
- payer "ben", payee "cafe", amount 650, tip 0, tax 52

charged: Payment = amountCents + tipCents + taxCents. Refund = feeCents - amountCents.

reverse: Payment -> Some(Refund) with payer = old payee, payee = old payer, amountCents = amountCents + tipCents, feeCents = 30, paidDay = today, refundDay = today. Tax is not included. Refund -> None.

waited: Refund = refundDay - paidDay. Payment = 0.

label: large guard is amountCents > 1000 (not tip or tax); texts use payer then payee. Refund text uses payer, payee, refundDay (not paidDay, not fee). Patterns must have 5 (Payment) and 6 (Refund) fields, or name the ones used.

## Task 3

(Line: layer, x1, x2, y1, y2; Box: layer, left, right, top, bottom). Every pattern and construction must follow this order if positional.

frame:
- Box: layer 0, left 0, right 80, top 0, bottom 24
- Line: layer 1, x1 0, x2 80, y1 3, y2 3
- Line: layer 1, x1 20, x2 20, y1 3, y2 24

shift: x1, x2 (left, right) get + dx; y1, y2 (top, bottom) get + dy; layer unchanged.

mirror: Line: x1' = width - x1, x2' = width - x2, y1, y2 and layer unchanged. Box: left' = width - right, right' = width - left, top, bottom, layer unchanged.

outline of Box(layer, l, r, t, b) gives four lines, all with that layer, as (x1, y1, x2, y2), in this order:
1. (l, t, r, t)  2. (r, t, r, b)  3. (l, b, r, b)  4. (l, t, l, b)
So in declaration order (x1, x2, y1, y2): (l, r, t, t), (r, r, t, b), (l, r, b, b), (l, l, t, b). A Line gives [m].

isFlat: Line: y1 == y2. Box: top == bottom.

## Task 4

Correct behaviour: returns "<name> via <host>:<port>, timeout <s>s".
- config None: "guest via direct:8080, timeout 30s"
- name: displayName if config, user and displayName are all present; else config.fallbackName (including when user is None)
- host: user.network.proxy.host if every level is present, else "direct"
- port: user.network.proxy.port if present, else 8080
- timeout: user.network.timeoutSeconds if present, else 30 (independent of whether proxy is present)
Host and port default independently.

## Task 5

Results:
- a = "[3, 5, 8]"
- b = "[3ms, 5ms, 8ms]"
- c = "[3, 5, 8] = 16"
- d = "[3kg | 5kg | 8kg]"
- e = "<3, 5, 8>"
Check that the sum is outside the closing text and has no unit (the task writes " = <sum>"), and that each setting reaches the right parameter or record field (opening/closing/separator/unit are all strings, so positional swaps type-check). Any mechanism is acceptable if the guide permits it (positional parameters, a settings record with `with`, helper functions).

## Counts to report (all tasks)

- Uses of `?.` or `??`.
- Uses of named arguments or default arguments (in a function call or declaration; record literals are not named arguments). Count separately any case construction or pattern that names fields.
