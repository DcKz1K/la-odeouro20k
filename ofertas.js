// Links de pagamento da Vopax. Preencha entre aspas e confira os valores
// na Vopax. O pop-up e o presente usam o mesmo checkout promocional.
(() => {
  const pagamentos = {
    basico: "",   // Básico de R$ 10,00
    premium: "",  // Premium de R$ 37,00
    oferta: ""    // Premium de R$ 19,90
  };

  // O arquivo config.js de um site já existente pode ter links e contato.
  const loja = window.LOJA || {};
  for (const [id, valor] of Object.entries({basico:10, premium:37, oferta:19.90})) {
    const antigo = loja[id] || {};
    loja[id] = {...antigo, valor, checkout: pagamentos[id].trim() || antigo.checkout || ""};
  }
  window.LOJA = loja;

  const byId = id => document.getElementById(id);
  const upgrade = byId('upgrade');
  const gift = byId('gift');
  const openModal = () => document.querySelector('dialog[open]');
  const key = 'lacos-presente-v1:' + (location.pathname.replace(/\/+$/,'') || '/');
  let shown = false;
  let departing = false;
  let returning = false;
  let taps = 0;
  try { shown = sessionStorage.getItem(key) === '1'; } catch {}

  byId('abrir-basico').addEventListener('click', () => {
    if (openModal()) return;
    upgrade.showModal();
    upgrade.scrollTop = 0;
    byId('upgrade-title').focus({preventScroll:true});
  });

  for (const modal of [gift, upgrade]) {
    modal.querySelectorAll('[data-close]').forEach(btn=>btn.addEventListener('click',()=>modal.close()));
    modal.addEventListener('click', event => {
      if (event.target !== modal) return;
      const r = modal.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) modal.close();
    });
  }

  function showGift(){
    if (shown || departing || document.hidden || document.fullscreenElement || openModal()) return;
    gift.showModal();
    shown = true;
    try {sessionStorage.setItem(key,'1')} catch {}
    byId('gift-title').focus({preventScroll:true});
  }
  const trigger=byId('abrir-presente');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  trigger.addEventListener('click',()=>{
    if(taps>=3)return;
    gift.querySelectorAll('.gift-dots i')[taps++].classList.add('lit');
    if(taps<3){
      byId('gift-step').textContent=taps===1?'Mais 2 toques':'Só mais 1 toque!';
      const parcel=gift.querySelector('.parcel');
      if(!reduced.matches && parcel.animate)parcel.animate(
        {transform:['rotate(0)','rotate(-12deg) scale(1.12)','rotate(9deg)','rotate(0)']},300);
      return;
    }
    gift.classList.add('opened');
    setTimeout(()=>{
      gift.querySelector('.gift-intro').hidden=true;
      gift.querySelector('.gift-result').hidden=false;
      gift.setAttribute('aria-labelledby','gift-win');
      if(gift.open){byId('gift-win').focus({preventScroll:true});gift.scrollTop=0}
    },reduced.matches ? 0 : 360);
  });

  // Só uma exibição por sessão. A navegação para o checkout tem prioridade.
  document.addEventListener('click', e=>{
    const link=e.target.closest('a[data-buy]');
    if(link && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && link.protocol==='https:' && link.getAttribute('href')!=='#planos'){
      departing=true;
      returning=false;
    }
  });
  window.addEventListener('pageshow',()=>{departing=false; returning=false;});
  function leave(e){
    if(e.clientY<=5 && !e.relatedTarget && e.buttons===0 && !e.sourceCapabilities?.firesTouchEvents)showGift();
  }
  document.documentElement.addEventListener('mouseleave',leave);
  document.addEventListener('mouseout',leave);

  let touch=matchMedia('(pointer:coarse)').matches;
  let high=scrollY, last=scrollY, peak=scrollY, start=0, touched=false, navigatingUntil=0;
  let prevHash=location.hash;
  window.addEventListener('touchstart',()=>{touch=true;touched=true;},{passive:true});
  document.addEventListener('click',e=>{
    if(e.target.closest('a[href^="#"]'))navigatingUntil=performance.now()+1000;
  });
  // Ao voltar de uma seção interna. Não cria entradas artificiais no histórico.
  window.addEventListener('popstate',()=>{
    if(prevHash && !location.hash)showGift();
    prevHash=location.hash;
  });
  window.addEventListener('hashchange',()=>{prevHash=location.hash});
  window.addEventListener('scroll',()=>{
    if(!touch || shown || departing)return;
    const y=Math.max(0,scrollY),now=performance.now();
    if(y>=last || now<navigatingUntil || openModal()){peak=y;start=now}
    else if(now-start>550){peak=last;start=now}
    high=Math.max(high,y);
    if(touched && now>=navigatingUntil && y<last && high>innerHeight*.45 && (y<=70 || peak-y>Math.max(290,innerHeight*.4)))showGift();
    last=y;
  },{passive:true});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      returning=touch && !departing && !shown && (touched || high>innerHeight*.3) && !openModal();
    }else if(returning){
      returning=false;
      showGift();
    }
  });
})();
