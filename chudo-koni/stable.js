(() => {
  const $ = s => document.querySelector(s);
  const KEY = 'chudokoni-gift-v1';

  const visits = {
    family: {
      name: 'Семейная поездка',
      basePrice: 3000,
      prefix: 'от ',
      detail: 'До 5 человек · знакомство с лошадьми и экскурсия по комплексу'
    },
    photo: {
      name: 'Фотосессия с лошадью',
      detail: 'Аренда лошади с инструктором в снежном лесу или крытом манеже'
    },
    agility: {
      name: 'Аджилити с лошадьми',
      basePrice: 950,
      prefix: '',
      detail: 'Занятие с лошадью в руках для взрослых (будни после 18:30)'
    },
    lesson: {
      name: 'Индивидуальная тренировка',
      basePrice: null,
      detail: 'Занятие верхом с инструктором для взрослых и детей в крытом манеже'
    }
  };

  let state = { visit: 'family', tea: false, photoDur: '60' };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && visits[saved.visit]) state = { ...state, ...saved };
  } catch {}

  const visitBtns = document.querySelectorAll('[data-visit]');
  const durBtns = document.querySelectorAll('[data-dur]');
  const teaBox = $('#tea-check');
  const dlg = $('#dlg');

  const fmt = n => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';

  function computeSummary() {
    const v = visits[state.visit];
    if (state.visit === 'family') {
      const total = v.basePrice + (state.tea ? 300 : 0);
      const extra = state.tea ? ' + чаепитие в тёплой беседке (+300 ₽)' : '';
      return {
        title: v.name,
        priceText: `от ${fmt(total)}`,
        detail: v.detail + extra,
        short: `${v.name} (до 5 человек)${extra} — от ${fmt(total)}`
      };
    }
    if (state.visit === 'photo') {
      const isHour = state.photoDur === '60';
      const price = isHour ? 3000 : 2000;
      const durText = isHour ? '1 час' : '30 минут';
      return {
        title: `${v.name} · ${durText}`,
        priceText: fmt(price),
        detail: v.detail,
        short: `${v.name} (${durText}, с инструктором) — ${fmt(price)}`
      };
    }
    if (state.visit === 'agility') {
      return {
        title: v.name,
        priceText: fmt(v.basePrice),
        detail: v.detail,
        short: `${v.name} (в руках, для взрослых) — ${fmt(v.basePrice)}`
      };
    }
    return {
      title: v.name,
      priceText: 'Уточнить цену',
      detail: v.detail,
      short: `${v.name} (для взрослых и детей, в крытом манеже)`
    };
  }

  function buildMessage() {
    const s = computeSummary();
    return `Здравствуйте! Хочу оформить подарочный сертификат в клуб «Чудо-Кони» (Большой Шаплак). ` +
      `Выбранный формат: ${s.short}. Подскажите, пожалуйста, точную стоимость, как оплатить и получить сертификат?`;
  }

  function render() {
    visitBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.visit === state.visit)));
    durBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.dur === state.photoDur)));
    teaBox.checked = !!state.tea;

    $('#extra-family').hidden = state.visit !== 'family';
    $('#extra-photo').hidden = state.visit !== 'photo';

    const s = computeSummary();
    $('#v-name').textContent = s.title;
    $('#v-detail').textContent = s.detail;
    $('#v-total').textContent = s.priceText;

    const msg = buildMessage();
    $('#preview-msg').textContent = msg;
    $('#wa-link').href = 'https://wa.me/79379370033?text=' + encodeURIComponent(msg);
    $('#mail-link').href = 'mailto:chudo-koni@mail.ru?subject=' +
      encodeURIComponent(`Подарочный сертификат Чудо-Кони · ${s.title}`) +
      '&body=' + encodeURIComponent(msg);
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  }

  visitBtns.forEach(b => b.addEventListener('click', () => { state.visit = b.dataset.visit; render(); }));
  durBtns.forEach(b => b.addEventListener('click', () => { state.photoDur = b.dataset.dur; render(); }));
  teaBox.addEventListener('change', () => { state.tea = teaBox.checked; render(); });

  $('#open-btn').addEventListener('click', () => { $('#cmsg').textContent = ''; dlg.showModal(); });
  $('#closex').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  $('#copy-btn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(buildMessage());
      $('#cmsg').textContent = 'Текст скопирован.';
    } catch {
      $('#cmsg').textContent = 'Скопируйте сообщение из окна выше вручную.';
    }
  });

  render();
})();
