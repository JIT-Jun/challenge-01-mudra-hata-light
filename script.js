const svgObject = document.getElementById('houseSvg');
const scene = document.getElementById('scene');
const lightSensor = document.getElementById('lightSensor');
const sensorValue = document.getElementById('sensorValue');
const statusText = document.getElementById('status');
const logicText = document.getElementById('logicText');
const themeToggle = document.getElementById('themeToggle');

const THRESHOLD = 45;
const THEME_STORAGE_KEY = 'mudra-hata-theme';

const COLORS = {
  roomOff: '#B29D79',
  roomOn: '#FFE9B6',
  lampOff: '#999999',
  lampOn: '#FFD24A',
  shadeOff: '#BF8807',
  shadeOn: '#F4B017',
  skyDark: '#26324d',
  skyLight: '#eef8ff',
  windowDark: '#1c3558',
  windowLight: '#a2d9f7'
};

const roomConfig = [
  {
    name: 'Спальня',
    toggleId: 'toggle-bedroom',
    roomId: 'room_top_left',
    lampIds: ['lamps_54'],
    shadeIds: ['lampshades_51']
  },
  {
    name: 'Кабінет',
    toggleId: 'toggle-office',
    roomId: 'room_top_right',
    lampIds: ['lamps_53'],
    shadeIds: ['lampshades_50']
  },
  {
    name: 'Вітальня',
    toggleId: 'toggle-living',
    roomId: 'room_bottom_left',
    lampIds: [],
    shadeIds: ['lampshades_49']
  },
  {
    name: 'Кухня',
    toggleId: 'toggle-kitchen',
    roomId: 'room_bottom_right',
    lampIds: ['lamps_55'],
    shadeIds: ['lampshades_52']
  },
  {
    name: 'Коридор',
    toggleId: 'toggle-hall',
    roomId: 'hall',
    lampIds: [],
    shadeIds: ['lampshape_hall']
  }
];

let svgDoc = null;
let lastAutoState = null;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function hexToRgb(hex) {
  const value = hex.replace('#', '');

  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16)
  };
}

function rgbToHex({ r, g, b }) {
  const toHex = (n) => Math.round(n).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function mixColor(from, to, amount) {
  const t = clamp(amount, 0, 1);
  const a = hexToRgb(from);
  const b = hexToRgb(to);

  return rgbToHex({
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t
  });
}

function svgElement(id) {
  return svgDoc ? svgDoc.getElementById(id) : null;
}

function setFill(id, color) {
  const node = svgElement(id);
  if (node) node.setAttribute('fill', color);
}

function setFillMany(ids, color) {
  ids.forEach((id) => setFill(id, color));
}

function keepSkyTransparent() {
  const sky = svgElement('sky');
  if (sky) sky.setAttribute('fill', 'none');
}

function getToggle(toggleId) {
  return document.getElementById(toggleId);
}

function setAllToggles(value) {
  roomConfig.forEach((room) => {
    const toggle = getToggle(room.toggleId);
    if (toggle) toggle.checked = value;
  });
}

function applyRoomState(room, isOn) {
  setFill(room.roomId, isOn ? COLORS.roomOn : COLORS.roomOff);
  setFillMany(room.lampIds, isOn ? COLORS.lampOn : COLORS.lampOff);
  setFillMany(room.shadeIds, isOn ? COLORS.shadeOn : COLORS.shadeOff);
}

function updateStatus(outdoorValue, enabledCount) {
  const phase = outdoorValue < THRESHOLD ? 'Темно' : 'День';
  statusText.textContent = `${phase} · увімкнено ${enabledCount} з ${roomConfig.length} зон`;
}

function updateLogicText(isDark) {
  logicText.innerHTML = isDark
    ? 'освітленість &lt; 45 → <strong>автоматика вмикає всі зони</strong>; далі можна коригувати вручну'
    : 'освітленість ≥ 45 → <strong>автоматика вимикає всі зони</strong>; далі можна коригувати вручну';
}

function applyScene() {
  if (!svgDoc) return;

  const outdoorValue = Number(lightSensor.value);
  const daylight = outdoorValue / 100;
  const isDark = outdoorValue < THRESHOLD;

  sensorValue.textContent = `${outdoorValue}%`;
  keepSkyTransparent();

  scene.style.backgroundColor = mixColor(COLORS.skyDark, COLORS.skyLight, daylight);
  setFill('windows', mixColor(COLORS.windowDark, COLORS.windowLight, daylight));

  let enabledCount = 0;

  roomConfig.forEach((room) => {
    const toggle = getToggle(room.toggleId);
    const isOn = Boolean(toggle && toggle.checked);

    if (isOn) enabledCount += 1;
    applyRoomState(room, isOn);
  });

  updateStatus(outdoorValue, enabledCount);
  updateLogicText(isDark);
}

function handleSensorInput() {
  const isDark = Number(lightSensor.value) < THRESHOLD;

  if (lastAutoState !== isDark) {
    setAllToggles(isDark);
    lastAutoState = isDark;
  }

  applyScene();
}

function checkSvgBindings() {
  const requiredIds = ['windows', 'sky'];

  roomConfig.forEach((room) => {
    requiredIds.push(room.roomId, ...room.lampIds, ...room.shadeIds);
  });

  const missingIds = requiredIds.filter((id) => !svgElement(id));

  if (missingIds.length > 0) {
    statusText.textContent = `Не знайдено ID: ${missingIds.join(', ')}`;
    return false;
  }

  return true;
}

function onSvgLoad() {
  svgDoc = svgObject.contentDocument;

  if (!svgDoc) {
    statusText.textContent = 'SVG не відкрився для керування';
    return;
  }

  if (!checkSvgBindings()) return;

  handleSensorInput();
}

function setTheme(theme) {
  const normalizedTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = normalizedTheme;
  themeToggle.textContent = normalizedTheme === 'dark' ? 'Світла тема' : 'Темна тема';
  localStorage.setItem(THEME_STORAGE_KEY, normalizedTheme);
}

function initTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  setTheme(savedTheme || 'dark');
}

function toggleTheme() {
  const currentTheme = document.documentElement.dataset.theme;
  setTheme(currentTheme === 'dark' ? 'light' : 'dark');
}

initTheme();
svgObject.addEventListener('load', onSvgLoad);
lightSensor.addEventListener('input', handleSensorInput);
themeToggle.addEventListener('click', toggleTheme);

roomConfig.forEach((room) => {
  const toggle = getToggle(room.toggleId);
  if (toggle) toggle.addEventListener('change', applyScene);
});

sensorValue.textContent = `${lightSensor.value}%`;
