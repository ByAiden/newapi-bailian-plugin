---
changelogVersion: 1
plugin: byaiden_bailian
version: 1.8.0
locale: "en"
translations:
  zh-CN: CHANGELOG.zh-CN.md
---

# Changelog

## [1.8.0]

### Fixed

- Fetch models now returns only routable model IDs that the upstream catalog returned across all pages.
- Removed automatic pay-as-you-go, regional, image, video, speech and task-model appends. Declared models remain available for channel selection and manual routing.