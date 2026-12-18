import { PLATFORM_SPECS, type PlatformId, type PlatformSpec } from './specs.ts';

export type MediaKind = 'image' | 'video' | 'document';

export interface CountLengthOptions {
  /** Mastodon content warning / spoiler text, which shares the 500-char budget with `text`. */
  readonly spoilerText?: string;
}

export interface MediaItemInput {
  readonly kind: MediaKind;
  readonly mimeType?: string;
  readonly sizeBytes?: number;
  readonly durationSec?: number;
  readonly altText?: string;
}

export interface ValidatePostInput {
  readonly text: string;
  readonly platforms: readonly PlatformId[];
  readonly media?: readonly MediaItemInput[];
  readonly spoilerText?: string;
}

export interface ValidationIssue {
  readonly code: string;
  readonly field: 'text' | 'media' | 'options' | 'billing';
  readonly message: string;
}

export interface PlatformValidationResult {
  readonly platform: PlatformId;
  readonly valid: boolean;
  readonly length: number;
  readonly maxLength: number;
  readonly remaining: number;
  readonly errors: readonly ValidationIssue[];
  readonly warnings: readonly ValidationIssue[];
}

export interface ValidatePostResult {
  readonly valid: boolean;
  readonly results: readonly PlatformValidationResult[];
}

const HTTP_URL_RE = /https?:\/\/[^\s]+/gi;
const TRAILING_URL_PUNCT_RE = /[.,!?;:]+$/;
const URL_LIKE_RE = /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.[a-z]{2,24}(?:\/\S*)?/i;
const TWITTER_URL_WEIGHTED_LENGTH = 23;
const GRAPHEME_SEGMENTER = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/**
 * Detect whether a string contains a URL or domain-like token that triggers X's
 * higher URL-publishing tariff ($0.200/post vs $0.015/post).
 */
export function containsUrlLikeToken(text: string): boolean {
  return URL_LIKE_RE.test(text);
}

/**
 * Count Unicode extended grapheme clusters using `Intl.Segmenter` (UAX #29).
 * Used by Bluesky (AT Protocol) for its 300-grapheme post limit.
 */
export function countGraphemes(text: string): number {
  let count = 0;
  for (const _segment of GRAPHEME_SEGMENTER.segment(text)) {
    count += 1;
  }
  return count;
}

/**
 * Count X (Twitter) post length where each `http://` or `https://` URL is
 * weighted at 23 characters to match t.co link wrapping.
 */
export function countTwitterWeightedLength(text: string): number {
  let count = 0;
  let lastIndex = 0;
  HTTP_URL_RE.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = HTTP_URL_RE.exec(text)) !== null) {
    const raw = match[0];
    const clean = raw.replace(TRAILING_URL_PUNCT_RE, '');
    const trailingPunctLen = raw.length - clean.length;
    count += match.index - lastIndex;
    count += TWITTER_URL_WEIGHTED_LENGTH + trailingPunctLen;
    lastIndex = match.index + raw.length;
  }

  count += text.length - lastIndex;
  return count;
}

/**
 * Measure post text length according to a platform's exact counting rule:
 * - `twitter`: URLs count as 23 characters (`t.co` wrapping)
 * - `bluesky`: Unicode grapheme clusters via `Intl.Segmenter`
 * - `mastodon`: `text.length + spoilerText.length` (shared 500-char budget)
 * - all other platforms: UTF-16 code units (`text.length`)
 */
export function countPlatformLength(
  platform: PlatformId,
  text: string,
  options?: CountLengthOptions,
): number {
  const spec = PLATFORM_SPECS[platform];
  switch (spec.text.countingRule) {
    case 'twitter_tco':
      return countTwitterWeightedLength(text);
    case 'graphemes':
      return countGraphemes(text);
    case 'text_plus_spoiler':
      return text.length + (options?.spoilerText?.length ?? 0);
    case 'utf16':
      return text.length;
  }
}

function formatBytesFloorMb(bytes: number): string {
  const mb = Math.floor(bytes / 100_000) / 10;
  return `${Number.isInteger(mb) ? mb.toFixed(0) : mb.toFixed(1)} MB`;
}

function validatePlatform(
  spec: PlatformSpec,
  input: ValidatePostInput,
): PlatformValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  const length = countPlatformLength(spec.id, input.text, {
    spoilerText: input.spoilerText,
  });
  const maxLength = spec.text.maxLength;
  const remaining = maxLength - length;
  const media = input.media ?? [];

  // 1. Text budget check
  if (length > maxLength) {
    const unit = spec.text.countingRule === 'graphemes' ? 'graphemes' : 'characters';
    const extra =
      spec.text.countingRule === 'text_plus_spoiler' && input.spoilerText
        ? ' (text + spoilerText combined)'
        : '';
    errors.push({
      code: 'text_too_long',
      field: 'text',
      message: `${spec.name} allows at most ${maxLength} ${unit}${extra}; got ${length} (+${length - maxLength} over).`,
    });
  } else if (maxLength > 0 && length / maxLength >= 0.9) {
    warnings.push({
      code: 'text_near_limit',
      field: 'text',
      message: `${spec.name} text uses ${length}/${maxLength} (${Math.round((length / maxLength) * 100)}% of limit).`,
    });
  }

  // 2. Empty post / media-required checks
  if (media.length === 0) {
    if (!spec.textOnlyAllowed) {
      errors.push({
        code: 'media_required',
        field: 'media',
        message: `${spec.name} requires at least one media attachment; text-only posts are not accepted.`,
      });
    } else if (input.text.trim().length === 0) {
      errors.push({
        code: 'content_empty',
        field: 'text',
        message: `${spec.name} requires non-empty text when no media is attached.`,
      });
    }
  } else {
    // 3. Media attachment validation
    const hasImage = media.some((item) => item.kind === 'image');
    const hasVideo = media.some((item) => item.kind === 'video');
    const hasDocument = media.some((item) => item.kind === 'document');
    const distinctKinds = [hasImage, hasVideo, hasDocument].filter(Boolean).length;

    if (distinctKinds > 1) {
      if (hasDocument || !spec.carousel || !spec.carousel.mixedMedia) {
        errors.push({
          code: 'mixed_media_not_supported',
          field: 'media',
          message: `${spec.name} does not support mixing different media types in a single post.`,
        });
      }
    }

    if (media.length > 1) {
      let maxItems = 1;
      if (hasVideo && !spec.carousel?.mixedMedia) {
        maxItems = spec.video?.maxCount ?? 1;
      } else if (hasDocument) {
        maxItems = spec.document?.maxCount ?? 1;
      } else if (spec.carousel) {
        maxItems = spec.carousel.maxItems;
      } else if (hasImage && spec.image) {
        maxItems = spec.image.maxCount;
      } else if (hasVideo && spec.video) {
        maxItems = spec.video.maxCount;
      }

      if (media.length > maxItems) {
        errors.push({
          code: 'too_many_media_items',
          field: 'media',
          message: `${spec.name} allows at most ${maxItems} attachment${maxItems === 1 ? '' : 's'} for this media combination; got ${media.length}.`,
        });
      }
    }

    for (let index = 0; index < media.length; index += 1) {
      const item = media[index]!;
      const label = media.length > 1 ? `media[${index}]` : 'media';
      const mediaSpec =
        item.kind === 'image'
          ? spec.image
          : item.kind === 'video'
            ? spec.video
            : spec.document;

      if (mediaSpec === null) {
        errors.push({
          code: 'unsupported_media_kind',
          field: 'media',
          message: `${spec.name} does not support ${item.kind} attachments (${label}).`,
        });
        continue;
      }

      if (
        item.mimeType !== undefined &&
        mediaSpec.formats.length > 0 &&
        !mediaSpec.formats.includes(item.mimeType)
      ) {
        errors.push({
          code: 'unsupported_mime_type',
          field: 'media',
          message: `${spec.name} rejects ${item.mimeType} for ${item.kind} (${label}); accepted formats: ${mediaSpec.formats.join(', ')}.`,
        });
      }

      if (item.sizeBytes !== undefined && item.sizeBytes > mediaSpec.maxBytes) {
        errors.push({
          code: 'file_too_large',
          field: 'media',
          message: `${spec.name} ${item.kind} size ${item.sizeBytes} bytes exceeds ${formatBytesFloorMb(mediaSpec.maxBytes)} (${mediaSpec.maxBytes} bytes) limit (${label}).`,
        });
      }

      if (item.kind === 'video' && spec.video !== null && item.durationSec !== undefined) {
        if (item.durationSec < spec.video.minDurationSec) {
          errors.push({
            code: 'video_too_short',
            field: 'media',
            message: `${spec.name} video duration ${item.durationSec}s is below the ${spec.video.minDurationSec}s minimum (${label}).`,
          });
        } else if (item.durationSec > spec.video.maxDurationSec) {
          errors.push({
            code: 'video_too_long',
            field: 'media',
            message: `${spec.name} video duration ${item.durationSec}s exceeds the ${spec.video.maxDurationSec}s maximum (${label}).`,
          });
        }
      }

      if (item.altText !== undefined && item.altText.length > 0) {
        if (!spec.features.altText) {
          warnings.push({
            code: 'alt_text_not_supported',
            field: 'media',
            message: `${spec.name} does not support media alt text (${label}); altText will be ignored.`,
          });
        } else if (
          spec.features.altTextMaxLength !== null &&
          [...item.altText].length > spec.features.altTextMaxLength
        ) {
          errors.push({
            code: 'alt_text_too_long',
            field: 'media',
            message: `${spec.name} alt text exceeds ${spec.features.altTextMaxLength} characters (${label}).`,
          });
        }
      }
    }
  }

  // 4. Platform-specific required options advisory
  if (spec.requiredOptions.length > 0) {
    warnings.push({
      code: 'required_options',
      field: 'options',
      message: `${spec.name} publishing requires platform options: ${spec.requiredOptions.join(', ')}.`,
    });
  }

  // 5. X (Twitter) API URL link-tax cost warning
  if (spec.id === 'twitter' && containsUrlLikeToken(input.text)) {
    warnings.push({
      code: 'x_url_link_tax',
      field: 'billing',
      message:
        'Post contains a URL or domain-like token. X API bills URL posts at $0.200/post instead of $0.015/post (>13x surcharge).',
    });
  }

  return {
    platform: spec.id,
    valid: errors.length === 0,
    length,
    maxLength,
    remaining,
    errors,
    warnings,
  };
}

/**
 * Validate a post payload against one or more target social platforms.
 */
export function validatePost(input: ValidatePostInput): ValidatePostResult {
  const results = input.platforms.map((platform) => {
    const spec = PLATFORM_SPECS[platform];
    return validatePlatform(spec, input);
  });

  return {
    valid: results.every((result) => result.valid),
    results,
  };
}
