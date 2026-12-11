const options = document.querySelector('#wheel-options');
const count = document.querySelector('#wheel-count');
const preview = document.querySelector('#wheel-preview');
const spin = document.querySelector('#wheel-spin');
const result = document.querySelector('#wheel-result');
const colors = ['#326ca8','#b26a39','#487d65','#7853a8','#a83e65','#357e89'];
const entries = () => options.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
function refresh() {
  const list = entries();
  count.textContent = list.length + ' opções';
  spin.disabled = list.length < 2 || list.length > 1000;
  result.textContent = list.length > 1000 ? 'Use até 1000 opções.' : '';
  const n = Math.max(1,list.length);
  preview.style.background = 'conic-gradient(' + Array.from({length:n},(_,i)=>colors[i%colors.length]+' '+(i*360/n)+'deg '+((i+1)*360/n)+'deg').join(',') + ')';
}
options.addEventListener('input',refresh);
spin.addEventListener('click',()=>{
  const list = entries();
  if(list.length < 2 || list.length > 1000) return;
  const random = new Uint32Array(1);
  const limit = Math.floor(4294967296/list.length)*list.length;
  do { crypto.getRandomValues(random); } while(random[0]>=limit);
  const index = random[0]%list.length;
  result.textContent = 'Resultado: '+list[index];
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches && preview.animate) {
    preview.getAnimations().forEach(a=>a.cancel());
    preview.animate([{transform:'rotate(0deg)'},{transform:'rotate(720deg)'}],{duration:500,easing:'ease-out'});
  }
});
refresh();
