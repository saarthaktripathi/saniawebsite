# Convergent Currents — Sania's algorithmic philosophy

The vertical artwork and the homepage ecosystem orb follow one generative philosophy, written with
the `algorithmic-art` skill before any code. The code lives in `components/art/` (vertical art)
and `components/homepage/ecosystem-scene.ts` (the 3D orb).

## The movement

**Convergent Currents.** Thousands of independent paths, each wandering by its own noise, finding the
one place that fits them. Nothing is placed by hand. A seeded field decides where every particle is
born, how it drifts and where it settles; the picture is only the record of those journeys. Read
plainly, it is what the company does: many people, many employers, one connected system that lets
each of them arrive somewhere that works.

Every vertical is the same law under a different force. Talent Solutions bends scattered strands into
three lanes, the way sourcing narrows a crowd into shortlists. One Day Hiring winds its particles
round a twenty-four-hour dial, so the shifts accumulate as arcs. Payroll Solutions walks twelve
rows — twelve months — with only the faintest waver, order made visible by the smallness of its
deviations. Global Placements lifts great-circle arcs off a dotted sphere from a single origin.
Educational Services grows a branching structure whose angles keep to the golden ratio, every tip a
learner. Skill Academy packs circles that grow until they meet, skills accreting into a body of
craft. Job Mitra scatters towns over a grid and lets each find its nearest hub, a franchise network
drawn by proximity alone.

Each algorithm should read as the product of painstaking calibration: forces balanced so strands
neither clump nor scatter, line weights and alpha tuned so density builds slowly into form, growth
paced to settle in under four seconds and then hold. This is meticulously crafted work, refined
until no parameter feels arbitrary, and the restraint is part of the craft. The palette is never
invented: each piece draws only from its own brand tone scale (`config/brand.ts`) over its own
brand colour, so the art carries the vertical's identity as surely as its logo does.

Seeded randomness keeps every piece reproducible. A fixed seed per vertical gives the same composition
on every visit, the Art Blocks discipline; hovering asks the field for its next seed and the piece
regrows, so a visitor sees that the order is a process rather than a picture. Under reduced motion
the finished frame is drawn at once, with no growth.

The 3D orb is the same idea in space: a Royal Blue core, seven vertical nodes in their brand
colours, threads that carry pulses outward, and, as the page scrolls, a morph from a compact orbit
into the seven-vertical ring, then the four platforms, then the secure operations grid beneath it
all. A master-level implementation keeps it light: one WebGL context, damped motion, capped pixel
ratio, rendering only while on screen.
