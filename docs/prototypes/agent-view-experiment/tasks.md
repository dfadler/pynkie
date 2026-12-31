# Tasks

Write each as Pynkie source, in the syntax of the guide. Annotate the types of top-level functions unless a task says otherwise.

1. **Shapes.** A shape is a circle with a radius, a rectangle with a width and height, or a triangle with three side lengths. Write `area`. For the triangle use Heron's formula: with s = (a + b + c) / 2, the area is the square root of s(s-a)(s-b)(s-c). Then write `describe`, which takes a shape that may be absent and gives: "nothing" when absent, "a big circle" for a circle with radius over 100, "a square" for a rectangle whose width equals its height, and "some other shape" otherwise.

2. **Orders.** An order has an integer id, a customer name, a total and whether it is paid. Write `discount`, which gives a copy of an order with its total reduced by a percentage. Write `revenue`, which takes a list of orders and sums the totals of the paid ones after a 10 percent discount. Write `isLarge` with no type annotation: whether an order's total is over 1000.

3. **Line counter.** A command-line program that prints "<path>: <n> lines" for the file named by its first argument. It can fail in two ways: no argument was given, or the file could not be read (keep the path and the reason). Write `readText`, `countLines` and `main`.

4. **Manager name.** A user has a name and may have a manager id. Given a map from id to user and an id, write `managerName`: the name of that user's manager, absent if the user, the manager id or the manager is missing.

5. **Pretty.** A suit is hearts or spades, and a card has an integer rank and a suit; both can be compared for equality and order and shown. Define a type class `Pretty` with one operation `pretty` giving a string; anything `Pretty` must also be showable. Give instances for a card ("7 of Hearts") and for a list of pretty things (joined with ", "). Write `announce`, which works for any pretty value and logs "Dealt: " followed by its pretty form. Define `same` as whether two sevens of hearts are equal.
