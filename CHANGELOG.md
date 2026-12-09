---
changelogVersion: 1
plugin: byaiden_bailian
version: 1.5.1
locale: "en"
translations:
  zh-CN: CHANGELOG.zh-CN.md
---

# Changelog

## [1.5.1]

### Fixed

- README price expressions now show as price tables on the model page, one row per resolution, output tier, `prompt_extend` or `audio` value, instead of an unlabelled or raw expression: `qwen-image-3.0-pro` (1K / 2K rows), `z-image-turbo` (`prompt_extend` row), `wan3.0-video`, `wan3.0-video-prime`, `happyhorse-1.1-t2v`, `happyhorse-1.1-i2v`, `happyhorse-1.1-r2v`, `wan2.7-t2v`, `wan2.7-i2v` and their dated versions, `wan2.6-t2v`, `wan2.6-i2v`, `wan2.6-i2v-flash` (resolution x audio rows), `wan2.5-t2v-preview` and `wan2.5-i2v-preview`. Prices and billing are unchanged: each new expression charges exactly what the previous one did. The `qwen-image-3.0` expression drops its redundant parentheses (same price). Replace saved expressions with the new ones only if you want the table view. The plugin code is unchanged.
