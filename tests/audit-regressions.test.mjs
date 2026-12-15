import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const theme=readFileSync(new URL('../public/theme-system/home.mjs',import.meta.url),'utf8');
const between=(a,b)=>{const start=html.indexOf(a);assert.notEqual(start,-1,a);const end=html.indexOf(b,start+a.length);assert.notEqual(end,-1,b);return html.slice(start,end)};
function fixture(){
 const nodes=new Map(),events={},docEvents={};
 const doc={activeElement:null,createElement:()=>make(),addEventListener:(type,fn)=>docEvents[type]=fn,createDocumentFragment:()=>make()};
 function make(id=''){return {id,hidden:false,disabled:false,checked:false,value:'',textContent:'',dataset:{},style:{},children:[],addEventListener(type,fn){this[type]=fn},append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items},removeAttribute(k){delete this.dataset[k.replace(/^data-/,'')]},focus(){doc.activeElement=this},closest(){return this.hidden?this:null},click(){this.clickHandler?.();this['click-event']?.()},dispatchEvent(e){this.dispatched=e.type},scrollIntoView(){},querySelectorAll(){return ['presentationClose','eventNext','eventAll'].map(k=>get('#'+k))}}}
 function get(sel){if(!nodes.has(sel)){const node=make(sel.slice(1));node.addEventListener=(type,fn)=>{events[sel+':'+type]=fn};nodes.set(sel,node)}return nodes.get(sel)}
 const timers=[];
 const ctx=vm.createContext({$:get,document:doc,crypto:webcrypto,TextEncoder,Blob,URL,Event,console,window:{},setTimeout:fn=>(timers.push(fn),timers.length),clearTimeout(){},titles:{names:['Nomes'],numbers:['Números'],teams:['Equipes'],dice:['Dados']},mode:'names',lastText:'',lastResultLines:[],currentReceipt:null});
 return {ctx,get,events,doc,docEvents,timers,run:s=>vm.runInContext(s,ctx)};
}
test('GA permite retirar consentimento sem recarregar',()=>{
 const source=between("(function(){'use strict';const key='su-ga4-consent-v1'",'</script>');
 let stored='accepted',panel;
 function element(){return {children:[],style:{},appendChild(n){this.children.push(n)},setAttribute(){},addEventListener(type,fn){this[type]=fn},remove(){panel=null}}}
 const doc={getElementById:()=>panel,createElement:element,head:element(),body:element(),readyState:'complete'};
 const window={};window.self=window;window.top=window;
 const localStorage={getItem:()=>stored,setItem:(k,v)=>stored=v};
 vm.runInNewContext(source,{window,document:doc,localStorage,Date,encodeURIComponent});
 assert.equal(window['ga-disable-G-WLPLRWSBE6'],false);
 window.suAnalyticsPreferences();panel=doc.body.children.at(-1);panel.children[1].children[1].click();
 assert.equal(stored,'rejected');assert.equal(window['ga-disable-G-WLPLRWSBE6'],true);
 assert.equal(window.suTrackEvent('draw_completed',{tool:'names'}),false);
});
test('modo evento preserva separadores, quantidade e foco',()=>{
 const {get,events,doc,docEvents,timers,run}=fixture();
 run(between('let eventTimer=null','const starterModels='));
 run("lastText='Ana, Silva, Bruno';lastResultLines=['Ana, Silva','Bruno | Filho',...Array.from({length:1100},(_,i)=>'Pessoa '+i)]");
 events['#eventOpen:click'](); while(timers.length)timers.shift()();
 assert.equal(get('#presentationResult').children[0].textContent,'Ana, Silva');
 docEvents.keydown({key:'Tab',preventDefault(){}});
 assert.equal(doc.activeElement.id,'eventNext');
 docEvents.keydown({key:'Tab',preventDefault(){}});
 assert.equal(doc.activeElement.id,'eventAll');
 events['#eventAll:click']();
 assert.equal(get('#presentationResult').children.length,1102);
 assert.equal(get('#presentationResult').children[1].textContent,'Bruno | Filho');
 assert.equal(get('#eventNext').disabled,true);
 assert.equal(get('#eventAll').disabled,true);
 docEvents.keydown({key:'Escape'});
 assert.equal(get('#presentationView').hidden,true);
 assert.equal(doc.activeElement.id,'eventOpen');
});
test('atalhos redefinem configurações incompatíveis',()=>{
 const cbs=[];
 const quick=[{dataset:{quick:'teams2'},addEventListener:(t,fn)=>cbs.push(fn)},{dataset:{quick:'coin'},addEventListener:(t,fn)=>cbs.push(fn)}];
 // Vincular a lista de botões à configuração de teste.
 const f=fixture();f.ctx.quick=quick;f.run("var excludedWinners=new Set(['Cara','Coroa']),excludedListKey='antigo';function switchTab(next){mode=next}function updateWheel(){}function updateWinnerProgress(){};document.querySelectorAll=()=>quick");
 f.get('#teamMode').value='size';f.get('#excludeWinners').checked=true;
 f.run(between("document.querySelectorAll('[data-quick]')","$('#form').addEventListener('change',e=>{if(e.target.id==='teamMode')"));
 cbs[0]();
 assert.equal(f.get('#teamMode').value,'count');
 assert.equal(f.get('#teamMode').dispatched,'change');
 assert.equal(f.get('#teamcount').value,'2');
 cbs[1]();
 assert.equal(f.get('#excludeWinners').checked,false);
 assert.equal(f.run('excludedWinners.size'),0);
 assert.equal(f.get('#items').value,'Cara\nCoroa');
});
test('comprovante HTML e JSON permanecem ligados ao resultado clicado',async()=>{
 const {get,ctx,events,run,doc}=fixture();
 const blobs=[];ctx.URL={createObjectURL(blob){blobs.push(blob);return 'blob:test'},revokeObjectURL(){}};
 doc.body={append(){}};
 doc.createElement=()=>({click(){},remove(){}});
 run(between('function receiptCanonical','$(\'#receiptVerify\').addEventListener'));
 run("setReceiptResult('Primeiro','7','numbers',{min:'7'});");
 const first=run('currentReceipt.id');
 const print=events['#receiptPrint:click']();
 run("setReceiptResult('Segundo','8','numbers',{min:'8'});");
 await print;
 const content=await blobs[0].text();
 assert.ok(content.includes(first));assert.ok(content.includes('>7</pre>'));assert.ok(!content.includes('>8</pre>'));
 const second=run('currentReceipt.id');
 const json=events['#receiptExport:click']();
 run("setReceiptResult('Terceiro','9','numbers',{min:'9'});");
 await json;
 const file=JSON.parse(await blobs[1].text());
 assert.equal(file.id,second);assert.equal(file.result,'8');
 assert.equal(file.sha256,await run('receiptDigest')(file));
 run('clearReceiptResult()');assert.equal(get('#receiptStatus').textContent,'');assert.equal(run('lastResultLines.length'),0);
});
test('Pro preserva as opções necessárias e comunica o armazenamento local',()=>{
 const source=between("const KEY='su-pro-presets-v2'","const presets=()=>");
 const fields=vm.runInNewContext(source+';fields');
 assert.ok(fields.numbers.includes('sortAscending'));
 for(const key of ['teamMode','teamSize','teamnames'])assert.ok(fields.teams.includes(key));
 for(const key of ['excludeWinners','wheelSpeed'])assert.ok(fields.names.includes(key));
 assert.match(theme,/100 configurações no Estúdio Pro, neste navegador/);
 assert.match(html,/até 100 configurações salvas neste navegador/);
});

for(const [fn,key,state,status] of [['saveCollections','collectionKey','collections','#collectionMessage'],['saveDrawPresets','drawPresetKey','drawPresets','#drawPresetStatus']]){
 test(fn+' preserva dados quando armazenamento falha',()=>{
 const f=fixture();let fail=true;f.ctx.localStorage={setItem(){if(fail)throw Error('quota')}};
 f.run('let '+key+'="test",'+state+'=[{name:"original"}];function renderCollections(){} function renderDrawPresets(){}');
 const start=html.indexOf('function '+fn+'(');assert.ok(start>=0);const end=html.indexOf('return true}',start);assert.ok(end>start);
 f.run(html.slice(start,end+'return true}'.length));
 assert.equal(f.run(fn+'([{name:"novo"}])'),false);assert.equal(f.run(state+'[0].name'),'original');assert.match(f.get(status).textContent,/Não foi possível/);
 fail=false;assert.equal(f.run(fn+'([{name:"novo"}])'),true);assert.equal(f.run(state+'[0].name'),'novo');
 });
}
test('formulário principal precede instalação e salas',()=>{
 const form=html.indexOf('<section class="panel">');assert.ok(form>=0);assert.ok(form<html.indexOf('<section class="install-section"'));assert.ok(form<html.indexOf('<section id="roomStudio"'));
});
