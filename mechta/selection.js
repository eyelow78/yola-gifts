const choices = [
  {name:'Шоколадный Рай', description:'Скрабирование, обёртывание и общий массаж тела.', price:'4 590 ₽', sum:'5 000 ₽', term:'6 месяцев', use:'многократный', id:455773},
  {name:'Забота и энергия', description:'Массаж спины (45 мин), лица (30 мин) и головы (15 мин), кремовая маска для лица.', price:'3 900 ₽', sum:'4 000 ₽', term:'3 месяца', use:'многократный', id:455772},
  {name:'SPA выходного дня', description:'Общий массаж тела, реафирмирующий массаж лица, фито-солевое обёртывание и прессотерапия.', price:'6 900 ₽', sum:'7 000 ₽', term:'6 месяцев', use:'однократный', id:455774}
];
const el = id => document.getElementById(id);
const panel = el('panel');
panel.querySelector('.close').onclick = event => {
  event.preventDefault();
  panel.close();
};
let selected = 0;
try {
  const cached = Number(localStorage.getItem('mechta.ritual'));
  if (choices[cached]) selected = cached;
} catch {}
const rows = choices.map((item, index) => {
  const button = document.createElement('button');
  button.className='ritual';
  button.innerHTML = `<span class="dot"></span><span class="name">${item.name}</span><span class="price">${item.price}</span><span class="desc">${item.description}</span>`;
  button.onclick=()=>choose(index);
  el('rituals').append(button);
  return button;
});
function choose(index) {
  selected=index;
  try { localStorage.setItem('mechta.ritual',String(index)); } catch {}
  const item = choices[index];
  rows.forEach((row,i)=>row.setAttribute('aria-pressed',String(i===index)));
  el('term').textContent=item.term+' · '+item.use;
  el('sum').textContent=el('amount').textContent=item.sum;
}
choose(selected);
function show(title, html) {
  el('title').textContent=title;
  el('content').innerHTML=html;
  if (!panel.open) panel.showModal();
  panel.scrollTop=0;
  panel.querySelector('.close').focus();
}
el('compare').onclick=()=>{
  show('Сравнить ритуалы',choices.map(item=>`<button class="option">
    <span class="name">${item.name}</span><small>${item.description}</small>
    <small>Ритуал за ${item.price} · Сертификат на ${item.sum}</small>
    <small>${item.term} с покупки · ${item.use}</small><b>Выбрать сертификат →</b></button>`).join(''));
  panel.querySelectorAll('.option').forEach((option,index)=>option.onclick=()=>{
    choose(index);
    order();
  });
};
function order(){
  const item=choices[selected];
  const text=encodeURIComponent(`Здравствуйте! Хочу подарить сертификат «Мечта Бьюти» в Йошкар-Оле на ${item.sum} для программы «${item.name}». Подскажите, как получить сертификат?`);
  show('Ваш SPA-подарок',`
    <p><strong>${item.name}</strong> · ${item.description}</p>
    <div class="summary">
      <div>Стоимость ритуала <b>${item.price}</b></div>
      <div>Номинал сертификата <b>${item.sum}</b></div>
    </div>
    <p>Это ближайший номинал, который покрывает стоимость ритуала. Получатель может выбрать и другие услуги салона.</p><br>
    <p>Сертификат ${item.use}, действует ${item.term} со дня покупки в Йошкар-Оле. ${item.id===455774?'Уточните у салона, что будет с остатком после визита.':''}</p><br>
    <p>Оформление и оплата проходят в YCLIENTS. Способ получения уточните в салоне.</p>
    <a class="buy" href="https://o2425.yclients.com/certificates/${item.id}" target="_blank" rel="noopener">В YCLIENTS · ${item.sum} ↗</a>
    <a class="ask" href="https://wa.me/79278857813?text=${text}" target="_blank" rel="noopener">Спросить в WhatsApp ↗</a>`);
}
el('order').onclick=order;
panel.addEventListener('click',event=>{
  const rect=panel.getBoundingClientRect();
  if(event.target===panel && (event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)) panel.close();
});
const glass=LiquidGlass.apply(document.querySelector('.gift'),{source:el('winter'),blur:2,distortion:7});
