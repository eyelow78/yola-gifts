(() => {
  const $ = s => document.querySelector(s);
  const KEY = 'extreme12-pass-v1';
  const catalog = {
    drive: [
      { id: 'quad', code: 'EXP-01', name: 'Квадроциклы', price: 'от 5 500 ₽', desc: 'Маршрут с инструктором, экипировка и драйв по трассе' },
      { id: 'shoot', code: 'EXP-02', name: 'Стрельбы', price: 'от 5 000 ₽', desc: 'Инструктаж, техника безопасности и стрелковая программа' },
      { id: 'nytour', code: 'EXP-03', name: 'Новогодний тур', price: 'от 24 990 ₽', desc: 'Праздничный выезд с командой Extreme12 и гидами' }
    ],
    sky: [
      { id: 'bridge', code: 'EXP-04', name: 'Прыжки с моста', price: 'от 7 000 ₽', desc: 'Роупджампинг под контролем опытных инструкторов' },
      { id: 'para', code: 'EXP-05', name: 'Прыжки с парашютом', price: 'от 11 000 ₽', desc: 'Подготовка перед стартом и яркие кадры с прыжка' },
      { id: 'balloon', code: 'EXP-06', name: 'Полёт на воздушном шаре', price: '15 000 ₽', desc: 'Высота, тишина и панорама с высоты птичьего полёта' }
    ],
    trail: [
      { id: 'raft', code: 'EXP-07', name: 'Сплав', price: 'от 5 000 ₽', desc: 'Активный водный маршрут и сопровождение на всём пути' },
      { id: 'kamskoe', code: 'EXP-08', name: 'Камское Устье', price: 'от 6 000 ₽', desc: 'Живописные скалы, маршрут выходного дня и фото' }
    ]
  };

  let state = { tab: 'drive', itemId: 'quad', city: 'Йошкар-Ола' };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && catalog[saved.tab]) state = { ...state, ...saved };
  } catch {}

  const routesBox = $('#routes');
  const tabBtns = document.querySelectorAll('[data-tab]');
  const cityBtns = document.querySelectorAll('[data-city]');
  const dlg = $('#dlg');

  function activeItem() {
    const list = catalog[state.tab];
    return list.find(x => x.id === state.itemId) || list[0];
  }

  function buildMessage() {
    const item = activeItem();
    return `Здравствуйте! Хочу оформить подарочный сертификат Extreme12 на «${item.name}» (${item.price}). ` +
      `Город выезда / получения: ${state.city}. Подскажите, пожалуйста, точную стоимость, срок действия сертификата и как его оплатить?`;
  }

  function render() {
    const list = catalog[state.tab];
    if (!list.some(x => x.id === state.itemId)) state.itemId = list[0].id;
    const item = activeItem();

    tabBtns.forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === state.tab)));
    cityBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.city === state.city)));

    routesBox.innerHTML = '';
    list.forEach(r => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'route-btn';
      btn.setAttribute('aria-pressed', String(r.id === item.id));
      btn.innerHTML = `<span><b>${r.name}</b><small>${r.desc}</small></span><span class="p">${r.price}</span>`;
      btn.addEventListener('click', () => { state.itemId = r.id; render(); });
      routesBox.appendChild(btn);
    });

    $('#stub-code').textContent = `${item.code} · Выезд: ${state.city}`;
    $('#stub-name').textContent = item.name;
    $('#stub-desc').textContent = item.desc;
    $('#stub-price').textContent = item.price;

    const msg = buildMessage();
    $('#draft').textContent = msg;
    $('#mail-go').href = 'mailto:extremeclub12@mail.ru?subject=' +
      encodeURIComponent(`Подарочный сертификат Extreme12 · ${item.name}`) +
      '&body=' + encodeURIComponent(msg);
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  }

  tabBtns.forEach(b => b.addEventListener('click', () => {
    state.tab = b.dataset.tab;
    state.itemId = catalog[state.tab][0].id;
    render();
  }));
  cityBtns.forEach(b => b.addEventListener('click', () => { state.city = b.dataset.city; render(); }));

  $('#go-btn').addEventListener('click', () => { $('#copied').textContent = ''; dlg.showModal(); });
  $('#cls').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  $('#copy-msg').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(buildMessage());
      $('#copied').textContent = 'Текст скопирован — отправьте его менеджеру в Telegram.';
    } catch {
      $('#copied').textContent = 'Скопируйте сообщение из поля выше вручную.';
    }
  });

  render();
})();
