---
changelogVersion: 1
plugin: byaiden_bailian
version: 1.5.0
locale: "en"
translations:
  zh-CN: CHANGELOG.zh-CN.md
---

# Changelog

## [1.5.0]

### Added

- HappyWan video models `happywan`, `happywan-prime` and `happywan-prime-us` (US Virginia workspaces) on `/v1/videos` and the DashScope video-synthesis and task routes: text to video, first and/or last frame, reference images, videos and audio, video editing and video extension, 480P / 720P / 1080P, 2 to 45 seconds or smart duration (-1), ratios `adaptive` (default), `21:9`, `16:9`, `4:3`, `1:1`, `3:4`, `9:16`, and `audio`, `watermark`, `return_last_frame`, `output_format`. Fetch models on the DashScope hosts adds `happywan` and `happywan-prime`; `happywan-prime-us` is added by hand on a US workspace address (`https://WORKSPACE_ID.us-east-1.maas.aliyuncs.com`).
- HappyWan media and task-type rules are checked before anything is sent or billed: first / last frames never mix with reference media, edits and extensions need a reference video and ratio `adaptive`, edits need duration -1, extensions take reference videos only, and the media counts stay within Bailian's limits.
- HappyWan billing facts `output_seconds`, `input_video_seconds` and `resolution`: tasks reserve the requested seconds (45 output seconds for smart duration and edits, 45 input seconds with reference videos) and settle on the exact input and output video seconds Bailian reports. README expressions price input and output seconds per output resolution and show as price tables on the model page.
- `return_last_frame` results: the last frame is a second gateway artifact (`last_frame`, JPEG); the DashScope query route shows the gateway's link in `output.last_frame_url` and never Bailian's own. `output_format: "mov"` videos are served as `video/quicktime`.
- OpenAI-compatible relay upstream: HappyWan text to video goes to the relay's `POST /v1/videos`, is polled at `GET /v1/videos/{id}` and downloaded from its `/content`; HappyWan with input media, smart duration, `return_last_frame` or `output_format` and every other video model are still refused before anything is sent.

### Fixed

- The DashScope task routes (video and image task submit and `GET /api/v1/tasks/{id}`) now answer with the gateway task id as `request_id` instead of Bailian's own request id.
