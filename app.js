const byId = id => document.getElementById(id);
const storageKey = 'oven-at-seven-v1';
const example = {serving:'19:00', warmup:15, transition:5, dishes:[
  {name:'Пирог', temp:180, minutes:35, wait:60}, {name:'Овощи', temp:200, minutes:40, wait:5}
]};
let state = example;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && /^([01]\d|2[0-3]):[0-5]\d$/.test(saved.serving)) {
    planDinner(saved.dishes, 0, saved.warmup, saved.transition);
    state = saved;
  }
} catch {}
let progress = null;
try { progress = JSON.parse(localStorage.getItem('oven-progress')); } catch {}
let signature = '';
function showProgress() {
  const rows = [...byId('timeline').children];
  const active = progress?.signature === signature && Number.isInteger(progress.index) &&
    progress.index >= 0 && progress.index <= rows.length && rows.length > 0;
  const index = active ? progress.index : -1;
  byId('begin').hidden = active || !rows.length;
  byId('cooking').hidden = !active;
  rows.forEach((row, i) => row.classList.toggle('completed', i < index));
  if (!active) return;
  const describe = row => row.firstChild.textContent + ' · ' + row.lastChild.textContent;
  byId('counter').textContent = index === rows.length ? 'Все шаги выполнены' : 'Шаг ' + (index + 1) + ' из ' + rows.length;
  byId('current').textContent = rows[index] ? describe(rows[index]) : 'Ужин подан';
  byId('following').textContent = rows[index + 1] ? 'Затем: ' + describe(rows[index + 1]) : '';
  byId('done').hidden = index === rows.length;
  byId('back').disabled = index === 0;
}
function setProgress(index) {
  progress = index === null ? null : {signature, index};
  try { localStorage.setItem('oven-progress', JSON.stringify(progress)); } catch {}
  showProgress();
}
byId('begin').onclick = () => setProgress(0);
byId('done').onclick = () => setProgress(progress.index + 1);
byId('back').onclick = () => setProgress(progress.index - 1);
byId('stop').onclick = () => setProgress(null);
function refresh() {
  const timeline = byId('timeline'), status = byId('status');
  timeline.replaceChildren();
  function action(at, text) {
    const row = document.createElement('li'), time = document.createElement('time');
    time.textContent = clockLabel(at);
    row.append(time, document.createTextNode(text));
    timeline.append(row);
  }
  try {
    if (!state.serving) throw Error('Укажите время подачи.');
    const [hours, minutes] = state.serving.split(':').map(Number);
    const serving = hours * 60 + minutes;
    const plan = planDinner(state.dishes, serving, state.warmup, state.transition);
    status.className = plan.worst ? 'issue' : '';
    status.textContent = plan.worst ? 'Конфликт ожидания: превышение до ' + plan.worst + ' мин.' : 'Включить духовку в ' + clockLabel(plan.start);
    action(plan.start, 'Включить духовку на ' + plan.steps[0].dish.temp + ' °C');
    for (const [i, step] of plan.steps.entries()) {
      const {dish, start, end, waited, excess} = step;
      action(start, 'Поставить: ' + dish.name);
      action(end, 'Достать: ' + dish.name + '. До подачи ' + waited + ' мин.' + (excess ? ' Дольше допустимого на ' + excess + ' мин.' : ''));
      const next = plan.steps[i+1];
      if (next && next.dish.temp !== dish.temp) action(end, 'Выставить ' + next.dish.temp + ' °C');
    }
    action(serving, 'Подать ужин');
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
  } catch (error) {
    status.className = 'issue';
    status.textContent = error.message;
  }
  signature = JSON.stringify(state);
  if (progress && progress.signature !== signature) setProgress(null);
  else showProgress();
}
function renderMenu() {
  byId('dishes').replaceChildren();
  for (const [index, dish] of state.dishes.entries()) {
    const card = document.createElement('div'), fields = document.createElement('div');
    card.className = 'card';
    fields.className = 'fields';
    for (const [key, caption, min, max] of [
      ['name','Блюдо'], ['temp','Темп., °C',30,350], ['minutes','Запекать, мин',1,1440], ['wait','Может ждать, мин',0,1440]
    ]) {
      const label = document.createElement('label'), input = document.createElement('input');
      label.textContent = caption;
      input.type = key === 'name' ? 'text' : 'number';
      if (min !== undefined) {input.min = min; input.max = max;}
      input.value = dish[key];
      input.addEventListener('input', () => {dish[key] = key === 'name' ? input.value : input.valueAsNumber; refresh();});
      label.append(input);
      (key === 'name' ? card : fields).append(label);
    }
    const remove = document.createElement('button');
    remove.className = 'remove';
    remove.textContent = 'Удалить блюдо';
    remove.disabled = state.dishes.length === 1;
    remove.onclick = () => {state.dishes.splice(index,1); renderMenu();};
    card.append(fields, remove);
    byId('dishes').append(card);
  }
  byId('add').disabled = state.dishes.length >= 6;
  refresh();
}
for (const key of ['serving','warmup','transition']) {
  const input = byId(key);
  input.value = state[key];
  input.oninput = () => {state[key] = key === 'serving' ? input.value : input.valueAsNumber; refresh();};
}
byId('add').onclick = () => {
  state.dishes.push({name:'Новое блюдо',temp:180,minutes:30,wait:10});
  renderMenu();
  const input = byId('dishes').lastElementChild.querySelector('input');
  input.focus(); input.select();
};
renderMenu();
