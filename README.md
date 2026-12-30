# Park Bench Simulator

It is 1 October in Beckenham Place Park, three hours before sunset. You are on a bench with a flask of tea, an orange, a
crossword, a chapter and the makings of a doze. Each takes its own number of minutes in the sun, and full shade for three
minutes spoils whatever is out. The shadows are the real ones: a laser scan of the park, and the sun where it would be.

## Run it

    mise run serve      # http://localhost:8770

There is no build step. The page is plain ES modules with three.js in `site/vendor`.

| Key | Button | |
| --- | --- | --- |
| drag, arrows | | look around |
| 1 to 5 | the bag | take something out; a bench is good for one thing |
| hold B | Look back | the shade as it was ten minutes ago, with the present edge left in chalk |
| S | Shuffle | slide to the other end of the bench |
| U | Get up | see the park from above and choose the next bench; walking costs daylight |
| hold Space | | let time go slowly |

An address can name one exact moment. `?seat=26&end=0&t=15:44&thing=tea&done=0.3&yaw=19&pitch=-18&fov=74&still&bare` is
the lake at 15:44. The parameters are `d` (date), `t` (time, fractions of a minute allowed), `seat`, `end` (0 left, 1
right), `yaw`, `pitch`, `fov`, `thing`, `done` (0 to 1), `back`, `view=up` or `view=end`, `still` (the clock stops),
`bare` (the picture alone) and `calm` (as for reduced motion).

## How it is put together

`site/src/sim` holds the rules and knows nothing about drawing, so a simulated player can play hundreds of afternoons in
Node. `site/src/draw` draws a moment and never changes one. `site/src/main.js` joins them to the hands and the clock.

The scan becomes four heights per square metre: ground, solid top, crown top, crown underside. From these a shader marches
towards the sun once per square of a texture and records **how high the shade stands** there, instead of whether the
ground is shaded. One lookup then lights the grass, a wall, a trunk or a shoe at its own height, and blending the heights
of two whole minutes makes the edge glide between them. `sim/shade.js` does the same march on the CPU and is what the
rules use; the two must be kept in step.

The picture is two printing plates: flat paper colours, and one transparent ink laid over them wherever there is shade.
Trees are not modelled. Sprays of leaves sit on the scanned canopy, so what stands between a sitter and the sun in the
picture is what the shade was calculated from.

Known liberties: the scan has no trunks, so they are guessed from the peaks of the crowns and cast no shade; leaf shade is
even in the calculation and its coins of light are decoration; hedges are filled solid; low clutter within 2.5 m of a seat
is cleared, because the scan includes the bench itself.

## Checking it

    mise run test       # the rules, the data and the opening
    mise run players    # simulated players, good and bad judges of shade: [games] [date]
    mise run check      # the drawing against the calculation, at every seat through the afternoon
    mise run frames     # frame times in a visible window; HEADLESS=1 if the screen is locked
    mise run shots      # reference pictures into shots/

`check` looks from each seat straight at the sun in the drawn scene and compares what is there with the calculated light.
Leaves that would hide a sun the calculation says is out are trimmed. Seat 6 still disagrees early in the afternoon,
because the leaves over it touch the sitter's face, and should not be used as an opening.

## Data

`site/data/park` is repacked from bpp-sun by `pipeline/repack.mjs`. Only listed fields are copied. Bench inscriptions are
other people's memorials and are left out of the data as well as the page; a test holds that line.

- Heights: Environment Agency LIDAR, [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
- Benches, paths, water and buildings: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
- three.js: MIT, `site/vendor/THREE-LICENSE`. Cabin: SIL Open Font License, `site/fonts/CABIN-LICENSE`.
