export const PLATFORM_IDS = [
  'instagram',
  'twitter',
  'linkedin',
  'tiktok',
  'youtube',
  'threads',
  'bluesky',
  'mastodon',
  'facebook',
  'pinterest',
  'reddit',
  'snapchat',
  'telegram',
  'google_business',
  'discord',
  'slack',
  'whatsapp',
] as const;

export type PlatformId = (typeof PLATFORM_IDS)[number];

export type PlatformCategory = 'social' | 'video' | 'messaging' | 'local';

export type TextCountingRule = 'utf16' | 'twitter_tco' | 'graphemes' | 'text_plus_spoiler';

export interface TextSpec {
  readonly maxLength: number;
  readonly countingRule: TextCountingRule;
  readonly urlWeightedLength: number | null;
  readonly foldLength: number | null;
  readonly includesSpoilerText: boolean;
  readonly notes: string | null;
}

export interface ImageMediaSpec {
  readonly maxCount: number;
  readonly formats: readonly string[];
  readonly maxBytes: number;
  readonly recommendedAspectRatios: readonly string[];
}

export interface VideoMediaSpec {
  readonly maxCount: number;
  readonly formats: readonly string[];
  readonly maxBytes: number;
  readonly minDurationSec: number;
  readonly maxDurationSec: number;
  readonly recommendedAspectRatios: readonly string[];
}

export interface DocumentMediaSpec {
  readonly maxCount: number;
  readonly formats: readonly string[];
  readonly maxBytes: number;
}

export interface CarouselSpec {
  readonly maxItems: number;
  readonly mixedMedia: boolean;
}

export interface StorySpec {
  readonly image: ImageMediaSpec | null;
  readonly video: VideoMediaSpec | null;
}

export interface ContentTypesSpec {
  readonly default: string;
  readonly explicit: readonly string[];
  readonly singleVideoDefaultsToReels: boolean;
}

export interface PlatformFeatures {
  readonly polls: boolean;
  readonly threads: boolean;
  readonly altText: boolean;
  readonly altTextMaxLength: number | null;
}

export interface XTariffEntry {
  readonly unitCostMicros: number;
  readonly unitCostUsd: string;
}

export interface PlatformBillingSpec {
  readonly metered: boolean;
  readonly currency: 'USD';
  readonly tariffs: Readonly<{
    readonly post_create: XTariffEntry;
    readonly post_create_with_url: XTariffEntry;
  }>;
  readonly note: string;
}

export interface PlatformSpec {
  readonly id: PlatformId;
  readonly name: string;
  readonly category: PlatformCategory;
  readonly guideUrl: string;
  readonly text: TextSpec;
  readonly textOnlyAllowed: boolean;
  readonly image: ImageMediaSpec | null;
  readonly video: VideoMediaSpec | null;
  readonly document: DocumentMediaSpec | null;
  readonly carousel: CarouselSpec | null;
  readonly story: StorySpec | null;
  readonly contentTypes: ContentTypesSpec | null;
  readonly nativeScheduling: boolean;
  readonly requiredOptions: readonly string[];
  readonly features: PlatformFeatures;
  readonly billing: PlatformBillingSpec | null;
}

export const PLATFORM_SPECS: Readonly<Record<PlatformId, PlatformSpec>> = {
  instagram: {
    id: 'instagram',
    name: 'Instagram',
    category: 'social',
    guideUrl: 'https://zumpo.io/instagram-api',
    text: {
      maxLength: 2200,
      countingRule: 'utf16',
      urlWeightedLength: null,
      foldLength: 125,
      includesSpoilerText: false,
      notes: "Feed captions truncate after roughly 125 characters behind a 'more' fold.",
    },
    textOnlyAllowed: false,
    image: {
      maxCount: 10,
      formats: ['image/jpeg', 'image/png'],
      maxBytes: 8_000_000,
      recommendedAspectRatios: ['4:5', '1:1', '1.91:1'],
    },
    video: {
      maxCount: 1,
      formats: ['video/mp4', 'video/quicktime', 'video/webm'],
      maxBytes: 49_000_000,
      minDurationSec: 3,
      maxDurationSec: 900,
      recommendedAspectRatios: ['9:16', '4:5', '1:1'],
    },
    document: null,
    carousel: {
      maxItems: 10,
      mixedMedia: true,
    },
    story: {
      image: {
        maxCount: 1,
        formats: ['image/jpeg', 'image/png'],
        maxBytes: 8_000_000,
        recommendedAspectRatios: ['9:16'],
      },
      video: {
        maxCount: 1,
        formats: ['video/mp4', 'video/quicktime'],
        maxBytes: 49_000_000,
        minDurationSec: 3,
        maxDurationSec: 60,
        recommendedAspectRatios: ['9:16'],
      },
    },
    contentTypes: {
      default: 'feed',
      explicit: ['story', 'reels'],
      singleVideoDefaultsToReels: true,
    },
    nativeScheduling: false,
    requiredOptions: [],
    features: {
      polls: true,
      threads: false,
      altText: true,
      altTextMaxLength: 1000,
    },
    billing: null,
  },
  twitter: {
    id: 'twitter',
    name: 'X (Twitter)',
    category: 'social',
    guideUrl: 'https://zumpo.io/twitter-api',
    text: {
      maxLength: 280,
      countingRule: 'twitter_tco',
      urlWeightedLength: 23,
      foldLength: null,
      includesSpoilerText: false,
      notes:
        'Every http:// or https:// URL is wrapped via t.co and counts as 23 characters regardless of raw URL length.',
    },
    textOnlyAllowed: true,
    image: {
      maxCount: 4,
      formats: ['image/jpeg', 'image/png', 'image/webp'],
      maxBytes: 5_000_000,
      recommendedAspectRatios: ['16:9', '1:1'],
    },
    video: {
      maxCount: 1,
      formats: ['video/mp4', 'video/quicktime'],
      maxBytes: 49_000_000,
      minDurationSec: 0.5,
      maxDurationSec: 140,
      recommendedAspectRatios: ['16:9', '1:1', '9:16'],
    },
    document: null,
    carousel: {
      maxItems: 4,
      mixedMedia: false,
    },
    story: null,
    contentTypes: null,
    nativeScheduling: false,
    requiredOptions: [],
    features: {
      polls: true,
      threads: true,
      altText: true,
      altTextMaxLength: 1000,
    },
    billing: {
      metered: true,
      currency: 'USD',
      tariffs: {
        post_create: {
          unitCostMicros: 15_000,
          unitCostUsd: '0.015000',
        },
        post_create_with_url: {
          unitCostMicros: 200_000,
          unitCostUsd: '0.200000',
        },
      },
      note: 'X API bills posts containing URLs at $0.200/post compared to $0.015/post for plain posts (>13x surcharge).',
    },
  },
  linkedin: {
    id: 'linkedin',
    name: 'LinkedIn',
    category: 'social',
    guideUrl: 'https://zumpo.io/linkedin-api',
    text: {
      maxLength: 3000,
      countingRule: 'utf16',
      urlWeightedLength: null,
      foldLength: 210,
      includesSpoilerText: false,
      notes: "Feed posts collapse after roughly 210 characters behind a 'see more' fold.",
    },
    textOnlyAllowed: true,
    image: {
      maxCount: 20,
      formats: ['image/jpeg', 'image/png'],
      maxBytes: 8_000_000,
      recommendedAspectRatios: ['1:1', '4:5', '1.91:1'],
    },
    video: {
      maxCount: 1,
      formats: ['video/mp4', 'video/quicktime'],
      maxBytes: 49_000_000,
      minDurationSec: 3,
      maxDurationSec: 600,
      recommendedAspectRatios: ['16:9', '1:1', '4:5', '9:16'],
    },
    document: {
      maxCount: 1,
      formats: ['application/pdf'],
      maxBytes: 49_000_000,
    },
    carousel: {
      maxItems: 20,
      mixedMedia: false,
    },
    story: null,
    contentTypes: null,
    nativeScheduling: false,
    requiredOptions: [],
    features: {
      polls: true,
      threads: false,
      altText: true,
      altTextMaxLength: 4086,
    },
    billing: null,
  },
  tiktok: {
    id: 'tiktok',
    name: 'TikTok',
    category: 'video',
    guideUrl: 'https://zumpo.io/tiktok-api',
    text: {
      maxLength: 2200,
      countingRule: 'utf16',
      urlWeightedLength: null,
      foldLength: 150,
      includesSpoilerText: false,
      notes: 'Requires media attachment and platform option `mode`.',
    },
    textOnlyAllowed: false,
    image: {
      maxCount: 35,
      formats: ['image/jpeg', 'image/png', 'image/webp'],
      maxBytes: 20_000_000,
      recommendedAspectRatios: ['9:16', '4:5', '1:1'],
    },
    video: {
      maxCount: 1,
      formats: ['video/mp4', 'video/quicktime', 'video/webm'],
      maxBytes: 49_000_000,
      minDurationSec: 0.001,
      maxDurationSec: 600,
      recommendedAspectRatios: ['9:16'],
    },
    document: null,
    carousel: {
      maxItems: 35,
      mixedMedia: false,
    },
    story: null,
    contentTypes: null,
    nativeScheduling: false,
    requiredOptions: ['mode'],
    features: {
      polls: false,
      threads: false,
      altText: false,
      altTextMaxLength: null,
    },
    billing: null,
  },
  youtube: {
    id: 'youtube',
    name: 'YouTube',
    category: 'video',
    guideUrl: 'https://zumpo.io/youtube-api',
    text: {
      maxLength: 5000,
      countingRule: 'utf16',
      urlWeightedLength: null,
      foldLength: null,
      includesSpoilerText: false,
      notes:
        'Applies to video description. Requires one video attachment plus `categoryId`, `privacyStatus`, and `madeForKids` options.',
    },
    textOnlyAllowed: false,
    image: null,
    video: {
      maxCount: 1,
      formats: ['video/mp4'],
      maxBytes: 49_000_000,
      minDurationSec: 1,
      maxDurationSec: 900,
      recommendedAspectRatios: ['16:9', '9:16'],
    },
    document: null,
    carousel: null,
    story: null,
    contentTypes: null,
    nativeScheduling: true,
    requiredOptions: ['categoryId', 'privacyStatus', 'madeForKids'],
    features: {
      polls: false,
      threads: false,
      altText: false,
      altTextMaxLength: null,
    },
    billing: null,
  },
  threads: {
    id: 'threads',
    name: 'Threads',
    category: 'social',
    guideUrl: 'https://zumpo.io/threads-api',
    text: {
      maxLength: 500,
      countingRule: 'utf16',
      urlWeightedLength: null,
      foldLength: null,
      includesSpoilerText: false,
      notes: null,
    },
    textOnlyAllowed: true,
    image: {
      maxCount: 20,
      formats: ['image/jpeg'],
      maxBytes: 8_000_000,
      recommendedAspectRatios: ['4:5', '1:1', '9:16'],
    },
    video: {
      maxCount: 1,
      formats: ['video/mp4', 'video/quicktime', 'video/webm'],
      maxBytes: 49_000_000,
      minDurationSec: 0.001,
      maxDurationSec: 300,
      recommendedAspectRatios: ['9:16', '4:5', '1:1'],
    },
    document: null,
    carousel: {
      maxItems: 20,
      mixedMedia: true,
    },
    story: null,
    contentTypes: null,
    nativeScheduling: false,
    requiredOptions: [],
    features: {
      polls: true,
      threads: true,
      altText: true,
      altTextMaxLength: 1000,
    },
    billing: null,
  },
  bluesky: {
    id: 'bluesky',
    name: 'Bluesky',
    category: 'social',
    guideUrl: 'https://zumpo.io/bluesky-api',
    text: {
      maxLength: 300,
      countingRule: 'graphemes',
      urlWeightedLength: null,
      foldLength: null,
      includesSpoilerText: false,
      notes:
        'AT Protocol enforces a 300-grapheme cluster limit (measured with Unicode UAX #29 / Intl.Segmenter), not UTF-16 code units.',
    },
    textOnlyAllowed: true,
    image: {
      maxCount: 4,
      formats: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
      maxBytes: 2_000_000,
      recommendedAspectRatios: ['16:9', '1:1', '4:5'],
    },
    video: {
      maxCount: 1,
      formats: ['video/mp4'],
      maxBytes: 49_000_000,
      minDurationSec: 0.001,
      maxDurationSec: 180,
      recommendedAspectRatios: ['16:9', '9:16', '1:1'],
    },
    document: null,
    carousel: {
      maxItems: 4,
      mixedMedia: false,
    },
    story: null,
    contentTypes: null,
    nativeScheduling: false,
    requiredOptions: [],
    features: {
      polls: false,
      threads: true,
      altText: true,
      altTextMaxLength: null,
    },
    billing: null,
  },
  mastodon: {
    id: 'mastodon',
    name: 'Mastodon',
    category: 'social',
    guideUrl: 'https://zumpo.io/mastodon-api',
    text: {
      maxLength: 500,
      countingRule: 'text_plus_spoiler',
      urlWeightedLength: null,
      foldLength: null,
      includesSpoilerText: true,
      notes:
        'Default Mastodon instances enforce a shared 500-character budget across `text` + `spoilerText` (content warning).',
    },
    textOnlyAllowed: true,
    image: {
      maxCount: 4,
      formats: ['image/jpeg'],
      maxBytes: 8_000_000,
      recommendedAspectRatios: ['16:9', '1:1', '4:5'],
    },
    video: {
      maxCount: 1,
      formats: ['video/mp4', 'video/quicktime', 'video/webm'],
      maxBytes: 48_999_999,
      minDurationSec: 0.001,
      maxDurationSec: 3600,
      recommendedAspectRatios: ['16:9', '9:16', '1:1'],
    },
    document: null,
    carousel: null,
    story: null,
    contentTypes: null,
    nativeScheduling: true,
    requiredOptions: [],
    features: {
      polls: true,
      threads: false,
      altText: true,
      altTextMaxLength: null,
    },
    billing: null,
  },
  facebook: {
    id: 'facebook',
    name: 'Facebook',
    category: 'social',
    guideUrl: 'https://zumpo.io/facebook-api',
    text: {
      maxLength: 5000,
      countingRule: 'utf16',
      urlWeightedLength: null,
      foldLength: null,
      includesSpoilerText: false,
      notes: null,
    },
    textOnlyAllowed: true,
    image: {
      maxCount: 10,
      formats: ['image/jpeg'],
      maxBytes: 4_000_000,
      recommendedAspectRatios: ['1:1', '4:5', '1.91:1'],
    },
    video: {
      maxCount: 1,
      formats: ['video/mp4', 'video/quicktime'],
      maxBytes: 49_000_000,
      minDurationSec: 1,
      maxDurationSec: 3600,
      recommendedAspectRatios: ['16:9', '1:1', '9:16'],
    },
    document: null,
    carousel: {
      maxItems: 10,
      mixedMedia: false,
    },
    story: null,
    contentTypes: null,
    nativeScheduling: true,
    requiredOptions: [],
    features: {
      polls: false,
      threads: false,
      altText: true,
      altTextMaxLength: null,
    },
    billing: null,
  },
  pinterest: {
    id: 'pinterest',
    name: 'Pinterest',
    category: 'social',
    guideUrl: 'https://zumpo.io/pinterest-api',
    text: {
      maxLength: 800,
      countingRule: 'utf16',
      urlWeightedLength: null,
      foldLength: null,
      includesSpoilerText: false,
      notes: 'Requires media attachment and platform option `boardId`.',
    },
    textOnlyAllowed: false,
    image: {
      maxCount: 5,
      formats: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
      maxBytes: 32_000_000,
      recommendedAspectRatios: ['2:3', '1:1'],
    },
    video: {
      maxCount: 1,
      formats: ['video/mp4', 'video/quicktime'],
      maxBytes: 49_000_000,
      minDurationSec: 4,
      maxDurationSec: 900,
      recommendedAspectRatios: ['2:3', '9:16', '1:1'],
    },
    document: null,
    carousel: {
      maxItems: 5,
      mixedMedia: false,
    },
    story: null,
    contentTypes: null,
    nativeScheduling: false,
    requiredOptions: ['boardId'],
    features: {
      polls: false,
      threads: false,
      altText: true,
      altTextMaxLength: 500,
    },
    billing: null,
  },
  reddit: {
    id: 'reddit',
    name: 'Reddit',
    category: 'social',
    guideUrl: 'https://zumpo.io/reddit-api',
    text: {
      maxLength: 40_000,
      countingRule: 'utf16',
      urlWeightedLength: null,
      foldLength: null,
      includesSpoilerText: false,
      notes: 'Requires platform options `subreddit`, `title`, and `kind`.',
    },
    textOnlyAllowed: true,
    image: null,
    video: {
      maxCount: 1,
      formats: ['video/mp4'],
      maxBytes: 49_000_000,
      minDurationSec: 1,
      maxDurationSec: 900,
      recommendedAspectRatios: ['16:9', '1:1', '9:16'],
    },
    document: null,
    carousel: null,
    story: null,
    contentTypes: null,
    nativeScheduling: false,
    requiredOptions: ['subreddit', 'title', 'kind'],
    features: {
      polls: false,
      threads: false,
      altText: false,
      altTextMaxLength: null,
    },
    billing: null,
  },
  snapchat: {
    id: 'snapchat',
    name: 'Snapchat',
    category: 'video',
    guideUrl: 'https://zumpo.io/snapchat-api',
    text: {
      maxLength: 160,
      countingRule: 'utf16',
      urlWeightedLength: null,
      foldLength: null,
      includesSpoilerText: false,
      notes: 'Requires a single vertical image or 9:16 video attachment.',
    },
    textOnlyAllowed: false,
    image: {
      maxCount: 1,
      formats: ['image/jpeg', 'image/png'],
      maxBytes: 20_000_000,
      recommendedAspectRatios: ['9:16'],
    },
    video: {
      maxCount: 1,
      formats: ['video/mp4'],
      maxBytes: 500_000_000,
      minDurationSec: 5,
      maxDurationSec: 60,
      recommendedAspectRatios: ['9:16'],
    },
    document: null,
    carousel: null,
    story: null,
    contentTypes: null,
    nativeScheduling: false,
    requiredOptions: [],
    features: {
      polls: false,
      threads: false,
      altText: false,
      altTextMaxLength: null,
    },
    billing: null,
  },
  telegram: {
    id: 'telegram',
    name: 'Telegram',
    category: 'messaging',
    guideUrl: 'https://zumpo.io/telegram-api',
    text: {
      maxLength: 4096,
      countingRule: 'utf16',
      urlWeightedLength: null,
      foldLength: null,
      includesSpoilerText: false,
      notes:
        'Standard text message limit is 4,096 characters; media album captions are subject to Telegram caption rules.',
    },
    textOnlyAllowed: true,
    image: {
      maxCount: 10,
      formats: ['image/jpeg'],
      maxBytes: 10_000_000,
      recommendedAspectRatios: ['16:9', '1:1', '4:5'],
    },
    video: {
      maxCount: 1,
      formats: ['video/mp4'],
      maxBytes: 49_000_000,
      minDurationSec: 0.001,
      maxDurationSec: 3600,
      recommendedAspectRatios: ['16:9', '9:16', '1:1'],
    },
    document: {
      maxCount: 1,
      formats: ['application/pdf', 'application/zip', 'application/octet-stream'],
      maxBytes: 49_000_000,
    },
    carousel: {
      maxItems: 10,
      mixedMedia: true,
    },
    story: null,
    contentTypes: null,
    nativeScheduling: false,
    requiredOptions: [],
    features: {
      polls: false,
      threads: false,
      altText: false,
      altTextMaxLength: null,
    },
    billing: null,
  },
  google_business: {
    id: 'google_business',
    name: 'Google Business Profile',
    category: 'local',
    guideUrl: 'https://zumpo.io/google-business-profile-api',
    text: {
      maxLength: 1500,
      countingRule: 'utf16',
      urlWeightedLength: null,
      foldLength: null,
      includesSpoilerText: false,
      notes: 'Applies to Google Business Profile Local Posts.',
    },
    textOnlyAllowed: true,
    image: {
      maxCount: 1,
      formats: ['image/jpeg', 'image/png', 'image/webp'],
      maxBytes: 5_000_000,
      recommendedAspectRatios: ['4:3', '16:9', '1:1'],
    },
    video: null,
    document: null,
    carousel: null,
    story: null,
    contentTypes: null,
    nativeScheduling: true,
    requiredOptions: [],
    features: {
      polls: false,
      threads: false,
      altText: false,
      altTextMaxLength: null,
    },
    billing: null,
  },
  discord: {
    id: 'discord',
    name: 'Discord',
    category: 'messaging',
    guideUrl: 'https://zumpo.io/discord-api',
    text: {
      maxLength: 2000,
      countingRule: 'utf16',
      urlWeightedLength: null,
      foldLength: null,
      includesSpoilerText: false,
      notes: null,
    },
    textOnlyAllowed: true,
    image: {
      maxCount: 10,
      formats: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      maxBytes: 10_485_760,
      recommendedAspectRatios: ['16:9', '1:1'],
    },
    video: {
      maxCount: 1,
      formats: ['video/mp4', 'video/quicktime', 'video/webm'],
      maxBytes: 10_485_760,
      minDurationSec: 0.001,
      maxDurationSec: 3600,
      recommendedAspectRatios: ['16:9', '9:16', '1:1'],
    },
    document: null,
    carousel: {
      maxItems: 10,
      mixedMedia: true,
    },
    story: null,
    contentTypes: null,
    nativeScheduling: false,
    requiredOptions: [],
    features: {
      polls: true,
      threads: false,
      altText: true,
      altTextMaxLength: null,
    },
    billing: null,
  },
  slack: {
    id: 'slack',
    name: 'Slack',
    category: 'messaging',
    guideUrl: 'https://zumpo.io/slack-api',
    text: {
      maxLength: 40_000,
      countingRule: 'utf16',
      urlWeightedLength: null,
      foldLength: null,
      includesSpoilerText: false,
      notes: null,
    },
    textOnlyAllowed: true,
    image: null,
    video: null,
    document: null,
    carousel: null,
    story: null,
    contentTypes: null,
    nativeScheduling: false,
    requiredOptions: [],
    features: {
      polls: false,
      threads: false,
      altText: false,
      altTextMaxLength: null,
    },
    billing: null,
  },
  whatsapp: {
    id: 'whatsapp',
    name: 'WhatsApp',
    category: 'messaging',
    guideUrl: 'https://zumpo.io/whatsapp-api',
    text: {
      maxLength: 4096,
      countingRule: 'utf16',
      urlWeightedLength: null,
      foldLength: null,
      includesSpoilerText: false,
      notes: 'Requires platform option `recipient` (E.164 destination phone number).',
    },
    textOnlyAllowed: true,
    image: null,
    video: null,
    document: null,
    carousel: null,
    story: null,
    contentTypes: null,
    nativeScheduling: false,
    requiredOptions: ['recipient'],
    features: {
      polls: false,
      threads: false,
      altText: false,
      altTextMaxLength: null,
    },
    billing: null,
  },
};

const PLATFORM_ALIASES: Readonly<Record<string, PlatformId>> = {
  x: 'twitter',
  gbp: 'google_business',
  'google-business': 'google_business',
  'google-business-profile': 'google_business',
};

/**
 * Look up a platform specification by canonical `PlatformId` (or common alias such as `"x"`).
 */
export function getPlatformSpec(platform: PlatformId): PlatformSpec;
export function getPlatformSpec(platform: string): PlatformSpec | undefined;
export function getPlatformSpec(platform: string): PlatformSpec | undefined {
  const normalized = platform.trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(PLATFORM_SPECS, normalized)) {
    return PLATFORM_SPECS[normalized as PlatformId];
  }
  const alias = PLATFORM_ALIASES[normalized];
  return alias ? PLATFORM_SPECS[alias] : undefined;
}
