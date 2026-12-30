import assert from 'node:assert/strict';
import test from 'node:test';
import { matchesSearch } from './search.js';

function makeDuty(overrides = {}) {
  return {
    roster_number: '8363',
    daily_duty_number: '65',
    duty_type: 'CWW',
    start_location: 'SUST',
    end_location: 'SUST',
    routes: ['324'],
    profiles: [
      {
        daily_duty_number: '65',
        start_location: 'SUST',
        end_location: 'SUST',
        pieces: [
          { line_group: '320', block_number: '21' },
          { line_group: '324', block_number: '7' },
        ],
      },
    ],
    ...overrides,
  };
}

test('finds exact line/block pairs with optional prefix and en dash', () => {
  const duty = makeDuty();

  assert.equal(matchesSearch(duty, '320-21'), true);
  assert.equal(matchesSearch(duty, 'BLOCK 320 - 21'), true);
  assert.equal(matchesSearch(duty, '320 – 21'), true);
});

test('does not match partial blocks or combine identifiers across pieces', () => {
  const duty = makeDuty({
    profiles: [
      {
        pieces: [
          { line_group: '320', block_number: '210' },
          { line_group: '324', block_number: '21' },
        ],
      },
    ],
  });

  assert.equal(matchesSearch(duty, '320-21'), false);
  assert.equal(matchesSearch(duty, '320-210'), true);
});

test('searches exact line and block numbers in all profiles', () => {
  const duty = makeDuty({
    profiles: [
      {
        daily_duty_number: '65',
        pieces: [{ line_group: '324', block_number: '7' }],
      },
      {
        daily_duty_number: '78',
        pieces: [{ line_group: '320', block_number: '21' }],
      },
    ],
  });

  assert.equal(matchesSearch(duty, 'line 320'), true);
  assert.equal(matchesSearch(duty, 'block 21'), true);
  assert.equal(matchesSearch(duty, 'block 210'), false);
});

test('preserves legacy OR searches and matches empty searches', () => {
  const duty = makeDuty();

  assert.equal(matchesSearch(duty, '324, 999'), true);
  assert.equal(matchesSearch(duty, '8363'), true);
  assert.equal(matchesSearch(duty, 'SUST'), true);
  assert.equal(matchesSearch(duty, ''), true);
});

test('treats separator-only queries as empty and preserves comma OR searches', () => {
  const duty = makeDuty();
  for (const query of [',', ',,,', ' , ,\t,  ']) {
    assert.equal(matchesSearch(duty, query), true, JSON.stringify(query));
  }
  assert.equal(matchesSearch(duty, ', 324,'), true);
  assert.equal(matchesSearch(duty, ', 999,'), false);
});

test('does not split punctuation inside an invalid route token', () => {
  const duty = makeDuty({ routes: ['320'] });
  assert.equal(matchesSearch(duty, '320.99'), false);
  assert.equal(matchesSearch(duty, '320.99, 999'), false);
  assert.equal(matchesSearch(duty, '320.99, SUST'), true);
  assert.equal(matchesSearch(duty, '320'), true);
  assert.equal(matchesSearch(duty, 'block 320 - 21, 999'), true);
});
