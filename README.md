# Park Bench Simulator

An afternoon in a London park, spent on its benches: the last three hours of sun, or any other hour of any date, and as much of the night as anybody likes. A minute on
the bench is a minute outside, and today begins at whatever time it is, under the weather that there is. Every minute sat settled
and comfortable counts, whatever is done with it. The bag holds the same eight things every afternoon, and any of them can
come out on any bench, at any time, as often as anybody likes. The shadows are the real ones: a laser scan of the place, and
the sun where it would be.

Play it at <https://bench.radiosilence.dev>. There are two places, Beckenham Place Park and Catford.
Each has the afternoon of today's date, the same for everybody, and a few picked by hand for one thing the shade does.

## Run it

    mise run serve      # http://localhost:8770

There is no build step. The page is plain ES modules with three.js in `site/vendor`.

On the bench there is the picture, the clock, a closed bag and a way to get up. Whatever else there is to do turns up with
the reason for it: a swig while there is a can, room for somebody who would like to sit down, and the other end of the
bench when there is better light on it. Whatever is out can be touched in the picture as well.

One thing is said at a time. A passing remark waits until the line before it has been read, a question or an instruction that
is broken into comes back afterwards, and what only a newcomer needs is said once, on the first occasion that it is true.

| Key | Button, or thing | |
| --- | --- | --- |
| drag, arrows | | look around |
| C | the clock | opens a slider for the time and a box for the date. Arrows move it a minute, Page Up and Page Down further; Escape puts it back |
| O | Bag | everything there is to take out. It shuts once something is chosen, or when the picture is touched |
| 1 to 9 | in the bag | take a thing out, or go on with it from where it was left. Tea, coffee and oranges are had alongside whatever is out, and again for a sip or a bite; anything else takes its place. What came from a shop comes first in the bag, without a number. Knitting, the crossword, the football, a book or a doze again puts it away |
| P | the thing itself | put away what is out, to go on with later |
| W | Swig, or the can itself | opens a can, and then drinks from it. Once the sun has warmed it, the bag opens another |
| T | Roll one in the bag, then Toke, or the rollup itself | roll it, smoke it, light it again |
| S | the empty end of the bench | slide along to it. Its label is out while the light there is better, and otherwise appears under the mouse or the keyboard. While somebody is standing there the label is Budge up, and touching it or them lets them sit down |
| X | Turn round, or Other side at a table | on a bench without a back, or a picnic table, sit facing the other way. From above, such a bench has a button for each way, and the key changes which it would be |
| U | Walk about | get up, and stand beside the bench |
| W A S D, arrows | the left thumb, on a phone | on foot, walk. The left and right arrows turn, and Page Up and Page Down look up and down. Shift goes quicker, and so does pushing the thumb further |
| the mouse | the right thumb, on a phone | on foot, look round: by dragging, or freely once the picture has been clicked, until Escape |
| U, Enter | Sit down, or a click while the mouse is free | on foot, sit on the bench you have come up to |
| Enter | the label on the door | on foot, go in at a shop with a counter. There 1 to 9, a label or the thing itself asks for something, a drag looks round, and U, Escape or Back outside goes out again. In a shop with an aisle, W and S or the left thumb walk up and down it, and walking back past the door goes out. In the pub and the cafes the numbers after the last of what is sold sit down at a table, and S gets up |
| W | Swig, Sip, Bite | in the pub or a cafe, have some of what is in front of you, at the counter or at a table. Touching the thing itself does the same |
| Space, Enter | the label on the fence | on foot, get over a low fence, wall, hedge or gate that you are facing |
| H | From above | from a bench or on foot, see the place from above and click the next bench or its sign; the walk costs daylight. Sit is there while another bench is marked. H or Escape goes back to where you were |
| F | Feed birds, in the bag | point at the ground and throw. 1 to 3 choose peanuts, walnuts or crumbs meanwhile. While a dog is waiting, F or touching the dog gives it the sandwich, and so does throwing something near it |
| G | the label on it | pick up something a crow has brought |
| E | the empty itself, or its label | pick up what is finished with: on a bench with a bin in reach, and on foot wherever it lies. Then look at the bin, hold E or the picture, and let go: the longer it is held, the harder it goes. A tap drops it, as Escape does on foot. On a bench, Escape or Never mind puts it back |
| R | the twig by your boots | pick it up, and plant it where the edge of the shade will be in ten minutes. Only offered with an edge within reach, now or by then. One that is right shows the shade half an hour from now, there and then |
| L | Speaker, in the bag | puts the little speaker on the bench and starts it, or puts it away. Touching it brings back its buttons |
| J, K, V | Play, Skip, Turn up | plays and stops, goes on to the next tune, and goes round four levels |
| hold B | Open one eye, while dozing | the shade as it was ten minutes ago, or half an hour from above, with the present edge in chalk. A tap shows it for a few seconds |
| W A S D | | from above, move over the place. The arrow keys go from bench to bench there |
| Q, E, Shift with left and right | the arrows on the picture | from above, turn it. So does a drag with the right button, or with Shift, Ctrl, Alt or Cmd held, and so do two fingers, which also bring it closer |
| Home | the needle on the picture | from above, put north at the top |
| M | Turn sound on | off until asked for |
| | Pause | leaves the afternoon where it is and goes back to the title |
| | Go home | ends the afternoon there; it takes two presses |
| hold Space, or press and hold the picture | | let time go quickly, five minutes to a second. The first long sit mentions it. Dozing is the other way to let an hour go by |
| click a bird | | who it is and what it likes |
| click your bicycle | | one line about it |

`?place=catford&d=2026-09-05` opens one afternoon, which is what a postcard's link does. An address can also name one
exact moment. `?seat=26&end=0&t=15:44&thing=tea&done=0.3&yaw=19&pitch=-18&fov=74&still&bare` is
the lake at 15:44. The parameters are `place` (`park` or `catford`), `d` (date), `t` (time, any from sunrise to the next one, fractions of a minute allowed; after midnight it goes on past 24, so that `25:05` is five past one), `seat`, `end` (0 left, 1
right, as the bench is mapped), `side` (0 as it is mapped, 1 facing the other way, for a seat that has two; left out, the one with the view), `yaw`, `pitch`, `fov`, `thing`, `done` (0 to 1), `back`, `view=up`, `view=end`, `view=foot` (with `x` and `y` in metres of the scan, beside the bench if left out) or `view=counter` (in the first chicken shop, or in the one whose place in the scene's list is `shop`, with `ask` for a thing it has `asked` for how many seconds ago, and `sat` for the table, from 0, in the pub or a cafe), `still` (the clock stops),
`bare` (the picture alone), `calm` (as for reduced motion), `lit` (a rollup, burnt that far), `puff`, `swig` (0 to 1, how
far through the lift), `sky` (`clear`, `broken`, `veiled`, `grey`, `rain`, `storm`, `after`, `mist`, `snow`, `frozen`, `damp` or `gale`: made up in place of the
day's own weather; a postcard's link has `sky=clear` if that was chosen), `flock` (`new`, `friends` or `army`: who knows you, without touching what is kept), `flockfor`
(seconds the birds have already had), `pigeons` (`green`, `roof` or `up`: where they are) and `aloft` (for `up`, how many seconds they have flown), `with` (`dog-0,stranger-2`: who is beside you; `stranger-6` to `stranger-10` are regulars),
`speaker` (0 to 3: out and playing that loud, silently if `still`), `push` (0 to 1, how far its cone is out), `hear` (`train`, `plane`, `siren`, `car`, `owl`, `vixen`, `robin`, `pigeon`, `blackbird`, `wren`, `tit` or `chink`, several with commas, or `crossing`: heard a second after the sound is turned on and about every half a minute from then, whatever the hour) and `title` (how far the title's sun has gone).
A value that makes no sense counts as left out, and a number too large is cut to its limit (`flockfor` stops at 300).

The first afternoon anybody is offered is 1 October, a sunny one, since it shows how the game goes; the cover says so and offers today beside it.

An afternoon that is broken off, by a reload or by Pause, is kept in the browser and offered on the cover until it is
finished or another is begun. It holds where and when it was, what was had at a shop, how far along everything in the bag is, the can, the twig, the speaker and the
piece on it, a lit rollup, the clue in hand with its letters, who was there, and whether its time was set by hand. The speaker is silent until it is asked for again. `checkedRound` in `sim/round.js` drops whatever in it makes no sense. Something that took longer in an older version keeps
what was done of it, with no more to go than it takes now (`LASTED` in `sim/things.js`). An afternoon at a place
whose benches have since changed is begun afresh. So is one begun under other rules: `RULES` in `sim/things.js` goes up
whenever what is kept stops meaning what it did. One opened from an address is not kept.

The page may be open in several tabs, and an afternoon belongs to the one that sat down to it last. `site/src/sittings.js` gives each
an identity and a count that goes up with each save, and a tab writes, ends and scores only what is still its own. What the
cover offers is read from the device when it is shown, when its button is pressed and whenever the tab is seen again. A tab
whose afternoon was taken up or ended in another goes back to the cover and says so.

A bench without a back and a picnic table can be sat on from both sides. OpenStreetMap gives such a seat one direction or none, so
`openSide` in `sim/sides.js` begins on the other side where that sees a quarter as far again. The end of the bench stays the
same whichever way one faces, and the light at a table is that of the side sat on.

Time on foot goes by as it does on a bench. It goes by from above too, though nobody comes up to an empty bench. The walk to a bench that is picked from above takes a minute for every eighty metres, all at once. Being on foot neither
counts as comfortable nor costs anything else. Being at a counter is being on foot at the door of the shop, to the clock and to what is kept. What was in hand goes back in the bag, and the bicycle stays where it is until another bench is sat on.

## What counts

A sitting of today keeps the time outside, on the bench, on foot and from above, and stands still while it is paused or the page is
hidden. What slow frames lose is made up by a clock that goes a quarter quicker until it is right. Once it is more than a minute and a half out, by hurrying, by setting the clock or by coming back to it later, "Back to now"
beside the clock takes the same bench, with everything on it, to the present time and weather. Nothing counts for the time
jumped, and a stretch that was sat through before going back (`had` in `sim/round.js`) does not count again, whether the present was gone back to
or the clock was turned back by hand. When the date is changed on the bench the count goes on, and `days` has what was sat through of each day, so that
going back to one does not count it again. If the present is another day, the first one is ended with its card.

An afternoon whose time was set by hand goes on like any other, and its postcard too, but it is never a best score:
turning the clock shows the shade to come. The first touch counts, even if the clock is put back, and so does a `t` in an
address. No best route is offered for one either.

Which bench is comfortable depends on the weather too, as the next part says. The score is minutes well spent. They begin to count five minutes after sitting down, and getting up starts that again;
shuffling along does not. Three minutes of full shade, or six under summer leaves, make a sitter cold, and nothing counts
while they are. A minute in the sun puts it right. A dog on the feet doubles how long it takes. Under the clock are the
minutes so far, lit while they are counting, and which of these it is.

People and dogs come to somebody who has settled, one at a time. They stand there for two minutes while the afternoon goes
on, and nobody has to answer. Making room gives the other end away for as long as they stay, and somebody who sits down says
where there will be sun later. Doing nothing, getting up, turning round or smoking sends them on their way. Even
hurried, time gives them ten seconds, so that there is long enough to look up.

A cold can on the bench keeps the shade off for 25 minutes in an afternoon, whether or not anybody drinks it, and further
cans carry on with whatever is left of them. The sun warms a can in twelve minutes, and a warm one is only a drink. This is
a help and never a condition: everything in the bag goes on in the shade as well, though the cold wakes a dozer once.

The best afternoon found from the first bench is worked out in `sim/route.js` and shown at the end to whoever asks. Best
scores are kept under `well`, one for each kind of sky an afternoon has been sat under. They are minutes of the place's own clock,
so how quickly it is let go by makes no difference to them. A day begun at whatever time it was may have more than three hours in it: its best is kept
apart, under a name that ends in `now`, and no best route is worked out for it; those made when finishing things was what counted stay under `best`, where nothing reads them.

Units are counted by the swig: a swig is 50 ml, and a 500 ml can
at 5% holds 500 × 5 / 1000 = 2.5. The running total is beside the date, and the units, cans and rollups go on the postcard;
cards kept before they were counted leave the line out. From one unit up the picture swims a little. The footer turns
that off, and reduced motion never has it.

### After sunset

The sun goes down on whoever is there, and nothing stops. The afternoon is settled at that minute (`well` in
`sim/round.js`), and its best is kept before anything is saved of the evening, so staying on never beats it; the minutes after it are counted apart, as `late`. What it was settled as, and
under which sky, is kept with the sitting (`settled` in `main.js`), so that going on with it under another forecast does not settle it again. The sitting is over when somebody goes home.

There is no sun to be out of at night, so what makes a sitter cold is the temperature of the hour (`nip` in
`sim/things.js`): never on a warm night, after about 40 minutes at ten degrees and after 10 at freezing. Any one of these keeps it
off for as long as it is there (`warmth` in `sim/round.js`): somebody on the bench, a dog on the feet, a tea or a coffee
that is out, music, or a shop front with its lights on within twelve metres. A cold can does what it does in the shade,
for whatever is left of its 25 minutes. `sim/hours.js` says which fronts are lit.

`state.t` goes on past 1440 at midnight, in the minutes of the day that the afternoon belongs to, until `afternoon.dawn`.
They are minutes that go by, and on two nights of the year the clocks part from them. `clocksOf` in `sim/sun.js` turns one into the other:
`afternoon.wall` is what a clock says at such a minute, `afternoon.clock` the same counted on past 1440, as the hours of shops and of the weather are, and
`afternoon.dateAt` the date. The buses of the hour that is left out in March do not go, and those of the hour that comes round again in October go twice.

At dawn the card is posted and the next day begins on the same bench with everything on it
(`tomorrow`). It is on the device in the step that ends the day before, so a page that goes meanwhile, or while a walk is still being shown, has it to go on with. A walk that it gets light on is
yesterday's until then and today's after it. A page opened between sunset and sunrise offers the night that is going on, at the time that it is (`present` in `afternoons.js`). The sun comes up up to a minute sooner in one place than in the other, so each is asked for its own.

Regulars keep their own hours and go home at them. Somebody else comes by now and then, until eleven at night in the park and half past two
in the town (`planDay`), and tells a sitter which bench has the last light by it (`litTill` in `sim/afternoon.js`). The birds
roost before dark, except for a robin where there is a lamp, and an owl can be heard in the park. A fox does a round of either
place (`sim/fox.js`): it stops to look, eats what is thrown to it or carries it off, and runs from a dog, loud music or anybody who
walks at it. It is never one of the friends that are made. Everything that is said after dark is in `nightwords.js`.

What a shop has over the counter goes into the bag, stays there, through the night as well, and can be had on any bench. Nobody pays, nothing runs
out, and none of it counts towards anything. A lager from a shop is one more in the bag, and is counted when it is opened like any other.

What the pub and the cafes have stands on the counter, and can be had there, at a table or on a bench. Each thing `goes` in so many
mouthfuls (`FARE`), and `round.sup` counts the units in each as it goes down. Whatever is left when somebody goes out comes along, a drink from
the pub in a plastic glass, as full as it was. The pub rings for last orders 35 minutes before it shuts and calls time 20 minutes before
(`BELLS` in `sim/hours.js`). After that nothing more is poured and nobody else comes in, and whoever is still there as the lights go off is seen to the door, as in every other shop.

Four friends bring a big speaker to a cafe in Catford on most evenings when it neither pours nor freezes, until half past
eleven or so, and one in the morning at the end of a week. `sim/friends.js` has when they are out, where they stand and how far
off they can be heard. The cafe is looked up as the one with an awning that has most late shops around it, so they move with the shops' data. From
within 19 metres their music keeps the cold off as a sitter's own does. Nobody appears or leaves while they are being looked at, so the
goodbyes may go on for a while. `draw/friends.js` draws them; `music/street.js` has their two tunes, whose `turns` are the bars in which the
echo is worked by hand (`feed` in `music/band.js`), and that is when one of them is seen to do it.

An empty can, cup or box, a wrapper, orange peel and the end of a rollup stay on the bench, or can be thrown at a bin that is near enough.
Nothing depends on it and nothing is counted. `sim/lob.js` has the flight, with half of the day's wind in it, and the rim, and says
which bins can be reached from which end of a bench (`binFor`): within the hardest throw of that thing, no further round
than a head turns, and with nothing tall in the way. What misses rolls to rest by its shape and the slope, so a can goes further than
a cup or a peel, and a strong wind moves what is empty until something stops it, a bin like anything else. The furthest wants about three quarters
of the strength there is, let go within a tenth of a second.
What misses lies where it stops, and a crow may walk over to look at it. A neighbour has one line for the first that goes
in and one for the first that does not. A bin marked as a `guess` in `pipeline/bins.mjs` is drawn, but no bench offers to have
things thrown at it; giving it a `why` of `photo` is all it takes to change that.

Whoever gets up leaves the empty can on the bench. On foot anything left about can be picked up (`emptyBy`), carried as
far as anybody likes, and thrown at whatever they look at, a guessed bin included, with the speed they are walking at
added to the throw. Sitting down with it puts it to one side of the bench. The arm is the sitter's own, which `carry` in
`draw/sitter.js` puts before the eyes of the walker.

## The weather

Each date has the weather it had, from 1940 on, or is forecast to have, up to two weeks ahead. The hours come from
[Open-Meteo](https://open-meteo.com/), which needs no key. A browser asks once for a date and keeps up to 60 days; a
forecast is asked for again on another day, and a refusal is left alone for ten minutes. The request names one fixed spot
between the two places and the dates from thirteen days before, which tell what snow is lying, what is still wet and when
there was last any sun, to the day after, since a night belongs to the afternoon before it. Without a network, or for a date
that nobody has the weather of, the sky is clear, and a night without a record grows slowly colder.

The afternoons picked by hand are about the shade and have a clear sky. Any date can be given one with the box beside it,
where the date is chosen and in the clock on the bench. When today has no sun, the cover says so and offers the last day
that had, looked for 45 days further back if need be. The first afternoon ever is always a sunny one.

What the weather does to a sitter is in `sim/afternoon.js` (`feel` and `harm`), and the day is judged by its last three
hours in `kindOf`, the same for everybody:

- Cloud harms nobody. A sitter is only cold in the shade while the sun is out on somebody else. Cloud also hides the edge of
  the shade, so there is no looking back or ahead and no planting a twig under it, and when the sun returns the shade has moved.
  A can keeps cold.
- On a grey day, or in snow, nothing makes anybody leave. Birds come closer, and whoever sits down has time to finish
  their story (`stories.js`); on other days they go before the end of it.
- Rain soaks whoever has nothing overhead, the quicker the harder it falls. A roof or a thick crown in leaf keeps them dry,
  so the benches that lose the sun first are the ones to have, and a bare tree, or a wall on the windward side, keeps some of it off. A sitter who has been
  soaked for 25 minutes stops minding, sooner where less of it lands on them, which keeps a wet afternoon in a street without
  cover from being worth nothing. A cold can holds the rain off like the shade, and that time counts half towards not minding.
- A bench holds water after rain, dew, frost or snow (`onBench` in `sim/weather.js`, `damp` in `sim/afternoon.js`), more on
  planks than on slats, less under a tree, and dries first in the sun. The wood shows it, and so does the bench's sign from
  above. A wet one chills whoever sits on it until it has dried under them, about 20 minutes at the most. Taking out the
  crossword puts the rest of the paper underneath, and a cold can holds it off. It is there so that the choice of bench
  matters on a winter day without sun. The cold itself shows as breath, and as shivering in the hands and the picture,
  neither of them with reduced motion. Hands that hold nothing are rubbed together during the last minutes before the cold.
- Mist hides far benches, which cannot be gone to unless somebody has told of one.

The afternoon begins on the same bench under any sky, with the same callers, none twice running; only cats look for a dry place in the rain. What is
said about the sky is in `skywords.js`, apart from the rest, because each line has to be true in the weather it is shown in.
`mise run players` compares the kinds of day.

`sim/weather.js` turns the hours into a sky at any minute, with no graphics: three heights of cloud, sun, rain, snow,
wind, mist, and what lies on the ground. Hours run into one another, and what happens within one (which patch of ground a
cloud covers, when a shower falls, lightning) is dealt from the date, so it is the same for everybody. `skies.js` does the
asking and keeping, `draw/skylight.js` lights the picture, `draw/weather.js` has what falls and blows, and
`draw/underfoot.js` the wet and the snow on the ground.

The air has depth (`airTo` in `draw/skylight.js`). Mist by the hour's visibility fills it, and mist that a still, damp night or a shower
leaves behind (`lies`) keeps to the ground, so that somebody sitting looks out over the top of it. Both hide things in washes with cut
edges. The same maps that shade the grass say where sun comes through, which makes the shafts, and a lamp lights the mist round it.
Going through the air for that is done once a picture, coarsely and to six depths (`draw/air.js`), and whatever is drawn looks it up.
Haze thickens with distance by the visibility too (`haze`). `draw/vapour.js` has what hangs for a moment: spray behind wheels on a wet
road, and in the cold the steam of drains and of kitchens that are open.

A wet road sheds water from its crown and holds it along the kerb, by how far each spot is from it (`BED` in `draw/ground.js`). What it shows of the street is drawn
out towards whoever looks, in strokes that follow the way the eye looks; strokes that kept to the road would lie across it like waves.
With distance the strokes run together and lengthen, because the sharp image of a front in a far road reads as standing water.

The hours in between have colours of their own in `draw/night.js`: `LAST` for the last of the sun, `BLUE` for the dusk, `FIRST` for the light
before sunrise, `TOWN` for a clear night, `LID` for one under cloud, and `DEEP` for when most of the town is in bed.
Within a few metres of the eye, whatever stands clear of the ground has a little more light and a cold line where it turns away (`beside`),
so that legs, shoes and the bench part from the paving while the night stays as dark as it was.

The clouds overhead are the ones whose shadows cross the grass: both read one map of the sky, and `through` in
`sim/weather.js` gives the same light for any spot as `lightHere` in the shader. The two must be kept in step. Cloud
softens and fades the shade and never moves its edge.

In the town the wet shows the street upside down, drawn a second time at two fifths of the size; phones and the park make
do with a rougher mirror. The lamps of the traffic lights would be a pixel or two in it, so `draw/signals.js` adds taller ones on a layer that only that picture has (`ONLY_BELOW`). With reduced motion rain and snow thin out, gusts carry nothing about, single clouds are not
told apart, and lightning is only heard. Otherwise lightning is a slow glow.

Of those who go by, the ones with a hand free and every other passer-by in the town put up umbrellas (`draw/umbrellas.js`); nobody has a hood yet. In a gust
of a gale one of them now and then turns inside out, and is pulled back into shape. The wind takes smoke, leaves and birds.

What is fixed at one end stirs with it: awnings and their hems, sacks, menu boards, notices, agents' boards, hanging signs and the netting of a scaffold. `builder().loosely()` in `draw/solids.js` says how far each
corner may go and where in its swing it is, and `stirred()` in `draw/skylight.js` moves it in the vertex shader: slowly in any wind, and with a rattle in a gale. What stands still costs nothing by it. The shadows
do not follow, as nothing goes further than an eighth of a metre. Bus shelters and awnings drip for a while after the rain, by the same clock as the puddles.

## The birds

A robin, two magpies and a handful of crows live at each place, eighteen in all, listed in `sim/cast.js` with the mark
each can be told by and what it does that the others do not. Food is worth most to a bird thrown at the edge of how near
it dares to come, and that edge moves in as it gets to know you, or if you keep still. A dog, or a fright, moves it out.
A feeder who watches where the birds stand has a first crow for a friend on about the second afternoon; one who throws
everything at their own feet never does. What each bird thinks of you, and what the crows have brought, are kept in the browser and shown in the shoebox.

Whoever is on a bench knows: a crow that is a friend, a cat, one of the regulars you have sat with before, and whatever a
neighbour says of another bench all go by one rule (`KNOWS` in `sim/plan.js`), which is 45 minutes of sun still to come at both ends,
or of dry in the rain. Cats want an hour. When no bench has it, crows, cats and neighbours fall back on the last one lit. None of them is ever
wrong, so that anybody on a bench is information about the shade. Cats are there from the first day, crows are earned and
regulars are learned. Five friends are an army. They walk you to a bench three or
more minutes away and save a minute of it. Someone who judges shade well gains nothing from this; someone who follows the
crows does better than someone who sits anywhere, and worse than someone who judges.

The birds are told the wind near the ground, the rain and the cold as `air` (`airNow` in `play.js`). They stand facing a
wind, put their wings out for a gust, fly slower into it and go wide with their noses turned into one from the side, and
pick lower perches in a gale. In the wet they fluff up and shake, and in foul weather fewer come. What they think of you
is the same in any weather, though they come closer on a grey day.

A click counts for a bird within 64 pixels, and also where one was drawn in the last 0.8 s, because they do not wait.

### The pigeons

One green in Catford has 240 pigeons, who are one crowd. `sim/pigeons.js` has them walk, peck, squabble and doze in loose
knots, one of which stays by the seed that is put down there, and sit along the backs of benches nobody is using. Now and
then all of them go up, wheel over the road and settle on one roof, and later they come back. How long they stay is drawn
afresh each time, from half a minute to seven on the grass and up to two on the roof, so there is nothing to learn; a dog, a bus pulling in or something thrown
on the grass sets them off only seldom. Rain keeps them down longer, and they go to the roof before dark. The game never
mentions them and they are worth nothing.

A fright spreads from bird to bird. In the air each one keeps its place about a point that flies ahead, later the further
back it is, so the crowd stretches as it turns; they come down by twos and threes, the last well after the first. They go
by the seconds that pass, and after a jump of the clock or a reload they are at one place or the other. Reduced motion
keeps them on foot. All of them are one mesh, posed on the graphics card. Like everybody else's, their
shadows fade as the eye goes up.

`PIGEONS` in `pipeline/greens.mjs` says which green and roof they have, by a point in each, and where the seed is. The roof
is drawn from `HIPPED` there by `sim/roofs.js`, which also gives the ridge, hips and gutters they sit along. The regulars
do not stand about by that house.

## The speaker

Five tunes, all written for the game in `site/src/music/tunes.js` as what is played in each bar, and played by the drums,
strings, organs and echo in `music/band.js`: a dub in D minor, a house tune with a piano, a slow one for a low sun, a
jungle one and a waltz. `site/src/speaker.js` puts them through one small cone in a tin, louder and rougher as it is turned
up, then through how far off it is and which way it faces.

The echo comes from the scan. `sim/acoustics.js` walks away from the bench in 72 directions, notes the brick, hedge, leaves
and water it meets, and makes from them what one clap there would sound like. Shopfronts pass a sound to and fro, leaves
breathe it back, and open grass says next to nothing.

`sim/taste.js` has what each neighbour and passer-by likes. Heads nod and some people dance, one neighbour tuts and moves
to another bench, two people ask for something, and birds have favourites. None of it touches the score or what a bird
thinks of anybody. The neighbour who moves leaves that end of the bench free, which is worth knowing.

What plays is one small object, described at `createTape` in `music/tape.js`: `open`, `play`, `pause`, `next`, `playing`,
`title`, `mood` and `beats`. `main.js` hands it to `createSound`, and any other player that offers the same can be handed
over there instead. One that cannot give a mood or a beat may return null for them: then everybody nods, by how loud it is.

Every sound goes through one gate, which the sound button shuts, and then a limit it cannot pass. Blasting is about -15 LUFS
on the bench with peaks near half of full scale; the setting it comes with is about -29.

## What can be heard

`sim/heard.js` says what there is to hear at a place, an hour and in a weather, and how loud it is there; `site/src/hearing.js`
looks for it ten times a second while the sound is on; and `sound.js`, `weathersound.js`, `farsound.js` and `nearsound.js` make it.

What never stops, such as the road, the wind and the rain, is seven seconds of noise or drops played by two strands, one to each side. Each
lets go every few seconds and takes hold somewhere else in them, so nothing comes round again. The road by day is some seventeen decibels above
the road at three in the morning, which is what lets the hum of one lamp be noticed then. Wind is in the twigs in winter and in the leaves in summer.

Rain is made by what it falls on: slabs, grass, leaves, the roof of a bus shelter, an awning, the bench and a hood. `coverOf`
finds what is overhead. Trains come from where the map has the railway, and rest at night. A vixen screams in the small hours of
midwinter, and at other times of year a fox barks. Birds sing by the month and by how long it is until sunrise.

A bus, a car, a shutter, a crossing, a shop and the feet of whoever walks by are heard from where they are, duller behind a building.
The street answers by how much of it has houses on both sides, a shop has tiles, and from inside one the street is only what comes through
the door. A chicken shop is heard by its fryers, from thirteen metres at most. The talk and the glasses of the pub get out to eleven, and inside it there are the fire, the pumps and the bell as well. The
fridges and the door chime of a shop with an aisle carry nine metres by day, and as far as the benches opposite when the cars have stopped.
The friends' speaker is heard round a corner as bass, and as music once it is in sight. Whether it is near enough to keep the cold off goes by where the sitter is, also while the map is looked at.

Nothing is told by sound alone: a horn, a fox and the thunder each have words or something to be seen as well.

`node tools/listen.mjs` renders each part by itself and prints its loudness, its loudest 0.4 seconds and what is in each octave, which is
how they are kept in proportion. Words after it choose the parts, as in `node tools/listen.mjs rain bus`.

## The regulars

Seven people are out in Catford on most days, each with hours, an errand and an opinion of whatever you are doing.
`sim/regulars.js` says who is about at a given minute of a given date, the same for everybody, and what each does in what
order. They stay for one errand and do not come back until everybody else who is out has had a turn, except the Phils, who
have an armchair to move. Rain, an open can, the speaker or a crow on the ground may interrupt them, once a visit each.
Two of them stay in when it is heavy: `dry` in `sim/regulars.js` is as much rain as they put up with.

Once you have shared a bench with one of the five who sit down, they are also to be found on benches of their own, each
with favourites that are the same every day (`haunts` in `sim/plan.js`). They are drawn there, named on the sign from above,
and budge up if you join them, after which they have gone home for the day.

Most benches there have no path in front of them, so `sim/ways.js` searches the ground round the seat for a clear place to
stand in view and a way in and out of it that avoids walls, railings, roads, bins and other benches, and keeps to the seat's side of a railing where there is room. Where there is no such place
nobody comes. Mags watches the real buses: her hand goes up when one stops and beckons when it pulls out.

Five of them are also among the strangers who ask to sit down, drawn from dice of their own so that the rest of the day's
plan is as it was. The browser keeps how often you have seen each, how often they have sat with you, and whether you let them go
last time, and what they say when they ask follows from that. None of it touches the score.

Tony walks a dog that only he can see. The lead is a real one with nothing in its collar, so the joke is in what he does:
he waits for Duke, pats him, tells him to sit, throws him a ball and fetches it, or holds the collar out to be stroked. That
is one errand a visit, in turn (`others` in `sim/regulars.js`). Dogs look at where Duke would be and then at Tony, and some
who pass step round him.

The words are in `regularwords.js`. The person on the bench has the same can as they do, so the jokes are for sharing:
nobody is a threat or a warning, nobody is based on anybody, and drugs are never shown or mentioned.

## How it is put together

`site/src/sim` holds the rules and knows nothing about drawing, so a simulated player can play hundreds of afternoons in
Node. `site/src/draw` draws a moment and never changes one. `site/src/play.js` joins them to the hands and the clock, and
`site/src/main.js` moves between the title, the list, an afternoon and its replay.

The page itself says what it is doing before any script has come, and `site/src/boot.js` fetches the rest. A place is then
made a part at a time: `createStage` and `warmUp` in `draw/stage.js` tell `step` of each part before they make it, and
`making.js` says so in a line and gives the screen a turn when 24 ms have gone by without one. Whatever takes long to make
should call `step` too. If a script or a map does not come, the line says that and offers to try again.

A browser may take the graphics away, as when a computer sleeps, and give them back empty. Most of a place is only on the
graphics card once it is made, so `restore` in `main.js` makes the whole scene again, and `here` and `goOn` in `play.js` put
whoever was in it back: on the bench, on foot, at a table or above, with what they had. A new place to be needs adding to both.

The scan becomes four heights per square metre: ground, solid top, crown top, crown underside. From these a shader marches
towards the sun once per square of a texture and records **how high the shade stands** there, instead of whether the
ground is shaded. One lookup then lights the grass, a wall, a trunk or a shoe at its own height, and blending the heights
of two whole minutes makes the edge glide between them. `sim/shade.js` does the same march on the CPU and is what the
rules use; the two must be kept in step. The heights are half floats where the device can draw to them, and bytes where it
cannot, so whatever reads them has to go by `uMetres` and `uDeepest`, as `shadeHeights` does.

The picture is two printing plates: flat paper colours, and one transparent ink laid over them wherever there is shade.
The palette follows the date, and trees that lose their leaves do so in the picture
as well as in the calculation. Trees are not modelled. Sprays of leaves sit on the scanned canopy, so what stands between a sitter and the sun in the
picture is what the shade was calculated from.

Everything is drawn in the metres of the scan, which run to 1,700 each way, so a shader has to multiply by the view first
and the projection second. Taking the two together puts depth ten centimetres out at 60 m, and the windows of a bus flicker.

Things that move or were never scanned (people, the bench, buses, lamp posts) cast their shadows from two small depth maps
drawn from the sun: a sharp one around the bench that is sat on or nearest, and a wide one for the street round about. A new minute of shade is worked out over ten frames,
because one frame cannot afford it. Neither map is drawn while there is no sun or moon to throw a shadow.

What things do to each other's light is laid on the ground like paint (`draw/nooks.js`), only where there is any, because one more look for
each pixel of the ground costs half a millisecond. `sim/nooks.js` darkens the ground under and beside whatever is in the list that cannot be
walked through (`sim/solid.js`), so a new thing on the street needs nothing more. A house wall in the sun hands its colour on to the shade in front of it.
The lists stay on the graphics card, and only what has moved is sent to it again.
The line of shade under a gutter and over a shop sign is worked out in `draw/houses.js`, and cloth marked `CLOTH` lets the sun through.

The ground costs the most to print, so it goes last, where nothing stands in front of it (`renderOrder`). When more than
a sixth of the frames come late, `pace.js` has the world printed on a slightly smaller share of the sheet, down to 55% of
its width and height, and lets it grow back once they are on time. The canvas and the grain of the paper keep their size.

### What is drawn, and how finely

Nothing is left out because a bench cannot see it, since the eye gets up and walks. What is drawn follows from where the
camera is in that frame:

- Whatever stands still is one mesh from `builder` (`draw/solids.js`) in the metres of the world. `draw/cells.js` cuts the
  large ones into squares, passes over those behind the eye, and in the rest leaves out pieces too narrow to make a third
  of a pixel. A piece is one call to `builder`, so a wall and its smallest letter should not be one call.
- Many copies of one thing go through `crowd` in `draw/cells.js`, which sorts them by distance and draws only shadows for
  those out of sight. Nothing that stands still needs `frustumCulled = false`.
- Somebody from `createPerson` (`draw/people.js`) has half as many sides to every round part beyond 15 m, and is not drawn
  outside the picture. Their things go through `skinner` (`draw/skin.js`), which makes both shapes from the same lines.
- What is only wanted close by (blades of grass, sprays of leaves, whole twigs, solid railings, the fine plan of the ground,
  the fine shade, the two shadow maps) is laid out round one place. `stage.follow(x, y)` takes it along with somebody on
  foot, a little in each frame, and `stage.settle(seat, true)` prepares it round a bench in the same way while the eye is
  still high up. A tile, a tree or a blade is the same whichever way it was come to.
- Chrome on a Mac keeps fewer than 96 pipelines: one for each shader, layout of corners and kind of sheet it is drawn on. A frame that
  asks for more has them made again every time, which cost 4 ms at a bench in the rain at night. So the street in the wet is
  drawn on the same kind of sheet as the picture (`SHEET` in `draw/plate.js`), and a new thing should share a material where it can.

New work should keep to that: no list of things near a seat, and nothing measured from one except the sitter's own.

Nothing may be seen to appear, vanish or change shape. `test/steady.test.mjs` walks the street, and goes down to a bench and up again, and
fails if a patch of the picture larger than its limit changes in one frame without the eye having caused it, or if somebody or a vehicle comes from
nowhere in plain sight. To stay within it:

- What has a near and a far version shows both over a stretch of distance, in which one takes the place of the other a part at a
  time (`grown` in `draw/grown.js`). It goes by the distance from the eye, so it is the same from above.
- What is laid out round one place multiplies its share by `uLaidOn`, which is 0 only while it is laid out round another. What is only
  for an eye near the ground (the shadow maps, tufts) takes `uNearOn`, which falls to 0 as the eye goes up as well. A new place is laid out
  by the `parts` of each thing, on which `stage.draw` spends a few milliseconds a frame, from when its bench is marked from above.
- `stage.way(from, to)` opens the crowns along the way that the eye is taken, before it gets there, and closes them behind it.
- A whole thing that has to come or go gets `solidMaterial(plate, { fades: true })` and is shown by degrees with `thin` (`draw/plate.js`).
- People and vehicles ask `sight.hides(x, y, { tall, wide })` (`sim/sight.js`, `draw/sight.js`) before they turn up or leave. It is true
  behind a building or beyond clear sight, whichever way the eye is turned. Until then they keep walking (`onward` in `sim/strollers.js`).
- Everything has its true size from above. The signs over the benches are what is clicked there.

Before the first picture everything is drawn once, seen or not, an eighth of it at a time (`warmUp` in `draw/stage.js`), because a graphics card makes a thing
ready when it is first used, and that would otherwise hold up a later frame.

How often it is drawn follows from what there is to see move. After each picture `draw/stir.js` measures how fast the quickest
thing went over it, and `createBeat` in `pace.js` draws the next at 60 a second while something hurries, at 30 while things only stir
(rain, smoke, people a street away) and at 12, the pace at which the leaves change, while nothing else does. A touch or a key brings
the next picture at once. Behind closed eyes nothing is drawn but the eyelids. Something new that moves is noticed if it is in `casts`;
if it is not, `notice` in `draw/stage.js` has to be told of it. When pictures come late, `createPace` prints the world on fewer pixels
before the rate gives way, and takes them back when there is time.

The buses are those of TfL's timetable: the 47, 54, 75, 136, 185, 199, 208, N136 and N199, each on the lane, at the stops and with the destination that it has. A minute in the game is a minute outside, and
while it is, every bus of the timetable is on the road and at each stop in the minute the timetable gives, within what traffic allows: it drives slower or stands a little when it is early. One that finds no room when it is due comes in late, where the road begins, and still serves every stop. When the clock is
hurried, buses keep their speed, one that is due sets out if there is room, and the rest are left out; none is ever made up. When the clock jumps, each is put where the timetable has it, and what
has gone wrong is put right only where nobody can see it (`sim/traffic.js`, `sim/buses.js`). Sunday's times stand for bank holidays, there are no buses on Christmas Day, and the weeks of the school holidays, which change some of
the times, are the usual ones and not looked up. Ten more routes that only touch the junction at Catford Road (124, 160, 171, 181, 202, 284, 320, 336, 660, N171) are left out.

`STOPS` in `pipeline/furniture.mjs` has the kerb by the flag of each stop, from OpenStreetMap and, for HF, HH, HS and G, from photographs, because TfL's places are up to 49 m off. `cover` is a shelter and `bin` a bin whose place is a guess; a stop with neither is a post.
`sim/stops.js` has the front doors open at the flag, which is moved by up to 3 m if something is in its way. Whoever waits stands under the shelter. No photograph shows a display in one, so there is none.

`SITES` in the same file are the traffic lights: the lines to stop at, the ways across, and which stage lets each go. `sim/signals.js` turns the stages in the British order (green, amber for 3 s, red, red with amber for 2 s), leaves everybody at red for 2 s between two of them,
and never has two at once. A crossing on its own stays with the traffic until somebody pushes the button, which whoever waits there on red does. Whoever has just come over is taken to be going on, unless they stay for a few seconds. A bus that is nearly at its line keeps the green a little longer, or gets it a little sooner, so that the timetable holds.
`test/signals.test.mjs` follows every lane from every line and fails if two that have the green cross, or one goes over a crossing whose figure is green. A new line or crossing needs only an entry in `SITES`: the posts, heads, figures and boxes are placed from it, and the lanes find their lines by themselves.

To fetch the timetable again, run `node pipeline/buses.mjs` and then `node pipeline/catford.mjs <rushey-sun>`. The first asks TfL's open API and writes `pipeline/buses.json`, whose `date` is the day it was
fetched, 30 December 2026 at present; the second puts it into the scene. It stops if there is a destination or a kind of day that it has no words for, which `BLINDS` and `DAYS` hold.

`bustle()` in `sim/routes.js` says how many of the cars are out at an hour, how many people walk by and how readily somebody turns
up at a stop. A car that the hour has no use for goes at the end of its lane, or out of sight and at least 60 metres off, and joins again at the start of it.
Between one and five in the morning that leaves a car or two on each side.

Traffic, people and birds live in real seconds, so hurrying the afternoon does not hurry them. The rules of the street
and the birds run twelve times a second, and whatever travels is moved between them in every frame. Leaves and grass
change twelve times a second on purpose, as a drawn film does.

### What stands in the way

`sim/solid.js` makes one list of everything that cannot be walked through, from the same data that the drawing is made of,
and `sim/walk.js` slides whoever is on foot along it. The rules for a new thing are:

- A kind in `street` or `north.kerb` gets its size in `FEET`: one shape, a list of parts, or `null` if it can be stepped over or hangs overhead.
- A new part of `north` or `south` gets an entry in `PARTS`.
- A railing, wall, bed, bin, bench, tree or building needs nothing beyond being in the list of its kind.
- Anything else goes in the scene's own list `solid`, as a shape: round, square, or a stretch of wall.

`test/walk.test.mjs` fails for a kind or a part that has been left out, and walks from every bench to every other at ten frames a
second, so a railing without its gap is found there. Hedges and bushes that only the scan knows are solid where they are drawn. What moves is asked for in every frame: vehicles
and people at stops (`shapes` in `draw/town.js`), passers-by, dogs and the bicycle. Twenty-six metres from the end of the
scan each step begins to get shorter, and at fourteen there are none, so nobody meets the end of the drawing.

A fence can be got over on foot if it is low enough (`overBy` in `sim/over.js`), and its height with any railing on top decides
how: up to 0.55 m with a hop, up to 1.16 m with a hand on it, a hedge no higher than 0.7 m, and nothing above that. The label
appears only where there is room to stand behind the fence, off the road, and a way to walk on from there, so a new fence needs
nothing but its height. A wall without a height, such as the one round the obelisk, is never offered. `test/over.test.mjs` goes along
every fence from both sides and walks away from each landing.

Traffic (`sim/traffic.js`) stops for somebody in the road, sounds its horn if it is kept waiting, and at every crossing with
beacons that is in use lets people over, for the player for as long as fourteen seconds. At the lights it goes by its own, and whoever stands at the button gets the green figure. A moving vehicle is solid as far ahead of itself as it needs to stop, so nobody
can step out where it could not.

A scene may have `doors`, each `{ x, y, f, does }`: a place on the ground in front of a door, the way it faces out of its
building, and what is to be done there. `DOINGS` in `play.js` says what each `does` is, as `{ words, act }`; the words are
the label that appears to whoever walks up to the door. A shop whose table entry says `enter: "chicken"` gets such a door from
`pipeline/shops.mjs`, and with it a counter to be served at. `COUNTERS` in `sim/things.js` has what each counter sells, `FARE` how
long that lasts on a bench, `SHOPS` in `words.js` what is said, and `draw/counter.js` the room and whoever works there. The front of
that shop is drawn open while somebody is inside, so the street behind them is the street itself. It gives way a grain at a time as they walk in and comes back once they are out (`FADES`), so nothing changes at once. There are four rooms,
`draw/chicken.js`, `draw/grocer.js`, `draw/cafe.js` and `draw/pub.js`, and all shops of a kind share one: it takes its width, windows, door and name from each
shop's front, its colours from `counter` and `trim` (or `front`), and `LOOKS` has somebody else at work in each.
A grocer's has an `aisle`, a line that the eyes follow from the door to the counter. What is `kept` there with a `stop` is fetched from the
shelf by whoever wants it, who can ask for more on the way, and the rest is handed over by the person at the counter. `stockOf` leaves
the ices out from October to April and the tea out from May to September, and changes over at midnight. The person at the counter remembers what was last bought. A room with `seats` can be stayed in: what is asked for stands on the counter, goes along to the table and is had there, all in `draw/had.js`,
from the shapes in `draw/glass.js`. Such a room may also have a `way` from the door for the eyes to follow, `lamps` and a `fire` that light it, `leaves` for doors that swing, and `folk` who are always in. A room is made the first time that somebody goes in, so that more of them cost no loading time.
The door is offered while the front has its lights on (`isLit` in `sim/hours.js`). After that its label says when the shop opens
again, and does nothing. Whoever is inside at closing time is told so and shown out, and the shutter, if the shop has one, waits for them.

### What moves

There are no recorded movements. `draw/motion.js` has the springs, the two-boned limbs and the feet; `draw/body.js` makes
a person of them, `draw/birdbody.js` a bird and `draw/dogs.js` a dog. A foot that is down stays exactly where it was put,
and the hips, back, arms and head follow from the feet through springs, so walking, stopping, turning and sitting down
run into one another with no change of pose to hide. Each person in `FIGURES` (`draw/people.js`) and `REGULARS`
(`draw/regulars.js`) is a build, a manner of
walking and what they carry; `draw/carriers.js` is two people with something between them. These sums know nothing of
three.js, apart from the dog's, and `test/motion.test.mjs` holds them to planted feet and no jumps at any frame rate.

What hangs or is dragged is worked out in `sim/hang.js`: points with a weight, links of a fixed length, and friction with the
ground and with what stands on it, in steps of 1/240 s whatever the frame rate. Tony's lead and the leads of real dogs are made of
it (`draw/lead.js`), and lie on the ground and against the legs of a bench as `sim/benches.js` has them. A real
dog's is on a reel, which keeps it off the ground between the hand and the neck. So are bags, which swing from
the hand, come up against the legs and stand where they are put down, and scarves and ribbons. Once nothing has moved
for a while it sleeps, and costs nothing until its holder moves or a strong wind stirs it. `test/hang.test.mjs` holds it to links that do
not stretch, to nothing ending under the ground or in anything solid, and to the same end at any frame rate.

A body is one skinned mesh whose bones are written in the place's own coordinates. People are made the first time they
are wanted and then kept, because their shadows are twins that cannot be taken away one at a time.

The flock decides what a bird does and counts its hops and pecks; the bird's body decides how that looks. Vehicles lean on
springs from their own braking and turning. `draw/stops.js` has people at the two stops nearest the seat, where a bus
pulls in, kneels, opens its doors and waits up to five seconds longer for whoever is getting on. Now and then somebody comes out of a shop or round a corner and
runs: when they set off is chosen so that they reach the doors as those shut, a little before or a little after, and a driver may wait for them. Whoever misses it puts a hand up, gets their breath back and joins the queue.

Railings are thin panels whose shader works out how much of each pixel the bars cover, so they neither shimmer far off nor
need a model per bar. Their shadows are the same panels sheared along the ground by the sun, softer the further they fall.
Within a few metres of the seat the bars are solid as well, so that their shadows climb over the bench and the boots. A
railing is lower than a sitter's heart, so the rules ignore it; it does stop anybody walking through.

The title is a small made-up park drawn by the same code, so the name on the path is the sun coming through the bench.
The title's tune is made in `site/src/sound.js`, and the speaker's in `site/src/music`, out of
noise and plain waves; there are no recordings. Every afternoon that ends leaves a postcard: by going home, at
the next sunrise, or by beginning another over it once there has been time to settle. The best
picture so far is put aside as the afternoon goes on, with its front already printed, and what goes on the back is kept
with the afternoon, so that a page that goes before the end still leaves one (`putAside` and `post` in `site/src/cards.js`). The night has a picture of its own, and the card is of whichever half had more minutes that counted.
Postcards are kept in the browser's own storage and go nowhere unless they are saved or sent. What is kept there is checked once, as it is read (`checked` in `site/src/store.js` and
`checkedCard` in `site/src/cards.js`): whatever is damaged is left out and the rest is trusted.

The player comes on a bicycle, which is near whichever bench they are on: `sim/bike.js` chooses the place and
`draw/bike.js` draws it, with its stickers and its rear guard from `draw/bikeart.js`. It is locked to a bicycle stand, if there is one in sight or on
the way, or to a railing within a few steps, and otherwise leans on a lamp post, a tree or the end of the bench, or lies on the grass. It
goes over until some part of it touches what it leans on, and `test/bike.test.mjs` holds the triangles of a bench, a railing or a tree and of
the bicycle to that at every seat, and those of a bench on the title. By a railing its front is turned away, or the bars would keep the
frame out of the lock's reach. It is never in a gate, a flowerbed or the road, nor between a sitter and the shade. It changes no walking time and no rule,
and nobody takes it. A crow or a robin may sit on the saddle.

Known liberties: the scan has no trunks, so they are guessed from the peaks of the crowns and cast no shade; leaf shade is
even in the calculation and its coins of light are decoration; hedges are filled solid; low clutter within 2.5 m of a seat
is cleared, because the scan includes the bench itself. Clouds drift at about a fifth of the speed of the wind, because an
afternoon goes by some twenty times too fast. Mist comes from the record's visibility where it has any and is
guessed from still, damp hours where it has none, and thunder from heavy rain on a warm one. The cats keep to the last three hours.

## Checking it

    mise run test       # the rules, the data and the opening; with Chrome installed, a real mouse and phone-sized pages too
    mise run players    # simulated players, from one who never moves to a good judge of shade, by season and by sky: [afternoons per date] [place]
    node tools/feeder.mjs   # simulated feeders, over several afternoons: [people] [afternoons] [place]
    mise run check      # the drawing against the calculation, at every seat through the afternoon, or through HOURS=6-15: [place] [date]
    mise run frames     # frame times in a visible window; HEADLESS=1 if the screen is locked
    mise run shots      # reference pictures into shots/
    mise run strips     # successive frames of whatever moves, side by side, into shots/strips/: [folder] [name ...]

The Chrome that these start is always muted, and cannot reach the weather service unless `WEATHER=1` is set, so its skies
are clear or whatever `sky` says. `SKY=storm mise run frames` times that sky. Nothing here drives Safari or Firefox, so try those by hand after a change to the
layout or the sound.

`check` looks from each seat straight at the sun in the drawn scene and compares what is there with the calculated light.
Leaves that would hide a sun the calculation says is out are trimmed. A seat that contradicts the calculation more than a
fifth of the time is dropped from the data (`DOUBTED` in `pipeline/catford.mjs`) or never used as an opening (`avoid`).

## Publishing

A push to `main` that touches `site` publishes it to GitHub Pages. Pages lets a browser keep each file for ten minutes, so
`tools/publish.mjs` puts every version's files in a folder named after its commit, `v/<commit>/`, and the page starts all
its relative addresses there. A page that was kept goes on using its own version, since the last five stay up. An older one
that asks for a map gets none, and offers to load the page afresh. Every
address in the page is therefore relative, except the preview picture in `index.html`, which link previews need in full.

## Data

`site/data/park` is repacked from bpp-sun by `pipeline/park.mjs`, and `site/data/catford` is cut from the rushey-sun scan by
`pipeline/catford.mjs`. Only listed fields are copied, and pubs and shops lose their names; the ones on the shop fronts are made up. Bench inscriptions are
other people's memorials and are left out of the data as well as the page; a test holds that line.

The names written over the view from above, by `draw/names.js`, are in `names.json`, beside each scene. `pipeline/names.mjs` picks them out of the
raw OpenStreetMap answers that the two sun projects keep, by class for roads and paths and from a list for public places, so
that no shop, pub or house is named. `site/src/draw/lettering.js` lays them out for the view: along the road, never upside
down, clear of the benches and their signs, in the sun where it can, and by rank, so that from high up only the main roads
are left. Something without a name on the map, such as the lake in Beckenham Place Park, has none in the picture.

### The greens along Rushey Green

`pipeline/greens.mjs` lists the small greens on the A21 from north to south with what stands round each and how that is
known: a photograph, the scan, the map, or a guess. Guesses carry `guess` into the data.

- Confirmed by first-hand photographs, December 2026, from about y 825 to 1290: a railing right round each green; a
  paved bay let into it from the footway, with one open gate, one bin with a blue liner, a short black post and two
  plank benches face to face; and the pigeons' green, which has a winding path of red brick, two benches side by side
  with a bin between them, shrubs and a young tree between stakes; one bench under the big evergreen; and three in a row
  before the bus shelter at y 1040. The photographs are not in the repository.
- Confirmed by the map: the shape and place of all 26, 26 trees, 25 lamps, five flowerbeds, and the railings
  by the kerb and the crossing at Brownhill Road.
- Confirmed by openly licensed photographs: black railings round the greens by the almshouses, opposite Davenport Road,
  opposite Lewisham Park and by the cat; the two facing benches, their paving and the garden wall at Thackeray's
  Almshouses; and the two raised brick beds by Davenport Road. The scan shows a third bed, and the garden wall.
- Seen on the spot, December 2026: which green the pigeons live on, where they are fed, and which roof they go to.
- Guessed: the railings of the other greens, and that their benches have bays like the ones photographed. The pairs by the
  brick beds are left as they were.

A bay is a line under `bays` of its green: the side it is on, a point beside its middle, its two benches, and which of
them has the bin. Its measurements are in `BAY`, from the photographs, and a line may change any of them. `rows` are
benches side by side, `walk` is a brick path, and `ways` are ways in without a bay. A bench keeps its number wherever it
is moved to, because saved afternoons and links use the numbers; new benches go at the end of the list. `node
pipeline/catford.mjs <rushey-sun>` cuts it into the railing. `sim/gates.js` finds the way on foot through them, which
whoever comes to a bench takes, dogs included.

`pipeline/north.mjs` has what stands north of y 1050 and is like nothing else: the three towers, the petrol station, the
telephone box, the shelters, and the trees by the road, whose heights and places it corrects in the scan as well, so that
the shade agrees. `draw/north.js` draws them, with a file each for the four red brick shops (`parade.js`), the hospital
(`hospital.js`), the war memorial (`obelisk.js`), the small things on the footway (`kerb.js`) and the lawns below the towers
(`lawn.js`); `kit.js` has the colours, brick, bars and lit windows they share. It also narrows the road by the petrol station,
and adds what is painted there to the scene's `paint`, which `draw/paint.js` lays on the road. Heights are from the scan, shapes and colours from the photographs. The hospital
is not named, and nothing is written on the memorial.

A single bench goes under `spots`. `TREES` has every tree on the photographed greens, by kind, where its trunk stands; a kind
is a shape and a bark in `draw/solids.js`. `GROWN` gives a tree a crown that the scan has not got, and its shade with it.

### The street

Between y 825 and 1050 the main road is drawn from first-hand photographs, December 2026, which are not in the repository.

`pipeline/shops.mjs` is a table of the shop fronts: where each is, its trade, its colours, sign, window or shutter, and how
that is known, `photo` or `map`. A name that belongs to somebody is changed for one of the same length and shape, and kindly;
words that only say what a place is stay. There are no logos, telephone numbers or web addresses, and a painted shutter gets a
new picture. `draw/shopfronts.js` makes the fronts and `draw/letters.js` the letters, both as shapes with no pictures, so that
a sign can be read from any bench for little. The strokes of a painted letter meet at mitred corners, and slanting ones are cut level at the top and foot.

`pipeline/street.mjs` has the rest: `LOOKS` for how each building is laid out, coloured and roofed (`draw/houses.js` prints
them), `BUILT` for what the map lacks, `THINGS` that stand on the pavement, the `YARDS`, `WALLS` and `BUSHES` before the
buildings, and `LITTER` for where leaves lie in winter. Everybody walks round the walls. A stretch of the road may have lists of its own in another file, for `dress()` and `shops()`.

`draw/night.js` turns the street down after sunset. The colours that everything shares go dark, and where lamplight falls is painted, seen from above, into two
small maps: one of the whole street, painted once from `lampsOf()`, and a finer one round the eye, painted for each picture with the headlamps in it. `plate()` looks
the light up for each pixel and prints it in two flat steps, so the number of lamps does not change what a picture costs. None of it is on until the sun is about to set. The lamps themselves are in
`lightsOf()` in `sim/hours.js`, so that the rules and the picture have the same ones, and a lamp post that `sim/kerbside.js` would stand on top of something else slides along the kerb.

Street lamps throw shadows on the ground close by (`draw/lamplit.js`), in a third map of 32 m round whoever is there, which the ground alone reads instead of the other two. Benches, posts, trunks, bins and
the like are pressed flat on to it away from each lamp, one lamp a frame, and again only after a metre or so of walking. People, buses, cars and the sitter are pressed on to it in every
frame, for the two nearest lamps, and go as a third comes to be as near, so that none leaps from one lamp to the next. Railings throw none, since their bars are thinner than what the map can hold, and nothing but the ground is shaded, so a shadow does not climb a wall.

Each front opens and shuts at its own hour, and its panes, sign and light on the pavement go with it. Nobody has looked those hours up: `pipeline/hours.mjs` has usual ones
for each trade, moved by up to half an hour, and marks each as a guess with `guess` in the scene. The food centre never shuts, and lights more of the pavement than the rest. `isLit()` is the one question to ask of a front.
No two within forty metres of each other shut in the same five minutes, so that a row of them can be watched going out from a bench. Each shuts in order: ten minutes (`LOCKS`) before its lights go off the door is locked and its sign goes dark,
then what stands outside is taken in and the sacks are put out. `isOpen()` says whether anybody can still go in. Those marked `roller` have a shutter,
which comes down in the last three minutes that the lights are on (`closed()`, and `draw/shutters.js`). Windows upstairs come on until half past seven and go out from ten (`awake()`). `draw/windows.js` tells
them apart by room: the lamp of a kitchen is whiter, some have their curtains drawn, and in one of six a television flickers, though not with reduced motion.
Minutes go on past midnight, so that 1500 is one in the morning. The signals and beacons are lit by numbers in the shader (`draw/signals.js`), and throw their colour on the road.

Once the sun is well down, the moon stands in its place: `sim/moon.js` says where it is and how much of it is lit, and the shade is worked out from it as it is from the sun, so that the same trees throw
its shadows and the same clouds cover it. How strong it is goes by its phase. It is the only light that the park has. When there is none, `uBlind` lifts what is within a few metres of the eye, so that the bench, the path and the sitter's legs can be made out.

The big evergreen is one of the `HEAPS` in `pipeline/greens.mjs`: balls of leaves on a leaning trunk, placed from
photographs, and its shade is worked out from the same balls.

The shapes come from `pipeline/rushey-green.osm.json`, the reply of Overpass to `pipeline/rushey-green.overpassql` cut down
to places and tags. The photographs were looked at and are not in the game: Geograph
[315855](https://www.geograph.org.uk/photo/315855) and [349178](https://www.geograph.org.uk/photo/349178) by Danny Robinson,
[3850906](https://www.geograph.org.uk/photo/3850906) by David Howard, [4209050](https://www.geograph.org.uk/photo/4209050)
by Bill Boaden and [7456130](https://www.geograph.org.uk/photo/7456130) by Jim Osley (CC BY-SA 2.0), and
[Thackeray Almshouses](https://commons.wikimedia.org/wiki/File:Thackeray_Almshouses_(9178131632).jpg) by Reading Tom (CC BY 2.0).

A front in the style `fitted` was measured from a photograph, and has nothing on it but what its entry lists in metres from its
left and over the pavement: `wins`, `bows`, `panels`, `piers`, `parapets`, and `brow` for a roof over the front rooms.

The four chicken shops with their lights on can be gone into. So can every shop with an open front whose sign says that it is an off licence or open all night, which
`doors()` in `pipeline/shops.mjs` reads off the sign. The market is marked `enter: 1`, for a player who may one day walk up to it.
Four cafes are marked `enter: "cafe"`, and the pub `enter: "pub"`. The bistro on the corner of Brownhill Road is not, because the map has another building right in front of its door. In the
scene each has a `door` with the point to stand on and the bearing to face. `draw/takeaway.js` has what such shops put out: boards
of food, menus over the counter, flags, a stall, a moped, and the light on the pavement after dark for any shop with a `glow`.

### The roads and their kerbs

The map has a road as a line and a width, and the scan is too coarse to have a kerb in it. `pipeline/kerbs.mjs` makes both agree. It
measures how far each half metre of ground is from the tarmac, which is as wide as the map says and as the lanes of the traffic need, rounds the corners where roads meet, takes the edge round whatever stands
still beside a road, and follows that edge. The result is `kerbs` in the scene: `rings`, each with the road on its left, the `drops` where a kerb comes down, and the `paint`
that follows from the edge, such as red lines, stop and give-way lines, bus lanes, bus stops and zigzags. Crossings, stop
lines, bus stops and the small islands under the bollards are where `pipeline/furniture.mjs` has them, so that the paint lies where the traffic stops. It moves a post or a tree
that the map has just inside the road back over the kerb, before `pipeline/strolls.mjs` works out where people walk.

`sim/kerbs.js` lays these into the ground of the world: tarmac smooth, footway a step of 11.5 cm above it, and a slope down to 1.2 cm at a dropped kerb.
`heightAt` includes the step, so feet, wheels, the dog and the pigeons meet it without a rule of their own. `world.kerbs` says
how far a place is from a kerb (`close`), whether it is on the road (`on`) and which way the kerb goes (`near`). `gullies()` and `wear()`
place the drains, patches, seams, cracks and iron covers by a rule that always gives the same ones.

`draw/kerbs.js` draws the tarmac, the stones, the blister paving and the wear once, in squares of the map, and marks where the tarmac is in the stencil.
The sheet of the ground, whose cells are too coarse to keep to a kerb, leaves those pixels alone, so nothing flickers between the two. The parts have to agree on the height of the road,
which is why it is flat between points two metres apart in both files.

`draw/paint.js` draws the scene's `paint`, which any stretch may add to (words, hatching, bay marks), and that of the kerbs. How much of each pixel a line covers is worked out,
so it is sharp near by, and far away it fades instead of breaking up.

Red lines are drawn along the main roads because they are red routes. No double yellow lines are drawn, since neither the photographs nor the map show any.

### The road south to the cat

`pipeline/south.mjs` has the buildings and shops of the main road from y 825 down to the cat and what is seen beyond it, in the form that
`pipeline/street.mjs` and `pipeline/shops.mjs` use further north. Every
entry says how its look is known: `photo` is from first-hand photographs, December 2026, which reach from y 550 to 730, `old` from openly
licensed ones of 2007 to 2022, and `map` is a guess that goes into the data as `guess`. The place, width, height and trade of each are from the map and the scan in both cases,
and the names on the signs are changed. To replace a guess, look for its `at`, which is a point just behind the middle of
the front, and correct the line.

The pub stands where OpenStreetMap has one, with its name changed: brick, gables and corner turret as it was built in 1897, and the white walls and dark
ground floor that it last had under that name. It has changed hands since, and the colours are a guess. `INN` has its place and `BAYS` what
is along the front, in metres from its left. `draw/pubfront.js` draws it. The second pub on the map, by the hospital, has no front in the scene. The rooms and whoever is in them are made up.

The map has the tower and the shops at its foot as one outline, and so with the flats on the corner of Brownhill Road.
`MASSES` takes them apart at the heights the scan has. The same file clears what the scan mistook for leaves on those walls
and what stood on the pavement on the morning of the scan.

`site/src/draw/south.js` draws the telephone boxes, the pump, the two sculptures and the railings on the flats. They stand where
OpenStreetMap has them. What the sculpture on the green by Ringstead Road looks like is not recorded anywhere, so a plain
bronze on a block holds its place. The cat and its sign are in `town.js`.

The photographs were looked at and are not in the game: Geograph [349168](https://www.geograph.org.uk/photo/349168) by Danny
Robinson, [736827](https://www.geograph.org.uk/photo/736827) by Stacey Harris,
[1330061](https://www.geograph.org.uk/photo/1330061) by Paul Farmer,
[1723212](https://www.geograph.org.uk/photo/1723212) by Malc McDonald,
[2253550](https://www.geograph.org.uk/photo/2253550) by Mike Quinn,
[3850897](https://www.geograph.org.uk/photo/3850897) and [3850906](https://www.geograph.org.uk/photo/3850906) by David Howard and
[4209050](https://www.geograph.org.uk/photo/4209050) by Bill Boaden (CC BY-SA 2.0),
[London and Rye](https://commons.wikimedia.org/wiki/File:London_and_Rye,_Catford,_SE6_(2663879410).jpg) by Ewan Munro (CC BY-SA 2.0),
[The Catford Cat](https://commons.wikimedia.org/wiki/File:The_Catford_Cat.jpg) by Loz Pycock (CC BY-SA 2.0),
[Catford pump](https://commons.wikimedia.org/wiki/File:Catford_pump.jpg) by Matt Brown (CC BY 2.0),
[Catford Centre](https://commons.wikimedia.org/wiki/File:Catford_Centre_(9178130762).jpg) and
[Eros House](https://commons.wikimedia.org/wiki/File:Eros_House_(9175916827).jpg) by Reading Tom (CC BY 2.0).

### What lies between the photographs

`pipeline/furniture.mjs` has what stands at the kerb all along the road: stops, signals, the crossing with beacons, islands' bollards, hoops for bicycles (`HOOPS`), telephone kiosks (`KIOSKS`) and the name plates of the side roads (`TURNINGS`), with the signs at the mouths of those that are one way. It runs before
`between.mjs`, takes away whatever small thing is in the way of a post or a shelter, and leaves out a hoop or a plate that has no room. What is painted on the road is not in it.

The one-way system in the east is in `SITES` and `LAMPS` from OpenStreetMap alone: where its signals, crossings and lamps are is mapped, and how its stages go round is a guess.

`pipeline/between.mjs` runs last and fills in what no photograph shows, in the manner of what stands next to it. All of it is
invented from the place it is in, so the same data comes out every time, and is marked `guess`; for the lists of bare numbers `guesses` says from which entry on
they are invented, and a tree has a 0 for not being mapped. It gives way to whatever is there already:
a front, a wall or a thing that is added to one of the tables above takes the place of the guess.

- `trunks` puts a tree under every crown of the scan that has none, and takes the small ones out, but not near a bench.
- `fronts` gives a shop to every front that has none, from the table `TRADES`.
- `sides` becomes `sides` in the scene: windows, pipes, doors and vents on the walls that would be bare. `draw/sides.js` draws them.
- `lanes` has the garden walls, fences, bins and lamps of the side roads, and `footways` what stands on the paving south of the bookshop.

`strolls` in the scene are the lines people walk along on the two footways. `pipeline/strolls.mjs` finds them last of all, from everything that
stands in the way, so a new thing on the paving only needs the data made again. `sim/strollers.js` moves people along them
and round each other, by a way that has room for them at every step, and `draw/passers.js` keeps up to seven about, fewer after dark and in the rain.

`beyond` in the scene is not a guess. It is the buildings of the map for 180 m past the eastern edge, which show between the towers.

A thing of the street that is seen in more than one place is drawn once, in `KINDS` in `draw/street.js`, and takes its size and colour from the
data. `draw/kerb.js` keeps only what the northern footway has and no other.

### What comes and goes

`pipeline/lived.mjs` finds the places for what people leave, tie, put up and dig along the high street, and writes them to `lived` in the scene; `sim/lived.js` says which of them are in use. The date, the hour and the weather decide, so
that no two days are alike and a day is the same for everybody. All of it is invented, the names on the estate agents' boards included. No place is on a line of `strolls`, in the road, before a door, by a stop or within three metres of a bench.

- What stays for days is in `today.stays` of the place that `worldOn(world, date)` makes, and is drawn in one piece with the street: agents' boards, notices, flowers and lost gloves on the railings, stickers on the backs of signs, an armchair round a corner. Each place has its own calendar in `kept()`.
- What goes by the hour is in `outAt()`: menu boards go in at closing time and in a gale, crates and trolleys stand outside the grocers, bread comes before the shops open, mopeds come and go by the chicken shops, and sacks and card are put out after closing and
  collected before six. Rain gets into the card, a fox into some of the sacks, and a gale leaves umbrellas by the bins. `createComers` in `draw/lived.js` keeps every form of these in one mesh and draws only what is out, in one call. Something is put out or taken in
  where nobody is looking, or at once if the clock has jumped. In view it waits for somebody to do it.
- `works` has a hole or a skip at the kerb, a trench in the footway or a scaffold against a front: one at the most, for nine days, then two with none, and each site has its turn. Where the footway is narrowed, the pipeline works out the lines people walk along again with the works in place. At the kerb,
  `eased()` moves the lines of the traffic over by 0.62 m, far enough from any stop that a bus still draws up at its flag. A hole that has been filled in leaves a dark strip for some weeks.

### Whoever sees to it

`draw/staff.js` has everybody on the street with something to do there. Who comes when, and where they stand, is in `sim/trade.js`, which draws nothing. All of them are made up.

- A shop's things are carried out and in by its own keeper (`draw/keepers.js`), through the nearest door with the same hours: two trips for crates, one for a board, two for sacks and card. `tripsFor()` works out the trips and `sim/footing.js` the way over the pavement. A place that no
  door belongs to changes out of sight, as before.
- `sim/refuse.js` works out the round of the lorry from the heaps that are out: up the road from three minutes past five and down it from half past, except after a Sunday. `outAt()` takes the time that a heap goes from there, so heap and lorry agree with nobody looking. `sim/traffic.js` drives it. It pulls in to the
  kerb, waits for its two loaders, and stands still while somebody goes round it, which they do only once the other side is clear.
- `sim/deliveries.js` has the vans that come after it, some six on a weekday morning and fewer on a Sunday, each with one kind of goods for up to three shops. `dropsOf()` finds where one can stand for each shop: at the kerb, clear of crossings, side roads and
  bus stops, with a way on foot to the door. `sim/traffic.js` has only one of lorry and van at a time, and the same rules for both. `draw/deliveries.js` has the van, its ramp and its driver, who takes the goods in on a sack truck. A van that nobody is near drives on by its times.
- `atPub()` says how full the pub is by the hour, the day and the weather, and `draw/inn.js` has people come, go, stand outside and pass behind its windows.
- Two people are at the works in working hours on weekdays and Saturday mornings, but not in heavy rain or a gale (`draw/works.js`). They come and go out of sight. The same file has the reflectors on cones, barriers and signs, which take their brightness from the headlamps that reach them, in four flat steps.

What one person does is a generator in `draw/errands.js`: it yields what they want from one frame to the next, so a round trip reads from top to bottom. The street's own material draws all of it.

A new kind needs its size in `FEET` in `sim/solid.js`, its shape in `draw/lived.js` and its rule in `sim/lived.js`; `test/lived.test.mjs` names what is missing.

### Sources

- Heights: Environment Agency LIDAR, [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
- Benches, paths, water and buildings: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
- Weather: [Open-Meteo.com](https://open-meteo.com/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its history rests on ERA5 from
  the Copernicus Climate Change Service.
- Buses: the routes, destinations, stops and times come from Transport for London's timetables, under the
  [terms of its transport data service](https://tfl.gov.uk/corporate/terms-and-conditions/transport-data-service). Powered by TfL Open Data.
  Contains OS data © Crown copyright and database rights 2016 and Geomni UK Map data © and database rights 2019.
  The terms set this wording, years included, and forbid the use of TfL's logos and any suggestion that it endorses the work.
- three.js: MIT, `site/vendor/THREE-LICENSE`. Cabin: SIL Open Font License, `site/fonts/CABIN-LICENSE`.
