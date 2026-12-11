export function randomBelow(n){
 if(!Number.isSafeInteger(n)||n<1||n>4294967296) throw new RangeError('Invalid range');
 const a=new Uint32Array(1),limit=Math.floor(4294967296/n)*n;
 do{crypto.getRandomValues(a)}while(a[0]>=limit);
 return a[0]%n;
}
export function drawNumbers(min,max,count,repeat){
 const size=max-min+1;
 if(![min,max,count,size].every(Number.isSafeInteger)||size<1||size>4294967296||count<1||count>1000||(!repeat&&count>size))throw Error('Confira o intervalo e a quantidade (até 1000 resultados).');
 const result=[],map=new Map();
 for(let i=0;i<count;i++){
  const remaining=repeat?size:size-i,j=randomBelow(remaining);
  result.push(min+(repeat?j:(map.get(j)??j)));
  if(!repeat)map.set(j,map.get(remaining-1)??remaining-1);
 }
 return result;
}
export function drawTeams(names,count){
 if(!Number.isInteger(count)||count<1||count>names.length||names.length>2000)throw Error('Informe até 2000 participantes e uma quantidade válida de equipes.');
 const shuffled=[...names];
 for(let i=shuffled.length-1;i>0;i--){const j=randomBelow(i+1);[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
 const teams=Array.from({length:count},()=>[]);
 shuffled.forEach((name,i)=>teams[i%count].push(name));
 return teams;
}
if(typeof document!=='undefined'){
 const form=document.querySelector('#quick-draw');
 if(form)form.addEventListener('submit',event=>{
 event.preventDefault();
 const data=new FormData(form),out=document.querySelector('#quick-result');
 try{
 if(form.dataset.mode==='numbers')out.textContent=drawNumbers(Number(data.get('min')),Number(data.get('max')),Number(data.get('count')),data.has('repeat')).join(', ');
 else out.textContent=drawTeams(String(data.get('names')).split(/\r?\n/).map(s=>s.trim()).filter(Boolean),Number(data.get('count'))).map((team,i)=>'Equipe '+(i+1)+': '+team.join(', ')).join('\n');
 }catch(e){out.textContent=e.message;}
 });
}
