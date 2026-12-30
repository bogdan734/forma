// Телефон, виджет, браузер и данные: то, что появляется вместе со своим сервером
const Link = {
  os: /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'ios' : 'and', phone: null, url: {},
  async make(kind) { const r = await api('POST', 'link/' + kind); if (!r.ok) throw new Error(kind); const { link } = await r.json(); this.url[kind] = kind === 'web' ? `${location.origin}/app/#k=${link}` : `${location.origin}/${kind}/${link}`; return this.url[kind] },
  cut: kind => api('DELETE', 'link/' + kind), open: url => tg ? tg.openLink(url) : open(url, '_blank', 'noopener'),
};
const oneAtTime = async f => { if (S.busy) return; S.busy = 'link'; paintSheet(); try { await f() } catch { toast('Нет связи. Попробуй ещё раз') } S.busy = ''; if (S.sheet) paintSheet() };
const stepsList = a => `<ol class="steps">${a.map(t => `<li>${t}</li>`).join('')}</ol>`, osPick = () => chips('os', { and: 'Android', ios: 'iPhone' }, Link.os, 'os');
const secret = kind => `<code class="link">${esc(Link.url[kind])}</code>${btn('Скопировать адрес', 'copy', Link.url[kind], 'go wide')}`;

const HOW = {
  and: () => [
    'Поставь <b>Life Dashboard</b>: бесплатно из F‑Droid или с GitHub, в Google Play за 5 €. Нужен Android 9 или новее.', 'На вкладке Health нажми Add destination, вставь скопированный адрес и нажми Add webhook.',
    'В What to send включи только Steps, Sleep, Weight и Exercise и разреши их читать.', 'В When to send оставь раз в час и нажми Sync Now.', 'Часы и браслет должны сами писать в Health Connect: это включают в их программе.',
  ],
  ios: () => [
    'Открой программу «Команды» и создай новую команду.', 'Добавь «Найти данные Здоровья»: тип Шаги, дата начала сегодня, единица группирования День.', 'Если носишь часы ночью, добавь ещё одно такое же действие для сна, потом «Подсчитать статистику», сумма длительности.',
    'Для веса добавь «Найти данные Здоровья»: тип Вес, последние первыми, ограничение 1.', 'Добавь «Получить содержимое URL»: вставь адрес, метод POST, тело запроса JSON и поля <b>steps</b>, <b>sleep</b>, <b>kg</b> с найденными числами.',
    'Во вкладке «Автоматизация» создай запуск, когда открывается Телеграм, выбери «Немедленный запуск» и эту команду.',
  ],
};
SHEET.phone = () => {
  const p = Link.phone, url = Link.url.health; if (!p) return '<p class="dim">Проверяю связь…</p>';
  const now = p.at ? `Телефон прислал числа ${gap(iso(new Date(p.at)), today()) ? wd(iso(new Date(p.at)), 'date') : 'сегодня'} в ${hm(p.at)}.` : p.linked ? 'Адрес есть, чисел ещё не было.' : 'Шаги, сон, вес и пробежки будут приходить сами. Ничего другого не беру.';
  return `<p>${now}</p>${p.pieces ? '<p class="warn">Шаги приходят кусками, их так не сложить верно. В Life Dashboard открой More, Advanced и включи Daily totals in payload. В HC Webhook открой Data Types, Steps и поставь Daily.</p>' : ''}
  ${url ? `${secret('health')}<small>Показываю адрес один раз. По нему можно только прислать числа, прочитать записи нельзя.</small>${osPick()}${stepsList(HOW[Link.os]())}` : btn(p.linked ? 'Сделать новый адрес' : 'Получить свой адрес', 'link', 'health', 'go wide', S.busy ? 'disabled' : '')}
  ${p.linked ? btn('Отключить телефон', 'unlink', 'health', 'txt') : ''}`;
};
SHEET.wid = () => {
  const url = Link.url.widget, make = btn('Получить свой адрес', 'link', 'widget', tg ? 'wide' : 'go wide', S.busy ? 'disabled' : '');
  return `<p>Осталось калорий, вода и сегодняшняя тренировка: в чате с ботом или на главном экране телефона.</p>${tg ? `${btn('Закрепить сводку в чате', 'pin', '', 'go wide', S.busy ? 'disabled' : '')}<small>Меняется сама после каждой записи и когда телефон пришлёт шаги. Ставить ничего не нужно.</small><h3>На главный экран</h3>` : ''}${osPick()}${!url ? make : Link.os === 'ios' ? `${btn('Скопировать виджет', 'script', '', 'go wide')}${stepsList(['Поставь бесплатную программу <b>Scriptable</b> из App Store. Нужен iOS 17 или новее.', 'Создай в ней новый скрипт и вставь скопированное.', 'Добавь на экран виджет Scriptable, задержи на нём палец и выбери этот скрипт.'])}<small>iPhone сам решает, когда обновить виджет, обычно раз в 15–30 минут. После нажатия на кнопку он обновляется сразу.</small>`
    : `${secret('widget')}${stepsList(['Поставь программу <b>KWGT</b> из Google Play и добавь её виджет на экран.', 'Добавь в виджет текст и вставь формулу <b>$wg("адрес", json, .text)$</b>, где вместо слова «адрес» стоит скопированный адрес.'])}<h3>Кнопки на экран</h3><p>Вода и перекус одним нажатием, без открытия приложения.</p>${btn('Скопировать адрес кнопок', 'copy', url + '/buttons', 'wide')}${stepsList(['Поставь бесплатную программу <b>HTTP Shortcuts</b> из Google Play.', 'В её меню открой «Импорт / Экспорт», нажми «Импортировать из URL» и вставь адрес кнопок.', 'Задержи палец на кнопке «Вода +250 мл» и выбери «Разместить на главном экране».'])}`}
  ${url ? '<small>По этому адресу видна сводка дня и записываются вода и перекус, больше ничего. Новый адрес отменяет старый.</small>' : ''}`;
};
SHEET.web = () => `<p>Те же записи в обычном браузере: на компьютере или когда камера в Телеграме не открылась.</p>${Link.url.web ? `${secret('web')}<p class="warn">Кто откроет эту ссылку, увидит все твои записи. Никому её не пересылай.</p>${btn('Открыть', 'openweb', '', 'wide')}` : btn('Сделать ссылку', 'link', 'web', 'go wide', S.busy ? 'disabled' : '')}${btn('Отменить прежние ссылки', 'unlink', 'web', 'txt')}`;
SHEET.erase = () => `<p>Сотру все записи, снимки и адреса на сервере и на этом телефоне. На других телефонах они исчезнут при следующем открытии.</p><p class="warn">Вернуть будет нельзя.</p><div class="two">${btn('Стереть всё', 'erase', '1', 'warn', S.busy ? 'disabled' : '')}${btn('Оставить', 'close', '', 'go')}</div>`;

MORE.push(() => Me.head ? `<section>${head('Телефон и виджет')}${btn('Шаги, сон и вес с телефона', 'phone', '', 'wide')}${btn('Виджет на экран', 'wid', '', 'wide')}${tg?.isVersionAtLeast('8.0') ? btn('Значок на экран', 'home', '', 'wide') : ''}${tg ? btn('Открыть в браузере', 'web', '', 'wide') : ''}</section>` : `<section>${head('Без входа')}<p>Записи лежат только в этом браузере. С Телеграмом они будут на всех твоих телефонах, и появятся тренер с ИИ, шаги с телефона и виджет.</p>${btn('Открыть в Телеграме', 'bot', '', 'go wide')}</section>`);
MORE.push(() => `<section>${head('Твои данные')}<p class="dim">${Me.head ? 'На сервере записи лежат зашифрованными.' : 'С этого телефона ничего не уходит.'} <a href="/privacy/" target="_blank">Как это устроено</a></p>${Me.head ? btn(prof.ai ? 'Больше не спрашивать ИИ' : 'Разрешить ИИ', 'ai', '', 'wide') : ''}${tg ? '' : btn('Скачать мои записи', 'save', '', 'wide')}${btn('Стереть всё', 'askerase', '', 'txt')}</section>`);

Object.assign(A, {
  os: v => { Link.os = v; paintSheet() }, copy: v => navigator.clipboard.writeText(v).then(() => toast('Скопировано'), () => toast('Не скопировалось. Задержи палец на адресе')),
  phone: () => { Link.phone = null; sheet({ k: 'phone', title: 'Данные с телефона', off: () => { delete Link.url.health } }); oneAtTime(async () => { const r = await api('GET', 'phone'); if (!r.ok) throw new Error('phone'); Link.phone = await r.json() }) },
  link: kind => oneAtTime(async () => { await Link.make(kind); if (kind === 'health') Link.phone = { ...Link.phone, linked: true } }), unlink: kind => oneAtTime(async () => { await Link.cut(kind); delete Link.url[kind]; if (kind === 'health') Link.phone = { linked: false }; toast('Отключено') }),
  wid: () => sheet({ k: 'wid', title: 'Виджет', off: () => { delete Link.url.widget } }), script: async () => A.copy((await (await fetch('widget.js')).text()).replace('ADDRESS', Link.url.widget)), home: () => tg.addToHomeScreen(),
  // Первым написать человеку бот не может: сначала нужен «Старт»
  pin: () => oneAtTime(async () => { const r = await api('POST', 'pin'); if (r.status === 409) { toast('Сначала нажми «Старт» в чате с ботом'); Link.open(`${location.origin}/go`) } else if (r.ok) toast('Закрепил в чате с ботом'); else throw new Error('pin') }),
  web: () => sheet({ k: 'web', title: 'Открыть в браузере', off: () => { delete Link.url.web } }), openweb: () => Link.open(Link.url.web), bot: () => { location.href = '/go' },
  ai: () => { put('profile', { ...prof, ai: prof.ai ? null : today() }); toast(prof.ai ? 'Тренер снова спрашивает ИИ' : 'Больше ничего не отправляю') },
  save: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(Sync.docs, null, 1)], { type: 'application/json' })); a.download = `forma-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) },
  askerase: () => sheet({ k: 'erase', title: 'Стереть всё?' }),
  erase: () => oneAtTime(async () => { if (Me.head) { const r = await api('DELETE', 'me'); if (!r.ok) throw new Error('erase') } await Disk.wipe(); localStorage.clear(); location.reload() }),
});
