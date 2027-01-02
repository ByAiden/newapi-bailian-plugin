---
locale: zh-CN
---

# 阿里云百炼

[English](README.md) | **简体中文**

用一个 new-api 渠道和一个百炼 API Key 接入阿里云百炼的文本、图片、视频、语音合成和语音识别模型。

- 文本：OpenAI Chat Completions、OpenAI Responses、Claude Messages 和 Embeddings，原样透传，支持流式。
- 图片：OpenAI 图片接口（生成与编辑）和 DashScope 图片接口，支持千问图像 3.5 / 3.0、2.1、2.0，Z-Image Turbo，以及万相 2.7、2.6、2.5 图片模型。
- 视频：OpenAI 视频接口和 DashScope 视频接口，支持 HappyWan（含 Prime）、万相 3.0（含 Prime）、万相 2.7、2.6、2.5 和 HappyHorse 1.1。
- 语音合成：OpenAI 语音接口，Qwen-Audio TTS，直接返回音频文件。
- 语音识别：OpenAI 转写接口，Qwen-Audio ASR。
- 上游类型：百炼官方 API（默认），或任意 OpenAI 兼容中转，用于文本、向量、图片生成、HappyWan 文生视频、语音合成和识别（见「OpenAI 兼容中转」）。

需要 new-api v1.0.0-rc.50 或更高版本（支持 provider 插件和用量档案）。插件 key 为 `byaiden_bailian`。

## 渠道设置

1. 安装插件并绑定到任务插件渠道。选择插件仍会用 `meta.models` 预填渠道默认模型。获取模型列表只展示上游模型目录实际返回且插件可路由的模型。图片、视频、语音及其他任务模型如果上游未返回，需要手动添加，手动添加的模型仍可正常路由。
2. Base URL 与 Key。请填 Key 所属站点的地址，把 Key 发到另一个站点会鉴权失败。

| 站点 | Base URL | Key |
| --- | --- | --- |
| 北京（默认） | `https://dashscope.aliyuncs.com` | 百炼 API Key，`sk-...` |
| 新加坡（国际站） | `https://dashscope-intl.aliyuncs.com` | 国际站的百炼 API Key |

   业务空间使用 `https://WORKSPACE_ID.REGION.maas.aliyuncs.com` 和同地域、同空间的 Key。获取模型列表会按分页顺序去重，只返回上游实际返回且插件可路由的模型，不会补齐图片、视频、语音或其他任务模型，也不会自动补入 `qwen4-35b-a3b`。需要使用时请手动添加模型名，再单独确认地域和权限。
3. 模型：见下方表格。其他文本模型（如 `qwen3-max`、`qwen-plus`）直接把模型名加到渠道里即可，也可以对外发布自己的模型名，在渠道模型映射里映射过去（`{"my-model": "qwen-plus"}`）。文本接口会透传任意模型。图片和视频请求必须使用下表中的图片或视频模型，或映射到这些模型的名称。
4. 默认音色（渠道设置）：语音请求使用 OpenAI 音色名（`alloy`、`nova` 等）或未指定音色时使用的 Qwen-Audio 音色，默认 `longanhuan_v3.6`。各模型可用音色见百炼音色列表。
5. 上游类型（渠道设置）：`百炼官方 API`（默认）对应上面的 DashScope 地址；`OpenAI 兼容中转` 用于百炼前面的中转（见「OpenAI 兼容中转」）。
6. 设置价格（见「计费」）。渠道测试按钮会用测试模型发送对话请求，请选一个文本模型作测试模型。

内置的 `alibaba` 插件在内置「阿里百炼」类型渠道上也提供部分相同的图片、视频模型和原生路径。两者可以同时安装，请求选中哪个渠道就由哪个插件执行。

## OpenAI 兼容中转

渠道要调用兼容 OpenAI 接口的服务（另一个网关、代理）而不是百炼时，把上游类型设为 `OpenAI 兼容中转`。Base URL 填中转根地址，不带 `/v1`（如 `https://relay.example.com`）；Key 填中转的 Key，以 `Authorization: Bearer` 发送。此模式下 Base URL 留空或填百炼地址根路径时无法保存。

| 客户端请求 | 发往中转 | 计费 |
| --- | --- | --- |
| `POST /v1/chat/completions`、`/v1/responses`、`/v1/messages`、`/v1/embeddings`，含流式 | Base URL 下的同一路径，请求体和模型名与普通渠道一致 | 按中转返回的 usage，与 OpenAI 渠道相同 |
| `POST /v1/images/generations`，使用本插件的图片模型 | `POST /v1/images/generations`，带 `prompt`、`n`、`size`（`1024x1024` 形式）和该模型的扩展字段 | 使用「计费」中的任务表达式，按实际交付的图片结算 |
| `POST /v1/videos`，HappyWan 模型，仅文生视频 | `POST /v1/videos`，带 `model`、`prompt`、`seconds`（2 至 45）和 `size`（如 `854x480`；宽高比为 `adaptive` 时改发 `resolution`），以及请求中给出的 `audio`、`watermark`；在 `GET /v1/videos/{id}` 轮询，从 `GET /v1/videos/{id}/content` 下载 | 使用「计费」中的 HappyWan 表达式，按请求的分辨率和中转返回的秒数 |
| `POST /v1/audio/speech` | `POST /v1/audio/speech`，原样发送 | 按 `input` 字符数，与百炼相同 |
| `POST /v1/audio/transcriptions` | `POST /v1/audio/transcriptions`，表单原样发送 | 中转返回的音频秒数（带时长 usage 的 `json`，或 `verbose_json`）作为 token，与百炼相同；其他回复原样返回 |
| 获取模型列表 | `GET /v1/models` | 不计费；返回中转自己的列表，不做过滤 |

中转模式下不提供以下功能，会在发出请求前直接报错且不计费：HappyWan 以外的视频模型，HappyWan 的输入图片或 `media`、智能时长（`seconds: -1`）、`return_last_frame` 和 `output_format`，图片编辑及带输入图片的请求，DashScope 原生接口（`/api/v1/...`）。「默认音色」只对百炼官方 API 生效，中转模式下 `voice` 原样发送。上游模型名不会被改写；中转的模型名不同时请用渠道模型映射。New API（类型 60）渠道忽略此设置。

## 模型与接口

| 类型 | 模型 |
| --- | --- |
| 文本 | `qwen4-35b-a3b`, `qwen4-max`、`qwen4-35b-a3b`, `qwen4-max-preview`、`qwen3.8-max`、`qwen3.8-flash`、`qwen3.7-max`、`qwen3.7-plus`、`qwen3.6-plus`、`qwen3.6-flash`、`deepseek-v4.1-flash`、`deepseek-v4.1-flash-1017`、`deepseek-v4-pro`、`deepseek-v4-pro-0813`、`deepseek-v4-flash-0731`、`glm-5.3`、`glm-5.2`、`glm-5.1`、`glm-5`、`kimi-k2.7-code`、`kimi-k2.6`、`kimi-k2.5`，以及按名称加到渠道的其他文本模型 |
| 向量 | `text-embedding-v4`（不预填，「获取模型列表」会返回），或按名称加到渠道的其他向量模型 |
| 图片 | `qwen-image-3.5`, `qwen-image-3.0-pro`、`qwen-image-3.0`、`qwen-image-2.1-pro`、`qwen-image-2.0-pro`、`qwen-image-2.0-pro-2026-06-22`、`qwen-image-2.0-pro-2026-04-22`、`qwen-image-2.0-pro-2026-03-03`、`qwen-image-2.0`、`qwen-image-2.0-2026-03-03`、`z-image-turbo`、`wan2.7-image-pro`、`wan2.7-image`、`wan2.6-image`、`wan2.6-t2i`、`wan2.5-t2i-preview`、`wan2.5-i2i-preview` |
| 视频 | `happywan`、`happywan-prime`、`happywan-prime-us`（美国弗吉尼亚业务空间）、`wan3.0-video`、`wan3.0-video-prime`、`happyhorse-1.1-t2v`、`happyhorse-1.1-i2v`、`happyhorse-1.1-r2v`、`wan2.7-t2v`、`wan2.7-t2v-2026-06-12`、`wan2.7-t2v-2026-04-25`、`wan2.7-i2v`、`wan2.7-i2v-2026-04-25`、`wan2.6-t2v`、`wan2.6-i2v`、`wan2.6-i2v-flash`、`wan2.5-t2v-preview`、`wan2.5-i2v-preview` |
| 语音合成 | `qwen-audio-3.0-tts-plus`, `qwen-audio-3.0-tts-flash` |
| 语音识别 | `qwen-audio-3.0-asr-flash`, `fun-asr`, `paraformer-v2` |

| 接口 | 模型 |
| --- | --- |
| `POST /v1/chat/completions`、`POST /v1/responses`、`POST /v1/messages` | 文本 |
| `POST /v1/embeddings` | 向量 |
| `POST /v1/images/generations`、`POST /v1/images/edits` | 全部图片模型 |
| `POST /api/v1/services/aigc/multimodal-generation/generation`（同步） | 除万相 2.5 预览版外的全部图片模型 |
| `POST /api/v1/services/aigc/image-generation/generation`（任务） | `qwen-image-3.5`, `wan2.6-image`、`wan2.6-t2i` |
| `POST /api/v1/services/aigc/text2image/image-synthesis`（任务） | `wan2.5-t2i-preview` |
| `POST /api/v1/services/aigc/image2image/image-synthesis`（任务） | `wan2.5-i2i-preview` |
| `POST /v1/videos`、`GET /v1/videos/{id}`、`GET /v1/videos/{id}/content` | 全部视频模型 |
| `POST /api/v1/services/aigc/video-generation/video-synthesis` | 全部视频模型 |
| `GET /api/v1/tasks/{id}` | 视频和图片任务 |
| `POST /v1/audio/speech` | 语音合成 |
| `POST /v1/audio/transcriptions` | 语音识别 |

DashScope 原生路径也可通过 `/byaiden_bailian/...` 访问，只接受 `Authorization: Bearer` 形式的网关令牌。

文本请求原样发往渠道地址的 `/compatible-mode/v1/chat/completions`、`/compatible-mode/v1/responses`、`/apps/anthropic/v1/messages` 和 `/compatible-mode/v1/embeddings`：`enable_thinking`、Claude `thinking` 等厂商参数照原样传给百炼，new-api 按百炼返回的用量计费。

### 图片

OpenAI 字段：`prompt`、`n`、`size`（`1024x1024` 或 `1024*1024`，或表中列出的档位）、`image` / `images`（URL 或 data URL；编辑接口支持 multipart 上传）、`response_format`，以及下表中各模型的扩展字段。也可以用 `parameters` 以 DashScope 对象形式传这些参数。

| 模型 | 输入图片 | `n` | `size` | 扩展字段 |
| --- | --- | --- | --- | --- |
| `qwen-image-3.5` | 0–10 | 1 / 1–6 | 512×512–2048×2048 px, ≤8:1 | `consistent_edit`, `force_rgba`, `prompt_extend`, `prompt_extend_mode`, `enable_thinking`, `watermark`, `seed` |
| `qwen-image-3.0-pro`、`qwen-image-3.0` | 0 至 3 张 | 1 至 6 | 总像素 512*512 至 2048*2048，宽高比不超过 8:1 | `negative_prompt`、`prompt_extend`、`prompt_extend_mode`（`direct`，文生图可用 `agent`）、`enable_thinking`、`watermark`、`seed` |
| `qwen-image-2.1-pro` | 0 至 10 张 | 1 至 6 | 同上 | `prompt_extend`、`prompt_extend_mode`、`enable_thinking`、`watermark`、`seed` |
| `qwen-image-2.0-pro`、`qwen-image-2.0` 及其日期版本 | 0 至 3 张 | 1 至 6 | 同上 | `negative_prompt`、`prompt_extend`、`watermark`、`seed` |
| `z-image-turbo` | 不支持 | 1 | 总像素 512*512 至 2048*2048（百炼默认 1024*1536） | `prompt_extend`（默认 false，会影响价格）、`seed` |
| `wan2.7-image-pro`、`wan2.7-image` | 0 至 9 张 | 1 至 4（开启 `enable_sequential` 时 12） | `1K`、`2K`（`wan2.7-image-pro` 文生图可用 `4K`），或不超过 2048*2048 | `negative_prompt`、`prompt_extend`、`watermark`、`seed`、`enable_sequential`、`thinking_mode`、`bbox_list`、`color_palette` |
| `wan2.6-image`（图像编辑） | 1 至 4 张，必填 | 1 至 4 | `1K`、`2K`，或总像素 768*768 至 2048*2048，宽高比不超过 4:1 | `negative_prompt`、`prompt_extend`、`watermark`、`seed` |
| `wan2.6-t2i`、`wan2.5-t2i-preview` | 不支持 | 1 至 4 | 总像素约 1280*1280 至 1440*1440（如 1280*1280、1696*960），宽高比不超过 4:1 | `negative_prompt`、`prompt_extend`、`watermark`、`seed` |
| `wan2.5-i2i-preview` | 1 至 3 张，必填 | 1 至 4 | 总像素 768*768 至 1280*1280，宽高比不超过 4:1 | `negative_prompt`、`prompt_extend`、`watermark`、`seed` |

- `n` 默认 1 并总是显式发送（百炼对万相 2.6、2.5 模型的默认值是 4）。不支持蒙版、流式和万相 2.6 图文混排输出（`enable_interleave`），传入会报错。
- 大多数模型同步返回。万相 2.5 预览版以百炼任务方式运行（`wan2.6-image`、`wan2.6-t2i` 走 image-generation 路径时也是）；OpenAI 接口会等待任务完成后返回图片。
- 其他模型由网关返回百炼的图片链接（24 小时有效），`response_format: b64_json` 时返回 base64。

#### Qwen-Image 3.5

推荐使用北京业务空间。`/v1/images/generations`、`/v1/images/edits`（含 multipart）和原生同步接口仅返回一张 Base64 图片，省略 `response_format` 或填 `b64_json`。编辑时按顺序传入最多 10 张参考图，每张不超过 10 MB。持续编辑需将上一轮 RGB 图片重新传入并设置 `consistent_edit=true`，该图计入输入。透明背景用 `force_rgba=true`，两者互斥。支持 `agent` 编辑，不支持负向提示词。

多图使用 `POST /v1/tasks/byaiden_bailian` 或 `POST /byaiden_bailian/api/v1/services/aigc/image-generation/generation`。示例请求如下。

```json
{"model":"qwen-image-3.5","input":{"messages":[{"role":"user","content":[{"text":"透明背景的树叶"}]}]},"parameters":{"n":2,"force_rgba":true,"size":"1024*1024"}}
```

用 `GET /v1/tasks/TASK_ID` 查询，用同一账号下载 `/v1/tasks/TASK_ID/artifacts/image-1/content`，编号从 1 开始。请在 24 小时内保存。两层都安装同版并配置下表价格。北京每张输入 0.05 元，输出像素面积不超过 2,250,000 时每张 0.08 元，超过为 0.16 元。未指定尺寸按 2K 预扣，按实际输出和用量结算。

[API](https://help.aliyun.com/zh/model-studio/qwen-image-generation-and-editing-api-reference) · [CNY](https://help.aliyun.com/zh/model-studio/qwen-image-3-5)

### 视频

OpenAI 字段：`prompt`、`seconds`、`size`（`832x480`、`1280x720`、`1920x1080` 及竖屏、方形、4:3、3:4 尺寸）或 `resolution`（`480P`、`720P`、`1080P`）加 `ratio`、`input_reference` / `image` / `images`（URL、data URL 或 multipart 上传）、`audio_url`、`negative_prompt`、`watermark`、`seed`、`prompt_extend`、`audio`、`shot_type`、`media`，HappyWan 另有 `reference_task_type`、`return_last_frame`、`output_format`。`metadata.input` 和 `metadata.parameters` 可直接传 DashScope 对象。模型不支持的字段会直接报错。

| 模型 | 输入 | 分辨率 | 时长（秒） | 宽高比 | 扩展字段 |
| --- | --- | --- | --- | --- | --- |
| `happywan`、`happywan-prime`、`happywan-prime-us` | 提示词（最多 25000 字符）和/或 `media`；图片作为首帧、尾帧 | 480P、720P、1080P | 2 至 45，或 -1（模型自动决定） | `adaptive`（默认）、`21:9`、`16:9`、`4:3`、`1:1`、`3:4`、`9:16` | `reference_task_type`、`audio`、`return_last_frame`、`output_format`、`watermark` |
| `wan3.0-video`、`wan3.0-video-prime` | 提示词；图片作为首帧、尾帧；参考素材用 `media` | 480P、720P、1080P | 2 至 30，或 -1（模型自动决定） | `16:9`、`9:16`、`1:1`、`4:3`、`3:4`、`21:9`、`adaptive`（默认） | `prompt_extend`、`audio`、`shot_type`、`negative_prompt` |
| `happyhorse-1.1-t2v`、`happyhorse-1.1-r2v` | 提示词；r2v 需 1 至 9 张参考图 | 480P、720P、1080P | 3 至 15 | 九种比例，默认 `16:9` | 无 |
| `happyhorse-1.1-i2v` | 一张首帧图 | 480P、720P、1080P | 3 至 15 | 跟随图片 | 无 |
| `wan2.7-t2v` 及其日期版本 | 提示词（必填）、`audio_url` | 720P、1080P | 2 至 15 | `16:9`（默认）、`9:16`、`1:1`、`4:3`、`3:4` | `negative_prompt`、`prompt_extend` |
| `wan2.7-i2v` 及其日期版本 | 首帧（第一张图）、尾帧（第二张图）、驱动音频（`audio_url`）；或 `media` 中的 `first_clip` 续写 | 720P、1080P | 2 至 15 | 跟随输入 | `negative_prompt`、`prompt_extend` |
| `wan2.6-t2v` | 提示词（必填）、`audio_url` | 720P、1080P | 2 至 15 | `16:9`、`9:16`、`1:1`、`4:3`、`3:4`，按百炼的像素 `size` 发送 | `negative_prompt`、`prompt_extend`、`shot_type` |
| `wan2.5-t2v-preview` | 提示词（必填）、`audio_url` | 480P（`16:9`、`9:16`、`1:1`）、720P、1080P | 5 或 10 | 同上 | `negative_prompt`、`prompt_extend` |
| `wan2.6-i2v`、`wan2.6-i2v-flash` | 一张首帧图（`img_url`）、提示词、`audio_url` | 720P、1080P | 2 至 15 | 跟随图片 | `negative_prompt`、`prompt_extend`、`shot_type`；flash 另有 `audio`（默认 true，会影响价格） |
| `wan2.5-i2v-preview` | 一张首帧图、提示词、`audio_url` | 480P、720P、1080P | 5 或 10 | 跟随图片 | `negative_prompt`、`prompt_extend` |

- 影响价格的默认值会显式发送：1080P、5 秒，`wan2.6-i2v-flash` 的 `audio: true`。OpenAI `size` 中的宽高比只用于支持比例参数的模型。
- 通过 `GET /v1/videos/{id}/content` 下载；插件每次都会向百炼获取新的签名链接。

### HappyWan

HappyWan 支持文生视频、首帧/尾帧/首尾帧生视频、参考生视频（提示词中用「图1」「视频1」「音频1」指代参考素材）、视频编辑和视频延长。`media` 每项为 `{"type": ..., "url": ...}`，url 可以是 URL、data URL（图片和音频）或 `oss://` 临时地址：

| `media` 类型 | 数量 |
| --- | --- |
| `first_frame`、`last_frame` | 各 1 个；不能与任何 `reference_*` 混用 |
| `reference_image` | 最多 50 张 |
| `reference_video` | 最多 10 段，每段 2 至 45 秒，总长不超过 45 秒 |
| `reference_audio` | 最多 10 段，每段 2 至 45 秒，总长不超过 45 秒 |

| `reference_task_type` | 需要 | 规则 |
| --- | --- | --- |
| `auto`（默认） | 任意 | 文生视频和首尾帧请求只能用它 |
| `reference` | 参考素材 | 无 |
| `edit` | `reference_video`（可加参考图片和音频） | `ratio` 为 `adaptive`；`seconds` 为 -1（编辑时默认发送 -1） |
| `extend` | 只能是 `reference_video` | `ratio` 为 `adaptive`（默认发送）；`seconds` 为延长片段的时长，双向延长时为整段时长 |

- 不符合上述规则的请求在发出前直接报错，不计费。默认发送：1080P、宽高比 `adaptive`、5 秒（编辑为 -1）。其余用百炼默认值：`audio` 为 true（有无声音同价）、`watermark` 为 false、`output_format` 为 `mp4`。
- `return_last_frame: true` 额外返回尾帧 JPEG：在 DashScope 查询路由中 `output.last_frame_url` 是网关自己的下载链接（产物 `last_frame`），不会返回百炼的链接。
- `size` 决定分辨率和宽高比（`854x480`、`1280x720`、`1920x1080`、`1440x1440` 等百炼表中的尺寸）；编辑和延长只取 `size` 的分辨率。

### 语音合成与识别

语音合成：`input`、`voice`、`response_format`（默认 `mp3`，可选 `wav`、`pcm`、`opus`）、`speed`（0.5 至 2.0）、`instructions`，`metadata` 中可传 Qwen-Audio 参数 `sample_rate`（默认 24000）、`volume`、`pitch`、`bit_rate`、`seed`、`language_hints`、`enable_ssml`、`hot_fix`、`enable_aigc_tag`、`aigc_propagator`、`aigc_propagate_id`。插件向百炼请求音频流并返回音频字节；`stream_format: "sse"` 时改为返回 OpenAI `speech.audio.delta` 事件。

语音识别：multipart 字段 `file`（mp3、wav、m4a、ogg、opus、flac、aac、amr、webm，格式由文件名或类型判断），可选 `language`，`response_format` 为 `json`（默认）或 `verbose_json`。音频不超过 5 分钟。

## 计费

下面的表达式直接使用百炼中国内地按量付费标价的人民币数字，适用于「1 元 = 1 美元额度」的站点；站点按美元结算时，在每条表达式末尾再除以你的汇率（例如 `/ 7`）。按需再乘以利润系数。

文本和向量：与普通 OpenAI 兼容渠道一样定价（模型倍率加补全倍率，或用 `p`、`c` 写表达式）。new-api 按百炼返回的 token 计费，流式同样适用。

图片和视频按任务用量计费，用量字段：`image_count`（实际交付的图片数）；千问图像 3.0 另有 `output_image_type`（`qima_output_1k` 或 `qima_output_2k`）和 `input_image_count`；Z-Image 另有 `prompt_extend`；视频为 `seconds` 和 `resolution`，`wan2.6-i2v-flash` 另有 `audio`；HappyWan 为 `output_seconds`、`input_video_seconds` 和 `resolution`（见「HappyWan 计费」）。提交时按请求量预扣，完成后按百炼返回的用量结算（万相 3.0 按输入视频秒数加输出秒数计费）。使用表达式计费模式：

| 模型 | 表达式（人民币标价数字） |
| --- | --- |
| `wan2.7-image`、`qwen-image-2.0`、`qwen-image-2.0-2026-03-03`、`wan2.6-image`、`wan2.6-t2i`、`wan2.5-t2i-preview`、`wan2.5-i2i-preview` | `tier("base", u("image_count") * 0.2)` |
| `qwen-image-2.1-pro` | `tier("base", u("image_count") * 0.25)` |
| `wan2.7-image-pro`、`qwen-image-2.0-pro` 及其日期版本 | `tier("base", u("image_count") * 0.5)` |
| `qwen-image-3.5` | `u("output_image_type") == "qima_output_2k" ? tier("2K", u("image_count") * 0.16 + u("input_image_count") * 0.05) : tier("1K", u("image_count") * 0.08 + u("input_image_count") * 0.05)` |
| `qwen-image-3.0-pro` | `u("output_image_type") == "qima_output_2k" ? tier("2K", u("image_count") * 0.5 + u("input_image_count") * 0.02) : tier("1K", u("image_count") * 0.25 + u("input_image_count") * 0.02)` |
| `qwen-image-3.0` | `tier("base", u("image_count") * 0.18 + u("input_image_count") * 0.02)` |
| `z-image-turbo` | `u("prompt_extend") == true ? tier("prompt_extend", u("image_count") * 0.2) : tier("base", u("image_count") * 0.1)` |
| `happywan` | `u("resolution") == "1080P" ? tier("1080P", u("output_seconds") * 1.2 + u("input_video_seconds") * 1.2) : u("resolution") == "720P" ? tier("720P", u("output_seconds") * 0.6 + u("input_video_seconds") * 0.6) : tier("480P", u("output_seconds") * 0.3 + u("input_video_seconds") * 0.3)` |
| `happywan-prime` | `u("resolution") == "1080P" ? tier("1080P", u("output_seconds") * 1.8 + u("input_video_seconds") * 1.08) : u("resolution") == "720P" ? tier("720P", u("output_seconds") * 0.9 + u("input_video_seconds") * 0.54) : tier("480P", u("output_seconds") * 0.45 + u("input_video_seconds") * 0.27)` |
| `wan3.0-video` | `u("resolution") == "1080P" ? tier("1080P", u("seconds") * 1.2) : u("resolution") == "720P" ? tier("720P", u("seconds") * 0.6) : tier("480P", u("seconds") * 0.3)` |
| `wan3.0-video-prime` | `u("resolution") == "1080P" ? tier("1080P", u("seconds") * 1.8) : u("resolution") == "720P" ? tier("720P", u("seconds") * 0.9) : tier("480P", u("seconds") * 0.45)` |
| `happyhorse-1.1-t2v`、`happyhorse-1.1-i2v`、`happyhorse-1.1-r2v` | `u("resolution") == "1080P" ? tier("1080P", u("seconds") * 1.2) : u("resolution") == "720P" ? tier("720P", u("seconds") * 0.9) : tier("480P", u("seconds") * 0.45)` |
| `wan2.7-t2v`、`wan2.7-i2v` 及其日期版本，`wan2.6-t2v`、`wan2.6-i2v` | `u("resolution") == "1080P" ? tier("1080P", u("seconds") * 1) : tier("720P", u("seconds") * 0.6)` |
| `wan2.6-i2v-flash` | `u("audio") == true && u("resolution") == "1080P" ? tier("1080P audio", u("seconds") * 0.5) : u("audio") == true && u("resolution") == "720P" ? tier("720P audio", u("seconds") * 0.3) : u("audio") == false && u("resolution") == "1080P" ? tier("1080P silent", u("seconds") * 0.25) : tier("720P silent", u("seconds") * 0.15)` |
| `wan2.5-t2v-preview`、`wan2.5-i2v-preview` | `u("resolution") == "1080P" ? tier("1080P", u("seconds") * 1) : u("resolution") == "720P" ? tier("720P", u("seconds") * 0.6) : tier("480P", u("seconds") * 0.3)` |

`wan3.0-video` 按原价编写；百炼可能有限时折扣。以上每条表达式在模型详情页都会展开为价格表（按分辨率、输出档位或 `prompt_extend` / `audio` 取值分行）。

### HappyWan 计费

百炼按秒计费 HappyWan：输入视频秒数（参考视频、被编辑或延长的视频）乘输入单价，加上输出视频秒数乘输出单价，两个单价都按**输出**分辨率取。失败的任务不收费。插件上报 `output_seconds` 和 `input_video_seconds`（即百炼返回的 `usage.output_video_duration` 和 `usage.input_video_duration`，保留小数）以及 `resolution`。

| 模型 | 480P 输出 / 输入 | 720P 输出 / 输入 | 1080P 输出 / 输入 |
| --- | --- | --- | --- |
| `happywan` | 每秒 0.3 / 0.3 元 | 0.6 / 0.6 元 | 1.2 / 1.2 元 |
| `happywan-prime` | 0.45 / 0.27 元 | 0.9 / 0.54 元 | 1.8 / 1.08 元 |
| `happywan-prime-us`（美国弗吉尼亚，美元） | 0.068 / 0.0408 美元 | 0.14 / 0.084 美元 | 0.28 / 0.168 美元 |

`happywan-prime-us` 由百炼以美元定价，下面的表达式直接使用这些美元数字：如果你的站点按 1 元卖 1 美元额度，请把每个数字乘以你的人民币兑美元汇率（如 7.2），收费才与按人民币定价的模型一致；按真实美元计价的站点直接使用。

| 模型 | 表达式 |
| --- | --- |
| `happywan-prime-us` | `u("resolution") == "1080P" ? tier("1080P", u("output_seconds") * 0.28 + u("input_video_seconds") * 0.168) : u("resolution") == "720P" ? tier("720P", u("output_seconds") * 0.14 + u("input_video_seconds") * 0.084) : tier("480P", u("output_seconds") * 0.068 + u("input_video_seconds") * 0.0408)` |

提交时按请求的秒数预扣；智能时长（`seconds: -1`，以及所有编辑任务）预扣 45 秒输出，带 `reference_video` 时预扣 45 秒输入（百炼允许的上限）。任务完成后两者都按百炼返回的秒数结算，多扣部分退回。每条 HappyWan 表达式在模型详情页都会展开为三行价格表（每个分辨率一行，列出输出视频和输入视频单价）。


语音合成和语音识别由 new-api 按普通请求计费，表达式表示每百万个 `p` 单位的价格（同样直接用人民币数字）：

| 模型 | 表达式 | `p` 的单位 |
| --- | --- | --- |
| `qwen-audio-3.0-tts-plus` | `tier("base", p * 280)` | `input` 的字符数 |
| `qwen-audio-3.0-tts-flash` | `tier("base", p * 200)` | `input` 的字符数 |
| `qwen-audio-3.0-asr-flash` | `tier("base", p * 220)` | 音频秒数，向上取整 |

上表为 OpenAI 兼容入口。宿主按 `input` 码点计费，Plus 和 Flash 的中文估算分别按每百万码点 280 和 200 元，纯单字节文本分别为 140 和 100 元。混合文本可能高估。合成通过上游 SSE 收集音频，普通请求返回音频字节，请求中加入 `"stream":true,"stream_format":"sse"` 可接收 `speech.audio.delta` 和 `speech.audio.done`。流式宿主可读取末帧字符数，套用中文估价时可能重复放大计费。要求精确结算时请使用原生入口。转写继续按每百万秒 220 元。

### 百炼原生语音（北京）

两层都装同版插件。中间层 type 61 使用百炼官方 API 模式，外层 type 60 绑定本插件，配置以下模型级默认表达式。OpenAI 音频在外层另用 type 1，只放上表三个原名。客户端及百炼始终使用原始模型 ID，`-native` 只用于渠道选择和计费。模型列表会补充北京默认地址的语音模型，北京业务空间也会补充语音计费名。获取列表不代表已开通权限。

| 计费名 | 北京人民币表达式 | 单位 |
| --- | --- | --- |
| `qwen-audio-3.0-tts-plus-native` | `tier("base", u("characters") * 0.00014)` | 字符 |
| `qwen-audio-3.0-tts-flash-native` | `tier("base", u("characters") * 0.0001)` | 字符 |
| `qwen-audio-3.0-asr-flash-native` | `tier("base", u("seconds") * 0.00022)` | 秒 |
| `fun-asr` | `tier("base", u("seconds") * 0.00022)` | 秒 |
| `paraformer-v2` | `tier("base", u("seconds") * 0.00008)` | 秒 |

`credit` 每单位代表一个计费字符或一秒，绕开宿主 `count` 128 和 `second` 3600 的默认上限。合成按每码点两个字符预扣，按 `usage.characters` 结算。短音频限一个公网 URL 或音频 Data URI，预扣 300 秒，按 `usage.duration` 秒结算。共享图片路径按模型分流。原生接口只接受 JSON，请使用网关 Bearer 认证。合成返回 `output.audio.url` 相对路径，使用同一网关身份下载，签名有效期通常 24 小时。原生模式不透传 SSE。原生语音合成与转写结果仅支持北京 `dashscope-result-bj.oss-cn-beijing.aliyuncs.com` 的已识别路径。未验证实际返回的域名和路径。

异步录音可改用 `paraformer-v2`。每次限一个公网 URL、音轨 0、2 GB 和 12 小时，预扣 43200 秒。查询时将 TASK_ID 换成 `output.task_id`，成功后读取 `output.results[0].transcripts[0].text`。两层均按百炼任务的 `usage.duration` 秒数向上取整结算。`content_duration_in_milliseconds` 仅描述语音内容。即使转写只有 3720 毫秒，任务用量为 12 秒时两层均计 12 秒。缺少有效任务时长时不按内容时长估算。失败退回预扣。只允许北京结果主机和已识别的签名路径，禁用回调和自定义鉴权头覆盖。其他地域、地址变化或过期可能导致下载失败。请保留宿主 SSRF 防护。新加坡价格与北京不同，Paraformer-v2 仅列北京。

宿主 v1 只向展示层提供持久化快照，轮询状态保持私有。批量轮询将核验过的任务时长与过滤后的转写一起保存。两层网关均需更新插件。轮询模式对全插件生效，同一渠道有多个待处理任务时，百炼渠道需支持 `GET /compatible-mode/v1/models`，网关或中转需支持 `GET /v1/models`。每轮最多额外读取四次，含签名下载，任务较多时可能多等几轮。单次转写结果下载上限为 4 MiB。

```http
POST /v1/audio/speech

{"model":"qwen-audio-3.0-tts-flash","input":"你好","voice":"longanhuan_v3.1","response_format":"mp3"}
```

```http
POST /byaiden_bailian/api/v1/services/audio/tts/SpeechSynthesizer

{"model":"qwen-audio-3.0-tts-flash","input":{"text":"你好","voice":"longanhuan_v3.1","format":"wav","sample_rate":24000}}
```

```http
POST /byaiden_bailian/api/v1/services/aigc/multimodal-generation/generation

{"model":"qwen-audio-3.0-asr-flash","input":{"messages":[{"role":"user","content":[{"type":"input_audio","input_audio":{"data":"https://media.example.org/sample.wav"}}]}]},"parameters":{"format":"wav","sample_rate":"16000"}}
```

```http
POST /byaiden_bailian/api/v1/services/audio/asr/transcription

{"model":"fun-asr","input":{"file_urls":["https://media.example.org/sample.wav"]},"parameters":{"channel_id":[0]}}
```

```http
GET /byaiden_bailian/api/v1/tasks/TASK_ID
```

[TTS](https://help.aliyun.com/zh/model-studio/qwen-audio-tts-http-api) · [Fun-ASR](https://help.aliyun.com/zh/model-studio/fun-asr-recorded-speech-recognition-http-api) · [Paraformer](https://help.aliyun.com/zh/model-studio/paraformer-recorded-speech-recognition-restful-api) · [Qwen ASR](https://help.aliyun.com/zh/model-studio/qwen-audio-asr-http-api) · [Limits](https://help.aliyun.com/zh/model-studio/non-realtime-speech-recognition-user-guide) · [Lifecycle](https://help.aliyun.com/zh/model-studio/model-depreciation)

[qwen-audio-3.0-tts-plus](https://help.aliyun.com/zh/model-studio/qwen-audio-3.0-tts-plus) · [qwen-audio-3.0-tts-flash](https://help.aliyun.com/zh/model-studio/qwen-audio-3.0-tts-flash) · [qwen-audio-3.0-asr-flash](https://help.aliyun.com/zh/model-studio/qwen-audio-3.0-asr-flash) · [fun-asr](https://help.aliyun.com/zh/model-studio/fun-asr) · [paraformer-v2](https://help.aliyun.com/zh/model-studio/paraformer-v2)

两层网关：另一个 new-api 通过普通 OpenAI 渠道转发到本网关时，只有本网关能看到分辨率和是否有声。外层网关用 Sora 协议处理 `/v1/videos`，视频只能按秒定价：外层用 `tier("base", u("seconds") * X)`，X 取该模型最贵分辨率的单价（`wan2.6-i2v-flash` 取有声价格）；图片按张定价（`tier("base", fixed(X)) * image_count`）。按分辨率区分的价格请设在本网关。

## 示例

```bash
curl https://your-gateway.example/v1/images/generations \
  -H "Authorization: Bearer ***" \
  -H "Content-Type: application/json" \
  -d '{"model": "z-image-turbo", "prompt": "一只橘猫坐在窗台上，简笔画", "size": "1024x1024"}'
```

```bash
curl https://your-gateway.example/v1/videos \
  -H "Authorization: Bearer ***" \
  -H "Content-Type: application/json" \
  -d '{"model": "wan2.6-i2v-flash", "prompt": "橘猫轻轻眨眼", "image": "https://example.com/cat.png", "seconds": "2", "size": "1280x720", "audio": false}'
```

轮询 `GET /v1/videos/TASK_ID` 直到 `status` 为 `completed`，再通过 `GET /v1/videos/TASK_ID/content` 下载。

HappyWan，把一段视频以 720P 向后延长 3 秒（也可以把同样的 DashScope 请求体发到 `POST /api/v1/services/aigc/video-generation/video-synthesis`）：

```bash
curl https://your-gateway.example/v1/videos \
  -H "Authorization: Bearer ***" \
  -H "Content-Type: application/json" \
  -d '{"model": "happywan", "prompt": "将视频1向后延长，面包师把面包端到烤炉前", "seconds": "3", "resolution": "720P", "reference_task_type": "extend", "media": [{"type": "reference_video", "url": "https://example.com/clip.mp4"}]}'
```

```bash
curl https://your-gateway.example/v1/audio/speech \
  -H "Authorization: Bearer ***" \
  -H "Content-Type: application/json" \
  -d '{"model": "qwen-audio-3.0-tts-plus", "input": "你好，欢迎使用百炼。", "voice": "longanhuan_v3.6"}' \
  -o speech.mp3
```

## 经由另一个 New API 网关

外层网关转发到持有百炼渠道的中间网关时，两边都安装本插件：

- 中间网关：按「渠道设置」建任务插件渠道，并设置自己的任务价格。
- 外层网关：新建 **New API** 渠道（类型 60），Base URL 填中间网关地址，密钥填中间网关的令牌，在「上游任务插件」里选择本插件，并把图片和视频模型加到渠道里。

外层插件会把图片和视频任务发到中间网关 `/byaiden_bailian/...` 下的百炼路由，用 `Authorization: Bearer` 加令牌鉴权（不用百炼 Key），并在中间网关的 `/byaiden_bailian/api/v1/tasks/{id}` 查询。中间网关的回复保留百炼的 `usage`，所以外层按同样的用量（`image_count`、`output_image_type`、`input_image_count`、`prompt_extend`、`seconds`、`resolution`、`audio`、`output_seconds`、`input_video_seconds`）预扣和结算：外层直接用「计费」里的表达式乘上自己的倍率即可，也能按分辨率定价。文本、向量、语音合成和识别经 New API 渠道按普通请求转发，不受影响。

限制：视频下载走中间网关签名的链接，中间网关的服务器地址（系统设置）必须能被外层网关访问；3.5 以外的图片链接来自百炼。两边的 new-api 版本都需要支持在 New API 渠道上选择任务插件。

## 限制

- 不支持：实时语音对话（`qwen-audio-3.0-realtime-plus`，自有 WebSocket 协议）和决策模型（`decision-model-preview`，`/systemone` 接口，没有对应的 OpenAI 接口）。这两类请直接调用百炼。
- 未收录：千问图像 1.x（`qwen-image`、`qwen-image-plus`、`qwen-image-max`、`qwen-image-edit`、`qwen-image-edit-plus`、`qwen-image-edit-max` 及其日期版本），百炼已于 2026-10-10 下线（调用返回「Model not exist」，百炼推荐改用 `qwen-image-3.0`）；万相的 `-us` 后缀模型，当前百炼文档已不再列出（美国弗吉尼亚业务空间使用不带后缀的模型名；`happywan-prime-us` 例外，已收录）；万相 2.2 及更早版本。
- 图片生成不幂等：客户端重试会重新生成并再次计费。网关最多等待 `TASK_PLUGIN_PROTOCOL_TIMEOUT_SECONDS`（默认 600 秒）。
- 百炼结果链接 24 小时后失效，任务 id 也只保留 24 小时，请及时下载。
- 百炼拒绝的请求以及失败的图片、视频任务不计费。视频任务提交时预扣，完成后结算。
- `callback_url`、蒙版以及百炼未为该模型提供的字段会直接报错，不会被静默丢弃。

经 New API 上游下载文件时，调用中间网关 `/v1/tasks/{id}/artifacts/{key}/content`，携带 Bearer 令牌；直接访问厂商 CDN 时仍不携带密钥。
