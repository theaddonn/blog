# How Many Blocks Can You Render as Entities in Bedrock?

Java Edition has Flywheel. If you've ever seen the Create mod in action- machines, trains, entire structures moving as one cohesive unit- that's largely thanks to Flywheel. It batches all the individual block meshes into a single instanced draw, moves the whole thing as a group, and barely breaks a sweat at thousands of blocks. Bedrock currently has nothing like this. No runtime mesh generation, no custom shaders, and no instancing API. Every piece of visual geometry has to be declared in a resource pack before the pack is even distributed. So the question becomes: given those constraints, how many individually-textured blocks, varying in geometry, can you actually render as dynamic entities? Anndddd I spent about a week or two finding out.

## The Obvious Ideas

The most straightforward approach is one entity per block. Spawn an entity for each block, move them individually, done. This works up to a point. That point is roughly 130–200 entities before the client starts struggling noticeably. And this is a key distinction: the server is fine. Handling hundreds of entities server-side is not the issue. The problem is entirely client-side- RenderDragon, Bedrock's rendering engine, is CPU-bound, and each entity comes with its own draw call overhead. At 200 entities you're already pushing it; at 500 you're in deep trouble.

Another idea that might cross your mind: entities can display held items, and items support custom geometry. Sounds clever, until you remember that items like doors render as flat 2D icons when held. That approach goes nowhere fast.
_Interestingly items (no matter if laying on the floor, or in an entity's hand) are rendered all at once, so maybe with more work this option could be explored as well_

## One Entity, Many Blocks

The next idea is more interesting: instead of one entity per block, use one entity for many blocks. Pack all the block slots into a single large geometry- one bone per block slot- then iterate over every block slot and use `part_visibility` to hide any slots that aren't in use. One entity, many bones, one set of engine overhead. In theory this should scale much better and improve animation quality.

There are immediate problems. Each block slot still needs its own render controller to select the right texture, and at any meaningful scale that means thousands of render controllers and geometry files that balloon into multiple megabytes. Painful, but manageable. What's less manageable is that the performance numbers still don't add up. I went from hitting a wall at ~130 entities to ~200 on my device, before it fell over again. Progress, but something was clearly wrong under the hood.

## What's Actually Happening in There

At this point I stopped randomly guessing and pulled out RenderDoc, a GPU frame debugger that lets you capture a single rendered frame and inspect every draw call, shader input/output and mesh in detail. If Bedrock's renderer was doing something unexpected, this was how you would find it.

And in fact, _it was doing something very unexpected._

**Part visibility is a complete hoax...** When you set a bone to invisible via `part_visibility`, it does _not_ skip the draw call. What Bedrock actually does is write a degenerate transform matrix for that bone- a matrix that collapses all geometry to a single point. Every vertex of the "hidden" bone still runs through the vertex shader. The output position gets `w=0`, which causes the rasterizer to clip all the resulting triangles (nothing is drawn), but the full vertex processing and cpu-gpu transfer cost was already paid. This can easily be verified directly from the shader output: the ambient lighting value comes out as a perfectly valid `(0.42, 0.43, 0.45)`- the shader ran to completion and calculated lighting correctly. The world-space position is `NaN`- the degenerate matrix produced not-a-number. The bone "isn't rendered" only in the most technical sense. The GPU did all the work anyway.

Below you can see such 8 bones batched together (why 8? see below!) and still drawn, even though `part_visibility` was used:

![RenderDoc mesh viewer showing a "hidden" bone's geometry still fully processed](part_visibility_is_a_hoax.png)

**There's an 8-bone batching limit.** Bedrock batches up to exactly 8 bones per draw call. The 9th bone starts a new draw call- at least for entities. I confirmed this with a vanilla game entity that has 9 bones- eight of them render in one draw call, and the 9th (the nose of the vanilla villager, which gets the last slot by virtue of having the highest pivot Y coordinate) overflows into its own separate draw call. Bones with no geometry attached count against this limit too.

Testing the 8-bone batching behaviour with a vanilla game entity, I expected the first two draw calls to be one:

![Testing the 8-bone batching behaviour with a vanilla game entity](villager.png)

Why 8? The short answer is: the limit is hardcoded in the actor vertex shader as a fixed-size uniform array- it cannot be changed at runtime, and raising it means recompiling every shader permutation across every platform. The likely reason for 8 specifically is uniform register pressure: every draw call uploads the full bone array, sharing that constant buffer budget with everything else in the shader. Too few bones per draw means more draw calls; too many means heavier per-draw upload bandwidth. 8 hits a reasonable middle ground for vanilla mobs, of which ~95% use fewer than 8 bones- the villager, at 9, is actually a notable exception. Our geometry is also an exception, given its many bones

What's genuinely puzzling is why 16 wasn't chosen instead. Under the same constraints, 16 would still have been feasible. Maybe 8 was considered optimal for the upload tradeoff, maybe it's a carryover from early BGFX days when SSBOs weren't meaningfully exposed on mobile, maybe it was just conservative to have more space left. There's no clear answer- and the irony is that the same actor shader already uses an SSBO for its lighting data (the `DirectionalLightSources` structured buffer). The lighting system got modernised at some point; the animation system just never followed. So maybe it was a grand master plan to render a villager's nose on its own draw call all along. We may never know...

Put these two findings together and the initial mega-geometry approach becomes obviously self-defeating. Every hidden bone costs full vertex processing. Those hidden bones still count toward the 8-bone batching limit, so every 8 bones, visible or not, adds another draw call. The architecture was working against itself the whole time.

## The Fix

If each block is going to cost a draw call regardless, the goal shifts: stop wasting draw calls on empty slots. Instead of one large geometry with hundreds of bones, give each block slot its own small geometry file. Empty slots simply aren't submitted- no hidden bones, no degenerate matrices, no wasted vertex work.

Block state flows from the server script to the renderer via Molang. Each tick, the script fires a batch of variable assignments as a Molang expression; Molang reads those values to pick the right texture and model from an array and decide whether each slot should be visible. With some variable reuse, the render controller count collapses from thousands down to roughly one.

The result: ~4000 blocks rendering at 60 FPS on my mid-tier PC. Draw calls dropped by around 95% compared to the initial mega-geometry approach. On something like a Nintendo Switch, that ceiling probably lands closer to 700 blocks before things get uncomfortable- the limit scales with what the device can push.

![](draw_call_comparison.png)

## The Hard Floor

Draw calls are not the only cost here- and this is where it gets a bit more complicated.

Every block is still its own draw call, and at 4000 blocks that alone is significant. But Bedrock's rendering is CPU-bound in more ways than one. Each render controller's Molang expressions are evaluated on the CPU every frame- even with the count collapsed down to one, the Molang evaluation still runs for every visible block slot. At scale, that evaluation time starts to compete with the draw call cost itself. The block state updates are another hidden cost: each tick the server script fires a Molang expression that sets a variable for every block slot in the structure. The more slots, the larger that expression, and the heavier the script-to-engine data transfer. On top of all of that, entities carry per-tick overhead just for existing- tick processing, offscreen culling which needed to be disabled, animation state management- which adds up as the count grows.

So the actual ceiling isn't just "one draw call per block." It's draw calls plus Molang evaluation plus per-tick entity overhead plus the cost of piping state from the server script every single frame. These all compound, and on lower-end hardware the Molang and script costs can become the dominant factor before the draw call budget is even close to full.

There's also a more blunt constraint that appears before any of that: file size. The geometry files, render controller definitions, and client entity files generated for a large block grid are not small. Pack files large enough to support thousands of block slots can reach sizes where the game itself hangs on load, or simply refuses to load the pack at all. This is a hard practical limit that sits upstream of every rendering consideration- if the pack can't load, none of the rest matters. As a little side note, it is worth adding that these structures should compress well, especially once combined into one brarchive- so the zip algorithm can catch all patterns across multiple files.

The things that would break the draw call floor: per-bone UV offsets at runtime would let you pack multiple blocks into one geometry and select textures per bone from an atlas, merging draws... up to 8 bones. Part visibility that actually culls bones before vertex processing (rather than just at rasterization) would let you batch up to 8 blocks per draw call with genuine zero cost for empty slots. Client-side scripting APIs with access to draw call submission or runtime texture creation would unlock a full Flywheel-equivalent- one instanced draw for an entire structure, and the Molang evaluation problem disappears too.

None of these exist in Bedrock today. 4000 blocks is the practical ceiling I was able to achieve on good hardware, with the understanding that the bottleneck at that scale is as much Molang evaluation and script overhead as it is raw draw count.

## What You Could Build With This

That ceiling is still high enough to do interesting things. Dynamic vehicles. A Create mod port- contraptions assembled by players at runtime and rendered efficiently as a few moving entities rather than hundreds of individual ones. Any addon that needs large structures to behave as one cohesive moving object can build on this foundation. The rendering question is answered; what's left is the design work of making something with it- given that the ceiling of 4000-700 dynamic blocks is enough.

## What I'd Love to See From Bedrock

This part is pure speculation and wishful thinking turned up to eleven, but it feels worth saying. The fastest wins would be changes to how RenderDragon handles bone culling and UV selection: if `part_visibility` actually skipped bones before vertex processing, and per-bone UV offsets were exposed, those two changes alone would dramatically improve what's achievable without any new API surface.

A first-party Flywheel-equivalent instancing API would be the right long-term answer for large moving structures. And full client-side scripting with access to tessellation and or runtime texture creation would open the door entirely- though anything based on JIT scripting (necessary due to the frequency of render calls) is realistically off the table for console and iOS platforms that prohibit JIT execution at the OS level.

The bone limit specifically could be fixed by moving from the current fixed uniform array to SSBOs (Shader Storage Buffer Objects- heap-bound, runtime-sized). No hardcoded limit, no per-draw full-array upload, better cache coherence- it's the standard approach in every modern engine. The early justification for not using them was likely platform support on old mobile hardware, but Bedrock already requires Android 8.0 (2017), and GLES 3.1 SSBO support is effectively guaranteed on anything meeting that bar. The historical excuse has expired. This one, unlike most items on this list, is less a dream and more a matter of someone deciding it's worth the refactor cost. Dreams are free though.

---

I spent around a week or two on this and went deeper than I originally planned. The `part_visibility` behaviour and the 8-bone batching limit are not documented anywhere officially as far as I'm aware- they came from staring at vertex shader output data until the numbers made sense. If you're building anything with complex entity geometry in Bedrock, both are worth knowing about.

btw I'm lucy, a Minecraft Bedrock Marketplace Dev, if you found this helpful, consider buying me a coffee :)  https://ko-fi.com/theaddon
