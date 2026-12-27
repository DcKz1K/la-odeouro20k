'use strict';
const $ = id => document.getElementById(id);
const reais = n => n.toLocaleString('pt-BR', {style:'currency',currency:'BRL'});
const modelos = {
  C001:{nome:'Amora',mm:{10:100,25:226},texto:'Comece com uma asa de 13 cm, uma base de 9,6 cm e uma fita de 10 cm para o centro.'},
  P147:{nome:'Olívia',mm:{10:100,22:380,25:126},texto:'Cruze duas asas de 19 cm sobre a base de 12,6 cm. O corte em viés dá às duas pontas o mesmo acabamento.'},
  P262:{nome:'Rosa',mm:{10:100,15:244,25:431},texto:'Sobreponha dois pares de asas. O primeiro usa duas tiras de 16 cm. O segundo, duas de 12,2 cm.'}
};
const bonus = [
 ['Guia de impressão','Confira o tamanho da base antes de cortar a fita.'],
 ['Ficha de produção','Registre cores, quantidades, prazos e acabamento.'],
 ['Fotos com o celular','Mostre a cor, o volume e a presilha de cada peça.'],
 ['Materiais de bancada','Planeje a compra das fitas para o primeiro lote.'],
 ['Guia de precificação','Inclua seu tempo de trabalho e as taxas no preço.'],
 ['12 paletas de cores','Combine as asas, a base e o centro do laço.'],
 ['Atendimento no WhatsApp','Adapte as mensagens para confirmar encomendas.'],
 ['Minicatálogo','Apresente nove opções ilustradas com seus códigos.'],
 ['Frases de divulgação','Use textos prontos para divulgar sua coleção.']
];
$('lista').innerHTML=bonus.map(([titulo,descricao],i)=>
  '<article><img loading="lazy" width="240" height="340" alt="" src="assets/bonus'+(i+1)+'.webp"><div><b>0'+(i+1)+' · '+(i<3?'Nos dois planos':'Premium')+'</b><h3>'+titulo+'</h3><p>'+descricao+'</p></div></article>'
).join('');

const form=$('form');
const padrao={10:'0,90',15:'1,10',22:'1,30',25:'1,50',38:'2,00'};
let valores={...padrao};
function escolher(id) {
  const m=modelos[id];
  if(!m)return;
  document.querySelectorAll('[data-id]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===id)));
  $('folha').href='assets/'+id+'.pdf';
  $('ficha').src='assets/'+id+'.webp';
  $('ficha').alt='Ficha ilustrada do laço '+m.nome+' '+id;
  $('explica').textContent=m.texto;
  $('mini').src='assets/'+id+'.svg';
  $('modelo').value=id;
  $('metros').replaceChildren();
  for(const [w,mm] of Object.entries(m.mm)){
    const label=document.createElement('label'), campo=document.createElement('input'), consumo=document.createElement('small');
    label.textContent='Fita '+w+' mm (R$/m)';
    campo.name='fita'+w;campo.inputMode='decimal';campo.value=valores[w];
    campo.oninput=()=>{valores[w]=campo.value};
    consumo.textContent=(mm/10).toLocaleString('pt-BR')+' cm por laço';
    label.append(campo,consumo);$('metros').append(label);
  }
  calcular();
}
function calcular(){
  let valido=true;
  const d={};
  for(const el of form.querySelectorAll('input')){
    const v=el.value.trim().replace(',','.');
    const ok=/^\d+(\.\d+)?$/.test(v)&&Number.isFinite(Number(v))&&Number(v)<=1000000;
    const qtdInvalida=el.name==='quantidade' && (!/^\d{1,4}$/.test(v) || Number(v)<1);
    el.setAttribute('aria-invalid',String(!ok||qtdInvalida));
    if(qtdInvalida)d.quantidadeInvalida=true;
    valido=valido&&ok;
    d[el.name]=Number(v);
  }
  const fitas=Object.entries(modelos[$('modelo').value].mm).reduce((sum,[w,mm])=>sum+mm*d['fita'+w]/1000,0);
  const custo=fitas*(1+d.reserva/100)+d.itens+d.embalagem+d.fixas+d.minutos*d.hora/60;
  const percent=d.taxa+d.margem;
  const erro=d.quantidadeInvalida?'Use uma quantidade inteira de 1 a 9.999 laços.':!valido?'Preencha os campos com números de 0 a 1.000.000.':percent>=100?'Taxas e margem juntas precisam ficar abaixo de 100%.':custo<=0?'Informe um custo maior que zero.':'';
  $('erro').hidden=!erro;
  $('erro').textContent=erro;
  if(erro){$('pedido').textContent='Total do pedido';$('total').textContent='—';$('ganho').textContent='';for(const k of ['preco','custo','taxas','sobra'])$(k).textContent='—';return;}
  const preco=Math.ceil((custo/(1-percent/100)-1e-10)*100)/100;
  $('preco').textContent=reais(preco);
  $('pedido').textContent='Total para '+d.quantidade+(d.quantidade===1?' laço':' laços');
  $('total').textContent=reais(preco*d.quantidade);
  $('ganho').textContent='Sobra estimada no pedido de '+reais((preco*(1-d.taxa/100)-custo)*d.quantidade);
  $('custo').textContent=reais(custo);
  $('taxas').textContent=reais(preco*d.taxa/100);
  $('sobra').textContent=reais(preco*(1-d.taxa/100)-custo);
}
document.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>escolher(b.dataset.id));
$('modelo').onchange=e=>escolher(e.target.value);
form.addEventListener('input',e=>{if(e.target.tagName==='INPUT')calcular()});
form.addEventListener('submit',e=>e.preventDefault());
form.addEventListener('reset',()=>setTimeout(()=>{valores={...padrao};escolher('C001')},0));
escolher('C001');

const loja=window.LOJA||{};
function seguro(raw){
  try {const url=new URL(raw);if(url.protocol==='https:'&&!url.username&&!url.password)return url;}catch{}
  return null;
}
function linkCheckout(raw,origem){
  const url=seguro(raw);
  if(!url)return null;
  for(const [k,v] of new URLSearchParams(origem)){
    if(/^(utm_[a-z0-9_]+|fbclid|gclid|ttclid|src|sck)$/i.test(k)&&!url.searchParams.has(k))url.searchParams.set(k,v);
  }
  return url.href;
}
document.querySelectorAll('[data-price]').forEach(el=>{
  const valor=loja[el.dataset.price]?.valor;
  if(Number.isFinite(valor)&&valor>0)el.textContent=reais(valor);
});
document.querySelectorAll('[data-buy]').forEach(a=>{
  const link=linkCheckout(loja[a.dataset.buy]?.checkout,location.search);
  if(link)a.href=link;
  else{
    a.setAttribute('aria-haspopup','dialog');
    a.addEventListener('click',e=>{e.preventDefault();$('aviso').showModal()});
  }
});
$('fechar').onclick=()=>$('aviso').close();
const contato=seguro(loja.contato);
if(contato){$('suporte').href=contato.href;$('suporte').hidden=false;}

function tamanhoGrande(ativo){
  $('grande').classList.toggle('big',ativo);
  $('tamanho').textContent=ativo?'Reduzir':'Ampliar';
  $('zoomscroll').scrollTop=ativo?Math.round($('grande').clientHeight*.4):0;
  $('zoomscroll').scrollLeft=0;
}
$('ampliar').onclick=()=>{
  $('grande').src='assets/kit-9-bonus-1254.webp';
  $('vitrine').showModal();
  tamanhoGrande(false);
};
$('tamanho').onclick=()=>tamanhoGrande(!$('grande').classList.contains('big'));
$('grande').onclick=$('tamanho').onclick;
$('sair').onclick=$('verlista').onclick=()=>$('vitrine').close();
$('vitrine').addEventListener('click',e=>{
  if(e.target!==$('vitrine'))return;
  const r=e.target.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('vitrine').close();
});

// Vitrine e acesso aos planos no celular.
(() => {
  const galeria=$('galeria'), pausa=$('pausa');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let stopped=motion.matches;
  function syncGallery(){
    galeria.classList.toggle('parada', stopped);
    pausa.textContent=stopped?'Reproduzir vitrine':'Pausar vitrine';
  }
  pausa.addEventListener('click',()=>{stopped=!stopped;syncGallery()});
  motion.addEventListener?.('change',event=>{stopped=event.matches;syncGallery()});
  syncGallery();
  const dock=$('atalho');
  const first=document.querySelector('.intro'), plans=$('planos');
  let pending=false;
  function syncDock(){
    pending=false;
    const editing=document.activeElement?.matches('input,select,textarea');
    dock.hidden=innerWidth>800 || editing || first.getBoundingClientRect().bottom>0 ||
      plans.getBoundingClientRect().top<innerHeight+6 || Boolean(document.querySelector('dialog[open]'));
  }
  function scheduleDock(){
    if(pending)return;
    pending=true;
    requestAnimationFrame(syncDock);
  }
  for(const event of ['scroll','resize','pageshow','focusin','focusout'])
    window.addEventListener(event,scheduleDock,{passive:true});
  document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',scheduleDock));
  syncDock();
})();
