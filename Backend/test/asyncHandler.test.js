const test = require('node:test');
const assert = require('node:assert/strict');
const asyncHandler = require('../src/utils/asyncHandler');

test('asyncHandler forwards rejected promises to next', async () => {
  let forwardedError = null;

  const handler = asyncHandler(async () => {
    throw new Error('boom');
  });

  await handler({}, {}, (error) => {
    forwardedError = error;
  });

  assert.equal(forwardedError?.message, 'boom');
});
