# 2H LAB render benchmark

Benchmark render frame Three.js PBR (720×1280, 30 fps, 7 scene, 3.069 frame)
di GitHub Actions secara paralel: 14 job (7 scene × 2 shard), lalu 1 job
assemble meng-encode klip per scene.

Baseline lokal (VM 4 vCPU, tanpa GPU, SwiftShader, berurutan):
scene 1–7 = 192,7 + 119,9 + 142,5 + 116,8 + 160,6 + 161,3 + 157,8 detik
= ±17,5 menit render + encode.

## Hasil benchmark 2026-12-19 (run #2)
- GitHub Actions: 14 job render paralel (runner 4 vCPU / 15 GB) + 1 job assemble.
- Wall time total: **2 menit 52 detik** (queue + setup + render + assemble + upload).
- Per-frame juga ±2,5× lebih cepat dari VM lokal (mis. scene 1: 0,20 vs 0,49 dtk/frame).
- Klip hasil identik ukuran & durasinya dengan render lokal.
- Kesimpulan: ±6–7× lebih cepat dari render berurutan di VM 4 vCPU tanpa GPU.

## v3 semi-realistis (2026-12-19)
Scene yang sama, ditingkatkan: render 1080×1920 penuh, tekstur PBR prosedural
(plester, kayu, genteng, kain sofa, karpet, rumput, tanah, aspal, fasad gedung,
logam brushed, sel surya ber-busbar), shadow map PCFSoft, interior rumah lebih
rinci, lingkungan/pohon/awan/sungai/lalu lintas/burung fajar.
