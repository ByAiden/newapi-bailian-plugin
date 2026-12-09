---
changelogVersion: 1
plugin: byaiden_bailian
version: 1.5.0
locale: "zh-CN"
---

# Changelog

## [1.5.0]

### Added

- 新增 HappyWan 视频模型 `happywan`、`happywan-prime` 和 `happywan-prime-us`（美国弗吉尼亚业务空间），支持 `/v1/videos` 及 DashScope 视频生成和任务查询路由：文生视频、首帧/尾帧/首尾帧、参考图片/视频/音频、视频编辑和视频延长，480P / 720P / 1080P，2 至 45 秒或智能时长（-1），宽高比 `adaptive`（默认）、`21:9`、`16:9`、`4:3`、`1:1`、`3:4`、`9:16`，以及 `audio`、`watermark`、`return_last_frame`、`output_format`。DashScope 地址的「获取模型列表」会补上 `happywan` 和 `happywan-prime`；`happywan-prime-us` 请在美国业务空间地址（`https://WORKSPACE_ID.us-east-1.maas.aliyuncs.com`）的渠道中手动添加。
- HappyWan 的素材和任务类型规则在发出请求前校验，不合规直接报错且不计费：首尾帧不能与参考素材混用，编辑和延长必须带参考视频且宽高比为 `adaptive`，编辑的时长必须为 -1，延长只接受参考视频，各类素材数量不超过百炼上限。
- HappyWan 计费用量 `output_seconds`、`input_video_seconds` 和 `resolution`：提交时按请求的秒数预扣（智能时长和编辑预扣 45 秒输出，带参考视频预扣 45 秒输入），完成后按百炼返回的精确输入、输出视频秒数结算。README 中的表达式按输出分辨率分别给出输入和输出单价，在模型详情页展开为价格表。
- `return_last_frame` 的尾帧作为网关的第二个产物（`last_frame`，JPEG）提供；DashScope 查询路由的 `output.last_frame_url` 是网关链接，不会返回百炼的链接。`output_format: "mov"` 的视频以 `video/quicktime` 下载。
- OpenAI 兼容中转上游：HappyWan 文生视频发往中转的 `POST /v1/videos`，在 `GET /v1/videos/{id}` 轮询，从其 `/content` 下载；带输入素材、智能时长、`return_last_frame` 或 `output_format` 的 HappyWan 请求以及其他视频模型仍在发出前拒绝。

### Fixed

- DashScope 任务路由（视频和图片任务提交以及 `GET /api/v1/tasks/{id}`）的回复中 `request_id` 改为网关任务 ID，不再返回百炼自己的请求 ID。
