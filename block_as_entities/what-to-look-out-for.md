# What to look out for

_(All of this has only been tested on 1.26.0 with D3D12 on Windows11)_

Minecraft Bedrock's rendering is pretty nasty and confusing at times, not only do we barely have any direct control, but we can still try our best.

# Bedrock

One essential aspect to look at is the amount of draw calls, as rendering is more often than not cpu bound with several render controllers, batching of models becomes important.
Thanks to some experimenting these factors could be determined:

- Each render controller causes (minimum) one new draw call
  - example villager v2 entity, uses 3 (well 4 due to the thing below) draw calls for
    - `controller.render.villager_v3_base`,
    - `controller.render.villager_v3_masked`,
    - `controller.render.villager_v3_level`

- Part visibility does not stop a bone from being drawn
  - `should_update_bones_and_effects_offscreen"`has no effect on this it seems
  - `part_visibility` doesn't change if a draw call is made, it still passes through the vertex shader and only gets stopped at rasterization

- Several bones in a geometry can be batched together, yet larger amounts are split into multiple draw calls
  - up to 8 bones in one render controller can be batched into one draw call
  - exceeding bones are put into another one
  - bones without any associated cubes also count towards that limit
  - example villager v2 geometry
    - the entire geometry uses one draw call, except the nose, as the nose would be the 9th bone
    - even though bones such as `held_item` do not possess any associated cubes
  - the limit is hardcoded in the actor vertex shader as a fixed-size uniform array (`mat4 Bones[8]`), it cannot be changed at runtime and raising it requires recompiling all shader permutations
  - likely cause: uniform register/bandwidth pressure- every draw call uploads the full array, sharing constant buffer space with all other shader uniforms; 8 is also a performance tradeoff (too few = more draw calls, too many = heavier per-draw upload)
  - notably the same actor shader already uses an SSBO for lighting data (`DirectionalLightSources`), so the fixed array for bones appears to be legacy carryover rather than a hard technical constraint
  - why not 16? feasible under the same constraints, but the exact reason for 8 is unclear- possibly a conservative BGFX-era choice made before SSBOs were meaningfully available on mobile targets
  - SSBOs (available across Vulkan, Metal, GLES 3.1) would eliminate the limit: runtime-sized, heap-bound, no per-draw full-array upload; Bedrock's own Android 8.0 minimum requirement means the historical platform holdout no longer applies

- `render_group_id` does not seem to impact batching

Below is a visualization of all 4 draw calls on a villager, alongside his mighty nose:

![Villager](villager.png)

---

### Comparison to Java and Java w/ Sodium/Iris

- Java also uses 4 draw calls per villager entity, one for the body, one for basic clothes, one for the profession clothes, and one for the level

- Java w/ Sodium/Iris also uses 4 draw calls per villager, same reasons, yet it batches them together into drawing the bodies of several villagers at once
