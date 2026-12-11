function planDinner(dishes, serving, warmup, transition) {
  if (!Array.isArray(dishes) || dishes.length < 1 || dishes.length > 6) throw Error('Добавьте от одного до шести блюд.');
  const within = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  if (!within(serving, 0, 1439) || !within(warmup, 0, 240) || !within(transition, 0, 240))
    throw Error('Проверьте время подачи и настройки духовки.');
  for (const dish of dishes) {
    if (!dish.name?.trim() || !within(dish.temp, 30, 350) || !within(dish.minutes, 1, 1440) || !within(dish.wait, 0, 1440))
      throw Error('Укажите название, температуру 30–350 °C, длительность 1–1440 мин и ожидание 0–1440 мин.');
  }
  let best;
  function visit(order, remaining) {
    if (remaining.length) {
      for (const dish of remaining) visit([...order, dish], remaining.filter(other => other !== dish));
      return;
    }
    let cursor = serving, worst = 0, total = 0;
    const steps = [];
    for (let i = order.length - 1; i >= 0; i--) {
      const dish = dishes[order[i]];
      if (i < order.length - 1 && dish.temp !== dishes[order[i+1]].temp) cursor -= transition;
      const waited = serving - cursor;
      const excess = Math.max(0, waited - dish.wait);
      steps.unshift({dish, start: cursor - dish.minutes, end: cursor, waited, excess});
      worst = Math.max(worst, excess);
      total += waited;
      cursor -= dish.minutes;
    }
    const start = cursor - warmup;
    if (!best || worst < best.worst || (worst === best.worst && (start > best.start || (start === best.start && total < best.total))))
      best = {steps, start, worst, total};
  }
  visit([], dishes.map((_, i) => i));
  return best;
}

function clockLabel(minute) {
  const day = Math.floor(minute / 1440);
  const local = minute - day * 1440;
  const pad = n => String(n).padStart(2, '0');
  return pad(Math.floor(local / 60)) + ':' + pad(local % 60) + (day ? ' (' + day + ' дн.)' : '');
}
if (typeof module !== 'undefined') module.exports = {planDinner, clockLabel};
