// Robotik page: draws the traces on the board, lets the current follow the scroll position and runs the small demos.
// script.js runs first and provides `motion` (prefers-reduced-motion).
const board = document.querySelector('.board');
const traces = board.querySelector('.traces');
const later = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

function draw(parent, name, attributes) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
  parent.append(node);
  return node;
}

// Current: one main trace (robot, status LEDs, white sheet) and a branch to each demo.
const startPad = board.querySelector('[data-start]');
const endPad = board.querySelector('[data-end]');
let mainTrace;
let branches = [];
let power = 0;        // how far the current has come, in px along the main trace
let running = false;

function drawTraces() {
  const origin = board.getBoundingClientRect();
  const at = (element) => {
    const box = element.getBoundingClientRect();
    return { x: box.left + box.width / 2 - origin.left, y: box.top + box.height / 2 - origin.top, top: box.top - origin.top };
  };
  const flag = board.querySelector('.block-event svg');      // the hint points at the flag, wherever the language puts it
  flag.closest('.blocks').style.setProperty('--flag', `${at(flag).x - at(flag.parentElement).x + flag.parentElement.offsetWidth / 2}px`);
  const addPath = (d, className = '') => draw(traces, 'path', { d, class: className });
  const share = mainTrace ? power / mainTrace.length : 0;
  traces.replaceChildren();

  const start = at(startPad);
  const spine = at(board.querySelector('[data-led]')).x;
  const lane = board.querySelector('.rb-hero .container').getBoundingClientRect().bottom - origin.top + 60;   // below the robot and the button
  const c = 22;                                                          // corners are cut at 45 degrees

  // Two thin neighbours without current, as on a real board.
  [12, 24].forEach((gap, i) => {
    const stop = at(board.querySelectorAll('.rb-course')[i]).top + 30;
    addPath(`M${start.x - gap} ${start.y}V${lane - c - gap * .4}l${-c} ${c}H${spine + c - gap * .6}l${-c} ${c}V${stop}`, 'thin');
    draw(traces, 'circle', { cx: spine - gap * .6, cy: stop + 6, r: 6 });
  });

  const d = `M${start.x} ${start.y}V${lane - c + 8}l${-c} ${c}H${spine + c}l${-c} ${c}V${at(endPad).y}`;
  addPath(d);

  const pads = [...board.querySelectorAll('[data-pad]')].map((pad) => {
    const { x, y } = at(pad);
    const second = pad.parentElement.matches('.rb-projects > :nth-child(even)') && x - spine > 300;
    const branchLane = at(pad.parentElement).top - (second ? 44 : 32);
    const path = `M${spine} ${branchLane - c}l${c} ${c}H${x - 14}l14 14V${y}`;
    addPath(path);
    return { demo: pad.parentElement, path, y: branchLane - c };
  });

  const live = addPath(d, 'live');
  mainTrace = { live, length: live.getTotalLength() };
  branches = pads.map(({ demo, path, y }) => {
    const branch = addPath(path, 'live');
    return { demo, live: branch, length: branch.getTotalLength(), from: lengthAt(y) };
  });
  power = share * mainTrace.length;
  showPower();
  followScroll();
}

// Position along the main trace at a given height (the trace never runs upwards).
function lengthAt(y) {
  let low = 0;
  let high = mainTrace.length;
  while (high - low > 1) {
    const middle = (low + high) / 2;
    if (mainTrace.live.getPointAtLength(middle).y < y) low = middle; else high = middle;
  }
  return high;
}

function fill({ live, length }, amount) {
  const shown = Math.max(0, Math.min(length, amount));
  live.style.strokeDasharray = `${shown} ${length + 10}`;
  live.style.visibility = shown ? 'visible' : 'hidden';
  return shown >= length;
}

function showPower() {
  startPad.classList.toggle('on', power > 0);
  endPad.classList.toggle('on', fill(mainTrace, power));
  branches.forEach((branch) => {
    if (fill(branch, power - branch.from)) branch.demo.classList.add('on');
  });
}

function target() {
  if (motion.matches) return mainTrace.length * 2;
  const bottom = document.documentElement.scrollHeight - window.innerHeight - window.scrollY < 200;
  return bottom ? mainTrace.length + 1 : lengthAt(window.scrollY + window.innerHeight * .72 - board.offsetTop);
}

function followScroll() {
  if (running) return;
  running = true;
  const step = () => {
    const gap = target() - power;
    if (gap < 1) { running = false; return; }       // the current never runs back
    power = motion.matches ? target() : power + Math.max(6, gap * .1);
    showPower();
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

window.addEventListener('scroll', followScroll, { passive: true });
document.fonts.ready.then(() => new ResizeObserver(drawTraces).observe(board));

// Runs one demo at a time: a second click while it plays does nothing. The picture works like the button.
function play(id, run) {
  const demo = document.getElementById(id);
  const picture = demo.querySelector(':scope > svg, :scope > .stage');
  let busy = false;
  const start = async () => {
    if (busy) return;
    busy = true;
    demo.classList.add('on');
    picture?.scrollIntoView({ block: 'nearest', behavior: motion.matches ? 'auto' : 'smooth' });   // small phones: the picture may be out of sight
    await run(demo);
    busy = false;
  };
  demo.querySelector('button')?.addEventListener('click', start);
  picture?.addEventListener('click', start);
}

function speak(demo, number) {
  const phrases = demo.querySelectorAll('.phrases li');
  demo.querySelector('.bubble-talk').textContent = number === undefined ? '' : phrases[number % phrases.length].textContent;
}

// Large robot: the eyes follow the pointer, a tap makes it wink, laugh or jump in turn.
const robot = document.getElementById('roboter');
window.addEventListener('pointermove', (event) => {
  const box = robot.getBoundingClientRect();
  const x = (event.clientX - box.left - box.width / 2) / window.innerWidth;
  const y = (event.clientY - box.top - box.height / 3) / window.innerHeight;
  robot.style.setProperty('--look-x', `${Math.max(-1, Math.min(1, x * 2)) * 20}px`);
  robot.style.setProperty('--look-y', `${Math.max(-1, Math.min(1, y * 2)) * 14}px`);
}, { passive: true });

const reactions = ['winks', 'laughs', 'jumps'];
let taps = 0;
play('roboter', async () => {
  const reaction = reactions[taps % reactions.length];
  speak(robot, taps++);
  robot.classList.add(reaction);
  await later(1500);
  robot.classList.remove(reaction);
  speak(robot);
});

play('demo-lego', async (demo) => {
  demo.classList.add('is-driving');
  await later(1400);
  demo.classList.add('sees-wall');
  await later(900);
  demo.classList.remove('is-driving');
  await later(600);
  demo.classList.remove('sees-wall');
  await later(900);
});

// Red, red and yellow, green, yellow: the German order.
play('demo-ampel', (demo) => { demo.dataset.state = (Number(demo.dataset.state) + 1) % 4; });

const parkDemo = document.getElementById('demo-park');
const distance = parkDemo.querySelector('input');
function park() {
  const cm = Number(distance.value);
  const lit = Math.round((75 - cm) / 10);
  parkDemo.querySelector('output').textContent = `${cm} cm`;
  parkDemo.style.setProperty('--drive', `${(cm - 5) * 1.9 - 8}px`);
  parkDemo.querySelectorAll('.bar path').forEach((light, i) => light.classList.toggle('lit', i < lit));
}
distance.addEventListener('input', park);
park();
play('demo-park', async () => {      // a tap on the picture lets the car drive up to the sensor or back
  const end = distance.value > 35 ? 8 : 60;
  if (motion.matches) distance.value = end;
  while (Number(distance.value) !== end) {
    distance.value = Number(distance.value) + Math.sign(end - distance.value);
    park();
    await later(18);
  }
  park();
});

const plantDemo = document.getElementById('demo-pflanze');
const display = plantDemo.querySelector('.oled');
const percent = document.documentElement.lang === 'tr' ? (value) => `%${value}` : (value) => `${value} %`;
let moisture = 18;
function showMoisture() {
  display.textContent = percent(moisture);
  plantDemo.classList.toggle('is-wet', moisture > 35);
}
showMoisture();
play('demo-pflanze', async (demo) => {
  demo.classList.add('is-pouring');
  while (moisture < 82) {
    moisture += 2;
    showMoisture();
    await later(40);
  }
  demo.classList.remove('is-pouring');
});
setInterval(() => {   // dries out slowly
  if (moisture <= 18 || plantDemo.classList.contains('is-pouring')) return;
  moisture -= 1;
  showMoisture();
}, 400);

let phrase = 0;
play('demo-robot', async (demo) => {
  speak(demo, phrase++);
  demo.classList.add('talking');
  await later(1500);
  demo.classList.remove('talking');
});

play('demo-scratch', async (demo) => {
  demo.classList.remove('has-moved', 'has-turned', 'says');
  await later(500);
  const blocks = demo.querySelectorAll('.block:not(.block-event)');
  const states = ['has-moved', 'has-turned', 'says'];
  for (let i = 0; i < states.length; i++) {
    blocks[i].classList.add('runs');
    demo.classList.add(states[i]);
    await later(1000);
    blocks[i].classList.remove('runs');
  }
});
