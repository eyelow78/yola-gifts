const el = id => document.getElementById(id);
const examples = [
  [1649, 'Миофасциальный массаж, 40 мин'],
  [1950, 'Лимфодренажный массаж, 60 мин'],
  [2500, 'Классический массаж, 60 мин'],
  [2900, 'Релаксирующий массаж, 60 мин'],
  [3250, 'Глиняное обёртывание'],
  [5050, '«Силуэт мечты» с массажем тела'],
  [6050, '«Шёпот какао» с массажем тела'],
  [8250, '«Шёпот какао» с массажем тела и лица']
];
const money = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0₽';
const buttons = [...document.querySelectorAll('[data-n]')];
const dialog = document.querySelector('dialog');
const field = el('sum');
const key = 'orchid-nominal-v1';
let preset = '3250';
try {
  const data = JSON.parse(localStorage.getItem(key));
  if (data && buttons.some(b => b.dataset.n === data.preset)) {
    preset = data.preset;
    field.value = data.custom;
  }
} catch {}
function render() {
  const custom = preset === 'own';
  el('custom').hidden = !custom;
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.n === preset)));
  const str = custom ? field.value.replace(/\s/g,'') : preset;
  const amount = /^\d{1,7}$/.test(str) ? Number(str) : 0;
  field.setAttribute('aria-invalid', String(!amount && !!str));
  el('error').textContent = amount || !str ? '' : 'Введите положительную сумму до 7 цифр, без копеек.';
  el('price').textContent = amount ? money(amount) : '— ₽';
  const sample = examples.filter(([n]) => n <= amount).pop();
  el('caption').textContent = sample ? 'Например, на эту сумму' : 'Свободный номинал';
  el('example').textContent = sample ? sample[1] + ' · ' + money(sample[0]) : 'Если процедура дороже, можно доплатить.';
  try {localStorage.setItem(key, JSON.stringify({preset, custom: amount && custom ? str : ''}));} catch {}
  return amount;
}
buttons.forEach(b => b.addEventListener('click', () => {
  preset = b.dataset.n;
  render();
  if (preset === 'own') field.focus();
}));
field.addEventListener('input', render);
function requestGift(event) {
  event.preventDefault();
  const amount = render();
  if (!amount) {
    el('error').textContent ||= 'Укажите сумму в рублях.';
    field.setAttribute('aria-invalid','true');
    field.focus();
    return;
  }
  const message = 'Здравствуйте! Хочу приобрести новогодний подарочный сертификат в SPA «Белая Орхидея» на ' + money(amount) + '. Подскажите, пожалуйста, как его оплатить и получить?';
  el('message').textContent = message;
  el('telegram').href = 'https://t.me/belorhideya?text=' + encodeURIComponent(message);
  el('copy').textContent = 'Скопировать';
  dialog.showModal();
}
el('picker').addEventListener('submit',requestGift);
document.querySelector('#picker .next').addEventListener('click',requestGift);
field.addEventListener('keydown', event => {
  if (event.key==='Enter' && !event.isComposing) requestGift(event);
});
dialog.querySelector('.close').onclick = () => dialog.close();
el('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(el('message').textContent);
    el('copy').textContent = 'Скопировано';
  } catch {
    window.getSelection().selectAllChildren(el('message'));
    el('copy').textContent = 'Выделено';
  }
};
render();
const glass = LiquidGlass.apply(el('gift'), {source:el('satin'), blur:2, distortion:7});
