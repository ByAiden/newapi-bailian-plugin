---
changelogVersion: 1
plugin: byaiden_bailian
version: 1.5.1
locale: "zh-CN"
---

# Changelog

## [1.5.1]

### Fixed

- README 中的价格表达式现在会在模型页显示为价格表，按分辨率、输出档位、`prompt_extend` 或 `audio` 取值各占一行，不再显示为没有标签的行或原始表达式：`qwen-image-3.0-pro`（1K / 2K 两行）、`z-image-turbo`（`prompt_extend` 一行）、`wan3.0-video`、`wan3.0-video-prime`、`happyhorse-1.1-t2v`、`happyhorse-1.1-i2v`、`happyhorse-1.1-r2v`、`wan2.7-t2v`、`wan2.7-i2v` 及其日期版本、`wan2.6-t2v`、`wan2.6-i2v`、`wan2.6-i2v-flash`（分辨率 x 有声各一行）、`wan2.5-t2v-preview` 和 `wan2.5-i2v-preview`。价格和计费不变：每个新表达式的扣费与原表达式完全相同。`qwen-image-3.0` 的表达式去掉了多余的括号（价格相同）。只有需要价格表展示时才需把已保存的表达式换成新的。插件代码没有变化。
