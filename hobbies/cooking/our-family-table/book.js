'use strict';

const $ = selector => document.querySelector(selector);
const node = (tag, className = '', text = '') => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
};

// Positions in the original sheet stay fixed when the book is reordered.
const art = [
  'slaw', 'Matts-Guac', 'Mango-Lime-Salsa',
  'Holy-Shit-Tacos', 'Lamb-Barbacoa', 'Cauliflower-Shakshuka',
  'Karins-Curry-Chicken', 'Chicken-Chickpea-Tray-Bake', 'Leek-Bean-Lemon-Stew'
];

function picture({id, illustration}) {
  const fig = node('span', 'dish');
  const i = art.indexOf(id);
  fig.setAttribute('aria-hidden', 'true');
  if (i < 0) fig.classList.add('flower');
  else fig.style.backgroundPosition = (i % 3) * 50 + '% ' + Math.floor(i / 3) * 50 + '%';
  if (illustration === true) {
    const image = new Image();
    image.onload = () => {
      fig.style.background = 'center / contain no-repeat url("art/' + id + '.webp")';
    };
    image.src = 'art/' + id + '.webp';
  }
  return fig;
}

const folded = s => s.toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f'’]/g, '').replace(/[-–]/g, ' ');
const book = [];
const ticks = new Set();
let chapter = 'All recipes';
let indexScroll = 0;
let lastCard;

function card(r) {
  const a = node('a', 'card');
  a.href = '#' + r.id;
  a.addEventListener('click', () => { lastCard = a; });
  const caption = node('div');
  caption.append(node('p', 'kicker', r.category), node('h2', '', r.dish),
    node('p', 'caption', r.description));
  a.append(picture(r), caption);
  return a;
}

function filter() {
  const words = folded($('.search input').value).trim().split(/\s+/);
  const results = book.filter(r => (chapter === 'All recipes' || chapter === r.category) &&
    words.every(w => r.search.includes(w)));
  for (const b of $('#chapters').children) b.setAttribute('aria-pressed', b.textContent === chapter);
  $('#cards').replaceChildren(...results.map(card));
  $('#count').textContent = results.length + (results.length === 1 ? ' recipe' : ' recipes');
  $('#empty').hidden = results.length > 0;
}

function ingredients(r) {
  const side = node('section', 'ingredients');
  const heading = node('div', 'heading');
  const reset = node('button', '', 'Reset');
  reset.type = 'button';
  reset.setAttribute('aria-label', 'Reset ingredient checklist');
  heading.append(node('h2', '', 'Ingredients'), reset);
  side.append(heading);
  const refresh = () => { reset.hidden = !side.querySelector(':checked'); };
  reset.onclick = () => {
    for (const box of side.querySelectorAll('input')) {
      box.checked = false;
      ticks.delete(box.value);
    }
    refresh();
  };
  for (const [group, list] of Object.entries(r.ingredients)) {
    side.append(node('h3', 'kicker', group));
    for (const item of list) {
      const label = node('label');
      const box = node('input');
      box.type = 'checkbox';
      box.value = [r.id, group, item].join('/');
      box.checked = ticks.has(box.value);
      box.onchange = () => {
        if (box.checked) ticks.add(box.value);
        else ticks.delete(box.value);
        refresh();
      };
      label.append(box, node('span', '', item));
      side.append(label);
    }
  }
  refresh();
  return side;
}

function detail(r) {
  const container = $('#recipe');
  const head = node('div', 'intro');
  const words = node('div');
  const title = node('h1', '', r.dish);
  title.tabIndex = -1;
  words.append(node('p', 'kicker', r.category), title, node('p', 'subtitle', r.subtitle));
  const figure = node('div', 'recipe-art');
  const upload = $('footer .photo-link').cloneNode(true);
  upload.setAttribute('aria-label', 'Add a dish photo for ' + r.dish + ' (Google sign-in)');
  figure.append(picture(r), upload);
  head.append(figure, words);
  const measures = node('dl');
  for (const [key, value] of r.timing) {
    const group = node('div');
    group.append(node('dt', 'kicker', key), node('dd', '', value));
    measures.append(group);
  }

  const columns = node('div', 'columns');
  const method = node('section', 'method');
  const list = node('ol');
  for (const [label, instruction] of r.steps) {
    const step = node('li');
    step.append(node('strong', '', label), ' ' + instruction);
    list.append(step);
  }
  method.append(node('h2', '', 'Method'), list);
  if (r.note) {
    const note = node('aside');
    note.append(node('h3', 'kicker', 'Family note'), node('p', '', r.note));
    method.append(note);
  }
  const credit = node('p', 'credit');
  if (r.url && /^https:\/\//i.test(r.url)) {
    const a = node('a', '', r.credit + ' ↗');
    a.href = r.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    credit.append(a);
  } else credit.textContent = r.credit;
  method.append(credit);
  columns.append(ingredients(r), method);
  container.replaceChildren(head, measures, columns);
  const others = book.filter(item => item.category === r.category && item.id !== r.id);
  if (others.length) {
    const related = node('nav', 'related');
    related.append(node('h2', '', 'More from ' + r.category));
    for (const other of others) {
      const a = node('a', '', other.dish + ' →');
      a.href = '#' + other.id;
      related.append(a);
    }
    container.append(related);
  }
  title.focus({preventScroll:true});
}

function navigate() {
  const r = book.find(item => '#' + item.id === location.hash);
  const returning = !$('#recipe').hidden && !r;
  if (!$('#index').hidden && r) indexScroll = window.scrollY;
  $('#index').hidden = Boolean(r);
  $('#recipe').hidden = !r;
  $('#back').href = r ? '#recipes' : '../';
  $('#back span').textContent = r ? 'Recipes' : 'Cooking';
  $('#print').href = 'print/' + (r ? r.id : 'Our-Family-Table') + '.pdf';
  $('#print span').textContent = r ? 'Print page' : 'Print book';
  document.title = r ? r.dish + ' · Our Family Table' : 'Our Family Table';
  if (r) {
    detail(r);
    window.scrollTo(0, 0);
  } else if (returning) {
    lastCard?.focus({preventScroll:true});
    window.scrollTo(0, indexScroll);
  }
}

async function start() {
  const res = await fetch('recipes.json');
  if (!res.ok) throw Error('Could not load the recipes');
  for (const r of await res.json()) {
    if (!/^[A-Za-z0-9-]+$/.test(r.id)) throw Error('Invalid recipe id');
    r.search = folded([r.dish, r.subtitle, r.category, r.description, r.credit,
      ...Object.values(r.ingredients).flat()].join(' '));
    book.push(r);
  }
  for (const name of new Set([chapter, ...book.map(r => r.category)])) {
    const tab = node('button', '', name);
    tab.type = 'button';
    tab.onclick = () => { chapter = name; filter(); };
    $('#chapters').append(tab);
  }
  $('.search input').oninput = filter;
  $('#empty button').onclick = () => {
    chapter = 'All recipes';
    $('.search input').value = '';
    filter();
    $('.search input').focus();
  };
  history.scrollRestoration = 'manual';
  window.addEventListener('hashchange', navigate);
  filter();
  navigate();
  $('.tools').hidden = false;
  $('#fallback').hidden = true;
}

start().catch(() => {
  $('#index').hidden = false;
  $('#recipe').hidden = true;
  $('#fallback').hidden = false;
  $('#fallback').prepend(node('p', '', 'The recipe list couldn’t load. You can still open the book below.'));
});
