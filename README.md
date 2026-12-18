# social-media-specs

Up-to-date social media character limits, media specifications, platform counting rules, and a **zero-dependency TypeScript post validator** — maintained by [Zumpo](https://zumpo.io/platforms).

- **Machine-readable dataset** in [`data/specs.json`](./data/specs.json) covering 17 social, video, messaging, and local publishing platforms
- **Exact platform counting rules**:
  - **X (Twitter)**: every `http://` or `https://` URL counts as `23` characters (`t.co` wrapping) + automatic URL link-tax cost warning (`$0.015` plain vs `$0.200` with URL)
  - **Bluesky**: Unicode grapheme cluster counting via `Intl.Segmenter` (AT Protocol 300-grapheme limit)
  - **Mastodon**: shared 500-character budget across `text` + `spoilerText` (content warning)
- **Zero runtime dependencies**: works in Node.js 20+, browsers, Cloudflare Workers, Deno, and Bun
- **100% parity** with the interactive developer tools at [zumpo.io/tools](https://zumpo.io/tools) and the platform reference at [zumpo.io/platforms](https://zumpo.io/platforms)

---

## Platform Comparison Table

| Platform | Text Limit | Counting Rule | Max Images (Size & Formats) | Video (Size, Duration & Formats) | Carousel | Docs | Polls / Threads / Alt Text | API Guide |
| --- | ---: | --- | --- | --- | --- | --- | --- | --- |
| **Instagram** | 2,200 | UTF-16 (folds ~125) | 10 · 8 MB · JPEG, PNG | 49 MB · 3 s–15 min · MP4, MOV, WEBM | 10 (mixed) | — | Polls, Alt (1,000) | [Instagram API](https://zumpo.io/instagram-api) |
| **X (Twitter)** | 280 | `t.co` URL = 23 | 4 · 5 MB · JPEG, PNG, WEBP | 49 MB · 0.5 s–2 min 20 s · MP4, MOV | 4 (images) | — | Polls, Threads, Alt (1,000) | [X (Twitter) API](https://zumpo.io/twitter-api) |
| **LinkedIn** | 3,000 | UTF-16 (folds ~210) | 20 · 8 MB · JPEG, PNG | 49 MB · 3 s–10 min · MP4, MOV | 20 (images) | PDF (49 MB) | Polls, Alt (4,086) | [LinkedIn API](https://zumpo.io/linkedin-api) |
| **TikTok** | 2,200 | UTF-16 (folds ~150) | 35 · 20 MB · JPEG, PNG, WEBP | 49 MB · up to 10 min · MP4, MOV, WEBM | 35 (images) | — | — | [TikTok API](https://zumpo.io/tiktok-api) |
| **YouTube** | 5,000 | UTF-16 (description) | — | 49 MB · 1 s–15 min · MP4 | — | — | — | [YouTube API](https://zumpo.io/youtube-api) |
| **Threads** | 500 | UTF-16 | 20 · 8 MB · JPEG | 49 MB · up to 5 min · MP4, MOV, WEBM | 20 (mixed) | — | Polls, Threads, Alt (1,000) | [Threads API](https://zumpo.io/threads-api) |
| **Bluesky** | 300 | Graphemes (`Intl.Segmenter`) | 4 · 2 MB · JPEG, PNG, WEBP, GIF | 49 MB · up to 3 min · MP4 | 4 (images) | — | Threads, Alt | [Bluesky API](https://zumpo.io/bluesky-api) |
| **Mastodon** | 500 | `text + spoilerText` | 4 · 8 MB · JPEG | 48.9 MB (`48,999,999 B`) · up to 60 min · MP4, MOV, WEBM | — | — | Polls, Alt | [Mastodon API](https://zumpo.io/mastodon-api) |
| **Facebook** | 5,000 | UTF-16 | 10 · 4 MB · JPEG | 49 MB · 1 s–60 min · MP4, MOV | 10 (images) | — | Alt | [Facebook API](https://zumpo.io/facebook-api) |
| **Pinterest** | 800 | UTF-16 | 5 · 32 MB · JPEG, PNG, WEBP, GIF | 49 MB · 4 s–15 min · MP4, MOV | 5 (images) | — | Alt (500) | [Pinterest API](https://zumpo.io/pinterest-api) |
| **Reddit** | 40,000 | UTF-16 | — | 49 MB · 1 s–15 min · MP4 | — | — | — | [Reddit API](https://zumpo.io/reddit-api) |
| **Snapchat** | 160 | UTF-16 | 1 · 20 MB · JPEG, PNG | 500 MB · 5 s–60 s · MP4 (`9:16`) | — | — | — | [Snapchat API](https://zumpo.io/snapchat-api) |
| **Telegram** | 4,096 | UTF-16 | 10 · 10 MB · JPEG | 49 MB · up to 60 min · MP4 | 10 (mixed) | PDF, ZIP, any (49 MB) | — | [Telegram API](https://zumpo.io/telegram-api) |
| **Google Business Profile** | 1,500 | UTF-16 | 1 · 5 MB · JPEG, PNG, WEBP | — | — | — | — | [Google Business Profile API](https://zumpo.io/google-business-profile-api) |
| **Discord** | 2,000 | UTF-16 | 10 · 10.4 MB · JPEG, PNG, GIF, WEBP | 10.4 MB · up to 60 min · MP4, MOV, WEBM | 10 (mixed) | — | Polls, Alt | [Discord API](https://zumpo.io/discord-api) |
| **Slack** | 40,000 | UTF-16 | — | — | — | — | — | [Slack API](https://zumpo.io/slack-api) |
| **WhatsApp** | 4,096 | UTF-16 | — | — | — | — | — | [WhatsApp API](https://zumpo.io/whatsapp-api) |

> **X (Twitter) API URL Link-Tax Note:** X bills `Post: Create` at **$0.015/post** and `Post: Create (with URL)` at **$0.200/post** — more than a 13x cost increase when a post contains a URL or domain-like token. `validatePost()` flags this automatically with a `x_url_link_tax` billing warning.

> **Required Platform Options:** Some platforms require extra target parameters when publishing via API: TikTok (`mode`), YouTube (`categoryId`, `privacyStatus`, `madeForKids`), Pinterest (`boardId`), Reddit (`subreddit`, `title`, `kind`), and WhatsApp (`recipient`).

---

## Installation

```bash
npm install @zumpo/social-media-specs
```

Or consume the raw JSON dataset directly from [`data/specs.json`](./data/specs.json):

```ts
import specs from '@zumpo/social-media-specs/specs.json' with { type: 'json' };
```

---

## Usage

### Validate a post across multiple platforms

```ts
import { validatePost } from '@zumpo/social-media-specs';

const report = validatePost({
  text: 'Shipping our new multi-platform publishing workflow today: https://zumpo.io/tools',
  platforms: ['twitter', 'bluesky', 'linkedin', 'instagram'],
  media: [
    {
      kind: 'image',
      mimeType: 'image/jpeg',
      sizeBytes: 1_800_000,
      altText: 'Architecture diagram showing unified multi-platform post publishing',
    },
  ],
});

console.log(report.valid); // true
for (const item of report.results) {
  console.log(item.platform, `${item.length}/${item.maxLength}`, item.errors, item.warnings);
}
// twitter warns: x_url_link_tax ("Post contains a URL or domain-like token. X API bills URL posts at $0.200/post instead of $0.015/post (>13x surcharge).")
```

### Measure platform-accurate text length

```ts
import { countPlatformLength } from '@zumpo/social-media-specs';

// X (Twitter): every http/https URL counts as 23 characters
countPlatformLength(
  'twitter',
  'Read the guide: https://zumpo.io/platforms/twitter-api?utm_source=oss',
); // 39

// Bluesky: grapheme clusters (not UTF-16 code units)
countPlatformLength('bluesky', '👨‍👩‍👧‍👦'); // 1 (vs 11 UTF-16 code units)

// Mastodon: text + spoilerText share one 500-character budget
countPlatformLength('mastodon', 'Spoiler body', {
  spoilerText: 'CW: release notes',
}); // 29
```

### Look up specifications directly

```ts
import { PLATFORM_SPECS, getPlatformSpec } from '@zumpo/social-media-specs';

const ig = PLATFORM_SPECS.instagram;
console.log(ig.carousel); // { maxItems: 10, mixedMedia: true }
console.log(ig.story?.video?.maxDurationSec); // 60

// Accepts canonical slugs or common aliases like "x" and "gbp"
const xSpec = getPlatformSpec('x');
console.log(xSpec?.billing?.tariffs.post_create_with_url.unitCostUsd); // "0.200000"
```

---

## Development & Verification

Zero external dependencies are required to run tests or typecheck:

```bash
npm run typecheck
npm run build
npm test
```

---

## Publishing Across All 17 Platforms with Zumpo

Need to actually publish, schedule, and manage posts across these platforms through one unified API instead of maintaining 17 separate SDKs and OAuth flows?

- **Interactive web tools** (Post Spec Validator, Aspect Ratio Calculator, Social Post Preview, and more): [zumpo.io/tools](https://zumpo.io/tools)
- **Full platform guides & OAuth scopes**: [zumpo.io/platforms](https://zumpo.io/platforms)
- **TypeScript SDK**: [`@zumpo/sdk`](https://www.npmjs.com/package/@zumpo/sdk) — **first 2 connected accounts are free permanently** (live X publishing is billed separately at X's metered per-post tariffs).

---

## License

[MIT](./LICENSE) — Copyright (c) 2026 Zumpo.
