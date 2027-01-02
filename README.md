---
locale: en
translations:
  zh-CN: README.zh-CN.md
---

# Alibaba Cloud Bailian

**English** | [简体中文](README.zh-CN.md)

Serves Alibaba Cloud Bailian (Model Studio) text, image, video, speech and transcription models from ONE new-api channel with a Bailian API key.

- Text: OpenAI chat completions, OpenAI Responses, Claude Messages and embeddings, passed through unchanged, streaming included.
- Images: OpenAI images (generations and edits) and the DashScope image endpoints, for Qwen-Image 3.5 / 3.0, 2.1 and 2.0, Z-Image Turbo, and Wan 2.7, 2.6 and 2.5 image models.
- Video: OpenAI videos and the DashScope video endpoints, for HappyWan (and Prime), Wan 3.0 (and Prime), Wan 2.7, 2.6 and 2.5, and HappyHorse 1.1.
- Speech: OpenAI speech for Qwen-Audio TTS, answered with the audio file.
- Transcription: OpenAI transcriptions for Qwen-Audio ASR.
- Upstream type: the Bailian API (default), or any OpenAI-compatible relay for text, embeddings, image generation, HappyWan text to video, speech and transcription (see OpenAI-compatible relay).

Requires new-api v1.0.0-rc.50 or later (provider plugins with usage profiles). The plugin key is `byaiden_bailian`.

## Channel setup

1. Install and bind the plugin to a Task Plugin channel. Selecting the plugin still fills `meta.models` as the channel defaults. Fetch models only shows routable models actually returned by the upstream catalog. Add image, video, speech and other task models manually when the upstream list does not return them.
2. Base URL and key. Use the address of the site your key belongs to; a key sent to the other site fails with an authentication error.

| Site | Base URL | Key |
| --- | --- | --- |
| Beijing (default) | `https://dashscope.aliyuncs.com` | Bailian API key, `sk-...` |
| Singapore (international) | `https://dashscope-intl.aliyuncs.com` | Bailian API key of the international site |

   Use `https://WORKSPACE_ID.REGION.maas.aliyuncs.com` with a key from the same workspace and region. Fetch models preserves first-seen order across pages and returns only routable model IDs that the upstream actually returned. It does not append image, video, speech or other task models, including `qwen4-35b-a3b`. Add those model IDs manually when needed, then check regional availability and access separately.
3. Models: see the tables below. For other text models (for example `qwen3-max` or `qwen-plus`), add the model name to the channel as it is, or publish your own name and map it in the channel model mapping (`{"my-model": "qwen-plus"}`). The text endpoints pass any model through. Image and video requests must use one of the image or video models below, or a name mapped to one.
4. Default voice (channel setting): the Qwen-Audio voice used when a speech request names an OpenAI voice (`alloy`, `nova` and the others) or none. Default `longanhuan_v3.6`. See the Bailian voice list for the voices of each model.
5. Upstream type (channel setting): `Bailian API` (default) for the DashScope hosts above, or `OpenAI-compatible relay` for a relay in front of Bailian (see OpenAI-compatible relay).
6. Set prices (see Billing). The channel test button sends a chat request with the test model; pick a text model for it.

The built-in `alibaba` plugin serves some of the same image and video models and native paths on channels of the built-in Alibaba Bailian type. Both can be installed; the channel chosen for a request decides which plugin runs it.

## OpenAI-compatible relay

Set Upstream type to `OpenAI-compatible relay` when the channel should call a service that speaks OpenAI's API (another gateway, a proxy) instead of Bailian. Base URL is the relay's root, without `/v1` (for example `https://relay.example.com`); the key is the relay's key, sent as `Authorization: Bearer`. Saving refuses a blank Base URL and a bare Bailian address in this mode.

| Client request | Sent to the relay | Billing |
| --- | --- | --- |
| `POST /v1/chat/completions`, `/v1/responses`, `/v1/messages`, `/v1/embeddings`, streaming included | the same path under the Base URL, body and model name as on any channel | the usage the relay reports, as on an OpenAI channel |
| `POST /v1/images/generations` with an image model of this plugin | `POST /v1/images/generations` with `prompt`, `n`, `size` (`1024x1024` form) and the model's extra fields | the task expressions of Billing, settled on the images delivered |
| `POST /v1/videos` with a HappyWan model, text only | `POST /v1/videos` with `model`, `prompt`, `seconds` (2 to 45) and `size` (for example `854x480`; `resolution` instead when the ratio is `adaptive`), plus `audio` and `watermark` when sent; polled at `GET /v1/videos/{id}`, downloaded from `GET /v1/videos/{id}/content` | the HappyWan expressions of Billing on the requested resolution and the seconds the relay reports |
| `POST /v1/audio/speech` | `POST /v1/audio/speech`, as sent | characters of `input`, as on Bailian |
| `POST /v1/audio/transcriptions` | `POST /v1/audio/transcriptions`, the same form | the audio seconds the relay reports (`json` with duration usage, or `verbose_json`) as tokens, as on Bailian; other replies pass through as sent |
| Fetch models | `GET /v1/models` | free; the list is the relay's own, unfiltered |

Not available on a relay, with an error before anything is sent or billed: video models other than HappyWan, HappyWan with input images or `media`, smart duration (`seconds: -1`), `return_last_frame` or `output_format`, image edits and requests with input images, and the DashScope-native endpoints (`/api/v1/...`). The Default voice setting applies to the Bailian API only: on a relay the `voice` goes as sent. The upstream model name is never rewritten; use the channel model mapping when the relay names a model differently. A New API (type 60) channel ignores this setting.

## Models and endpoints

| Kind | Models |
| --- | --- |
| Text | `qwen4-35b-a3b`, `qwen4-max`, `qwen4-35b-a3b`, `qwen4-max-preview`, `qwen3.8-max`, `qwen3.8-flash`, `qwen3.7-max`, `qwen3.7-plus`, `qwen3.6-plus`, `qwen3.6-flash`, `deepseek-v4.1-flash`, `deepseek-v4.1-flash-1017`, `deepseek-v4-pro`, `deepseek-v4-pro-0813`, `deepseek-v4-flash-0731`, `glm-5.3`, `glm-5.2`, `glm-5.1`, `glm-5`, `kimi-k2.7-code`, `kimi-k2.6`, `kimi-k2.5`, and any other text model added to the channel by name |
| Embeddings | `text-embedding-v4` (not pre-filled; Fetch models lists it), or any other embedding model added by name |
| Images | `qwen-image-3.5`, `qwen-image-3.0-pro`, `qwen-image-3.0`, `qwen-image-2.1-pro`, `qwen-image-2.0-pro`, `qwen-image-2.0-pro-2026-06-22`, `qwen-image-2.0-pro-2026-04-22`, `qwen-image-2.0-pro-2026-03-03`, `qwen-image-2.0`, `qwen-image-2.0-2026-03-03`, `z-image-turbo`, `wan2.7-image-pro`, `wan2.7-image`, `wan2.6-image`, `wan2.6-t2i`, `wan2.5-t2i-preview`, `wan2.5-i2i-preview` |
| Video | `happywan`, `happywan-prime`, `happywan-prime-us` (US Virginia workspaces), `wan3.0-video`, `wan3.0-video-prime`, `happyhorse-1.1-t2v`, `happyhorse-1.1-i2v`, `happyhorse-1.1-r2v`, `wan2.7-t2v`, `wan2.7-t2v-2026-06-12`, `wan2.7-t2v-2026-04-25`, `wan2.7-i2v`, `wan2.7-i2v-2026-04-25`, `wan2.6-t2v`, `wan2.6-i2v`, `wan2.6-i2v-flash`, `wan2.5-t2v-preview`, `wan2.5-i2v-preview` |
| Speech | `qwen-audio-3.0-tts-plus`, `qwen-audio-3.0-tts-flash` |
| Transcription | `qwen-audio-3.0-asr-flash`, `fun-asr`, `paraformer-v2` |

| Endpoint | Models |
| --- | --- |
| `POST /v1/chat/completions`, `POST /v1/responses`, `POST /v1/messages` | text |
| `POST /v1/embeddings` | embeddings |
| `POST /v1/images/generations`, `POST /v1/images/edits` | every image model |
| `POST /api/v1/services/aigc/multimodal-generation/generation` (synchronous) | every image model except the Wan 2.5 previews |
| `POST /api/v1/services/aigc/image-generation/generation` (task) | `qwen-image-3.5`, `wan2.6-image`, `wan2.6-t2i` |
| `POST /api/v1/services/aigc/text2image/image-synthesis` (task) | `wan2.5-t2i-preview` |
| `POST /api/v1/services/aigc/image2image/image-synthesis` (task) | `wan2.5-i2i-preview` |
| `POST /v1/videos`, `GET /v1/videos/{id}`, `GET /v1/videos/{id}/content` | every video model |
| `POST /api/v1/services/aigc/video-generation/video-synthesis` | every video model |
| `GET /api/v1/tasks/{id}` | video and image tasks |
| `POST /v1/audio/speech` | speech |
| `POST /v1/audio/transcriptions` | transcription |

The native DashScope paths are also served under `/byaiden_bailian/...` and accept the gateway token as `Authorization: Bearer` only.

Text requests go to `/compatible-mode/v1/chat/completions`, `/compatible-mode/v1/responses`, `/apps/anthropic/v1/messages` and `/compatible-mode/v1/embeddings` on the channel host, unchanged: vendor options such as `enable_thinking` or Claude `thinking` reach Bailian as sent, and new-api bills the usage Bailian reports.

### Images

OpenAI fields: `prompt`, `n`, `size` (`1024x1024` or `1024*1024`, or a preset where listed), `image` / `images` (URLs or data URLs; multipart uploads on edits), `response_format`, and the model's extra fields below. `parameters` takes any of them as a DashScope object.

| Models | Input images | `n` | `size` | Extra fields |
| --- | --- | --- | --- | --- |
| `qwen-image-3.5` | 0–10 | 1 / 1–6 | 512×512–2048×2048 px, ≤8:1 | `consistent_edit`, `force_rgba`, `prompt_extend`, `prompt_extend_mode`, `enable_thinking`, `watermark`, `seed` |
| `qwen-image-3.0-pro`, `qwen-image-3.0` | 0 to 3 | 1 to 6 | 512*512 to 2048*2048 pixels, up to 8:1 | `negative_prompt`, `prompt_extend`, `prompt_extend_mode` (`direct`, or `agent` for text to image), `enable_thinking`, `watermark`, `seed` |
| `qwen-image-2.1-pro` | 0 to 10 | 1 to 6 | as above | `prompt_extend`, `prompt_extend_mode`, `enable_thinking`, `watermark`, `seed` |
| `qwen-image-2.0-pro`, `qwen-image-2.0` and their dated versions | 0 to 3 | 1 to 6 | as above | `negative_prompt`, `prompt_extend`, `watermark`, `seed` |
| `z-image-turbo` | none | 1 | 512*512 to 2048*2048 pixels (Bailian default 1024*1536) | `prompt_extend` (default false; it changes the price), `seed` |
| `wan2.7-image-pro`, `wan2.7-image` | 0 to 9 | 1 to 4 (12 with `enable_sequential`) | `1K`, `2K` (`4K` on `wan2.7-image-pro` text to image) or up to 2048*2048 | `negative_prompt`, `prompt_extend`, `watermark`, `seed`, `enable_sequential`, `thinking_mode`, `bbox_list`, `color_palette` |
| `wan2.6-image` (image editing) | 1 to 4, required | 1 to 4 | `1K`, `2K`, or 768*768 to 2048*2048 pixels, up to 4:1 | `negative_prompt`, `prompt_extend`, `watermark`, `seed` |
| `wan2.6-t2i`, `wan2.5-t2i-preview` | none | 1 to 4 | about 1280*1280 to 1440*1440 pixels (for example 1280*1280, 1696*960), up to 4:1 | `negative_prompt`, `prompt_extend`, `watermark`, `seed` |
| `wan2.5-i2i-preview` | 1 to 3, required | 1 to 4 | 768*768 to 1280*1280 pixels, up to 4:1 | `negative_prompt`, `prompt_extend`, `watermark`, `seed` |

- `n` defaults to 1 and is always sent (Bailian's own default is 4 for the Wan 2.6 and 2.5 models). Masks, streaming and Wan 2.6 interleaved text-and-image output (`enable_interleave`) are rejected.
- Most models answer synchronously. The Wan 2.5 previews run as Bailian tasks (so do `wan2.6-image` and `wan2.6-t2i` on the image-generation path); the OpenAI endpoints wait for the task and answer with the images.
- For other models the gateway returns the Bailian image links (valid for 24 hours), or base64 with `response_format: b64_json`.

#### Qwen-Image 3.5

Use a Beijing workspace. `/v1/images/generations`, `/v1/images/edits` (including multipart) and native synchronous calls return one Base64 image. Omit `response_format` or use `b64_json`. Supply up to ten references in order, 10 MB each. For continuous editing send the previous RGB result as a billed input with `consistent_edit=true`. For transparency use `force_rgba=true`. These switches are mutually exclusive. Edits accept `agent` and reject negative prompts.

For multiple outputs use `POST /v1/tasks/byaiden_bailian` or `POST /byaiden_bailian/api/v1/services/aigc/image-generation/generation` with this body.

```json
{"model":"qwen-image-3.5","input":{"messages":[{"role":"user","content":[{"text":"transparent leaf"}]}]},"parameters":{"n":2,"force_rgba":true,"size":"1024*1024"}}
```

Poll `GET /v1/tasks/TASK_ID` and download `/v1/tasks/TASK_ID/artifacts/image-1/content` with the same account within 24 hours. Indexes start at 1. Install and price the same version on both gateways. Beijing charges CNY 0.05 per input and 0.08 per output up to 2,250,000 pixels or 0.16 above. Automatic size reserves 2K and settles on actual images and reported usage.

[API](https://help.aliyun.com/zh/model-studio/qwen-image-generation-and-editing-api-reference) · [CNY](https://help.aliyun.com/zh/model-studio/qwen-image-3-5)

### Video

OpenAI fields: `prompt`, `seconds`, `size` (`832x480`, `1280x720`, `1920x1080` and their portrait, square, 4:3 and 3:4 forms) or `resolution` (`480P`, `720P`, `1080P`) with `ratio`, `input_reference` / `image` / `images` (URLs, data URLs or multipart uploads), `audio_url`, `negative_prompt`, `watermark`, `seed`, `prompt_extend`, `audio`, `shot_type`, `media`, and for HappyWan `reference_task_type`, `return_last_frame`, `output_format`. `metadata.input` and `metadata.parameters` take the DashScope objects. Fields a model does not take are rejected.

| Models | Input | Resolutions | Seconds | Aspect ratio | Extra fields |
| --- | --- | --- | --- | --- | --- |
| `happywan`, `happywan-prime`, `happywan-prime-us` | prompt (up to 25,000 characters) and/or `media`; images become first and last frame | 480P, 720P, 1080P | 2 to 45, or -1 (the model picks) | `adaptive` (default), `21:9`, `16:9`, `4:3`, `1:1`, `3:4`, `9:16` | `reference_task_type`, `audio`, `return_last_frame`, `output_format`, `watermark` |
| `wan3.0-video`, `wan3.0-video-prime` | prompt; images become first and last frame; `media` for references | 480P, 720P, 1080P | 2 to 30, or -1 (the model picks) | `16:9`, `9:16`, `1:1`, `4:3`, `3:4`, `21:9`, `adaptive` (default) | `prompt_extend`, `audio`, `shot_type`, `negative_prompt` |
| `happyhorse-1.1-t2v`, `happyhorse-1.1-r2v` | prompt; r2v: 1 to 9 reference images | 480P, 720P, 1080P | 3 to 15 | nine ratios, `16:9` default | none |
| `happyhorse-1.1-i2v` | one first-frame image | 480P, 720P, 1080P | 3 to 15 | from the image | none |
| `wan2.7-t2v` and its dated versions | prompt (required), `audio_url` | 720P, 1080P | 2 to 15 | `16:9` (default), `9:16`, `1:1`, `4:3`, `3:4` | `negative_prompt`, `prompt_extend` |
| `wan2.7-i2v` and its dated version | first frame (first image), last frame (second image), driving audio (`audio_url`); or `media` with `first_clip` | 720P, 1080P | 2 to 15 | from the input | `negative_prompt`, `prompt_extend` |
| `wan2.6-t2v` | prompt (required), `audio_url` | 720P, 1080P | 2 to 15 | `16:9`, `9:16`, `1:1`, `4:3`, `3:4`, sent as Bailian's pixel `size` | `negative_prompt`, `prompt_extend`, `shot_type` |
| `wan2.5-t2v-preview` | prompt (required), `audio_url` | 480P (`16:9`, `9:16`, `1:1`), 720P, 1080P | 5 or 10 | as above | `negative_prompt`, `prompt_extend` |
| `wan2.6-i2v`, `wan2.6-i2v-flash` | one first-frame image (`img_url`), prompt, `audio_url` | 720P, 1080P | 2 to 15 | from the image | `negative_prompt`, `prompt_extend`, `shot_type`; flash also `audio` (default true; it changes the price) |
| `wan2.5-i2v-preview` | one first-frame image, prompt, `audio_url` | 480P, 720P, 1080P | 5 or 10 | from the image | `negative_prompt`, `prompt_extend` |

- Defaults that change the price are sent explicitly: 1080P, 5 seconds, and `audio: true` on `wan2.6-i2v-flash`. The aspect ratio of an OpenAI `size` is used only by models that take a ratio.
- Downloads go through `GET /v1/videos/{id}/content`; the plugin asks Bailian for a fresh signed link each time.

### HappyWan

HappyWan does text to video, first and/or last frame to video, reference to video (images, videos and audio referred to as image 1, video 1, audio 1 in the prompt), video editing and video extension. `media` entries are `{"type": ..., "url": ...}` with URLs, data URLs (images and audio) or `oss://` uploads:

| `media` type | Count |
| --- | --- |
| `first_frame`, `last_frame` | 1 each; not with any `reference_*` |
| `reference_image` | up to 50 |
| `reference_video` | up to 10, 2 to 45 seconds each, 45 seconds in total |
| `reference_audio` | up to 10, 2 to 45 seconds each, 45 seconds in total |

| `reference_task_type` | Needs | Rules |
| --- | --- | --- |
| `auto` (default) | anything | the only type for text and first / last frame requests |
| `reference` | reference media | none |
| `edit` | a `reference_video` (images and audio may join) | `ratio` `adaptive`; `seconds` -1 (sent by default for edits) |
| `extend` | `reference_video` only | `ratio` `adaptive` (sent by default); `seconds` is the length of the extension, or of the whole clip when extending both ways |

- Requests breaking these rules are refused before anything is sent or billed. Defaults sent: 1080P, ratio `adaptive`, 5 seconds (-1 for edits). Bailian's defaults for the rest: `audio` true (same price), `watermark` false, `output_format` `mp4`.
- `return_last_frame: true` adds a JPEG of the last frame: on the DashScope query route `output.last_frame_url` is the gateway's download link (artifact `last_frame`), never Bailian's own.
- `size` picks resolution and ratio (`854x480`, `1280x720`, `1920x1080`, `1440x1440` and the other sizes of Bailian's table); for edits and extensions only the resolution of a `size` is used.

### Speech and transcription

Speech: `input`, `voice`, `response_format` (`mp3` default, `wav`, `pcm`, `opus`), `speed` (0.5 to 2.0), `instructions`, and in `metadata` the Qwen-Audio options `sample_rate` (24000 by default), `volume`, `pitch`, `bit_rate`, `seed`, `language_hints`, `enable_ssml`, `hot_fix`, `enable_aigc_tag`, `aigc_propagator`, `aigc_propagate_id`. The plugin asks Bailian for its audio stream and returns the audio bytes; `stream_format: "sse"` returns OpenAI `speech.audio.delta` events instead.

Transcription: multipart `file` (mp3, wav, m4a, ogg, opus, flac, aac, amr, webm; the format comes from the file name or type), optional `language`, `response_format` `json` (default) or `verbose_json`. Audio up to 5 minutes.

## Billing

The expressions below use the Bailian pay-as-you-go list prices for mainland China as plain CNY numbers, for sites that sell 1 USD of quota for 1 CNY. If your site bills in real USD, divide each expression by your rate (for example `/ 7`). Multiply by your margin as needed.

Text and embeddings: price the models as on any OpenAI-compatible channel (model ratio and completion ratio, or an expression on `p` and `c`). new-api bills the tokens Bailian reports, including streams.

Images and video are billed as tasks from these usage facts: `image_count` (images delivered); for Qwen-Image 3.0 also `output_image_type` (`qima_output_1k` or `qima_output_2k`) and `input_image_count`; for Z-Image `prompt_extend`; for video `seconds` and `resolution`, and `audio` for `wan2.6-i2v-flash`; for HappyWan `output_seconds`, `input_video_seconds` and `resolution` (see HappyWan billing). The submission reserves the requested amount and settles on the usage Bailian reports (Wan 3.0 bills input video seconds plus output seconds). Use the expression billing mode:

| Model | Expression (CNY list price numbers) |
| --- | --- |
| `wan2.7-image`, `qwen-image-2.0`, `qwen-image-2.0-2026-03-03`, `wan2.6-image`, `wan2.6-t2i`, `wan2.5-t2i-preview`, `wan2.5-i2i-preview` | `tier("base", u("image_count") * 0.2)` |
| `qwen-image-2.1-pro` | `tier("base", u("image_count") * 0.25)` |
| `wan2.7-image-pro`, `qwen-image-2.0-pro` and its dated versions | `tier("base", u("image_count") * 0.5)` |
| `qwen-image-3.5` | `u("output_image_type") == "qima_output_2k" ? tier("2K", u("image_count") * 0.16 + u("input_image_count") * 0.05) : tier("1K", u("image_count") * 0.08 + u("input_image_count") * 0.05)` |
| `qwen-image-3.0-pro` | `u("output_image_type") == "qima_output_2k" ? tier("2K", u("image_count") * 0.5 + u("input_image_count") * 0.02) : tier("1K", u("image_count") * 0.25 + u("input_image_count") * 0.02)` |
| `qwen-image-3.0` | `tier("base", u("image_count") * 0.18 + u("input_image_count") * 0.02)` |
| `z-image-turbo` | `u("prompt_extend") == true ? tier("prompt_extend", u("image_count") * 0.2) : tier("base", u("image_count") * 0.1)` |
| `happywan` | `u("resolution") == "1080P" ? tier("1080P", u("output_seconds") * 1.2 + u("input_video_seconds") * 1.2) : u("resolution") == "720P" ? tier("720P", u("output_seconds") * 0.6 + u("input_video_seconds") * 0.6) : tier("480P", u("output_seconds") * 0.3 + u("input_video_seconds") * 0.3)` |
| `happywan-prime` | `u("resolution") == "1080P" ? tier("1080P", u("output_seconds") * 1.8 + u("input_video_seconds") * 1.08) : u("resolution") == "720P" ? tier("720P", u("output_seconds") * 0.9 + u("input_video_seconds") * 0.54) : tier("480P", u("output_seconds") * 0.45 + u("input_video_seconds") * 0.27)` |
| `wan3.0-video` | `u("resolution") == "1080P" ? tier("1080P", u("seconds") * 1.2) : u("resolution") == "720P" ? tier("720P", u("seconds") * 0.6) : tier("480P", u("seconds") * 0.3)` |
| `wan3.0-video-prime` | `u("resolution") == "1080P" ? tier("1080P", u("seconds") * 1.8) : u("resolution") == "720P" ? tier("720P", u("seconds") * 0.9) : tier("480P", u("seconds") * 0.45)` |
| `happyhorse-1.1-t2v`, `happyhorse-1.1-i2v`, `happyhorse-1.1-r2v` | `u("resolution") == "1080P" ? tier("1080P", u("seconds") * 1.2) : u("resolution") == "720P" ? tier("720P", u("seconds") * 0.9) : tier("480P", u("seconds") * 0.45)` |
| `wan2.7-t2v`, `wan2.7-i2v` and their dated versions, `wan2.6-t2v`, `wan2.6-i2v` | `u("resolution") == "1080P" ? tier("1080P", u("seconds") * 1) : tier("720P", u("seconds") * 0.6)` |
| `wan2.6-i2v-flash` | `u("audio") == true && u("resolution") == "1080P" ? tier("1080P audio", u("seconds") * 0.5) : u("audio") == true && u("resolution") == "720P" ? tier("720P audio", u("seconds") * 0.3) : u("audio") == false && u("resolution") == "1080P" ? tier("1080P silent", u("seconds") * 0.25) : tier("720P silent", u("seconds") * 0.15)` |
| `wan2.5-t2v-preview`, `wan2.5-i2v-preview` | `u("resolution") == "1080P" ? tier("1080P", u("seconds") * 1) : u("resolution") == "720P" ? tier("720P", u("seconds") * 0.6) : tier("480P", u("seconds") * 0.3)` |

`wan3.0-video` is listed at its regular price; Bailian may run time-limited discounts. Each expression above shows as a price table on the model page (per resolution, per output tier, or per `prompt_extend` / `audio` value).

### HappyWan billing

Bailian bills HappyWan per second: the input video seconds (reference videos, the video being edited or extended) times the input price plus the output video seconds times the output price, both prices chosen by the OUTPUT resolution. Failed tasks are free. The plugin reports `output_seconds` and `input_video_seconds` (Bailian's exact `usage.output_video_duration` and `usage.input_video_duration`, fractions included) and `resolution`.

| Model | 480P output / input | 720P output / input | 1080P output / input |
| --- | --- | --- | --- |
| `happywan` | CNY 0.3 / 0.3 per second | CNY 0.6 / 0.6 | CNY 1.2 / 1.2 |
| `happywan-prime` | CNY 0.45 / 0.27 | CNY 0.9 / 0.54 | CNY 1.8 / 1.08 |
| `happywan-prime-us` (US Virginia, USD) | USD 0.068 / 0.0408 | USD 0.14 / 0.084 | USD 0.28 / 0.168 |

`happywan-prime-us` is priced by Bailian in US dollars. Its expression below uses those USD numbers as they are: on a site that sells 1 USD of quota for 1 CNY, multiply each number by your CNY-per-USD rate (for example 7.2) to charge the same as the CNY-priced models; on a real-USD site use it unchanged.

| Model | Expression |
| --- | --- |
| `happywan-prime-us` | `u("resolution") == "1080P" ? tier("1080P", u("output_seconds") * 0.28 + u("input_video_seconds") * 0.168) : u("resolution") == "720P" ? tier("720P", u("output_seconds") * 0.14 + u("input_video_seconds") * 0.084) : tier("480P", u("output_seconds") * 0.068 + u("input_video_seconds") * 0.0408)` |

The submission reserves the requested seconds; smart duration (`seconds: -1`, and every edit) reserves 45 output seconds, and any `reference_video` reserves 45 input seconds (the most Bailian accepts). Both settle to Bailian's reported seconds when the task finishes, and the difference is refunded. Each HappyWan expression shows as a three-row price table (one row per resolution, output and input video unit prices).


Speech and transcription are billed by new-api as ordinary requests, so their expressions give the price per million units of `p`, again as CNY numbers:

| Model | Expression | Unit of `p` |
| --- | --- | --- |
| `qwen-audio-3.0-tts-plus` | `tier("base", p * 280)` | characters of `input` |
| `qwen-audio-3.0-tts-flash` | `tier("base", p * 200)` | characters of `input` |
| `qwen-audio-3.0-asr-flash` | `tier("base", p * 220)` | seconds of audio, rounded up |

The OpenAI routes keep host pricing per input code point. Plus and Flash use CNY 280 and 200 per million for Chinese text, or 140 and 100 for ASCII. Mixed text can cost more than the vendor bill. Speech consumes upstream SSE and normally returns audio bytes. Add `"stream":true,"stream_format":"sse"` to receive `speech.audio.delta` and `speech.audio.done`. A streaming host can read the final character count, so the Chinese estimate can double-count the character weighting. Use native speech for exact usage. Transcription uses CNY 220 per million seconds.

### DashScope audio in Beijing

Install the same version on both gateways. Use type 61 in Bailian mode on the middle gateway and bind the plugin to type 60 on the outer gateway. Set these model defaults on both. Route the three original OpenAI audio names via a separate outer type 1 channel. Both clients and DashScope use original IDs. The `-native` names select channels and prices only. Model fetch adds audio defaults on the Beijing DashScope host and on Beijing workspace hosts. Listing does not prove access.

| Billing name | Beijing CNY expression | Unit |
| --- | --- | --- |
| `qwen-audio-3.0-tts-plus-native` | `tier("base", u("characters") * 0.00014)` | character |
| `qwen-audio-3.0-tts-flash-native` | `tier("base", u("characters") * 0.0001)` | character |
| `qwen-audio-3.0-asr-flash-native` | `tier("base", u("seconds") * 0.00022)` | second |
| `fun-asr` | `tier("base", u("seconds") * 0.00022)` | second |
| `paraformer-v2` | `tier("base", u("seconds") * 0.00008)` | second |

One `credit` represents one billed character or second because the host limits `count` to 128 and `second` to 3600 by default. Speech holds two characters per code point and settles on `usage.characters`. Short ASR accepts one public URL or audio Data URI, holds 300 seconds and settles on `usage.duration`. The model selects ASR on the shared image path. Use gateway Bearer authentication and JSON. Download the relative `output.audio.url` with the same account within the signed lifetime, normally 24 hours. The native routes do not relay SSE. Audio and transcript downloads require recognized paths on `dashscope-result-bj.oss-cn-beijing.aliyuncs.com`. Actual vendor result URLs have not been tested.

For asynchronous transcription substitute `paraformer-v2` if needed. Submit one public recording on track zero, up to 2 GB and 12 hours. The hold is 43200 seconds. Replace TASK_ID with `output.task_id`. Read `output.results[0].transcripts[0].text` after success. Both gateways round the task's `usage.duration` up to whole seconds. `content_duration_in_milliseconds` describes speech content only. A 12-second task with 3720 ms of speech bills 12 seconds on each gateway. Missing or invalid task duration never falls back to a speech estimate. Failure releases the hold. Only recognized signed paths on the Beijing result host are accepted. Avoid callbacks and authentication header overrides. Other regions, changed paths or expired links may prevent downloads. Keep host SSRF protection enabled. Singapore rates differ and Paraformer-v2 lists only Beijing.

The v1 host exposes the persisted snapshot to the presenter and keeps polling state private. Batch polling saves the verified task duration alongside the filtered transcript. Both gateways need the updated plugin. Polling mode applies to the whole plugin. With several pending tasks on a channel, the channel must support `GET /compatible-mode/v1/models` (Bailian) or `GET /v1/models` (gateway or relay). The host permits four additional reads per poll, including signed downloads. Larger groups can take extra rounds. A single transcript download is limited to 4 MiB.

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

Two gateways in a row: when another new-api forwards to this gateway through an ordinary OpenAI channel, only this gateway sees resolution and audio. The outer gateway handles `/v1/videos` with its Sora protocol and can price video only per second: use `tier("base", u("seconds") * X)` there, with X at the model's dearest resolution (and with audio for `wan2.6-i2v-flash`), and price images per image (`tier("base", fixed(X)) * image_count`). Per-resolution prices belong on this gateway.

## Example

```bash
curl https://your-gateway.example/v1/images/generations \
  -H "Authorization: Bearer ***" \
  -H "Content-Type: application/json" \
  -d '{"model": "z-image-turbo", "prompt": "An orange cat on a windowsill, line drawing", "size": "1024x1024"}'
```

```bash
curl https://your-gateway.example/v1/videos \
  -H "Authorization: Bearer ***" \
  -H "Content-Type: application/json" \
  -d '{"model": "wan2.6-i2v-flash", "prompt": "The cat blinks", "image": "https://example.com/cat.png", "seconds": "2", "size": "1280x720", "audio": false}'
```

Poll `GET /v1/videos/TASK_ID` until `status` is `completed`, then download `GET /v1/videos/TASK_ID/content`.

HappyWan, extending a video by 3 seconds at 720P (DashScope body as `metadata`, or the same body on `POST /api/v1/services/aigc/video-generation/video-synthesis`):

```bash
curl https://your-gateway.example/v1/videos \
  -H "Authorization: Bearer ***" \
  -H "Content-Type: application/json" \
  -d '{"model": "happywan", "prompt": "Extend video 1: the baker carries the bread to the oven", "seconds": "3", "resolution": "720P", "reference_task_type": "extend", "media": [{"type": "reference_video", "url": "https://example.com/clip.mp4"}]}'
```

```bash
curl https://your-gateway.example/v1/audio/speech \
  -H "Authorization: Bearer ***" \
  -H "Content-Type: application/json" \
  -d '{"model": "qwen-audio-3.0-tts-plus", "input": "你好，欢迎使用百炼。", "voice": "longanhuan_v3.6"}' \
  -o speech.mp3
```

## Through another New API gateway

When one gateway (outer) forwards to another one (middle) that holds the Bailian channel, install this plugin on both:

- Middle gateway: the Task Plugin channel from Channel setup, with its own task prices.
- Outer gateway: a **New API** channel (type 60) with the middle gateway's address as Base URL, one of its tokens as key, and this plugin picked under upstream task plugins. Add the image and video models to the channel.

The outer plugin then sends image and video tasks to the middle gateway's Bailian routes under `/byaiden_bailian/...` with `Authorization: Bearer` and the token (no Bailian key), and polls `/byaiden_bailian/api/v1/tasks/{id}` there. The middle gateway's replies keep Bailian's `usage`, so the outer gateway reserves and settles on the same facts (`image_count`, `output_image_type`, `input_image_count`, `prompt_extend`, `seconds`, `resolution`, `audio`, `output_seconds`, `input_video_seconds`): price the outer gateway with the expressions from Billing at your own margin, per resolution included. Text, embeddings, speech and transcription go through the New API channel as ordinary requests, unchanged.

Limits: video downloads use the middle gateway's signed link, so its server address (System Settings) must be reachable from the outer gateway; except for Qwen-Image 3.5, image links are Bailian's own. Both gateways need a new-api release that lists task plugins on New API channels.

## Limits

- Not served: realtime voice (`qwen-audio-3.0-realtime-plus`, a WebSocket protocol of its own) and the decision model (`decision-model-preview`, a `/systemone` endpoint with no OpenAI equivalent). Use Bailian directly for them.
- Not included: Qwen-Image 1.x (`qwen-image`, `qwen-image-plus`, `qwen-image-max`, `qwen-image-edit`, `qwen-image-edit-plus`, `qwen-image-edit-max` and their dated versions), which Bailian took offline on 2026-10-10 (they answer "Model not exist"; Bailian recommends `qwen-image-3.0`); the Wan `-us` model variants, which the current Bailian documentation no longer lists (US Virginia workspaces use the plain model names; `happywan-prime-us` is the exception and is included); Wan 2.2 and older.
- Image generation is not idempotent: a client retry generates and bills again. The gateway waits up to `TASK_PLUGIN_PROTOCOL_TIMEOUT_SECONDS` (600 seconds by default) for an image.
- Bailian result links expire after 24 hours and task ids after 24 hours; download results promptly.
- Requests that Bailian rejects, and image or video tasks that fail, are not billed. Video tasks are billed when submitted and settled when they finish.
- `callback_url`, masks and fields that Bailian does not document for the model are rejected with an error instead of being dropped.

New API artifact downloads use the middle gateway’s `/v1/tasks/{id}/artifacts/{key}/content` endpoint with Bearer authentication; vendor CDN requests remain credentialless.
