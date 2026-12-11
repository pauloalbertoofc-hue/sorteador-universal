import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../public/roleta-online/index.html',import.meta.url),'utf8');
test('roulette has native controls and canonical',()=>{
 assert.match(html,/<textarea id="wheel-options"/);
 assert.match(html,/id="wheel-spin"/);
 assert.match(html,/role="status"/);
 assert.match(html,/src="\/roleta-online\/wheel.mjs"/);
 assert.match(html,/rel="canonical" href="https:\/\/sorteador\.shadownink\.com\/roleta-online\/"/);
 assert.doesNotMatch(html,/<iframe\b/i);
});
test('roulette links to all other public tools',()=>{
 const sitemap=readFileSync(new URL('../public/sitemap.xml',import.meta.url),'utf8');
 for(const [,url] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)){
  const path=new URL(url).pathname;
  if(path!=='/roleta-online/') assert.ok(html.includes('href="'+path+'"'),path);
 }
});
