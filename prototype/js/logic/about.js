// Почему программа такая, чего не хватает в месте тренировки и что человек сделал за неделю
const About = {
  /** Что учтено в сегодняшнем плане: [заголовок, объяснение]. */
  plan(L, d, p = Plan.day(L, d)) {
    const P = L.prof, bmi = Rules.bmi(L, d), kg = Rules.weight(L, d), goal = Rules.goal(L, d), out = [], add = (h, t) => out.push([h, t]), main = p.ex.find(e => e.role === 'main' && !EX[e.x].u);
    const how = { lose: 'веса держим тяжёлыми, чтобы уходил жир, а не мышцы, и добавляем ходьбу', keep: 'подходов немного, веса рабочие: этого хватает, чтобы сохранить мышцы', gain: 'больше подходов и работа почти до предела', power: 'основные движения тяжёлые, по 3–6 повторов, отдых до трёх минут', health: 'сила, баланс и ходьба без предельных весов' }[goal];
    add('Цель: ' + GOAL[goal].toLowerCase(), how[0].toUpperCase() + how.slice(1) + '.' + (!P.hide && goal !== P.goal ? ' Снижать вес сейчас не советую, поэтому считаю на поддержание.' : ''));
    add({ new: 'Новичок', mid: 'Опыт от полугода', pro: 'Опыт от двух лет' }[P.lvl], { new: `Простые движения, по 2 подхода, ${CFG.rir.new} повтора в запасе. Растёшь почти каждую неделю и без отказа.`, mid: 'Свободные веса и по 3 подхода. Вес растёт, когда закрыт верх диапазона.', pro: 'До 4–5 подходов в базовых движениях: для роста уже нужно больше работы.' }[P.lvl]);
    if (main) add(`${P.sex === 'm' ? 'Мужчина' : 'Женщина'}, ${cnt(P.age, ['год', 'года', 'лет'])}${P.hide ? '' : `, ${n1(kg)} кг`}`, `От этого зависят стартовые веса.${P.sex === 'f' ? ' Диапазоны повторов те же, что у мужчин: женские мышцы растут так же.' : ''}${P.age >= CFG.age.old ? ' После 60 добавлены упражнения на равновесие, прыжки убраны, белка больше.' : P.age > CFG.power.ageFrom ? ' Начинаем чуть осторожнее, дальше всё решают твои записи.' : ''}${bmi >= CFG.bmiHeavy ? ' Тренажёры и опора вместо упражнений на равновесие, без прыжков.' : ''}`);
    add({ day: 'Сегодня: ', trip: 'Сейчас: ', main: 'Место: ' }[p.place.why] + p.place.n.toLowerCase(), About.kit(p.place));
    add(`${p.mins} ${pl(p.mins, MIN)}`, p.pairs ? 'Времени мало, поэтому упражнения идут парами: одна группа работает, другая отдыхает.' : `Программа займёт около ${p.time} ${pl(p.time, ['минуты', 'минут', 'минут'])} вместе с разминкой и отдыхом.`);
    if (P.focus?.length) add('Акцент: ' + P.focus.map(f => GROUP[f][0].toLowerCase()).join(', '), 'Этим мышцам больше подходов, остальные получают достаточно, чтобы не отставать.');
    const lim = [...p.lim.hit].filter(h => PAIN[h] && h !== 'other').map(h => PAIN[h].toLowerCase()); if (lim.length) add('Бережём: ' + lim.join(', '), 'Упражнения на эту зону убраны и заменены.');
    if (p.lim.soft) add('Состояние здоровья', 'Запас 4 повтора, без задержки дыхания и предельных весов. Пульс не ведём: ориентир, можешь говорить фразами.');
    if (p.rusty) add('После перерыва', `Первые ${CFG.load.rusty} тренировки подходов меньше: мышцы отвыкли и болят сильнее. Прежние веса возвращаются быстрее, чем росли, поэтому шаг вдвое больше.`);
    if (p.tired) add('Неделя была тяжёлой', 'Готовность несколько дней низкая, поэтому подходов меньше.');
    return out;
  },
  kit(place) {
    const g = place.g, a = []; if (place.t === 'gym') return 'Штанги, тренажёры, гантели и блоки.' + (g.barMin ? ` Самый лёгкий гриф ${n1(g.barMin)} кг.` : '');
    if (g.db.length) a.push(`${g.dbn === 1 ? 'одна гантель' : 'гантели'} ${g.db.length > 1 ? `${n1(g.db[0])}–${n1(g.db.at(-1))}` : n1(g.db[0])} кг`); if (g.kb.length) a.push(`гиря ${g.kb.map(n1).join(', ')} кг`); if (g.band.length) a.push(`резинк${g.band.length > 1 ? 'и' : 'а'} (${g.band.map(b => CFG.bandName[CFG.bands[b]]).join(', ')})`);
    for (const [k, n] of Object.entries({ pull: 'турник', dip: 'брусья', bench: 'скамья', chair: 'стул', table: 'крепкий стол', pack: 'рюкзак', rope: 'скакалка' })) if (g[k]) a.push(n); return a.length ? 'Есть ' + a.join(', ') + '.' : 'Снарядов нет: всё со своим весом.';
  },
  /** Последние семь дней числами. ИИ их не складывает, а только объясняет: на длинных списках он ошибается. Сегодняшняя еда ещё не вся. */
  week(L, d) {
    const days = Array.from({ length: 7 }, (_, k) => shift(d, k - 6)), mean = (a, k = 1) => a.length ? Math.round(avg(a) * k) / k : undefined, gym = days.filter(x => L.list('s', x).length), sleep = days.map(L.slept).filter(Boolean), ate = days.slice(0, -1).map(x => L.list('f', x)).filter(f => f.length), kg = L.kgs().filter(e => e.day >= days[0] && e.day <= d);
    return { тренировок: gym.length, когда: gym, хотелВНеделю: L.prof.days, подходов: gym.reduce((n, x) => n + L.list('s', x).length, 0), сонВСреднем: mean(sleep, 10), ночейЗаписано: sleep.length, днейСЕдой: ate.length, ...(L.prof.hide ? {} : { ккалВСреднем: mean(ate.map(f => sum(f, 'k'))), белокВСреднем: mean(ate.map(f => sum(f, 'p'))), ...(kg.length > 1 ? { весБыл: kg[0].kg, весСтал: kg.at(-1).kg } : {}) }) };
  },
  /** Подходы дня: строка на упражнение, одинаковые свёрнуты. */
  sets(list) {
    const by = {}; for (const e of list) if (EX[e.x]) (by[e.x] ??= []).push(e);
    return Object.entries(by).map(([x, a]) => { const [{ w, r, q }] = a, all = k => a.every(e => e[k] === a[0][k]); return `${EX[x].n} ${all('w') && all('r') ? `${a.length}×${r}${w ? `, ${w} кг` : ''}` : a.map(e => `${e.w ? e.w + ' кг×' : ''}${e.r}`).join(', ')}, запас ${all('q') ? q : a.map(e => e.q).join(', ')}` });
  },
  /** Что купить или взять, чтобы закрыть дыру в программе. Не больше двух советов. */
  gear(place) {
    const g = place.g, out = []; if (place.t === 'gym') return out;
    if (!g.pull && !g.band.length) out.push(place.t === 'trip' ? 'Возьми резинку в поездку: весит 100 г и заменяет тягу для спины.' : 'Турник в проём или резинка: без них спине дома почти нечем работать.');
    if (!g.db.length && !g.kb.length && place.t === 'home') out.push('Пара разборных гантелей закроет почти всю программу дома.'); else if (g.db.length && g.db.at(-1) < 16 && place.t === 'home') out.push(`Самая тяжёлая гантель ${n1(g.db.at(-1))} кг: ногам этого скоро станет мало, пригодится вес побольше.`);
    return out.slice(0, 2);
  },
};
