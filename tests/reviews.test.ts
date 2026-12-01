import { describe, expect, it } from 'vitest';
import { site } from '../src/shared/content';

describe('production reviews', () => {
  it('loads the complete attached review dataset and derives its summary', () => {
    expect(site.reviews.entries).toHaveLength(46);
    expect(site.reviews.count).toBe(46);
    expect(site.reviews.rating).toBe(4.9);
    expect(site.reviews.entries.every(review => review.author && review.text && review.date && review.rating >= 1 && review.rating <= 5)).toBe(true);
    expect(new Set(site.reviews.entries.map(review => `${review.author}|${review.date}|${review.text}`)).size).toBe(46);
  });
});
