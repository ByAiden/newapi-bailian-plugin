---
changelogVersion: 1
plugin: byaiden_bailian
version: 1.8.0
locale: "zh-CN"
---

# Changelog

## [1.8.0]

### Fixed

- 获取模型列表现在只返回上游模型目录跨分页实际返回且插件可路由的模型。
- 停止自动补齐按量、地域、图片、视频、语音和任务模型。已声明模型仍可用于渠道选择，手动添加后继续正常路由。