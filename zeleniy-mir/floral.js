(() => {
  const $ = s => document.querySelector(s);
  const KEY = 'zelmir-gift-v1';
  const moods = {
    nobilis: { name: 'Композиция из нобилиса', note: 'Зимний аромат хвои для дома и офиса' },
    bouquet: { name: 'Свежий авторский букет', note: 'Флорист соберёт под вкус получателя' },
    potted: { name: 'Горшечное растение и кашпо', note: 'Живой подарок, который останется надолго' },
    dome: { name: 'Роза в колбе', note: 'Стабилизированный цветок в стекле' }
  };
  const delivery = {
    pickup: 'Забрать на Ленинском пр., 15Б (круглосуточно)',
    courier: 'Доставка курьером по Йошкар-Оле'
  };

  let state = { mood: 'nobilis', amount: 4000, delivery: 'pickup' };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && moods[saved.mood]) state = { ...state, ...saved };
  } catch {}

  const slider = $('#budget');
  const moodBtns = document.querySelectorAll('[data-mood]');
  const presetBtns = document.querySelectorAll('[data-preset]');
  const delivBtns = document.querySelectorAll('[data-delivery]');
  const dlg = $('#dlg');

  const fmt = n => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';

  function catalogHint(n) {
    if (n < 2800) return 'Например, в каталоге «Зелёного Мира» на эту сумму есть Букет №51 (белая хризантема «Ромашка», 5 шт.) — 2 250 ₽.';
    if (n < 4000) return 'Например, на эту сумму в каталоге есть Букет №47 (роза «Пинк Флойд», лизиантус, хризантемы) — 2 800 ₽ или Букет №6 — 3 000 ₽.';
    if (n < 5750) return 'Например, на эту сумму в каталоге есть Букет №3 (15 альстромерий микс) — 4 000 ₽ или Букет №4 (роза «Кенделайт» и гвоздики) — 4 330 ₽.';
    return 'Например, на эту сумму хватит на Букет №12 (роза «Фатима Гарден», кустовые розы, эвкалипт) — 5 750 ₽ или крупную зимнюю композицию из нобилиса.';
  }

  function buildRequest() {
    return `Здравствуйте! Хочу оформить подарочный сертификат «Зелёного Мира» на ${fmt(state.amount)}. ` +
      `Ориентир по подарку: ${moods[state.mood].name}. Получение: ${delivery[state.delivery]}. ` +
      'Подскажите, пожалуйста, условия оплаты и как оформить сертификат?';
  }

  function render() {
    slider.value = state.amount;
    moodBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mood === state.mood)));
    presetBtns.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.preset) === state.amount)));
    delivBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.delivery === state.delivery)));

    $('#budget-val').textContent = fmt(state.amount);
    $('#catalog-text').textContent = catalogHint(state.amount);
    $('#tag-sum').textContent = fmt(state.amount);
    $('#tag-mood').textContent = moods[state.mood].name;
    $('#tag-delivery').textContent = delivery[state.delivery];

    const req = buildRequest();
    $('#msg-box').textContent = req;
    $('#mail-btn').href = 'mailto:zelmir2008@yandex.ru?subject=' +
      encodeURIComponent(`Подарочный сертификат Зелёный Мир · ${fmt(state.amount)}`) +
      '&body=' + encodeURIComponent(req);
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  }

  moodBtns.forEach(b => b.addEventListener('click', () => { state.mood = b.dataset.mood; render(); }));
  presetBtns.forEach(b => b.addEventListener('click', () => { state.amount = Number(b.dataset.preset); render(); }));
  delivBtns.forEach(b => b.addEventListener('click', () => { state.delivery = b.dataset.delivery; render(); }));
  slider.addEventListener('input', () => { state.amount = Number(slider.value); render(); });

  $('#ask-btn').addEventListener('click', () => { $('#copy-status').textContent = ''; dlg.showModal(); });
  $('#xbtn').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  $('#copy-btn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(buildRequest());
      $('#copy-status').textContent = 'Текст скопирован — вставьте его в Telegram или ВКонтакте.';
    } catch {
      $('#copy-status').textContent = 'Выделите сообщение выше и скопируйте вручную.';
    }
  });

  render();
})();
