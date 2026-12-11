import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SU_THEMES,SU_RELEASED_THEMES,SU_DEFAULT_THEME,isSuTheme,setSuTheme,getSuTheme,themeFromUrl,themedPublicHref} from '../public/theme-system/themes.mjs';

const read=(path)=>readFileSync(new URL(path,import.meta.url),'utf8');
const routes=['sortear-nomes','sortear-numeros','sortear-equipes','roleta-online','sorteio-rifa-online','cara-ou-coroa-online','sortear-aluno-online','dividir-turma-em-grupos'];

test('seven unique themes with classic default and original option',()=>{
 assert.equal(SU_THEMES.length,7);assert.equal(new Set(SU_THEMES).size,7);
 assert.deepEqual(SU_RELEASED_THEMES,['classic','original']);assert.equal(SU_DEFAULT_THEME,'classic');assert.ok(isSuTheme('original'));assert.equal(isSuTheme('unknown'),false);
 const attrs=new Map();const root={setAttribute:(k,v)=>attrs.set(k,v),getAttribute:k=>attrs.get(k)};
 assert.equal(setSuTheme(root,'ruby'),'ruby');assert.equal(getSuTheme(root),'ruby');
 assert.equal(setSuTheme(root,'not-a-theme'),'classic');
});
test('existing public routes retain canonical, functional tool and consent',()=>{
 for(const slug of routes){
  const html=read('../public/'+slug+'/index.html');
  assert.match(html,new RegExp('rel="canonical" href="https://sorteador\\.shadownink\\.com/'+slug+'/"'));
  if(slug==='roleta-online'){
   assert.doesNotMatch(html,/<iframe\b/);
   assert.match(html,/id="wheel-options"/);
   assert.match(html,/id="wheel-spin"/);
   assert.match(html,/id="wheel-result"/);
   assert.match(html,/src="\/roleta-online\/wheel\.mjs"/);
  }else assert.match(html,/<iframe\b/);
  assert.match(html,/su-ga4-consent-v1/);
  assert.match(html,/mountSuSeoShell/);
 }
});
test('homepage keeps canonical and core app integration',()=>{
 const html=read('../public/index.html');
 assert.match(html,/rel="canonical" href="https:\/\/sorteador\.shadownink\.com\/"/);
 assert.match(html,/theme-system\/home\.mjs/);
 assert.match(html,/roomIdFromUrl/);assert.match(html,/billing/);
});
test('secret santa stays outside redesign and noindex',()=>{
 const html=read('../public/amigo-secreto/index.html');
 assert.match(html,/name="robots" content="noindex,nofollow"/);
 assert.doesNotMatch(html,/theme-system\//);
});
test('sitemap retains current SEO routes',()=>{
 const xml=read('../public/sitemap.xml');
 for(const slug of routes)assert.ok(xml.includes('https://sorteador.shadownink.com/'+slug+'/'));
 assert.doesNotMatch(xml,/amigo-secreto/);
});

test('selected theme follows only public routes without browser storage',()=>{
 const base='https://sorteador.shadownink.com/';
 assert.equal(themeFromUrl(base+'sortear-nomes/?suTheme=abyssal'),'classic');
 assert.equal(themeFromUrl(base+'sortear-nomes/?suTheme=original'),'original');
 assert.equal(themeFromUrl(base+'sortear-nomes/?suTheme=invalid'),'classic');
 assert.equal(themedPublicHref('/roleta-online/','ruby',base),base+'roleta-online/');
 assert.equal(themedPublicHref('/roleta-online/','original',base),base+'roleta-online/?suTheme=original');
 assert.equal(themedPublicHref('/roleta-online/?suTheme=ruby','classic',base),base+'roleta-online/');
 assert.equal(themedPublicHref('/amigo-secreto/','ruby',base),null);
 assert.equal(themedPublicHref('/?room=private','ruby',base),null);
 assert.equal(themedPublicHref('https://example.org/','ruby',base),null);
});

test('original theme does not receive redesigned legacy panel palette',()=>{
 const home=read('../public/theme-system/home.css');
 const seo=read('../public/theme-system/seo-shell.css');
 assert.match(home,/su-home-themed:not\(\[data-su-theme="original"\]\) \.panel/);
 assert.match(home,/su-home-themed:not\(\[data-su-theme="original"\]\) \.field input/);
 assert.match(seo,/su-integrated:not\(\[data-su-theme="original"\]\) h1/);
});

test('original SEO navigation uses dark legacy palette',()=>{
 const css=read('../public/theme-system/seo-shell.css');
 assert.match(css,/body\.su-integrated\[data-su-theme="original"\]\{[^}]*--su-surface:#151d28/);
 assert.match(css,/body\.su-integrated\[data-su-theme="original"\]\{[^}]*--su-text:#edf2f9/);
});

test('catalog-first homepage retains direct quick draw access',()=>{
 const js=read('../public/theme-system/home.mjs');
 const css=read('../public/theme-system/home.css');
 assert.match(js,/Escolha uma ferramenta/);
 assert.match(js,/su-home-quick-draw/);
 assert.match(js,/main\.querySelector\('\.tabs'\)/);
 assert.match(css,/su-home-quick-link/);
});

test('homepage hides redundant directory without removing its SEO links',()=>{
 const js=read('../public/theme-system/home.mjs');
 const html=read('../public/index.html');
 assert.match(js,/duplicateDirectory\.hidden=true/);
 assert.match(html,/class="tool-directory"/);
 assert.match(html,/aria-label="Ferramentas para pesquisa"/);
});

test('shared-room workspace is collapsible and auto-opens for active rooms',()=>{
 const js=read('../public/theme-system/home.mjs');
 const css=read('../public/theme-system/home.css');
 assert.match(js,/aria-controls','roomStudio'/);
 assert.match(js,/hasActiveRoom\(\)&&!expanded/);
 assert.match(js,/observer\.observe\(roomActive/);
 assert.match(css,/#roomStudio\[hidden\]\{display:none!important\}/);
 assert.match(read('../public/index.html'),/id="roomStudio"/);
});

test('light homepage themes give the main heading readable theme text',()=>{
 const css=read('../public/theme-system/home.css');
 assert.match(css,/header h1\{color:var\(--su-text\)\}/);
});
