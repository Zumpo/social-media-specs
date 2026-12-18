import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  PLATFORM_IDS,
  PLATFORM_SPECS,
  containsUrlLikeToken,
  countGraphemes,
  countPlatformLength,
  countTwitterWeightedLength,
  getPlatformSpec,
  validatePost,
} from '../src/index.ts';

const SPECS_JSON_PATH = fileURLToPath(new URL('../data/specs.json', import.meta.url));

describe('data/specs.json parity & catalog integrity', () => {
  it('matches PLATFORM_SPECS 100% with zero drift', () => {
    const raw = JSON.parse(readFileSync(SPECS_JSON_PATH, 'utf8')) as {
      schemaVersion: string;
      updatedAt: string;
      source: string;
      platforms: Record<string, unknown>;
    };

    assert.equal(raw.schemaVersion, '1.0.0');
    assert.equal(raw.source, 'https://zumpo.io/platforms');
    assert.deepEqual(Object.keys(raw.platforms), [...PLATFORM_IDS]);
    assert.deepEqual(raw.platforms, PLATFORM_SPECS);
  });

  it('includes all 14 core social/messaging platforms with valid Zumpo API guide URLs', () => {
    const expectedCore = [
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
    ] as const;

    for (const id of expectedCore) {
      const spec = getPlatformSpec(id);
      assert.ok(spec, `missing spec for ${id}`);
      assert.equal(spec.id, id);
      assert.match(spec.guideUrl, /^https:\/\/zumpo\.io\/[a-z0-9-]+-api$/);
    }

    assert.equal(
      PLATFORM_SPECS.google_business.guideUrl,
      'https://zumpo.io/google-business-profile-api',
    );
    assert.equal(PLATFORM_SPECS.twitter.guideUrl, 'https://zumpo.io/twitter-api');
  });

  it('resolves aliases and returns undefined for unknown platforms', () => {
    assert.equal(getPlatformSpec('x')?.id, 'twitter');
    assert.equal(getPlatformSpec('TWITTER')?.id, 'twitter');
    assert.equal(getPlatformSpec('gbp')?.id, 'google_business');
    assert.equal(getPlatformSpec('google-business-profile')?.id, 'google_business');
    assert.equal(getPlatformSpec('not_a_platform'), undefined);
  });

  it('pins X (Twitter) API metered tariffs ($0.015 plain vs $0.200 with URL)', () => {
    const billing = PLATFORM_SPECS.twitter.billing;
    assert.ok(billing);
    assert.equal(billing.metered, true);
    assert.equal(billing.currency, 'USD');
    assert.equal(billing.tariffs.post_create.unitCostMicros, 15_000);
    assert.equal(billing.tariffs.post_create.unitCostUsd, '0.015000');
    assert.equal(billing.tariffs.post_create_with_url.unitCostMicros, 200_000);
    assert.equal(billing.tariffs.post_create_with_url.unitCostUsd, '0.200000');
  });
});

describe('countPlatformLength', () => {
  it('weights http/https URLs as 23 characters on X (Twitter)', () => {
    const longUrl = 'https://zumpo.io/tools/post-spec-validator?utm_source=github&utm_medium=oss';
    assert.ok(longUrl.length > 50);
    assert.equal(countTwitterWeightedLength(`Check out ${longUrl}`), 'Check out '.length + 23);
    assert.equal(countPlatformLength('twitter', `Check out ${longUrl}`), 33);

    const shortUrl = 'https://a.co';
    assert.equal(shortUrl.length, 12);
    assert.equal(countPlatformLength('twitter', shortUrl), 23);

    const twoUrls = `A ${longUrl} and ${shortUrl}!`;
    assert.equal(countPlatformLength('twitter', twoUrls), 'A '.length + 23 + ' and '.length + 23 + 1);
  });

  it('counts Unicode grapheme clusters on Bluesky via Intl.Segmenter', () => {
    const familyEmoji = '👨‍👩‍👧‍👦'; // 11 UTF-16 code units, 1 grapheme cluster
    const flagEmoji = '🇺🇸'; // 4 UTF-16 code units, 1 grapheme cluster
    const combiningAccent = 'e\u0301'; // 2 UTF-16 code units, 1 grapheme cluster

    assert.equal(familyEmoji.length, 11);
    assert.equal(countGraphemes(familyEmoji), 1);
    assert.equal(countPlatformLength('bluesky', familyEmoji), 1);
    assert.equal(countPlatformLength('bluesky', `${familyEmoji}${flagEmoji}${combiningAccent}`), 3);

    // UTF-16 platform counts code units instead of graphemes
    assert.equal(countPlatformLength('threads', familyEmoji), 11);
  });

  it('combines text and spoilerText against Mastodon 500-char budget', () => {
    const text = 'Main body text';
    const spoilerText = 'Content warning';
    assert.equal(countPlatformLength('mastodon', text), text.length);
    assert.equal(
      countPlatformLength('mastodon', text, { spoilerText }),
      text.length + spoilerText.length,
    );
    // Other platforms ignore spoilerText
    assert.equal(countPlatformLength('linkedin', text, { spoilerText }), text.length);
  });
});

describe('containsUrlLikeToken', () => {
  it('detects https, http, www, and bare domain tokens without tripping on decimals', () => {
    assert.equal(containsUrlLikeToken('Visit https://zumpo.io/tools'), true);
    assert.equal(containsUrlLikeToken('Visit www.zumpo.io'), true);
    assert.equal(containsUrlLikeToken('Check zumpo.io for docs'), true);
    assert.equal(containsUrlLikeToken('Shipped release v2.5 with 1.000 RPS'), false);
    assert.equal(containsUrlLikeToken('Plain text post without any links'), false);
  });
});

describe('validatePost', () => {
  it('passes valid multi-platform text posts and computes exact remaining budgets', () => {
    const res = validatePost({
      text: 'Hello from Zumpo!',
      platforms: ['twitter', 'linkedin', 'bluesky', 'threads', 'mastodon', 'google_business'],
    });

    assert.equal(res.valid, true);
    assert.equal(res.results.length, 6);

    const byPlatform = new Map(res.results.map((r) => [r.platform, r]));
    assert.equal(byPlatform.get('twitter')?.remaining, 280 - 17);
    assert.equal(byPlatform.get('bluesky')?.remaining, 300 - 17);
    assert.equal(byPlatform.get('linkedin')?.remaining, 3000 - 17);
    assert.equal(byPlatform.get('twitter')?.warnings.length, 0);
  });

  it('emits X link-tax cost warning and uses t.co length for URL posts on Twitter', () => {
    const longUrl = 'https://zumpo.io/platforms/twitter-api?ref=social-media-specs&campaign=launch_2026';
    const prefix = 'a'.repeat(256) + ' '; // 257 chars
    const text = `${prefix}${longUrl}`; // raw length > 330, weighted length = 257 + 23 = 280

    const res = validatePost({
      text,
      platforms: ['twitter'],
    });

    assert.equal(res.valid, true);
    const twitterResult = res.results[0]!;
    assert.equal(twitterResult.length, 280);
    assert.equal(twitterResult.remaining, 0);
    assert.ok(
      twitterResult.warnings.some((w) => w.code === 'x_url_link_tax' && w.message.includes('$0.200') && w.message.includes('$0.015')),
    );

    // One more character pushes weighted length to 281 and fails
    const over = validatePost({
      text: `${text}!`,
      platforms: ['twitter'],
    });
    assert.equal(over.valid, false);
    assert.equal(over.results[0]!.length, 281);
    assert.equal(over.results[0]!.remaining, -1);
    assert.ok(over.results[0]!.errors.some((e) => e.code === 'text_too_long'));
  });

  it('enforces Bluesky 300-grapheme limit even when UTF-16 length exceeds 3000', () => {
    const threeHundredFamilies = '👨‍👩‍👧‍👦'.repeat(300);
    assert.equal(threeHundredFamilies.length, 3300);

    const ok = validatePost({
      text: threeHundredFamilies,
      platforms: ['bluesky'],
    });
    assert.equal(ok.valid, true);
    assert.equal(ok.results[0]!.length, 300);
    assert.equal(ok.results[0]!.remaining, 0);

    const fail = validatePost({
      text: `${threeHundredFamilies}!`,
      platforms: ['bluesky'],
    });
    assert.equal(fail.valid, false);
    assert.equal(fail.results[0]!.length, 301);
    assert.ok(fail.results[0]!.errors.some((e) => e.code === 'text_too_long'));
  });

  it('enforces Mastodon combined text + spoilerText 500-char limit', () => {
    const res = validatePost({
      text: 'a'.repeat(460),
      spoilerText: 'b'.repeat(41),
      platforms: ['mastodon'],
    });

    assert.equal(res.valid, false);
    assert.equal(res.results[0]!.length, 501);
    assert.equal(res.results[0]!.remaining, -1);
    assert.ok(res.results[0]!.errors.some((e) => e.code === 'text_too_long'));
  });

  it('fails text-only posts on media-required platforms', () => {
    const res = validatePost({
      text: 'Text-only caption',
      platforms: ['instagram', 'tiktok', 'youtube', 'pinterest', 'snapchat'],
    });

    assert.equal(res.valid, false);
    for (const r of res.results) {
      assert.equal(r.valid, false, `${r.platform} should reject text-only post`);
      assert.ok(r.errors.some((e) => e.code === 'media_required'));
    }
  });

  it('validates image formats, sizes, and carousel mixed-media limits accurately', () => {
    const mixedCarousel = [
      { kind: 'image' as const, mimeType: 'image/jpeg', sizeBytes: 1_500_000 },
      { kind: 'video' as const, mimeType: 'video/mp4', sizeBytes: 10_000_000, durationSec: 15 },
    ];

    const res = validatePost({
      text: 'Mixed carousel launch',
      platforms: ['instagram', 'threads', 'telegram', 'twitter', 'linkedin', 'bluesky'],
      media: mixedCarousel,
    });

    const byPlatform = new Map(res.results.map((r) => [r.platform, r]));
    assert.equal(byPlatform.get('instagram')?.valid, true);
    assert.equal(byPlatform.get('threads')?.valid, true);
    assert.equal(byPlatform.get('telegram')?.valid, true);

    for (const nonMixed of ['twitter', 'linkedin', 'bluesky'] as const) {
      const r = byPlatform.get(nonMixed)!;
      assert.equal(r.valid, false, `${nonMixed} should reject mixed image+video`);
      assert.ok(r.errors.some((e) => e.code === 'mixed_media_not_supported'));
    }

    // PNG rejected on Facebook / Threads / Mastodon / Telegram, accepted on Instagram / LinkedIn / Twitter
    const pngRes = validatePost({
      text: 'PNG screenshot',
      platforms: ['instagram', 'linkedin', 'twitter', 'facebook', 'threads', 'mastodon', 'telegram'],
      media: [{ kind: 'image', mimeType: 'image/png', sizeBytes: 1_000_000 }],
    });
    const pngMap = new Map(pngRes.results.map((r) => [r.platform, r]));
    assert.equal(pngMap.get('instagram')?.valid, true);
    assert.equal(pngMap.get('linkedin')?.valid, true);
    assert.equal(pngMap.get('twitter')?.valid, true);
    for (const jpegOnly of ['facebook', 'threads', 'mastodon', 'telegram'] as const) {
      assert.equal(pngMap.get(jpegOnly)?.valid, false);
      assert.ok(pngMap.get(jpegOnly)?.errors.some((e) => e.code === 'unsupported_mime_type'));
    }
  });

  it('validates video size caps (including Mastodon 48,999,999 B) and duration bounds', () => {
    const res = validatePost({
      text: 'Product demo clip',
      platforms: ['mastodon', 'instagram', 'twitter', 'snapchat', 'youtube', 'google_business'],
      media: [
        {
          kind: 'video',
          mimeType: 'video/mp4',
          sizeBytes: 49_000_000,
          durationSec: 150,
        },
      ],
    });

    const byPlatform = new Map(res.results.map((r) => [r.platform, r]));
    // Mastodon cap is 48,999,999 bytes
    assert.equal(byPlatform.get('mastodon')?.valid, false);
    assert.ok(byPlatform.get('mastodon')?.errors.some((e) => e.code === 'file_too_large'));
    // Instagram allows up to 49,000,000 bytes and 3-900s
    assert.equal(byPlatform.get('instagram')?.valid, true);
    // Twitter max is 140s
    assert.equal(byPlatform.get('twitter')?.valid, false);
    assert.ok(byPlatform.get('twitter')?.errors.some((e) => e.code === 'video_too_long'));
    // Snapchat max is 60s
    assert.equal(byPlatform.get('snapchat')?.valid, false);
    assert.ok(byPlatform.get('snapchat')?.errors.some((e) => e.code === 'video_too_long'));
    // YouTube allows 1-900s mp4 up to 49 MB (passes with required options warning)
    assert.equal(byPlatform.get('youtube')?.valid, true);
    assert.ok(byPlatform.get('youtube')?.warnings.some((w) => w.code === 'required_options'));
    // Google Business Profile does not support video
    assert.equal(byPlatform.get('google_business')?.valid, false);
    assert.ok(
      byPlatform.get('google_business')?.errors.some((e) => e.code === 'unsupported_media_kind'),
    );
  });

  it('validates PDF documents, alt text limits, and required options warnings', () => {
    const pdfRes = validatePost({
      text: 'Quarterly report attached',
      platforms: ['linkedin', 'telegram', 'twitter'],
      media: [{ kind: 'document', mimeType: 'application/pdf', sizeBytes: 5_000_000 }],
    });
    const pdfMap = new Map(pdfRes.results.map((r) => [r.platform, r]));
    assert.equal(pdfMap.get('linkedin')?.valid, true);
    assert.equal(pdfMap.get('telegram')?.valid, true);
    assert.equal(pdfMap.get('twitter')?.valid, false);
    assert.ok(pdfMap.get('twitter')?.errors.some((e) => e.code === 'unsupported_media_kind'));

    const altRes = validatePost({
      text: 'Accessible chart',
      platforms: ['pinterest', 'instagram', 'tiktok'],
      media: [
        {
          kind: 'image',
          mimeType: 'image/jpeg',
          sizeBytes: 500_000,
          altText: 'x'.repeat(501),
        },
      ],
    });
    const altMap = new Map(altRes.results.map((r) => [r.platform, r]));
    assert.equal(altMap.get('pinterest')?.valid, false);
    assert.ok(altMap.get('pinterest')?.errors.some((e) => e.code === 'alt_text_too_long'));
    assert.equal(altMap.get('instagram')?.valid, true);
    assert.equal(altMap.get('tiktok')?.valid, true);
    assert.ok(altMap.get('tiktok')?.warnings.some((w) => w.code === 'alt_text_not_supported'));
    assert.ok(altMap.get('tiktok')?.warnings.some((w) => w.code === 'required_options'));
  });
});
