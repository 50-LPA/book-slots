import test from 'node:test';
import assert from 'node:assert/strict';
import { getNaukriLogin, setNaukriLogin } from '../functions/admin-auth.mjs';

test('a Naukri login is stored encrypted, read back, changed and removed', async () => {
  process.env.PASSWORD_KEY ||= 'test-key';
  let doc = null;
  const ref = { get: async () => ({ exists: !!doc, data: () => doc }), set: async (d) => { doc = d; }, delete: async () => { doc = null; } };
  assert.deepEqual(await getNaukriLogin({}, ref), { user: '', pass: '' });
  await setNaukriLogin({ user: ' a@b.co ', pass: ' p w ' }, ref);
  assert.doesNotMatch(JSON.stringify(doc), /a@b\.co|p w/);
  assert.deepEqual(await getNaukriLogin({}, ref), { user: 'a@b.co', pass: ' p w ' });
  await setNaukriLogin({ user: 'a@b.co', pass: 'new' }, ref);
  assert.equal((await getNaukriLogin({}, ref)).pass, 'new');
  await assert.rejects(setNaukriLogin({ user: 'a', pass: 'x'.repeat(201) }, ref), /too long/);
  await setNaukriLogin({ user: '', pass: '' }, ref);
  assert.equal(doc, null);
});
