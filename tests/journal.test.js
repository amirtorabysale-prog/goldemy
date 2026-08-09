import test from 'node:test';
import assert from 'node:assert/strict';

import { validateJournalEntry, ALLOWED_EMOTIONS, MAX_NOTES_LENGTH } from '../server/services/journal.js';

test('بدون هیچ فیلدی، هیچ‌کدام در خروجی نیست (یعنی دست‌نخورده بماند)', () => {
  const result = validateJournalEntry({});
  assert.equal(result.ok, true);
  assert.equal('notes' in result, false);
  assert.equal('emotion' in result, false);
});

test('یادداشت معمولی trim و پذیرفته می‌شود', () => {
  const result = validateJournalEntry({ notes: '  خیلی زود وارد شدم  ' });
  assert.equal(result.ok, true);
  assert.equal(result.notes, 'خیلی زود وارد شدم');
});

test('یادداشت خالی یا فقط فاصله به null تبدیل می‌شود (یعنی پاک‌شده)', () => {
  assert.equal(validateJournalEntry({ notes: '' }).notes, null);
  assert.equal(validateJournalEntry({ notes: '   ' }).notes, null);
});

test('notes: null صریحاً یعنی پاک کردن یادداشت', () => {
  const result = validateJournalEntry({ notes: null });
  assert.equal(result.ok, true);
  assert.equal(result.notes, null);
});

test('یادداشت طولانی‌تر از سقف رد می‌شود', () => {
  const tooLong = 'ا'.repeat(MAX_NOTES_LENGTH + 1);
  const result = validateJournalEntry({ notes: tooLong });
  assert.equal(result.ok, false);
});

test('یادداشت دقیقاً در سقف پذیرفته می‌شود', () => {
  const exact = 'ا'.repeat(MAX_NOTES_LENGTH);
  assert.equal(validateJournalEntry({ notes: exact }).ok, true);
});

test('نوع غیررشته‌ای برای یادداشت رد می‌شود', () => {
  assert.equal(validateJournalEntry({ notes: 123 }).ok, false);
  assert.equal(validateJournalEntry({ notes: {} }).ok, false);
});

test('همه‌ی احساس‌های مجاز پذیرفته می‌شوند', () => {
  for (const emotion of ALLOWED_EMOTIONS) {
    const result = validateJournalEntry({ emotion });
    assert.equal(result.ok, true, emotion);
    assert.equal(result.emotion, emotion);
  }
});

test('احساس خارج از فهرست مجاز رد می‌شود', () => {
  assert.equal(validateJournalEntry({ emotion: 'anger' }).ok, false);
  assert.equal(validateJournalEntry({ emotion: '' }).ok, false);
  assert.equal(validateJournalEntry({ emotion: 123 }).ok, false);
});

test('emotion: null صریحاً یعنی پاک کردن برچسب احساس', () => {
  const result = validateJournalEntry({ emotion: null });
  assert.equal(result.ok, true);
  assert.equal(result.emotion, null);
});

test('هر دو فیلد هم‌زمان قابل تنظیم‌اند', () => {
  const result = validateJournalEntry({ notes: 'طبق برنامه عمل کردم', emotion: 'calm' });
  assert.equal(result.ok, true);
  assert.equal(result.notes, 'طبق برنامه عمل کردم');
  assert.equal(result.emotion, 'calm');
});
