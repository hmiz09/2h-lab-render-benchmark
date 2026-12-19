# 2H LAB render benchmark

Benchmark render frame Three.js PBR (720×1280, 30 fps, 7 scene, 3.069 frame)
di GitHub Actions secara paralel: 14 job (7 scene × 2 shard), lalu 1 job
assemble meng-encode klip per scene.

Baseline lokal (VM 4 vCPU, tanpa GPU, SwiftShader, berurutan):
scene 1–7 = 192,7 + 119,9 + 142,5 + 116,8 + 160,6 + 161,3 + 157,8 detik
= ±17,5 menit render + encode.
