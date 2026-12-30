// Results recorded from lift-programs.mjs and read through by hand; README.md explains each.
export default {
  "1 line counter, step written bare": {
    "none": "REFUSED: expected Result<a, [NoPath, ..]> but found Effect<Unit, [NotFound, ..], {fs, ..}>",
    "implicit": "List<Text> -> Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>",
    "class": "List<Text> -> Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>",
    "class-all": "AMBIGUOUS: Seq m, Lift Result<a, [NoPath, ..]> m<Text>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<b> => List<a> -> m<b>",
    "alias": "List<Text> -> Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>"
  },
  "2 the same, step written fromResult(...)": {
    "none": "List<Text> -> Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>",
    "implicit": "List<Text> -> Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>",
    "class": "List<Text> -> Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>",
    "class-all": "AMBIGUOUS: Seq m, Lift Effect<a, [NoPath, ..], {..}> m<Text>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<b> => List<a> -> m<b>",
    "alias": "List<Text> -> Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>"
  },
  "3 the whole main: handle NoPath and NotFound, provide fs": {
    "none": "REFUSED: expected Result<a, [NoPath, ..]> but found Effect<Unit, [NotFound, ..], {fs, ..}>",
    "implicit": "Effect<Unit, [], {}>",
    "class": "Effect<Unit, [], {}>",
    "class-all": "Effect<Unit, [], {}>",
    "alias": "Effect<Unit, [], {}>"
  },
  "4 Result step after the Effect step": {
    "none": "REFUSED: expected Result<a, [BadRow, ..]> but found Effect<Unit, [..], {..}>",
    "implicit": "Effect<Unit, [NotFound, BadRow, ..], {fs, ..}>",
    "class": "Effect<Unit, [NotFound, BadRow, ..], {fs, ..}>",
    "class-all": "AMBIGUOUS: Seq m, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Result<Int, [BadRow, ..]> m<Int>, Lift Effect<Unit, [..], {..}> m<a> => m<a>",
    "alias": "Effect<Unit, [NotFound, BadRow, ..], {fs, ..}>"
  },
  "5 Result step last": {
    "none": "REFUSED: expected Effect<a, [NotFound, ..], {fs, ..}> but found Result<Int, [BadRow, ..]>",
    "implicit": "Effect<Int, [NotFound, BadRow, ..], {fs, ..}>",
    "class": "REFUSED: a step of type Effect cannot join a block of type Result: there is no Lift instance from Effect to Result",
    "class-all": "AMBIGUOUS: Seq m, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Result<Int, [BadRow, ..]> m<a> => m<a>",
    "alias": "Effect<Int, [NotFound, BadRow, ..], {fs, ..}>"
  },
  "6 Result and Effect steps, block ends in pure": {
    "none": "REFUSED: expected Result<a, [BadRow, ..]> but found Effect<Int, [NotFound, ..], {fs, ..}>",
    "implicit": "Effect<Int, [BadRow, NotFound, ..], {fs, ..}>",
    "class": "AMBIGUOUS: Seq m, Lift Result<Int, [BadRow, ..]> m<a>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<b> => m<a>",
    "class-all": "AMBIGUOUS: Seq m, Lift Result<Int, [BadRow, ..]> m<b>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<c>, Seq f, Lift f<b> m<a> => m<a>",
    "alias": "Effect<Int, [BadRow, NotFound, ..], {fs, ..}>"
  },
  "7 the same, block written `do Effect`": {
    "none": "REFUSED: expected Result<a, [BadRow, ..]> but found Effect<Int, [NotFound, ..], {fs, ..}>",
    "implicit": "Effect<Int, [BadRow, NotFound, ..], {fs, ..}>",
    "class": "Effect<Int, [BadRow, NotFound, ..], {fs, ..}>",
    "class-all": "AMBIGUOUS: Seq m, Lift m<Int> Effect<a, [BadRow, NotFound, ..], {fs, ..}> => Effect<a, [BadRow, NotFound, ..], {fs, ..}>",
    "alias": "Effect<Int, [BadRow, NotFound, ..], {fs, ..}>"
  },
  "8 Result steps only": {
    "none": "Result<Int, [BadRow, ..]>",
    "implicit": "Result<Int, [BadRow, ..]>",
    "class": "AMBIGUOUS: Seq m, Lift Result<Int, [BadRow, ..]> m<Int> => m<Int>",
    "class-all": "AMBIGUOUS: Seq m, Lift Result<Int, [BadRow, ..]> m<Int>, Seq f, Lift f<Int> m<a> => m<a>",
    "alias": "Effect<Int, [BadRow, ..], {..}>"
  },
  "9 Result steps only, then used as a step of an Effect block": {
    "none": "REFUSED: expected Result<a, [BadRow, ..]> but found Effect<Unit, [..], {..}>",
    "implicit": "Effect<Unit, [BadRow, ..], {..}>",
    "class": "AMBIGUOUS: Seq m, Lift Result<Int, [BadRow, ..]> m<a>, Lift m<a> Effect<Int, [..], {..}> => Effect<Unit, [..], {..}>",
    "class-all": "AMBIGUOUS: Seq m, Seq f, Lift Result<Int, [BadRow, ..]> f<b>, Seq g, Lift g<b> f<c>, Lift f<c> m<Int>, Lift Effect<Unit, [..], {..}> m<a> => m<a>",
    "alias": "Effect<Unit, [BadRow, ..], {..}>"
  },
  "10 let-bound generic helper given a Result and an Effect": {
    "none": "REFUSED: expected Result<a, [BadRow, ..]> but found Effect<Text, [NotFound, ..], {fs, ..}>",
    "implicit": "REFUSED: expected Result<a, [BadRow, ..]> but found Effect<Text, [NotFound, ..], {fs, ..}>",
    "class": "AMBIGUOUS: Seq m, Lift Result<Int, [BadRow, ..]> m<a>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<b> => m<Pair<a, b>>",
    "class-all": "AMBIGUOUS: Seq m, Lift Result<Int, [BadRow, ..]> m<b>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<c>, Seq f, Lift f<Pair<b, c>> m<a> => m<a>",
    "alias": "Effect<Pair<Int, Text>, [BadRow, NotFound, ..], {fs, ..}>"
  },
  "11 the same helper, its result used as a step before print": {
    "none": "REFUSED: expected Result<a, [BadRow, ..]> but found Effect<Text, [NotFound, ..], {fs, ..}>",
    "implicit": "REFUSED: expected Result<a, [BadRow, ..]> but found Effect<Text, [NotFound, ..], {fs, ..}>",
    "class": "AMBIGUOUS: Seq m, Lift Result<Int, [BadRow, ..]> m<a>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<b>, Lift m<Pair<a, b>> Effect<c, [..], {..}> => Effect<Unit, [..], {..}>",
    "class-all": "AMBIGUOUS: Seq m, Seq f, Lift Result<Int, [BadRow, ..]> f<b>, Lift Effect<Text, [NotFound, ..], {fs, ..}> f<c>, Seq g, Lift g<Pair<b, c>> f<d>, Lift f<d> m<e>, Lift Effect<Unit, [..], {..}> m<a> => m<a>",
    "alias": "Effect<Unit, [BadRow, NotFound, ..], {fs, ..}>"
  },
  "12 step is a parameter; the function is then given a Result": {
    "none": "REFUSED: expected Effect<Text, [NotFound, ..], {fs, ..}> but found Result<Text, [NoPath, ..]>",
    "implicit": "REFUSED: expected Effect<Text, [NotFound, ..], {fs, ..}> but found Result<Text, [NoPath, ..]>",
    "class": "Effect<Unit, [NotFound, NoPath, ..], {fs, ..}>",
    "class-all": "AMBIGUOUS: Seq m, Lift Result<Text, [NoPath, ..]> m<Text>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<a> => m<a>",
    "alias": "Effect<Unit, [NotFound, NoPath, ..], {fs, ..}>"
  },
  "13 the same, bound with let first": {
    "none": "REFUSED: expected Effect<Text, [NotFound, ..], {fs, ..}> but found Result<Text, [NoPath, ..]>",
    "implicit": "REFUSED: expected Effect<Text, [NotFound, ..], {fs, ..}> but found Result<Text, [NoPath, ..]>",
    "class": "Effect<Unit, [NotFound, NoPath, ..], {fs, ..}>",
    "class-all": "AMBIGUOUS: Seq m, Lift Result<Text, [NoPath, ..]> m<Text>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<a> => m<a>",
    "alias": "Effect<Unit, [NotFound, NoPath, ..], {fs, ..}>"
  },
  "14 Option step in an Effect block": {
    "none": "REFUSED: expected Option<a> but found Effect<Unit, [NotFound, ..], {fs, ..}>",
    "implicit": "Effect<Unit, [NoValue, NotFound, ..], {fs, ..}>",
    "class": "Effect<Unit, [NoValue, NotFound, ..], {fs, ..}>",
    "class-all": "AMBIGUOUS: Seq m, Lift Option<Text> m<Text>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<a> => m<a>",
    "alias": "REFUSED: expected Option<a> but found Effect<Unit, [NotFound, ..], {fs, ..}>"
  },
  "15 List step in an Effect block": {
    "none": "REFUSED: expected List<a> but found Effect<Unit, [NotFound, ..], {fs, ..}>",
    "implicit": "REFUSED: expected List<Text> but found Effect<Text, [..], {..}>",
    "class": "REFUSED: a step of type List cannot join a block of type Effect: there is no Lift instance from List to Effect",
    "class-all": "AMBIGUOUS: Seq m, Lift List<Text> m<Text>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<a> => m<a>",
    "alias": "REFUSED: expected List<a> but found Effect<Unit, [NotFound, ..], {fs, ..}>"
  },
  "16 Effect step in a block whose last line is a Result, annotated Result": {
    "none": "REFUSED: expected Effect<a, [NotFound, ..], {fs, ..}> but found Result<Int, [BadRow, ..]>",
    "implicit": "REFUSED: annotation: expected Effect<Int, [NotFound, BadRow, ..], {fs, ..}> but found Result<Int, [BadRow, ..]>",
    "class": "REFUSED: a step of type Effect cannot join a block of type Result: there is no Lift instance from Effect to Result",
    "class-all": "REFUSED: annotation: a step of type Effect cannot join a block of type Result: there is no Lift instance from Effect to Result",
    "alias": "Effect<Int, [NotFound, BadRow, ..], {fs, ..}>"
  },
  "17 Result step in a block of a user-defined type Parser": {
    "none": "REFUSED: expected Result<a, [BadRow, ..]> but found Parser<Text>",
    "implicit": "REFUSED: expected Result<Int, [BadRow, ..]> but found Parser<a>",
    "class": "REFUSED: a step of type Result cannot join a block of type Parser: there is no Lift instance from Result to Parser",
    "class-all": "AMBIGUOUS: Seq m, Lift Parser<Text> m<Text>, Lift Result<Int, [BadRow, ..]> m<b>, Lift Parser<Text> m<a> => m<a>",
    "alias": "REFUSED: expected Effect<a, [BadRow, ..], {..}> but found Parser<Text>"
  },
  "18 the same, with `instance Lift Result Parser` declared": {
    "none": "REFUSED: expected Result<a, [BadRow, ..]> but found Parser<Text>",
    "implicit": "REFUSED: expected Result<Int, [BadRow, ..]> but found Parser<a>",
    "class": "Parser<Text>",
    "class-all": "AMBIGUOUS: Seq m, Lift Parser<Text> m<Text>, Lift Result<Int, [BadRow, ..]> m<b>, Lift Parser<Text> m<a> => m<a>",
    "alias": "REFUSED: expected Effect<a, [BadRow, ..], {..}> but found Parser<Text>"
  },
  "19 hover on the Result step of program 1": {
    "none": "REFUSED: expected Result<a, [NoPath, ..]> but found Effect<Unit, [NotFound, ..], {fs, ..}>",
    "implicit": "Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>   [hover step : Result<Text, [NoPath, NotFound, ..]>]",
    "class": "Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>   [hover step : Result<Text, [NoPath, NotFound, ..]>]",
    "class-all": "AMBIGUOUS: Seq m, Lift Result<Text, [NoPath, ..]> m<Text>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<a> => m<a>   [hover step : Result<Text, [NoPath, ..]>]",
    "alias": "Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>   [hover step : Effect<Text, [NoPath, NotFound, ..], {fs, ..}>]"
  },
  "20 a Result annotated closed, in a block that fails another way": {
    "none": "REFUSED: expected Result<a, [BadRow]> but found Effect<Unit, [NotFound, ..], {fs, ..}>",
    "implicit": "REFUSED: NotFound is not allowed here: the type is closed and does not list it",
    "class": "REFUSED: NotFound is not allowed here: the type is closed and does not list it",
    "class-all": "AMBIGUOUS: Seq m, Lift Result<Int, [BadRow]> m<b>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<a> => m<a>",
    "alias": "REFUSED: NotFound is not allowed here: the type is closed and does not list it"
  },
  "21 the same, written fromResult(...)": {
    "none": "REFUSED: NotFound is not allowed here: the type is closed and does not list it",
    "implicit": "REFUSED: NotFound is not allowed here: the type is closed and does not list it",
    "class": "REFUSED: NotFound is not allowed here: the type is closed and does not list it",
    "class-all": "AMBIGUOUS: Seq m, Lift Effect<Int, [BadRow], {..}> m<b>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<a> => m<a>",
    "alias": "REFUSED: NotFound is not allowed here: the type is closed and does not list it"
  }
};
