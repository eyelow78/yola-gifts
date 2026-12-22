(() => {
  const $ = s => document.querySelector(s);
  const KEY = 'mari-restoran-gift-v1';
  const halls = {
    main: {
      title: 'Ужин у дровяной печи',
      hall: 'Основной зал · марийская национальная кухня',
      dish: 'Трёхслойные блины коман мелна из печи'
    },
    hunter: {
      title: 'Камерный вечер для двоих',
      hall: 'Зал «Дом охотника» · уютный стол',
      dish: 'Шульо мелна и горячие блюда из печи'
    },
    apiary: {
      title: 'Семейное застолье',
      hall: 'Зал «Дом пасечника» · для близких',
      dish: 'Паренге мелна, чай и традиционные угощения'
    }
  };
  let state = { hall: 'main', sum: '3 000 ₽', recipient: '' };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && halls[saved.hall]) state = { ...state, ...saved };
  } catch {}

  const hallBtns = document.querySelectorAll('[data-hall]');
  const sumBtns = document.querySelectorAll('[data-sum]');
  const input = $('#recipient');
  const dialog = $('#dlg');

  function buildMessage() {
    const h = halls[state.hall];
    const who = state.recipient.trim();
    const sumPart = state.sum === 'Уточнить'
      ? 'подскажите, пожалуйста, доступные номиналы подарочных сертификатов'
      : `ориентируемся на номинал ${state.sum}`;
    return `Здравствуйте! Хочу оформить подарочный сертификат в ресторан «Мари» (Марий Сийгудо). Формат: ${h.title} (${h.hall}), ${sumPart}` +
      (who ? `. Подпись на приглашении: «${who}». ` : '. ') +
      'Подскажите, как оплатить и когда удобно забрать сертификат на ул. Подольских Курсантов, 5?';
  }

  function render() {
    const h = halls[state.hall];
    hallBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.hall === state.hall)));
    sumBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sum === state.sum)));
    if (input.value !== state.recipient) input.value = state.recipient;

    $('#pv-title').textContent = h.title;
    $('#pv-hall').textContent = h.hall;
    $('#pv-dish').textContent = h.dish;
    $('#pv-sum').textContent = state.sum === 'Уточнить' ? 'Свой номинал' : state.sum;
    const who = state.recipient.trim();
    $('#pv-for').textContent = who ? `Приглашение для: ${who}` : 'Именное приглашение · можно подписать ниже';

    const msg = buildMessage();
    $('#draft').textContent = msg;
    $('#mail-link').href = 'mailto:marii.12@yandex.ru?subject=' +
      encodeURIComponent('Подарочный сертификат в ресторан «Мари»') +
      '&body=' + encodeURIComponent(msg);
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  }

  hallBtns.forEach(b => b.addEventListener('click', () => { state.hall = b.dataset.hall; render(); }));
  sumBtns.forEach(b => b.addEventListener('click', () => { state.sum = b.dataset.sum; render(); }));
  input.addEventListener('input', () => { state.recipient = input.value.slice(0, 60); render(); });

  $('#open-dlg').addEventListener('click', () => {
    $('#copy-msg').textContent = '';
    dialog.showModal();
  });
  $('#close-dlg').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target === dialog) dialog.close();
  });
  $('#copy-btn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(buildMessage());
      $('#copy-msg').textContent = 'Текст скопирован — вставьте его в сообщения группы ВК.';
    } catch {
      $('#copy-msg').textContent = 'Выделите текст выше и скопируйте вручную.';
    }
  });

  render();
})();
