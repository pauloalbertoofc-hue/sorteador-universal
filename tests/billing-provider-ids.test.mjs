import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {BillingError, mpGet, webhook} from '../src/billing.js';

const env = {
  MP_ACCESS_TOKEN: 'synthetic-test-token',
  MP_WEBHOOK_SECRET: 'synthetic-secret',
  MP_PLAN_ID: 'a'.repeat(32),
  PUBLIC_SITE_URL: 'https://sorteador.example.test',
  DB: {prepare(sql) {
    assert.match(sql, /^SELECT event_key FROM billing_events/);
    return {bind: () => ({first: async () => null})};
  }}
};
const providerResponse = value => new Response(JSON.stringify(value), {
  status: 200, headers: {'content-type': 'application/json'}
});
const rejected = status => error => error instanceof BillingError && error.status === status;
function notification(id, body) {
  const ts = String(Date.now()), rid = 'synthetic-request';
  const sig = createHmac('sha256', env.MP_WEBHOOK_SECRET)
    .update(`id:${id.toLowerCase()};request-id:${rid};ts:${ts};`).digest('hex');
  const url = new URL('/api/webhooks/mercadopago', env.PUBLIC_SITE_URL);
  url.searchParams.set('data.id', id);
  const req = new Request(url, {method: 'POST', headers: {
    'x-request-id': rid, 'x-signature': `ts=${ts},v1=${sig}`, 'content-type': 'application/json'
  }, body: JSON.stringify(body)});
  return webhook(req, env, url);
}
test('provider lookups reject absent, compound or imprecise ids before fetch', t => {
  const mock = t.mock.method(globalThis, 'fetch', () => {throw Error('Unexpected fetch')});
  for (const id of [null, undefined, {}, ['abc'], true, NaN, Infinity, 1.5, -1, Number.MAX_SAFE_INTEGER + 1, 'undefined', 'null', '', 'a/b']) {
    assert.throws(() => mpGet(env, id), rejected(502));
  }
  assert.equal(mock.mock.callCount(), 0);
});
test('valid string and safe numeric ids remain usable', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => providerResponse({id: 'example'}));
  assert.deepEqual(await mpGet(env, 'abc_123'), {id: 'example'});
  assert.deepEqual(await mpGet(env, 123), {id: 'example'});
  assert.deepEqual(mock.mock.calls.map(c => c.arguments[0]), [
    'https://api.mercadopago.com/preapproval/abc_123',
    'https://api.mercadopago.com/preapproval/123'
  ]);
});
test('successful HTTP with a non-object JSON payload is rejected as invalid provider response', async t => {
  let value;
  t.mock.method(globalThis, 'fetch', async () => providerResponse(value));
  for (const payload of [null, [], true, 'not an object']) {
    value = payload;
    await assert.rejects(mpGet(env, 'abc'), rejected(502));
  }
});
test('signed webhooks reject malformed JSON data and non-scalar ids before fetching provider', async t => {
  const mock = t.mock.method(globalThis, 'fetch', () => {throw Error('Unexpected fetch')});
  for (const body of [null, [], {}, {data:{id:['abc']}}, {data:{id:null}}]) {
    await assert.rejects(notification('abc', body), rejected(400));
  }
  assert.equal(mock.mock.callCount(), 0);
});
test('authorized payment event missing a subscription id never follows a bogus lookup', async t => {
  let record;
  const mock = t.mock.method(globalThis, 'fetch', async () => providerResponse(record));
  for (const preapproval_id of [null, undefined, ['abc'], 'null']) {
    record = {id: '3000', preapproval_id};
    await assert.rejects(notification('3000', {type:'subscription_authorized_payment', data:{id:'3000'}}), rejected(502));
  }
  assert.equal(mock.mock.callCount(), 4);
  assert.ok(mock.mock.calls.every(c => c.arguments[0].endsWith('/authorized_payments/3000')));
});
test('subscription event rejects a provider response for a different resource', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => providerResponse({id:'different', external_reference:'not-used'}));
  await assert.rejects(notification('abc', {type:'subscription_preapproval', data:{id:'abc'}}), rejected(502));
  assert.equal(mock.mock.callCount(), 1);
});
test('authorized payment event rejects a mismatched subscription resource', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async url => providerResponse(url.includes('/authorized_payments/')
    ? {id:'3000', preapproval_id:'expected'} : {id:'different', external_reference:'not-used'}));
  await assert.rejects(notification('3000', {type:'subscription_authorized_payment', data:{id:'3000'}}), rejected(502));
  assert.equal(mock.mock.callCount(), 2);
});
