const find = s => document.querySelector(s);
const fares = {
  '1':['Бронзовый','Одно место в группе','12 000 ₽'],
  '2':['Серебряный','Полёт для двоих','40 000 ₽'],
  '4':['Платиновый','Своя компания из четырёх','50 000 ₽']
};
const parties = document.querySelectorAll('[data-pax]');
function pick(key){
  const [name,details,price] = fares[key];
  parties.forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.pax===key)));
  find('#kind').textContent=name;
  find('#desc').textContent=details;
  find('#price').textContent=price;
  const message='Здравствуйте! Хочу подарить сертификат «'+name+'» за '+price+' в Йошкар-Оле. '+details+'. Подскажите, как его оплатить и получить?';
  find('#draft').textContent=message;
  find('#send').href='https://wa.me/79278830444?text='+encodeURIComponent(message);
  try{localStorage.setItem('ll12pax',key)}catch{}
}
let initial='2';
try{initial=localStorage.getItem('ll12pax')}catch{}
pick(Object.hasOwn(fares,initial)?initial:'2');
parties.forEach(el=>el.addEventListener('click',()=>pick(el.dataset.pax)));
const d=find('dialog');
find('#start').onclick=()=>{find('#copy').textContent='Скопировать текст';d.showModal()};
find('#close').onclick=()=>d.close();
find('#copy').onclick=async function(){
  try{await navigator.clipboard.writeText(find('#draft').textContent);this.textContent='Скопировано'}
  catch{const range=document.createRange();range.selectNodeContents(find('#draft'));getSelection().removeAllRanges();getSelection().addRange(range);this.textContent='Скопируйте выделенный текст'}
};
const surfaces = [...document.querySelectorAll('.phone,.ticket')].map(el =>
  LiquidGlass.apply(el,{blur:2,distortion:7}));

// In WebKit paint the very same responsive crop into the backdrop and the glass.
if(surfaces.some(fx=>fx.mode==='basic')){
  const scene=find('.scene'), art=find('.land'), backdrop=document.createElement('canvas');
  backdrop.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:-2;pointer-events:none';
  scene.prepend(backdrop);
  const ctx=backdrop.getContext('2d');
  function paint(){
    const {width:w,height:h}=scene.getBoundingClientRect();
    const y=art.offsetTop, bh=art.offsetHeight;
    if(!art.naturalWidth||!w||!bh)return;
    const ratio=Math.min(devicePixelRatio,2,2800/Math.max(w,h));
    backdrop.width=Math.round(w*ratio);backdrop.height=Math.round(h*ratio);
    ctx.scale(ratio,ratio);
    const scale=Math.max(w/art.naturalWidth,bh/art.naturalHeight);
    const [px,py]=getComputedStyle(art).objectPosition.split(' ').map(s=>parseFloat(s)/100);
    const iw=art.naturalWidth*scale,ih=art.naturalHeight*scale;
    ctx.save();
    ctx.beginPath();ctx.rect(0,y,w,bh);ctx.clip();
    ctx.drawImage(art,(w-iw)*px,y+(bh-ih)*py,iw,ih);
    if(matchMedia('(max-width:700px)').matches){
      const fade=ctx.createLinearGradient(0,y,0,y+bh);
      for(const [t,c] of [[0,'transparent'],[.1,'black'],[.88,'black'],[1,'transparent']])fade.addColorStop(t,c);
      ctx.globalCompositeOperation='destination-in';ctx.fillStyle=fade;ctx.fillRect(0,y,w,bh);
    }
    ctx.restore();
    ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#041b37';ctx.fillRect(0,0,w,h);
    art.style.visibility='hidden';
    surfaces.forEach(fx=>fx.update({source:backdrop}));
  }
  const resize=new ResizeObserver(paint);
  resize.observe(scene);resize.observe(art);art.addEventListener('load',paint);
  paint();
}
