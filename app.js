"use strict";
/* Miranda Idle Legends v1.1.0 — jogo original de Allan Miranda (Mirandadeveloper), Magé, RJ.
   Criaturas, nomes e arte gerados por código são originais. Sem material de terceiros. */
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
const fmt = (n) => Math.floor(n).toLocaleString("pt-BR");
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- Dados originais ---------- */
const ELEMENTS = {
  flora:    { name: "Flora",    icon: "🌿", color: "#2ee6a8", beats: ["agua", "pedra"] },
  fogo:     { name: "Fogo",     icon: "🔥", color: "#ff7b54", beats: ["flora", "gelo", "metal"] },
  agua:     { name: "Água",     icon: "💧", color: "#4cc9f0", beats: ["fogo", "pedra"] },
  eletrico: { name: "Elétrico", icon: "⚡", color: "#ffd60a", beats: ["agua", "vento"] },
  pedra:    { name: "Pedra",    icon: "🪨", color: "#c9a227", beats: ["fogo", "eletrico", "gelo"] },
  gelo:     { name: "Gelo",     icon: "❄️", color: "#a9e7ff", beats: ["flora", "vento"] },
  sombra:   { name: "Sombra",   icon: "🌑", color: "#9d6bff", beats: ["mistico", "luz"] },
  luz:      { name: "Luz",      icon: "☀️", color: "#ffe66d", beats: ["sombra", "veneno"] },
  vento:    { name: "Vento",    icon: "🌪️", color: "#8ef6e4", beats: ["flora", "veneno"] },
  metal:    { name: "Metal",    icon: "⚙️", color: "#b8c4d8", beats: ["gelo", "pedra"] },
  veneno:   { name: "Veneno",   icon: "☣️", color: "#7be495", beats: ["flora", "luz"] },
  mistico:  { name: "Místico",  icon: "🔮", color: "#ff8fab", beats: ["sombra", "metal"] },
};
const RARITIES = ["Comum", "Incomum", "Raro", "Épico", "Lendário"];
const RARITY_COLORS = ["#a9b4e8", "#2ee6a8", "#4cc9f0", "#c77dff", "#ffb703"];
/* [nome, elemento, raridade, ícone, cor1, cor2, vida, ataque, defesa, velocidade, evoluiPara, pedra] */
const SPECIES = [
  ["Verdina","flora",0,"🌱","#57cc7a","#1d7a45",52,12,11,10,1,"flora"],
  ["Florivana","flora",1,"🌸","#7fe0a0","#2a9d5c",78,19,17,14,2,"flora"],
  ["Selvaria","flora",3,"🌳","#a7f3c9","#14663a",118,30,27,19,-1,"flora"],
  ["Brasiko","fogo",0,"🦎","#ffb26b","#e4572e",50,14,9,13,4,"fogo"],
  ["Fogarim","fogo",1,"🦊","#ffcf87","#d64524",74,22,14,18,5,"fogo"],
  ["Vulkarion","fogo",3,"🐲","#ffe0a3","#b81f1f",112,34,21,24,-1,"fogo"],
  ["Marelin","agua",0,"🐚","#8fd8ff","#1d6fb8",56,12,12,9,7,"agua"],
  ["Ondalune","agua",1,"🐬","#a5e6ff","#1565c0",82,19,18,15,8,"agua"],
  ["Abissalune","agua",3,"🐋","#c9f2ff","#0b3d91",124,29,28,20,-1,"agua"],
  ["Faisk","eletrico",0,"🐭","#ffe66d","#d9a400",46,15,8,18,10,"eletrico"],
  ["Voltrix","eletrico",2,"🦅","#fff3a3","#e0a800",70,24,13,25,11,"eletrico"],
  ["Tempestron","eletrico",4,"🌩️","#fff9c4","#8a6d00",106,37,20,32,-1,"eletrico"],
  ["Pedrulo","pedra",0,"🐢","#d8c49a","#8a6d3b",66,11,18,6,13,"pedra"],
  ["Rochantor","pedra",1,"🦏","#e6d3a7","#75582e",96,18,27,9,14,"pedra"],
  ["Montarok","pedra",3,"⛰️","#f2e3bb","#5c431d",142,27,40,13,-1,"pedra"],
  ["Nevik","gelo",0,"🐧","#d9f6ff","#5aa9cf",52,13,11,11,16,"gelo"],
  ["Gelaris","gelo",2,"🦌","#eafcff","#3d8bc2",78,21,17,16,17,"gelo"],
  ["Glaciaron","gelo",4,"🧊","#ffffff","#1d6fb8",116,32,26,21,-1,"gelo"],
  ["Umbrik","sombra",0,"🦇","#8f7bd8","#2b1a5e",48,15,9,16,19,"sombra"],
  ["Noctivana","sombra",2,"🦉","#b39dff","#3a2470",72,23,14,22,20,"sombra"],
  ["Eclipsar","sombra",4,"🌘","#d6c9ff","#170b3d",108,36,21,28,-1,"sombra"],
  ["Lumik","luz",0,"🐥","#fff3a3","#e0a800",50,13,10,12,22,"luz"],
  ["Solaria","luz",2,"🦁","#ffeeb0","#d98a00",76,22,16,17,23,"luz"],
  ["Aurorion","luz",4,"🦄","#fffbe0","#b86b00",114,34,24,23,-1,"luz"],
  ["Brisik","vento",0,"🐦","#b8f6e8","#2a9d8f",46,13,8,19,25,"vento"],
  ["Ventarim","vento",1,"🦜","#d2fff2","#1d7a6f",68,20,13,26,26,"vento"],
  ["Ciclonar","vento",3,"🌀","#eafff8","#0f5c52",102,31,19,34,-1,"vento"],
  ["Ferrik","metal",0,"🤖","#cfd8e6","#5a6b85",60,13,16,7,28,"metal"],
  ["Acorim","metal",2,"🦾","#e2eaf5","#45566e",88,21,24,11,29,"metal"],
  ["Titanor","metal",4,"🛡️","#f4f8ff","#2e3c52",130,32,36,15,-1,"metal"],
  ["Toxik","veneno",0,"🐸","#a7e8a0","#3d8b37",52,14,10,11,31,"veneno"],
  ["Venenara","veneno",1,"🕷️","#c6f2b8","#2a6b24",76,22,15,16,32,"veneno"],
  ["Pestilune","veneno",3,"🦂","#e2ffd6","#1c4a17",112,33,22,21,-1,"veneno"],
  ["Mistiko","mistico",1,"🦋","#ffc2d4","#a4136b",50,16,10,14,34,"mistico"],
  ["Runaria","mistico",2,"🦚","#ffd6e7","#7d0f52",74,25,15,19,35,"mistico"],
  ["Orbeon","mistico",4,"👁️","#ffeef6","#560a39",110,38,22,25,-1,"mistico"],
].map((s, id) => ({ id, name: s[0], element: s[1], rarity: s[2], icon: s[3], c1: s[4], c2: s[5],
  hp: s[6], atk: s[7], def: s[8], spd: s[9], evo: s[10], stone: s[11] }));

const MOVES = [
  { name: "Ataque Rápido", icon: "💨", power: 0.8, cd: 2.5, kind: "dmg" },
  { name: "Golpe Elemental", icon: "✨", power: 1.15, cd: 4, kind: "dmg" },
  { name: "Rajada", icon: "🌊", power: 1.35, cd: 6, kind: "dmg" },
  { name: "Impacto Pesado", icon: "💥", power: 1.8, cd: 9, kind: "dmg" },
  { name: "Dreno Vital", icon: "💚", power: 1.0, cd: 12, kind: "drain" },
  { name: "Escudo", icon: "🛡️", power: 0, cd: 14, kind: "shield" },
  { name: "Fúria", icon: "🔥", power: 0, cd: 16, kind: "rage" },
  { name: "Chuva Elemental", icon: "☄️", power: 2.2, cd: 15, kind: "dmg" },
  { name: "Explosão", icon: "🎆", power: 2.8, cd: 20, kind: "dmg" },
  { name: "Ultimato Lendário", icon: "👑", power: 4.2, cd: 32, kind: "dmg" },
];
const STONES = Object.keys(ELEMENTS);
const SHOP = [
  { id: "orb", name: "Esfera de Captura", icon: "🔮", price: 60, cur: "coins", desc: "Captura criaturas derrotadas." },
  { id: "orbPlus", name: "Esfera Prisma", icon: "🌈", price: 8, cur: "gems", desc: "+25% de chance de captura." },
  { id: "potion", name: "Poção Vital", icon: "🧪", price: 45, cur: "coins", desc: "Cura 40% da vida em batalha ou no time." },
  { id: "elixir", name: "Elixir Total", icon: "🍯", price: 12, cur: "gems", desc: "Cura todo o time por completo." },
  { id: "stoneBox", name: "Caixa de Pedra", icon: "📦", price: 15, cur: "gems", desc: "Uma pedra de evolução aleatória." },
  { id: "xpCandy", name: "Doce de XP", icon: "🍬", price: 120, cur: "coins", desc: "+150 XP para a criatura ativa." },
  { id: "egg", name: "Ovo Misterioso", icon: "🥚", price: 25, cur: "gems", desc: "Choca ao andar pelo mundo." },
];
const MISSIONS = [
  { id: "wins5", name: "Vença 5 batalhas", stat: "wins", target: 5, coins: 300, gems: 2 },
  { id: "cap3", name: "Capture 3 criaturas", stat: "captures", target: 3, coins: 400, gems: 3 },
  { id: "steps", name: "Ande 1.500 passos", stat: "steps", target: 1500, coins: 250, gems: 1 },
  { id: "fish3", name: "Pesque 3 vezes", stat: "fished", target: 3, coins: 350, gems: 2 },
  { id: "craft2", name: "Fabrique 2 itens", stat: "crafted", target: 2, coins: 350, gems: 2 },
  { id: "gym1", name: "Vença 1 ginásio", stat: "gymWins", target: 1, coins: 800, gems: 5 },
];
const GYMS = [
  { name: "Ginásio Aurora", leader: "Líder Flora Bia", element: "flora", level: 6, badge: "Insígnia Broto" },
  { name: "Ginásio Brasa", leader: "Líder Ígneo Rafa", element: "fogo", level: 12, badge: "Insígnia Chama" },
  { name: "Ginásio Maré", leader: "Líder Marina", element: "agua", level: 18, badge: "Insígnia Onda" },
  { name: "Ginásio Volt", leader: "Líder Elétrica Nina", element: "eletrico", level: 24, badge: "Insígnia Faísca" },
  { name: "Ginásio Umbra", leader: "Líder Sombrio Caio", element: "sombra", level: 30, badge: "Insígnia Eclipse" },
  { name: "Ginásio Aurora Maior", leader: "Campeã Lume", element: "luz", level: 38, badge: "Insígnia Aurora" },
];
const HELD_ITEMS = [
  { id: "claw", name: "Garra Afiada", icon: "🗡️", desc: "+8% ataque por nível de forja" },
  { id: "shell", name: "Casco Guardião", icon: "🐚", desc: "+8% defesa por nível de forja" },
  { id: "heart", name: "Coração Vital", icon: "❤️", desc: "+10% vida por nível de forja" },
  { id: "boot", name: "Botas do Vento", icon: "🥾", desc: "+10% velocidade por nível de forja" },
];

/* ---------- Estado ---------- */
const HUNT_STAMINA_MAX = 8 * 60;
const SAVE_KEY = "mirandaIdleLegendsSaveV1";
function newCreature(speciesId, level) {
  const iv = irand(20, 100);
  return { uid: uid(), species: speciesId, level: level || 1, xp: 0, iv,
    stars: clamp(Math.ceil(iv / 20), 1, 5), shiny: Math.random() < 0.01, held: null, hpFrac: 1 };
}
function defaultState() {
  const starter = newCreature(0, 5);
  return {
    version: "1.1.0", starterChosen: false, tutorialDone: false,
    player: { x: 470, y: 940, dir: "down", level: 1, xp: 0, coins: 600, gems: 30 },
    collection: [starter], team: [starter.uid], activeUid: starter.uid,
    bag: { orb: 12, orbPlus: 2, potion: 6, elixir: 1, xpCandy: 2, egg: 0, eggSteps: 0,
      wood: 0, ore: 0, herb: 0, fish: 0, stones: { flora: 1, fogo: 1, agua: 1 } },
    hunt: { route: "Rota Verde", active: true, staminaMinutes: HUNT_STAMINA_MAX, updatedAt: Date.now() },
    helper: { capture: "off", autoPotion: false },
    heldForge: { claw: 1, shell: 1, heart: 1, boot: 1 },
    stats: { wins: 0, captures: 0, steps: 0, fished: 0, crafted: 0, gymWins: 0, arenaWins: 0, losses: 0 },
    missionsClaimed: [], missionsDate: "", badges: [], arenaRating: 1000, towerFloor: 1, dungeonFloor: 1,
    houseLevel: 1, professions: { pesca: 1, mineracao: 1, herbalismo: 1, forja: 1 },
    guild: null, guildCoins: 0, decks: {}, seen: {}, caught: {},
    settings: { sound: true, vibration: true, quality: "alta", auto: true, speed: 1, serverUrl: "" },
    lastSeen: Date.now(), lastDaily: "", codesUsed: [], chat: [],
  };
}
let S = loadState();
S.version = "1.1.0";
if (!["right","down-right","down","down-left","left","up-left","up","up-right"].includes(S.player.dir)) S.player.dir = "down";
function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    return Object.assign(base, parsed, {
      player: Object.assign(base.player, parsed.player),
      bag: Object.assign(base.bag, parsed.bag),
      hunt: Object.assign(base.hunt, parsed.hunt),
      helper: Object.assign(base.helper, parsed.helper),
      stats: Object.assign(base.stats, parsed.stats),
      settings: Object.assign(base.settings, parsed.settings),
      professions: Object.assign(base.professions, parsed.professions),
      heldForge: Object.assign(base.heldForge, parsed.heldForge),
    });
  } catch (e) { return defaultState(); }
}
let saveTimer = null;
function save() {
  S.lastSeen = Date.now();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }, 250);
}
function saveNow() { S.lastSeen = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }

/* ---------- Criaturas: atributos ---------- */
const speciesOf = (c) => SPECIES[c.species];
const byUid = (id) => S.collection.find((c) => c.uid === id);
const activeCreature = () => byUid(S.activeUid) || byUid(S.team[0]) || S.collection[0];
function statsOf(c) {
  const sp = speciesOf(c);
  const growth = 1 + (c.level - 1) * 0.09;
  const ivMul = 0.85 + (c.iv / 100) * 0.35;
  const shinyMul = c.shiny ? 1.08 : 1;
  let hp = sp.hp * growth * ivMul * shinyMul;
  let atk = sp.atk * growth * ivMul * shinyMul;
  let def = sp.def * growth * ivMul * shinyMul;
  let spd = sp.spd * (1 + (c.level - 1) * 0.02) * ivMul;
  if (c.held) {
    const lvl = S.heldForge[c.held] || 1;
    if (c.held === "claw") atk *= 1 + 0.08 * lvl;
    if (c.held === "shell") def *= 1 + 0.08 * lvl;
    if (c.held === "heart") hp *= 1 + 0.10 * lvl;
    if (c.held === "boot") spd *= 1 + 0.10 * lvl;
  }
  return { hp: Math.round(hp), atk: Math.round(atk), def: Math.round(def), spd: Math.round(spd),
    power: Math.round(hp + atk * 4 + def * 3 + spd * 2) };
}
const xpNeed = (level) => 60 + level * 45;
function gainCreatureXp(c, amount) {
  c.xp += amount;
  let leveled = false;
  while (c.xp >= xpNeed(c.level) && c.level < 100) { c.xp -= xpNeed(c.level); c.level++; leveled = true; }
  return leveled;
}
function gainPlayerXp(amount) {
  S.player.xp += amount;
  const need = () => 100 + S.player.level * 80;
  while (S.player.xp >= need()) {
    S.player.xp -= need(); S.player.level++;
    S.player.gems += 3;
    toast("⭐ Treinador nível " + S.player.level + "! +3 gemas");
    beep(880);
  }
}
function markSeen(speciesId, caughtIt) {
  S.seen[speciesId] = true;
  if (caughtIt) S.caught[speciesId] = (S.caught[speciesId] || 0) + 1;
}

/* ---------- Utilidades de UI ---------- */
let toastTimer = null;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), 3400);
}
let audioCtx = null;
function beep(freq) {
  if (!S.settings.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq || 660; o.type = "sine";
    g.gain.setValueAtTime(0.06, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);
    o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.2);
  } catch (e) {}
}
function vibrate(ms) { if (S.settings.vibration && navigator.vibrate) navigator.vibrate(ms || 40); }
function refreshTop() {
  $("#res-level").textContent = S.player.level;
  $("#res-coins").textContent = fmt(S.player.coins);
  $("#res-gems").textContent = fmt(S.player.gems);
  $("#res-orbs").textContent = fmt(S.bag.orb + S.bag.orbPlus);
  const need = 100 + S.player.level * 80;
  $("#xpfill").style.width = clamp((S.player.xp / need) * 100, 0, 100) + "%";
  $("#xptext").textContent = "Treinador Lv " + S.player.level + " · " + fmt(S.player.xp) + "/" + fmt(need) + " XP";
  renderHudTeam();
}
function faceStyle(sp, shiny) {
  return "background:radial-gradient(circle at 35% 30%,#ffffffcc,transparent 45%),linear-gradient(145deg," +
    (shiny ? "#ffe66d,#ff8fab" : sp.c1 + "," + sp.c2) + ")";
}
function renderHudTeam() {
  const hud = $("#hud-team");
  hud.innerHTML = S.team.map((id) => {
    const c = byUid(id); if (!c) return "";
    const sp = speciesOf(c);
    return '<button class="hud-slot' + (id === S.activeUid ? " active" : "") + '" data-hud="' + id + '">' +
      '<span class="face" style="' + faceStyle(sp, c.shiny) + '">' + sp.icon + "</span>" +
      "<span><b>" + esc(sp.name) + "</b> Lv" + c.level + (c.shiny ? " ✨" : "") +
      '<span class="mini-hp"><i style="width:' + Math.round(clamp(c.hpFrac, 0, 1) * 100) + '%"></i></span></span></button>';
  }).join("");
  hud.querySelectorAll("[data-hud]").forEach((b) => b.addEventListener("click", () => {
    S.activeUid = b.dataset.hud; save(); refreshTop();
    toast(speciesOf(activeCreature()).name + " agora acompanha você.");
  }));
}
function showModal(title, bodyHtml, actions) {
  $("#modal-title").textContent = title;
  $("#modal-body").innerHTML = bodyHtml;
  const box = $("#modal-actions");
  box.innerHTML = "";
  (actions && actions.length ? actions : [{ label: "Fechar", fn: closeModal }]).forEach((a) => {
    const b = document.createElement("button");
    b.className = a.gold ? "primary-btn" : "ghost-btn";
    b.textContent = a.label;
    b.addEventListener("click", () => { if (a.fn) a.fn(); });
    box.appendChild(b);
  });
  $("#modal-backdrop").classList.remove("hidden");
}
function closeModal() { $("#modal-backdrop").classList.add("hidden"); }

/* ---------- Mundo ---------- */
const WORLD = { w: 2600, h: 1900 };
const ZONES = [
  { name: "Cidade Aurora", sub: "Zona segura · cure, evolua e compre", x: 100, y: 600, w: 840, h: 720, safe: true, ground: "#9ccb7d", min: 0, max: 0, elements: [] },
  { name: "Picos Gelados", sub: "Caça nível 12 a 22 · gelo e vento", x: 100, y: 60, w: 840, h: 520, ground: "#dceef7", min: 12, max: 22, elements: ["gelo", "vento", "pedra"] },
  { name: "Rota Verde", sub: "Caça nível 2 a 8 · flora e vento", x: 960, y: 520, w: 720, h: 880, ground: "#7fbf6a", min: 2, max: 8, elements: ["flora", "vento", "veneno"] },
  { name: "Floresta Umbra", sub: "Caça nível 8 a 16 · sombra e místico", x: 1700, y: 60, w: 820, h: 720, ground: "#4e7d5a", min: 8, max: 16, elements: ["sombra", "mistico", "flora", "veneno"] },
  { name: "Praia Serena", sub: "Caça nível 6 a 14 · água e luz · pesca", x: 960, y: 1420, w: 720, h: 400, ground: "#f2dfae", min: 6, max: 14, elements: ["agua", "luz", "vento"] },
  { name: "Vulcão Brasa", sub: "Caça nível 14 a 24 · fogo e metal", x: 1700, y: 800, w: 820, h: 560, ground: "#8a6a58", min: 14, max: 24, elements: ["fogo", "pedra", "metal", "eletrico"] },
  { name: "Cidade Porto Luz", sub: "Zona segura · mercado e casa", x: 1700, y: 1380, w: 820, h: 440, safe: true, ground: "#a8d19a", min: 0, max: 0, elements: [] },
];
const HUNT_ROUTES = ZONES.filter((z) => !z.safe);
if (!HUNT_ROUTES.some((z) => z.name === S.hunt.route)) S.hunt.route = "Rota Verde";
S.hunt.staminaMinutes = clamp(Number(S.hunt.staminaMinutes) || 0, 0, HUNT_STAMINA_MAX);
S.hunt.active = !!S.hunt.active;
if (!["off", "new", "all"].includes(S.helper.capture)) S.helper.capture = "off";
S.helper.autoPotion = !!S.helper.autoPotion;
function zoneAt(x, y) {
  return ZONES.find((z) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) ||
    { name: "Campos de Miranda", sub: "Caça nível 3 a 10", safe: false, ground: "#86c06f", min: 3, max: 10, elements: ["flora", "pedra", "vento"] };
}
const BUILDINGS = [
  { x: 220, y: 700, w: 190, h: 130, label: "Centro de Cura", roof: "#e4572e", wall: "#fff3e0" },
  { x: 560, y: 680, w: 210, h: 140, label: "Loja Aurora", roof: "#4361ee", wall: "#eef2ff" },
  { x: 250, y: 1010, w: 200, h: 135, label: "Ginásio Aurora", roof: "#2a9d5c", wall: "#eafff1" },
  { x: 590, y: 1020, w: 190, h: 130, label: "Laboratório", roof: "#7d0f52", wall: "#fff0f6" },
  { x: 1860, y: 1470, w: 200, h: 130, label: "Mercado Porto Luz", roof: "#d98a00", wall: "#fff8e6" },
  { x: 2210, y: 1460, w: 190, h: 130, label: "Sua Casa", roof: "#6a4c93", wall: "#f3efff" },
];
const WATERS = [
  { x: 1080, y: 1620, w: 480, h: 170 },
  { x: 180, y: 1180, w: 300, h: 110 },
];
const LAMPS = [[420,860],[560,860],[420,980],[560,980],[1900,1620],[2150,1620],[2400,1620],[1010,900],[1450,900]].map(([x,y])=>({x,y}));
const SIGNS = [
  {x:900,y:905,text:"Rota Verde →"}, {x:900,y:650,text:"↑ Picos Gelados"}, {x:1660,y:905,text:"Floresta Umbra →"},
  {x:1240,y:1400,text:"↓ Praia Serena"}, {x:1660,y:1420,text:"Porto Luz →"}, {x:470,y:590,text:"Cidade Aurora"}
];
const ROCKS = [];
function seeded(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
const TREES = [];
for (let i = 0; i < 260; i++) {
  const x = 60 + seeded(i * 3 + 1) * (WORLD.w - 120);
  const y = 60 + seeded(i * 3 + 2) * (WORLD.h - 120);
  if (BUILDINGS.some((b) => x > b.x - 50 && x < b.x + b.w + 50 && y > b.y - 50 && y < b.y + b.h + 50)) continue;
  if (WATERS.some((w) => x > w.x - 30 && x < w.x + w.w + 30 && y > w.y - 30 && y < w.y + w.h + 30)) continue;
  TREES.push({ x, y, s: 0.8 + seeded(i * 7) * 0.7, pine: seeded(i * 11) > 0.6 });
}
for (let i = 0; i < 90; i++) {
  const x = 70 + seeded(i * 13 + 4) * (WORLD.w - 140), y = 70 + seeded(i * 17 + 6) * (WORLD.h - 140);
  if (!BUILDINGS.some((b) => x > b.x - 35 && x < b.x + b.w + 35 && y > b.y - 35 && y < b.y + b.h + 35)) ROCKS.push({ x, y, s: .55 + seeded(i * 19) * .9 });
}
const NPCS = [
  { name: "Bia", x: 480, y: 900, color: "#ff5d8f", hair: "#5b2a86", skin: "#f6c79b", pants: "#3157a4", style: "long", line: "Na Rota Verde, a leste, aparecem Verdina e Brisik. Boa caça!" },
  { name: "Rafa", x: 700, y: 920, color: "#ff7b54", hair: "#241611", skin: "#b9784f", pants: "#26324f", style: "spiky", cap: "#e63946", line: "Pedras de evolução caem de criaturas raras e na loja." },
  { name: "Marina", x: 2050, y: 1660, color: "#1597c9", hair: "#123c69", skin: "#f2c49b", pants: "#f4f1de", style: "ponytail", line: "Pesque na Praia Serena: peixes viram moedas e XP." },
  { name: "Nina", x: 400, y: 820, color: "#ffc300", hair: "#f4a261", skin: "#8d5524", pants: "#5a189a", style: "curly", line: "Golpes com vantagem de elemento causam 50% a mais." },
  { name: "Caio", x: 2350, y: 1680, color: "#7b2cbf", hair: "#e0e1dd", skin: "#f6c79b", pants: "#14213d", style: "spiky", line: "A torre e a dungeon pagam gemas. Suba com calma." },
  { name: "Lume", x: 620, y: 760, color: "#2ec4b6", hair: "#073b4c", skin: "#c68642", pants: "#6a4c93", style: "bun", line: "Segure Shift ou empurre o joystick até o fim para correr." },
].map((n) => Object.assign(n, { hx: n.x, hy: n.y, tx: n.x, ty: n.y, t: Math.random() * 9, dir: "down", phase: Math.random() * 9, pause: rand(0, 2), movingNpc: false }));

const canvas = $("#game");
const ctx = canvas.getContext("2d");
let view = { w: 800, h: 500 };
function resize() {
  const r = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  view = { w: r.width, h: r.height };
  canvas.width = Math.round(r.width * dpr);
  canvas.height = Math.round(r.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize);

const keys = {};
let joyVec = { x: 0, y: 0 };
let walkPhase = 0, moving = false, stepAcc = 0;
let companion = { x: S.player.x - 46, y: S.player.y + 26, dir: "right", phase: 0, movingPet: false };
let trail = [];
let camera = { x: null, y: null };
let tapTarget = null;
let particles = [];
const DIRS8 = ["right","down-right","down","down-left","left","up-left","up","up-right"];
function dirFromVector(vx, vy, fallback) {
  if (Math.hypot(vx, vy) < .08) return fallback || "down";
  return DIRS8[Math.round(Math.atan2(vy, vx) / (Math.PI / 4) + 8) % 8];
}
function dirVector(dir) {
  const a = DIRS8.indexOf(dir) * Math.PI / 4;
  return { x: Math.cos(a), y: Math.sin(a) };
}
let wilds = [];
let wildTimer = 0;
let currentZoneName = "";

function collides(x, y) {
  if (x < 36 || y < 36 || x > WORLD.w - 36 || y > WORLD.h - 36) return true;
  for (const b of BUILDINGS) if (x > b.x - 14 && x < b.x + b.w + 14 && y > b.y - 8 && y < b.y + b.h + 18) return true;
  for (const w of WATERS) if (x > w.x + 6 && x < w.x + w.w - 6 && y > w.y + 10 && y < w.y + w.h - 4) return true;
  for (const t of TREES) if (Math.hypot(x - t.x, y - t.y) < 17 * t.s) return true;
  for (const r of ROCKS) if (Math.hypot(x - r.x, y - r.y) < 15 * r.s) return true;
  for (const l of LAMPS) if (Math.hypot(x - l.x, y - l.y) < 12) return true;
  return false;
}
function updateHuntStamina() {
  const now = Date.now();
  const previous = Number(S.hunt.updatedAt) || now;
  const elapsedMs = Math.max(0, now - previous);
  if (!S.hunt.active && zoneAt(S.player.x, S.player.y).safe) {
    S.hunt.staminaMinutes = clamp(S.hunt.staminaMinutes + elapsedMs / 60000, 0, HUNT_STAMINA_MAX);
  }
  S.hunt.updatedAt = now;
}
function spawnWild() {
  const z = zoneAt(S.player.x, S.player.y);
  if (z.safe || battle) return;
  const pool = SPECIES.filter((sp) => z.elements.includes(sp.element) && sp.rarity <= 2);
  const rarePool = SPECIES.filter((sp) => z.elements.includes(sp.element));
  const sp = Math.random() < 0.12 ? choice(rarePool) : choice(pool.length ? pool : SPECIES);
  const ang = rand(0, Math.PI * 2), dist = rand(220, 420);
  const x = clamp(S.player.x + Math.cos(ang) * dist, 60, WORLD.w - 60);
  const y = clamp(S.player.y + Math.sin(ang) * dist, 60, WORLD.h - 60);
  if (collides(x, y) || zoneAt(x, y).safe) return;
  wilds.push({ species: sp.id, level: irand(z.min, z.max), x, y, t: rand(0, 9), shiny: Math.random() < 0.01 });
}
function updateWorld(dt, now) {
  updateHuntStamina();
  let vx = 0, vy = 0;
  if (keys.arrowleft || keys.a) vx -= 1;
  if (keys.arrowright || keys.d) vx += 1;
  if (keys.arrowup || keys.w) vy -= 1;
  if (keys.arrowdown || keys.s) vy += 1;
  vx += joyVec.x; vy += joyVec.y;
  if (Math.hypot(vx, vy) > .18) tapTarget = null;
  if (tapTarget && Math.hypot(vx, vy) <= .18 && !battle) {
    const dx = tapTarget.x - S.player.x, dy = tapTarget.y - S.player.y, d = Math.hypot(dx, dy);
    if (d < 14) tapTarget = null;
    else { vx = dx / d; vy = dy / d; }
  }
  const rawLen = Math.hypot(vx, vy);
  moving = rawLen > 0.15 && !battle;
  if (moving) {
    const mag = Math.min(1, rawLen);
    vx = vx / rawLen * mag; vy = vy / rawLen * mag;
    const running = keys.shift || rawLen > .92;
    const speed = (running ? 318 : 218) * Math.max(.45, mag);
    const beforeX = S.player.x, beforeY = S.player.y;
    const nx = S.player.x + vx * speed * dt;
    const ny = S.player.y + vy * speed * dt;
    if (!collides(nx, S.player.y)) S.player.x = nx;
    if (!collides(S.player.x, ny)) S.player.y = ny;
    if (Math.hypot(S.player.x - beforeX, S.player.y - beforeY) < .05 && tapTarget) tapTarget = null;
    S.player.dir = dirFromVector(vx, vy, S.player.dir);
    walkPhase += dt * (running ? 14.5 : 11);
    stepAcc += speed * dt;
    trail.unshift({ x: S.player.x, y: S.player.y, dir: S.player.dir });
    if (trail.length > 90) trail.pop();
    if (Math.random() < dt * (running ? 22 : 10)) {
      particles.push({ x: S.player.x + rand(-12, 12), y: S.player.y + 18, vx: rand(-14, 14), vy: rand(-28, -8), life: rand(.35, .8), max: .8, color: "rgba(255,255,230,.75)", size: rand(1.5, 3.5) });
    }
    if (stepAcc > 42) {
      stepAcc = 0; S.stats.steps++;
      if (S.bag.egg > 0) {
        S.bag.eggSteps++;
        if (S.bag.eggSteps >= 120) hatchEgg();
      }
      if (S.stats.steps % 25 === 0) save();
    }
  }
  /* Criatura segue a trilha real do treinador, sem atravessar o mapa em linha reta. */
  let target = trail.length > 24 ? trail[24] : { x: S.player.x - 48, y: S.player.y + 28, dir: S.player.dir };
  const cdx = target.x - companion.x, cdy = target.y - companion.y, cd = Math.hypot(cdx, cdy);
  companion.movingPet = cd > 5;
  if (companion.movingPet) {
    const cs = Math.min(cd, dt * (cd > 180 ? 430 : 285));
    companion.x += cdx / cd * cs; companion.y += cdy / cd * cs;
    companion.dir = dirFromVector(cdx, cdy, companion.dir);
    companion.phase += dt * 12;
  } else companion.dir = target.dir || companion.dir;
  particles = particles.filter((pt) => (pt.life -= dt) > 0);
  particles.forEach((pt) => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; });
  NPCS.forEach((n) => {
    n.t += dt;
    if (n.pause > 0) { n.pause -= dt; n.movingNpc = false; return; }
    const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
    if (d < 8) {
      n.pause = rand(1.2, 4.5);
      n.tx = clamp(n.hx + rand(-105, 105), 70, WORLD.w - 70);
      n.ty = clamp(n.hy + rand(-72, 72), 70, WORLD.h - 70);
      n.movingNpc = false;
    } else {
      n.movingNpc = true;
      n.x += dx / d * 58 * dt; n.y += dy / d * 58 * dt;
      n.dir = dirFromVector(dx, dy, n.dir);
      n.phase += dt * 9;
    }
  });
  const z = zoneAt(S.player.x, S.player.y);
  if (z.name !== currentZoneName) {
    currentZoneName = z.name;
    $("#zone-name").textContent = z.name;
    $("#zone-sub").textContent = z.sub;
    if (!z.safe) toast("🌿 " + z.name + ": selvagens por perto!");
  }
  wildTimer -= dt;
  if (wildTimer <= 0) { wildTimer = 2.2; if (wilds.length < 7) spawnWild(); }
  wilds = wilds.filter((w) => Math.hypot(w.x - S.player.x, w.y - S.player.y) < 950);
  for (const w of wilds) {
    w.t += dt;
    if (!w.tx || Math.hypot(w.tx - w.x, w.ty - w.y) < 10) {
      w.tx = clamp(w.x + rand(-150, 150), 60, WORLD.w - 60);
      w.ty = clamp(w.y + rand(-110, 110), 60, WORLD.h - 60);
      w.pause = rand(.4, 2.4);
    }
    if (w.pause > 0) w.pause -= dt;
    else {
      const dx = w.tx - w.x, dy = w.ty - w.y, d = Math.hypot(dx, dy) || 1;
      if (!collides(w.x + dx / d * 42 * dt, w.y + dy / d * 42 * dt)) { w.x += dx / d * 42 * dt; w.y += dy / d * 42 * dt; }
      w.dir = dirFromVector(dx, dy, w.dir || "left");
      w.phase = (w.phase || 0) + dt * 10;
    }
    if (!battle && Math.hypot(w.x - S.player.x, w.y - S.player.y) < 46) {
      wilds = wilds.filter((o) => o !== w);
      startBattle({ type: "wild", species: w.species, level: w.level, shiny: w.shiny, capture: true,
        title: "Batalha selvagem · " + z.name });
      break;
    }
  }
}
function hatchEgg() {
  S.bag.egg--; S.bag.eggSteps = 0;
  const c = newCreature(choice(SPECIES.filter((s) => s.rarity <= 1)).id, 1);
  c.iv = irand(60, 100); c.stars = clamp(Math.ceil(c.iv / 20), 1, 5);
  addToCollection(c);
  toast("🥚 O ovo chocou: " + speciesOf(c).name + " IV " + c.iv + "!");
  beep(990); save(); refreshTop();
}
function addToCollection(c) {
  S.collection.push(c);
  markSeen(c.species, true);
  if (S.team.length < 6) S.team.push(c.uid);
}

function zonePalette(z) {
  const map = {
    "Cidade Aurora": ["#a8dc82", "#93cb6d", "#7fb95c"], "Picos Gelados": ["#eef9ff", "#d8eef9", "#bcdcf0"],
    "Rota Verde": ["#8ed06f", "#79bd5b", "#63a84b"], "Floresta Umbra": ["#5d9068", "#4c7d58", "#3c6848"],
    "Praia Serena": ["#f7e3aa", "#efd492", "#e2c276"], "Vulcão Brasa": ["#9a7460", "#85614f", "#6f4f40"],
    "Cidade Porto Luz": ["#b2d99b", "#9fca86", "#88b873"]
  };
  return map[z.name] || ["#93cb6d", "#7fb95c", "#6aa84f"];
}
function drawPath(toX, toY, camX, camY) {
  const paths = [
    { x: 100, y: 874, w: 860, h: 86 }, { x: 464, y: 600, w: 88, h: 720 },
    { x: 940, y: 884, w: 760, h: 72 }, { x: 1700, y: 1592, w: 820, h: 82 },
    { x: 2030, y: 760, w: 78, h: 880 }, { x: 960, y: 1370, w: 720, h: 62 }
  ];
  for (const p of paths) {
    ctx.fillStyle = "#dcc49b"; roundRect(toX(p.x), toY(p.y), p.w, p.h, 18); ctx.fill();
    ctx.fillStyle = "#cdb184"; roundRect(toX(p.x + 7), toY(p.y + 7), p.w - 14, p.h - 14, 14); ctx.fill();
    const step = 34;
    for (let x = Math.floor(Math.max(p.x, camX) / step) * step; x < Math.min(p.x + p.w, camX + view.w); x += step) {
      for (let y = Math.floor(Math.max(p.y, camY) / step) * step; y < Math.min(p.y + p.h, camY + view.h); y += step) {
        const h = seeded(x * .37 + y * .91);
        ctx.fillStyle = h > .5 ? "rgba(255,246,214,.5)" : "rgba(122,84,45,.18)";
        ctx.beginPath(); ctx.ellipse(toX(x + 10 + h * 14), toY(y + 10 + (1 - h) * 14), 9 + h * 5, 5 + h * 3, h, 0, 7); ctx.fill();
      }
    }
    ctx.strokeStyle = "rgba(112,78,42,.35)"; ctx.lineWidth = 3;
    roundRect(toX(p.x), toY(p.y), p.w, p.h, 18); ctx.stroke();
  }
}
function drawBuilding(b, toX, toY, now) {
  const bx = toX(b.x), by = toY(b.y);
  if (bx > view.w + 80 || by > view.h + 80 || bx + b.w < -80 || by + b.h < -100) return;
  shadowEllipse(bx + b.w / 2 + 12, by + b.h + 8, b.w * .52, 18);
  /* parede com textura, rodapé e sombra lateral */
  const wall = ctx.createLinearGradient(bx, by, bx + b.w, by + b.h);
  wall.addColorStop(0, b.wall); wall.addColorStop(.72, b.wall); wall.addColorStop(1, "#d8c9b8");
  ctx.fillStyle = wall; roundRect(bx, by + 34, b.w, b.h - 30, 9); ctx.fill();
  ctx.strokeStyle = "rgba(90,60,35,.25)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "rgba(120,82,50,.22)"; ctx.fillRect(bx + 4, by + b.h - 12, b.w - 8, 10);
  for (let x = bx + 14; x < bx + b.w - 8; x += 28) { ctx.fillStyle = "rgba(120,82,50,.10)"; ctx.fillRect(x, by + 44, 2, b.h - 54); }
  /* telhado em camadas com telhas */
  const roof = ctx.createLinearGradient(bx, by - 28, bx, by + 48);
  roof.addColorStop(0, b.roof); roof.addColorStop(1, "#40243a");
  ctx.fillStyle = roof;
  ctx.beginPath(); ctx.moveTo(bx - 16, by + 42); ctx.lineTo(bx + b.w / 2, by - 28); ctx.lineTo(bx + b.w + 16, by + 42); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(bx - 20, by + 38 - i * 11); ctx.lineTo(bx + b.w + 20, by + 38 - i * 11); ctx.stroke(); }
  ctx.fillStyle = "rgba(255,255,255,.20)";
  ctx.beginPath(); ctx.moveTo(bx + b.w / 2, by - 28); ctx.lineTo(bx + b.w + 16, by + 42); ctx.lineTo(bx + b.w / 2, by + 42); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#8d6e63"; ctx.fillRect(bx + b.w - 48, by - 8, 24, 38);
  ctx.fillStyle = "rgba(255,255,255,.65)";
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(bx + b.w - 34 + Math.sin(now / 700 + i) * 5, by - 20 - i * 13 - (now / 90 + i * 9) % 12, 9 + i * 3, 5 + i * 2, 0, 0, 7); ctx.fill(); }
  /* janelas acesas, toldo, porta e placa */
  [bx + 24, bx + b.w - 62].forEach((wx) => {
    ctx.fillStyle = "#6d4c41"; roundRect(wx - 3, by + 58, 42, 38, 5); ctx.fill();
    const wg = ctx.createLinearGradient(wx, by + 60, wx, by + 94); wg.addColorStop(0, "#dff7ff"); wg.addColorStop(1, "#65b7dd");
    ctx.fillStyle = wg; roundRect(wx, by + 61, 36, 32, 4); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.moveTo(wx + 18, by + 61); ctx.lineTo(wx + 18, by + 93); ctx.moveTo(wx, by + 77); ctx.lineTo(wx + 36, by + 77); ctx.stroke();
    ctx.fillStyle = "#e75480"; ctx.fillRect(wx - 4, by + 96, 44, 8);
    ["#ff8fab", "#ffd166", "#ffffff"].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(wx + 5 + i * 13, by + 99, 4, 0, 7); ctx.fill(); });
  });
  ctx.fillStyle = b.roof;
  ctx.beginPath(); ctx.moveTo(bx + b.w / 2 - 42, by + 66); ctx.lineTo(bx + b.w / 2 + 42, by + 66); ctx.lineTo(bx + b.w / 2 + 34, by + 84); ctx.lineTo(bx + b.w / 2 - 34, by + 84); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.75)";
  for (let i = -3; i <= 3; i++) ctx.fillRect(bx + b.w / 2 + i * 11 - 3, by + 67, 6, 16);
  const door = ctx.createLinearGradient(bx, by + b.h - 58, bx, by + b.h);
  door.addColorStop(0, "#9c6644"); door.addColorStop(1, "#5f3b22");
  ctx.fillStyle = door; roundRect(bx + b.w / 2 - 19, by + b.h - 58, 38, 58, 15); ctx.fill();
  ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(bx + b.w / 2 + 11, by + b.h - 28, 3.5, 0, 7); ctx.fill();
  ctx.font = "bold 12px system-ui"; ctx.textAlign = "center";
  const labelW = ctx.measureText(b.label).width + 34;
  ctx.fillStyle = "rgba(11,16,38,.90)"; roundRect(bx + b.w / 2 - labelW / 2, by - 58, labelW, 24, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,.8)"; ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.fillText(b.label, bx + b.w / 2, by - 42);
}
function drawMinimap(camX, camY) {
  const mw = Math.min(168, view.w * .34), mh = mw * WORLD.h / WORLD.w;
  const x = view.w - mw - 12, y = 58;
  ctx.fillStyle = "rgba(8,12,32,.78)"; roundRect(x - 5, y - 5, mw + 10, mh + 10, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,.75)"; ctx.lineWidth = 1.5; ctx.stroke();
  for (const z of ZONES) { ctx.fillStyle = z.ground; ctx.fillRect(x + z.x / WORLD.w * mw, y + z.y / WORLD.h * mh, z.w / WORLD.w * mw, z.h / WORLD.h * mh); }
  ctx.fillStyle = "#4361ee"; BUILDINGS.forEach((b) => ctx.fillRect(x + b.x / WORLD.w * mw, y + b.y / WORLD.h * mh, 4, 3));
  ctx.fillStyle = "#ff5d8f"; NPCS.forEach((n) => { ctx.beginPath(); ctx.arc(x + n.x / WORLD.w * mw, y + n.y / WORLD.h * mh, 2.4, 0, 7); ctx.fill(); });
  ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.strokeRect(x + camX / WORLD.w * mw, y + camY / WORLD.h * mh, view.w / WORLD.w * mw, view.h / WORLD.h * mh);
  ctx.fillStyle = "#ffd166"; ctx.strokeStyle = "#111"; ctx.beginPath(); ctx.arc(x + S.player.x / WORLD.w * mw, y + S.player.y / WORLD.h * mh, 4.5, 0, 7); ctx.fill(); ctx.stroke();
  if (tapTarget) { ctx.strokeStyle = "#fff"; ctx.beginPath(); ctx.arc(x + tapTarget.x / WORLD.w * mw, y + tapTarget.y / WORLD.h * mh, 5, 0, 7); ctx.stroke(); }
}
function drawWorld(now) {
  const look = dirVector(S.player.dir || "down");
  const desiredX = clamp(S.player.x + (moving ? look.x * 54 : 0) - view.w / 2, 0, Math.max(0, WORLD.w - view.w));
  const desiredY = clamp(S.player.y + (moving ? look.y * 38 : 0) - view.h / 2, 0, Math.max(0, WORLD.h - view.h));
  if (camera.x === null || Math.hypot(desiredX - camera.x, desiredY - camera.y) > 700) { camera.x = desiredX; camera.y = desiredY; }
  camera.x += (desiredX - camera.x) * .085;
  camera.y += (desiredY - camera.y) * .085;
  const camX = camera.x, camY = camera.y;
  const toX = (x) => x - camX, toY = (y) => y - camY;
  ctx.clearRect(0, 0, view.w, view.h);
  const sky = ctx.createLinearGradient(0, 0, 0, view.h);
  sky.addColorStop(0, "#9ed7a4"); sky.addColorStop(1, "#5f9d55");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, view.w, view.h);
  /* tiles vivos por bioma: grama, areia, neve, vulcão e cidade */
  const tile = 48;
  const startTx = Math.floor(camX / tile), startTy = Math.floor(camY / tile);
  for (let tx = startTx; tx < startTx + view.w / tile + 1; tx++) {
    for (let ty = startTy; ty < startTy + view.h / tile + 1; ty++) {
      const wx = tx * tile + tile / 2, wy = ty * tile + tile / 2;
      const z = zoneAt(wx, wy), pal = zonePalette(z), h = seeded(tx * 91.7 + ty * 57.3);
      ctx.fillStyle = pal[(tx + ty) % 2 === 0 ? 0 : 1];
      ctx.fillRect(tx * tile - camX, ty * tile - camY, tile + 1, tile + 1);
      ctx.fillStyle = pal[2]; ctx.globalAlpha = .16 + h * .18;
      ctx.beginPath(); ctx.ellipse(tx * tile - camX + 8 + h * 32, ty * tile - camY + 10 + (1 - h) * 28, 13 + h * 12, 6 + h * 6, h * 2, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      const gx = tx * tile - camX + 6 + h * 36, gy = ty * tile - camY + 12 + seeded(tx * 3 + ty * 13) * 30;
      if (z.name.includes("Picos")) {
        ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.ellipse(gx, gy, 10, 4, 0, 0, 7); ctx.fill();
      } else if (z.name.includes("Praia")) {
        ctx.strokeStyle = "rgba(160,116,54,.35)"; ctx.beginPath(); ctx.arc(gx, gy, 8, .2, 2.8); ctx.stroke();
      } else if (z.name.includes("Vulcão")) {
        ctx.strokeStyle = h > .72 ? "rgba(255,112,48,.85)" : "rgba(40,25,20,.35)"; ctx.lineWidth = h > .72 ? 2.5 : 1.5;
        ctx.beginPath(); ctx.moveTo(gx - 10, gy); ctx.lineTo(gx - 2, gy + 5); ctx.lineTo(gx + 8, gy - 3); ctx.stroke();
      } else {
        const sway = Math.sin(now / 420 + wx * .025 + wy * .017) * 2.2;
        ctx.strokeStyle = z.name.includes("Umbra") ? "rgba(22,83,45,.75)" : "rgba(35,116,55,.62)"; ctx.lineWidth = 2;
        for (let b = -1; b <= 1; b++) { ctx.beginPath(); ctx.moveTo(gx + b * 4, gy + 7); ctx.quadraticCurveTo(gx + b * 5 + sway, gy, gx + b * 7 + sway * 1.6, gy - 8 - h * 5); ctx.stroke(); }
        if (h > .88) {
          ["#ff8fab", "#ffd166", "#ffffff", "#c77dff"].forEach((c, i) => {
            ctx.fillStyle = c; ctx.beginPath(); ctx.arc(gx + Math.cos(i * 1.57) * 4, gy - 8 + Math.sin(i * 1.57) * 4, 3, 0, 7); ctx.fill();
          });
          ctx.fillStyle = "#ffdf6b"; ctx.beginPath(); ctx.arc(gx, gy - 8, 2.6, 0, 7); ctx.fill();
        }
      }
    }
  }
  drawPath(toX, toY, camX, camY);
  /* grama alta animada nas rotas */
  for (let i = 0; i < 130; i++) {
    const x = 960 + seeded(i * 23 + 2) * 1560, y = 90 + seeded(i * 29 + 5) * 1320;
    if (x < camX - 50 || x > camX + view.w + 50 || y < camY - 50 || y > camY + view.h + 50 || zoneAt(x, y).safe) continue;
    const sway = Math.sin(now / 360 + i) * 3;
    ctx.strokeStyle = "rgba(24,105,48,.78)"; ctx.lineWidth = 3;
    for (let b = -2; b <= 2; b++) { ctx.beginPath(); ctx.moveTo(toX(x + b * 5), toY(y + 10)); ctx.quadraticCurveTo(toX(x + b * 6 + sway), toY(y), toX(x + b * 8 + sway * 1.7), toY(y - 18 - Math.abs(b) * -2)); ctx.stroke(); }
  }
  /* água com margem, brilho e ondas */
  for (const w of WATERS) {
    ctx.fillStyle = "#e8d39a"; roundRect(toX(w.x - 12), toY(w.y - 12), w.w + 24, w.h + 24, 34); ctx.fill();
    const wg = ctx.createLinearGradient(0, toY(w.y), 0, toY(w.y + w.h));
    wg.addColorStop(0, "#8be9ff"); wg.addColorStop(.55, "#35a7dd"); wg.addColorStop(1, "#1769aa");
    ctx.fillStyle = wg; roundRect(toX(w.x), toY(w.y), w.w, w.h, 28); ctx.fill();
    ctx.save(); roundRect(toX(w.x), toY(w.y), w.w, w.h, 28); ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,.62)"; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const wy = toY(w.y) + 16 + i * (w.h - 28) / 8;
      ctx.beginPath();
      for (let px = 0; px <= w.w - 20; px += 16) {
        const yy = wy + Math.sin(now / 520 + px / 38 + i * 1.7) * 3;
        if (px === 0) ctx.moveTo(toX(w.x) + 10 + px, yy); else ctx.lineTo(toX(w.x) + 10 + px, yy);
      }
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,.35)";
    for (let i = 0; i < 18; i++) ctx.fillRect(toX(w.x + seeded(i * 31) * w.w), toY(w.y + seeded(i * 37) * w.h), 12, 2);
    ctx.restore();
  }
  BUILDINGS.forEach((b) => drawBuilding(b, toX, toY, now));
  /* cercas, postes e placas */
  ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = 5;
  [[150,850,410,850],[760,850,920,850],[150,990,410,990],[1760,1580,1980,1580]].forEach(([x1,y1,x2,y2]) => {
    ctx.beginPath(); ctx.moveTo(toX(x1), toY(y1)); ctx.lineTo(toX(x2), toY(y2)); ctx.stroke();
    for (let x = x1; x <= x2; x += 42) { ctx.fillStyle = "#a97445"; ctx.fillRect(toX(x) - 4, toY(y1) - 18, 8, 30); }
  });
  for (const l of LAMPS) {
    if (l.x < camX - 60 || l.x > camX + view.w + 60 || l.y < camY - 90 || l.y > camY + view.h + 60) continue;
    shadowEllipse(toX(l.x), toY(l.y) + 3, 14, 5);
    ctx.fillStyle = "#26324f"; ctx.fillRect(toX(l.x) - 3, toY(l.y) - 58, 6, 60);
    const glow = ctx.createRadialGradient(toX(l.x), toY(l.y) - 66, 2, toX(l.x), toY(l.y) - 66, 34);
    glow.addColorStop(0, "rgba(255,236,160,.95)"); glow.addColorStop(1, "rgba(255,209,102,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(toX(l.x), toY(l.y) - 66, 34, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffe8a3"; roundRect(toX(l.x) - 9, toY(l.y) - 76, 18, 22, 6); ctx.fill();
    ctx.strokeStyle = "#26324f"; ctx.stroke();
  }
  for (const s of SIGNS) {
    if (s.x < camX - 90 || s.x > camX + view.w + 90 || s.y < camY - 80 || s.y > camY + view.h + 80) continue;
    shadowEllipse(toX(s.x), toY(s.y) + 4, 24, 6);
    ctx.fillStyle = "#7a4a21"; ctx.fillRect(toX(s.x) - 4, toY(s.y) - 34, 8, 38);
    ctx.fillStyle = "#b07a45"; roundRect(toX(s.x) - 58, toY(s.y) - 62, 116, 30, 7); ctx.fill();
    ctx.strokeStyle = "#6f451f"; ctx.stroke();
    ctx.fillStyle = "#fff8e6"; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; ctx.fillText(s.text, toX(s.x), toY(s.y) - 43);
  }
  if (tapTarget) {
    const pulse = 12 + Math.sin(now / 180) * 4;
    ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(toX(tapTarget.x), toY(tapTarget.y), pulse, pulse * .42, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(toX(tapTarget.x), toY(tapTarget.y), 4, 0, 7); ctx.fill();
  }
  const drawables = [];
  for (const r of ROCKS) if (r.x > camX - 70 && r.x < camX + view.w + 70 && r.y > camY - 70 && r.y < camY + view.h + 70)
    drawables.push({ y: r.y, fn: () => drawRock(toX(r.x), toY(r.y), r.s) });
  for (const t of TREES) {
    if (t.x < camX - 90 || t.x > camX + view.w + 90 || t.y < camY - 130 || t.y > camY + view.h + 70) continue;
    drawables.push({ y: t.y, fn: () => drawTree(toX(t.x), toY(t.y), t, now) });
  }
  for (const n of NPCS) drawables.push({ y: n.y, fn: () => drawPerson(toX(n.x), toY(n.y), n) });
  for (const w of wilds) drawables.push({ y: w.y, fn: () => drawCreatureToken(toX(w.x), toY(w.y), SPECIES[w.species], w.shiny, 25, w.dir, w.phase || 0, w.pause > 0) });
  const ac = activeCreature();
  if (ac) drawables.push({ y: companion.y, fn: () => drawCreatureToken(toX(companion.x), toY(companion.y), speciesOf(ac), ac.shiny, 27, companion.dir, companion.phase, !companion.movingPet) });
  drawables.push({ y: S.player.y, fn: () => drawPlayer(toX(S.player.x), toY(S.player.y)) });
  drawables.sort((a, b) => a.y - b.y).forEach((d) => d.fn());
  particles.forEach((pt) => {
    ctx.globalAlpha = clamp(pt.life / pt.max, 0, 1);
    ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(toX(pt.x), toY(pt.y), pt.size, 0, 7); ctx.fill();
  });
  ctx.globalAlpha = 1;
  /* ambiente: pétalas de dia e vagalumes na floresta */
  if (S.settings.quality === "alta") {
    for (let i = 0; i < 26; i++) {
      const x = (seeded(i * 41) * (view.w + 120) + now / (28 + i % 7)) % (view.w + 120) - 60;
      const y = (seeded(i * 43) * view.h + Math.sin(now / 700 + i) * 24 + view.h) % view.h;
      ctx.fillStyle = i % 3 ? "rgba(255,182,213,.62)" : "rgba(255,244,170,.72)";
      ctx.beginPath(); ctx.ellipse(x, y, 4, 2, now / 900 + i, 0, 7); ctx.fill();
    }
    ctx.fillStyle = "rgba(20,30,70,.10)";
    for (let i = 0; i < 4; i++) {
      const cx = ((now / 110 + i * 470 - camX * .45) % (view.w + 560)) - 280;
      const cy = 80 + i * 150 - (camY * .16 % 110);
      ctx.beginPath(); ctx.ellipse(cx, cy, 200, 42, 0, 0, 7); ctx.fill();
    }
  }
  const nearNpc = NPCS.find((n) => Math.hypot(n.x - S.player.x, n.y - S.player.y) < 92);
  if (nearNpc && !battle) {
    ctx.fillStyle = "rgba(8,12,32,.88)"; roundRect(view.w / 2 - 128, view.h - 58, 256, 38, 19); ctx.fill();
    ctx.strokeStyle = "rgba(255,209,102,.85)"; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 14px system-ui"; ctx.textAlign = "center";
    ctx.fillText("💬 Toque em Explorar para falar com " + nearNpc.name, view.w / 2, view.h - 34);
  }
  drawMinimap(camX, camY);
  const vg = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * .48, view.w / 2, view.h / 2, view.h * .98);
  vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(5,8,25,.30)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, view.w, view.h);
}
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function shadowEllipse(x, y, rx, ry) {
  ctx.fillStyle = "rgba(10,35,20,.30)";
  ctx.beginPath(); ctx.ellipse(x + rx * .28, y, rx, ry, 0, 0, 7); ctx.fill();
}
function drawRock(x, y, s) {
  shadowEllipse(x, y + 5, 24 * s, 8 * s);
  const g = ctx.createLinearGradient(x, y - 28 * s, x, y + 8 * s);
  g.addColorStop(0, "#c7cedb"); g.addColorStop(1, "#68758c");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 24 * s, y + 6 * s); ctx.lineTo(x - 15 * s, y - 17 * s); ctx.lineTo(x + 2 * s, y - 29 * s);
  ctx.lineTo(x + 22 * s, y - 12 * s); ctx.lineTo(x + 26 * s, y + 6 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.42)";
  ctx.beginPath(); ctx.moveTo(x - 13 * s, y - 15 * s); ctx.lineTo(x + 2 * s, y - 27 * s); ctx.lineTo(x + 8 * s, y - 8 * s); ctx.lineTo(x - 4 * s, y - 3 * s); ctx.closePath(); ctx.fill();
}
function drawTree(x, y, t, now) {
  const sway = Math.sin((now || 0) / 900 + x * .01) * 1.6 * t.s;
  shadowEllipse(x, y + 5, 34 * t.s, 10 * t.s);
  ctx.fillStyle = "#5d3a1e";
  ctx.beginPath(); ctx.moveTo(x - 7 * t.s, y + 4); ctx.lineTo(x - 3 * t.s, y - 34 * t.s); ctx.lineTo(x + 5 * t.s, y - 34 * t.s); ctx.lineTo(x + 8 * t.s, y + 4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,220,170,.35)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 2 * t.s, y); ctx.lineTo(x, y - 28 * t.s); ctx.stroke();
  if (t.pine) {
    for (let i = 0; i < 4; i++) {
      const w = (58 - i * 11) * t.s, top = y - (96 - i * 23) * t.s;
      const g = ctx.createLinearGradient(x, top, x, top + 42 * t.s);
      g.addColorStop(0, ["#2a8a55", "#237347", "#1d633d", "#174f31"][i]); g.addColorStop(1, "#123d27");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x - w / 2 + sway, top + 42 * t.s); ctx.lineTo(x + sway, top); ctx.lineTo(x + w / 2 + sway, top + 42 * t.s); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.ellipse(x + sway, y - 94 * t.s, 9 * t.s, 5 * t.s, 0, 0, 7); ctx.fill();
  } else {
    const blobs = [[0,-62,34],[-28,-43,25],[28,-43,25],[-12,-30,24],[15,-29,23],[0,-42,29]];
    blobs.forEach((b, i) => {
      const g = ctx.createRadialGradient(x + (b[0] - 8) * t.s + sway, y + (b[1] - 10) * t.s, 4, x + b[0] * t.s + sway, y + b[1] * t.s, b[2] * t.s);
      g.addColorStop(0, ["#63c978", "#3fa75f", "#55ba6c", "#2f9452", "#47ad63", "#74d487"][i]); g.addColorStop(1, "#17613a");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + b[0] * t.s + sway, y + b[1] * t.s, b[2] * t.s, 0, 7); ctx.fill();
    });
    ctx.fillStyle = "rgba(255,214,231,.9)";
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x + sway + Math.sin(i * 2.4) * 28 * t.s, y - (38 + (i % 3) * 14) * t.s, 2.6 * t.s, 0, 7); ctx.fill(); }
  }
}
/* Criatura original desenhada por código: corpo, orelhas/chifres/asas/cauda por elemento. */
function drawCreatureToken(x, y, sp, shiny, r, dir, phase, idle) {
  const flip = (dir || "right").includes("left") ? -1 : 1;
  const hop = idle ? Math.sin(phase || 0) * 1.5 : Math.abs(Math.sin(phase || 0)) * -5;
  y += hop;
  shadowEllipse(x, y + r * .92 - hop, r * .92, r * .30);
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1);
  const main = shiny ? "#ffe66d" : sp.c1, dark = shiny ? "#ff8fab" : sp.c2;
  /* cauda e asas atrás do corpo */
  ctx.strokeStyle = dark; ctx.lineWidth = r * .22; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-r * .72, r * .28); ctx.quadraticCurveTo(-r * 1.35, r * .05, -r * 1.18, -r * .62); ctx.stroke();
  ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(-r * 1.18, -r * .68, r * .24, 0, 7); ctx.fill();
  if (["vento", "sombra", "mistico", "fogo"].includes(sp.element)) {
    ctx.fillStyle = dark; ctx.globalAlpha = .88;
    ctx.beginPath(); ctx.moveTo(-r * .35, -r * .25); ctx.quadraticCurveTo(-r * 1.35, -r * 1.05, -r * 1.05, -r * .05); ctx.quadraticCurveTo(-r * .72, -r * .22, -r * .48, r * .18); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
  }
  /* patas */
  const step = idle ? 0 : Math.sin(phase || 0) * r * .18;
  ctx.fillStyle = dark;
  [[-.48, step], [.38, -step]].forEach(([lx, off]) => { roundRect(lx * r - r * .17, r * .58 + off * .25, r * .34, r * .38, r * .14); ctx.fill(); });
  /* corpo volumoso */
  const body = ctx.createRadialGradient(-r * .35, -r * .48, r * .15, 0, 0, r * 1.22);
  body.addColorStop(0, "#ffffff"); body.addColorStop(.34, main); body.addColorStop(1, dark);
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 0, r * .92, r * .82, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(20,25,55,.28)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.78)";
  ctx.beginPath(); ctx.ellipse(r * .12, r * .34, r * .48, r * .38, 0, 0, 7); ctx.fill();
  /* detalhes por elemento */
  ctx.fillStyle = dark;
  if (["flora", "veneno"].includes(sp.element)) {
    for (let i = -1; i <= 1; i++) { ctx.save(); ctx.translate(i * r * .28, -r * .78); ctx.rotate(i * .55); ctx.beginPath(); ctx.ellipse(0, -r * .22, r * .16, r * .34, 0, 0, 7); ctx.fill(); ctx.restore(); }
  } else if (["fogo", "eletrico", "luz"].includes(sp.element)) {
    ctx.beginPath();
    ctx.moveTo(-r * .42, -r * .68); ctx.lineTo(-r * .12, -r * 1.22); ctx.lineTo(r * .08, -r * .82);
    ctx.lineTo(r * .38, -r * 1.28); ctx.lineTo(r * .52, -r * .68); ctx.closePath(); ctx.fill();
  } else if (["gelo", "pedra", "metal"].includes(sp.element)) {
    [[-.45,-.72],[0,-.92],[.45,-.72]].forEach(([hx,hy]) => { ctx.beginPath(); ctx.moveTo((hx-.16)*r, hy*r); ctx.lineTo(hx*r, (hy-.48)*r); ctx.lineTo((hx+.16)*r, hy*r); ctx.closePath(); ctx.fill(); });
  } else {
    [[-.52,-.62],[.52,-.62]].forEach(([hx,hy]) => { ctx.beginPath(); ctx.moveTo((hx-.2)*r, hy*r); ctx.lineTo(hx*r, (hy-.62)*r); ctx.lineTo((hx+.24)*r, hy*r); ctx.closePath(); ctx.fill(); });
    ctx.fillStyle = "rgba(255,255,255,.65)";
    [[-.52,-.68],[.52,-.68]].forEach(([hx,hy]) => { ctx.beginPath(); ctx.moveTo((hx-.09)*r, hy*r); ctx.lineTo(hx*r, (hy-.36)*r); ctx.lineTo((hx+.11)*r, hy*r); ctx.closePath(); ctx.fill(); });
  }
  /* rosto anime original */
  const lookX = (dir || "").includes("up") ? 0 : r * .12;
  if (!(dir || "").startsWith("up")) {
    [[-.30], [.34]].forEach(([ex]) => {
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(ex * r + lookX, -r * .18, r * .17, r * .22, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#17203f"; ctx.beginPath(); ctx.ellipse(ex * r + lookX + r * .04, -r * .16, r * .095, r * .15, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex * r + lookX + r * .07, -r * .23, r * .045, 0, 7); ctx.fill();
    });
    ctx.fillStyle = "rgba(255,105,150,.55)";
    ctx.beginPath(); ctx.ellipse(-r * .55, r * .12, r * .16, r * .09, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(r * .62, r * .12, r * .16, r * .09, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#44273a"; ctx.lineWidth = 2; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(r * .08, r * .10, r * .16, .15, Math.PI - .4); ctx.stroke();
  }
  ctx.restore();
  if (shiny) {
    ctx.fillStyle = "#fff3a3"; ctx.font = "15px system-ui"; ctx.textAlign = "center";
    ctx.fillText("✨", x + r * .92, y - r * .9);
    ctx.fillText("✦", x - r * .95, y - r * .35);
  }
}
/* Sprite anime original em 8 direções, desenhado por código. */
function drawAnimePerson(x, y, o) {
  const dir = o.dir || "down";
  const side = dir.includes("left") ? -1 : dir.includes("right") ? 1 : 0;
  const back = dir.startsWith("up");
  const phase = o.phase || 0;
  const movingSprite = !!o.moving;
  const bob = movingSprite ? Math.abs(Math.sin(phase)) * 3.2 : Math.sin(phase * .35) * .8;
  const swing = movingSprite ? Math.sin(phase) : 0;
  shadowEllipse(x, y + 24, 19, 6.5);
  ctx.save(); ctx.translate(x, y - bob);
  /* pernas e tênis com passada alternada */
  [[-8, swing], [7, -swing]].forEach(([lx, sw]) => {
    const footX = lx + side * Math.abs(sw) * 3;
    const footY = 20 - Math.max(0, sw) * 4;
    ctx.strokeStyle = o.pants; ctx.lineWidth = 9; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(lx * .55, 2); ctx.lineTo(footX, footY - 4); ctx.stroke();
    ctx.fillStyle = "#ffffff"; roundRect(footX - 7 + side * 2, footY - 4, 15, 7, 4); ctx.fill();
    ctx.fillStyle = o.color; ctx.fillRect(footX - 7 + side * 2, footY + 1, 15, 3);
  });
  /* mochila atrás quando de frente/lado */
  if (!back) {
    ctx.fillStyle = o.pack || "#4361ee";
    roundRect(-17 - side * 3, -24, 34, 31, 10); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.28)"; roundRect(-12 - side * 3, -19, 24, 10, 5); ctx.fill();
  }
  /* braços */
  [[-16, -swing], [16, swing]].forEach(([ax, sw]) => {
    ctx.strokeStyle = o.color; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(ax * .78, -20); ctx.lineTo(ax + side * 2, -3 + sw * 5); ctx.stroke();
    ctx.fillStyle = o.skin; ctx.beginPath(); ctx.arc(ax + side * 2, -1 + sw * 5, 4.6, 0, 7); ctx.fill();
  });
  /* jaqueta detalhada */
  const jacket = ctx.createLinearGradient(0, -30, 0, 8);
  jacket.addColorStop(0, o.color); jacket.addColorStop(1, o.color2 || o.color);
  ctx.fillStyle = jacket;
  ctx.beginPath();
  ctx.moveTo(-15, -27); ctx.quadraticCurveTo(0, -34, 15, -27); ctx.lineTo(13, 5);
  ctx.quadraticCurveTo(0, 10, -13, 5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(20,25,55,.25)"; ctx.lineWidth = 1.6; ctx.stroke();
  if (back) {
    ctx.fillStyle = o.pack || "#4361ee"; roundRect(-14, -25, 28, 31, 9); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.32)"; roundRect(-9, -20, 18, 11, 5); ctx.fill();
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = "rgba(255,255,255,.92)";
    ctx.beginPath(); ctx.moveTo(-7, -29); ctx.lineTo(0, -18 + side); ctx.lineTo(7, -29); ctx.lineTo(5, 4); ctx.lineTo(-5, 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(20,25,55,.35)"; ctx.beginPath(); ctx.moveTo(side * 2, -18); ctx.lineTo(side * 2, 5); ctx.stroke();
    ctx.fillStyle = "#26324f"; ctx.fillRect(-13, 3, 26, 5);
    ctx.fillStyle = "#ffd166"; roundRect(-4 + side * 2, 3, 8, 5, 2); ctx.fill();
  }
  /* cabeça anime: rosto, cabelo em camadas e olhos grandes */
  const hx = side * 2.2, hy = -43;
  ctx.fillStyle = o.skin;
  ctx.beginPath(); ctx.ellipse(hx, hy, 14.5, 15.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = o.skin;
  ctx.beginPath(); ctx.ellipse(hx - 14, hy + 1, 3.5, 5, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx + 14, hy + 1, 3.5, 5, 0, 0, 7); ctx.fill();
  if (!back) {
    const eyeY = hy + 2, look = side * 2.4;
    const eyes = side === 0 ? [-5.6, 5.6] : [side * 5.8, side * 11.2];
    eyes.forEach((ex, i) => {
      const w = side !== 0 && i === 1 ? 2.5 : 3.5;
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(hx + ex, eyeY, w, 5.2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = o.eyes || "#27356b"; ctx.beginPath(); ctx.ellipse(hx + ex + look * .35, eyeY + .6, w * .58, 3.9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#10162e"; ctx.beginPath(); ctx.ellipse(hx + ex + look * .35, eyeY + .9, w * .30, 2.2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(hx + ex + look * .35 - 1, eyeY - 1.6, 1.25, 0, 7); ctx.fill();
      ctx.strokeStyle = "#2b1a24"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(hx + ex, eyeY - .6, w + .5, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    });
    ctx.strokeStyle = "rgba(90,45,35,.65)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(hx + side * 7, hy + 5); ctx.lineTo(hx + side * 8.2, hy + 8); ctx.stroke();
    ctx.strokeStyle = "#8a3b4d"; ctx.lineWidth = 1.8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(hx + side * 3.2, hy + 9, 4.2, .25, Math.PI - .55); ctx.stroke();
    ctx.fillStyle = "rgba(255,105,150,.42)";
    ctx.beginPath(); ctx.ellipse(hx - 9.5, hy + 8, 4, 2.2, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx + 9.5, hy + 8, 4, 2.2, 0, 0, 7); ctx.fill();
  }
  /* cabelo por estilo */
  ctx.fillStyle = o.hair;
  if (o.style === "long" || o.style === "ponytail") {
    ctx.beginPath(); ctx.ellipse(hx - side * 8, hy + 8, 8, back ? 24 : 19, side * .18, 0, 7); ctx.fill();
    if (o.style === "ponytail") { ctx.beginPath(); ctx.ellipse(hx - side * 15, hy + 8 + swing * 2, 6, 20, side * .35, 0, 7); ctx.fill(); }
  }
  if (o.style === "curly") {
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(hx - 13 + i * 3.4, hy - 11 + Math.sin(i * 1.7) * 3, 6.2, 0, 7); ctx.fill(); }
  } else if (o.style === "bun") {
    ctx.beginPath(); ctx.arc(hx - side * 4, hy - 18, 8, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx, hy - 10, 15.5, 10, 0, Math.PI, 7); ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(hx - 15, hy - 3);
    ctx.lineTo(hx - 13, hy - 15); ctx.lineTo(hx - 7, hy - 9); ctx.lineTo(hx - 4, hy - 20);
    ctx.lineTo(hx + 1, hy - 11); ctx.lineTo(hx + 6, hy - 21); ctx.lineTo(hx + 9, hy - 10);
    ctx.lineTo(hx + 15, hy - 16); ctx.lineTo(hx + 14, hy - 2);
    ctx.lineTo(hx + 8, hy - 7); ctx.lineTo(hx + 3, hy - 3); ctx.lineTo(hx - 3, hy - 8); ctx.lineTo(hx - 9, hy - 3);
    ctx.closePath(); ctx.fill();
  }
  if (back && o.style !== "curly") { ctx.beginPath(); ctx.ellipse(hx, hy - 2, 15, 16, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = "rgba(255,255,255,.30)";
  ctx.beginPath(); ctx.ellipse(hx - 6, hy - 14, 7, 3, -.5, 0, 7); ctx.fill();
  if (o.cap) {
    ctx.fillStyle = o.cap;
    ctx.beginPath(); ctx.ellipse(hx, hy - 11, 15.5, 9, 0, Math.PI, 7); ctx.fill();
    const brimX = back ? hx : hx + side * 13;
    ctx.beginPath(); ctx.ellipse(brimX, hy - 9, back ? 13 : 11, 4.2, side * .08, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(hx, hy - 19, 3, 0, 7); ctx.fill();
    if (!back) { ctx.fillStyle = "#ffd166"; ctx.font = "bold 10px system-ui"; ctx.textAlign = "center"; ctx.fillText("◆", hx + side * 2, hy - 12); }
  }
  ctx.restore();
  if (o.name) {
    ctx.font = "bold 11px system-ui"; ctx.textAlign = "center";
    const w = ctx.measureText(o.name).width + 22;
    ctx.fillStyle = "rgba(8,12,32,.82)"; roundRect(x - w / 2, y - 82 - bob, w, 19, 9); ctx.fill();
    ctx.fillStyle = o.nameColor || "#fff"; ctx.fillText(o.name, x, y - 68 - bob);
  }
}
function drawPerson(x, y, n) {
  drawAnimePerson(x, y, { dir: n.dir, phase: n.phase, moving: n.movingNpc, color: n.color, color2: n.color,
    hair: n.hair, skin: n.skin, pants: n.pants, style: n.style, cap: n.cap, pack: "#3157a4", name: n.name });
}
function drawPlayer(x, y) {
  drawAnimePerson(x, y, { dir: S.player.dir, phase: walkPhase, moving, color: "#ffb703", color2: "#fb8500",
    hair: "#241611", skin: "#f2c49b", pants: "#24304f", style: "spiky", cap: "#1d3557", pack: "#4361ee",
    eyes: "#27356b", name: "Miranda · Lv " + S.player.level, nameColor: "#ffd166" });
}

/* ---------- Batalha idle em tempo real ---------- */
let battle = null;
function elementMul(atkEl, defEl) {
  if (ELEMENTS[atkEl].beats.includes(defEl)) return 1.5;
  if (ELEMENTS[defEl].beats.includes(atkEl)) return 0.67;
  return 1;
}
function startBattle(opts) {
  if (battle) return;
  let c = activeCreature();
  if (!c || c.hpFrac <= 0) {
    const alive = S.team.map(byUid).find((t) => t && t.hpFrac > 0);
    if (!alive) { toast("Seu time desmaiou! Cure na cidade."); healTeam(false); return; }
    S.activeUid = alive.uid; c = alive;
  }
  const enemy = newCreature(opts.species, opts.level);
  if (opts.shiny) enemy.shiny = true;
  if (opts.iv) { enemy.iv = opts.iv; enemy.stars = clamp(Math.ceil(opts.iv / 20), 1, 5); }
  markSeen(opts.species, false);
  const pStats = statsOf(c), eStats = statsOf(enemy);
  battle = {
    type: opts.type || "wild", title: opts.title || "Batalha", capture: !!opts.capture,
    gymIndex: opts.gymIndex, enemy, enemyHp: eStats.hp, enemyMax: eStats.hp,
    playerHp: Math.max(1, Math.round(pStats.hp * c.hpFrac)), playerMax: pStats.hp,
    cooldowns: MOVES.map(() => 0), autoTimer: 0, enemyTimer: 1.4, basicTimer: 0.7,
    atkBuff: 0, defBuff: 0, phase: "fight", rewardMul: opts.rewardMul || 1,
  };
  $("#battle").classList.remove("hidden");
  $("#battle-title").textContent = battle.title;
  $("#capture-row").classList.add("hidden");
  $("#battle-log").innerHTML = "";
  logBattle("Um <b>" + esc(speciesOf(enemy).name) + "</b> Lv " + enemy.level + (enemy.shiny ? " ✨ SHINY" : "") +
    " apareceu! " + esc(speciesOf(c).name) + ", vai!");
  buildHotbar();
  updateBattleUi();
  beep(520); vibrate(50);
}
function buildHotbar() {
  const c = activeCreature();
  const el = ELEMENTS[speciesOf(c).element];
  $("#hotbar").innerHTML = MOVES.map((m, i) =>
    '<button class="move" data-move="' + i + '" title="' + esc(m.name) + '">' +
    '<span class="key">' + ((i + 1) % 10) + '</span><span class="mi">' +
    (i === 1 || i === 2 || i === 7 ? el.icon : m.icon) + '</span>' +
    '<span class="mn">' + esc(m.name) + '</span><span class="cd"></span></button>').join("");
  $("#hotbar").querySelectorAll("[data-move]").forEach((b) =>
    b.addEventListener("click", () => useMove(Number(b.dataset.move))));
  $("#btn-auto").textContent = "🤖 Auto: " + (S.settings.auto ? "ligado" : "desligado");
  $("#btn-speed").textContent = "⏩ x" + S.settings.speed;
}
function logBattle(html) {
  const log = $("#battle-log");
  log.innerHTML += "<div>" + html + "</div>";
  log.scrollTop = log.scrollHeight;
}
function dmgNumber(side, text, cls) {
  const layer = $("#dmg-layer");
  const d = document.createElement("span");
  d.className = "dmg " + (cls || "");
  d.textContent = text;
  d.style.left = (side === "enemy" ? rand(66, 80) : rand(12, 26)) + "%";
  d.style.top = rand(12, 30) + "%";
  layer.appendChild(d);
  setTimeout(() => d.remove(), 1050);
}
function updateBattleUi() {
  if (!battle) return;
  const c = activeCreature(), esp = speciesOf(battle.enemy), psp = speciesOf(c);
  const sp = $("#sprite-player"), se = $("#sprite-enemy");
  sp.textContent = psp.icon; sp.style.cssText = faceStyle(psp, c.shiny);
  se.textContent = esp.icon; se.style.cssText = faceStyle(esp, battle.enemy.shiny);
  $("#name-player").textContent = psp.name + (c.shiny ? " ✨" : "");
  $("#meta-player").textContent = "Lv " + c.level + " · " + ELEMENTS[psp.element].icon + " " + ELEMENTS[psp.element].name +
    " · " + "★".repeat(c.stars) + " IV " + c.iv;
  $("#name-enemy").textContent = esp.name + (battle.enemy.shiny ? " ✨ SHINY" : "");
  $("#meta-enemy").textContent = "Lv " + battle.enemy.level + " · " + ELEMENTS[esp.element].icon + " " +
    ELEMENTS[esp.element].name + " · " + RARITIES[esp.rarity];
  $("#hp-player").style.width = clamp((battle.playerHp / battle.playerMax) * 100, 0, 100) + "%";
  $("#hp-enemy").style.width = clamp((battle.enemyHp / battle.enemyMax) * 100, 0, 100) + "%";
  $("#hptext-player").textContent = Math.max(0, Math.round(battle.playerHp)) + " / " + battle.playerMax + " HP";
  $("#hptext-enemy").textContent = Math.max(0, Math.round(battle.enemyHp)) + " / " + battle.enemyMax + " HP";
  document.querySelectorAll("#hotbar .move").forEach((b, i) => {
    const cd = battle.cooldowns[i];
    b.querySelector(".cd").style.height = clamp((cd / MOVES[i].cd) * 100, 0, 100) + "%";
    b.classList.toggle("ready", cd <= 0 && battle.phase === "fight");
    b.disabled = cd > 0 || battle.phase !== "fight";
  });
}
function hitSprite(side) {
  const el = side === "enemy" ? $("#sprite-enemy") : $("#sprite-player");
  el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit");
}
function calcDamage(attacker, defender, power) {
  const a = statsOf(attacker), d = statsOf(defender);
  const mul = elementMul(speciesOf(attacker).element, speciesOf(defender).element);
  const crit = Math.random() < 0.12;
  let dmg = (a.atk * power * 1.6) / (1 + d.def / 55) * rand(0.88, 1.14) * mul * (crit ? 1.7 : 1);
  return { dmg: Math.max(1, Math.round(dmg)), crit, mul };
}
function useMove(i) {
  if (!battle || battle.phase !== "fight" || battle.cooldowns[i] > 0) return;
  const move = MOVES[i];
  const c = activeCreature();
  battle.cooldowns[i] = move.cd;
  if (move.kind === "shield") {
    battle.defBuff = 8;
    logBattle("🛡️ <b>" + esc(speciesOf(c).name) + "</b> levantou Escudo: defesa dobrada por 8s.");
    dmgNumber("player", "ESCUDO", "heal"); beep(440);
  } else if (move.kind === "rage") {
    battle.atkBuff = 8;
    logBattle("🔥 <b>" + esc(speciesOf(c).name) + "</b> entrou em Fúria: ataque +60% por 8s.");
    dmgNumber("player", "FÚRIA", "crit"); beep(440);
  } else {
    const r = calcDamage(c, battle.enemy, move.power);
    const total = Math.round(r.dmg * (battle.atkBuff > 0 ? 1.6 : 1));
    battle.enemyHp -= total;
    hitSprite("enemy");
    dmgNumber("enemy", "-" + total, r.crit ? "crit" : "");
    logBattle(ELEMENTS[speciesOf(c).element].icon + " <b>" + esc(move.name) + "</b> causou " + total +
      (r.crit ? " CRÍTICO!" : "") + (r.mul > 1 ? " (vantagem de elemento)" : r.mul < 1 ? " (resistido)" : ""));
    if (move.kind === "drain") {
      const heal = Math.round(total * 0.45);
      battle.playerHp = clamp(battle.playerHp + heal, 0, battle.playerMax);
      dmgNumber("player", "+" + heal, "heal");
    }
    beep(r.crit ? 990 : 700); vibrate(25);
  }
  afterPlayerAction();
}
function afterPlayerAction() {
  if (!battle) return;
  if (battle.enemyHp <= 0) { winBattle(); return; }
  updateBattleUi();
}
function enemyAttack() {
  const c = activeCreature();
  const r = calcDamage(battle.enemy, c, rand(0.65, 1.05));
  const total = Math.max(1, Math.round(r.dmg / (battle.defBuff > 0 ? 2 : 1)));
  battle.playerHp -= total;
  hitSprite("player");
  dmgNumber("player", "-" + total, r.crit ? "crit" : "");
  logBattle("💢 <b>" + esc(speciesOf(battle.enemy).name) + "</b> revidou: " + total + " de dano" + (r.crit ? " CRÍTICO!" : ""));
  if (battle.playerHp <= 0) faintActive();
  updateBattleUi();
}
function faintActive() {
  const c = activeCreature();
  c.hpFrac = 0;
  logBattle("😵 <b>" + esc(speciesOf(c).name) + "</b> desmaiou!");
  const next = S.team.map(byUid).find((t) => t && t.hpFrac > 0);
  if (!next) { loseBattle(); return; }
  S.activeUid = next.uid;
  const st = statsOf(next);
  battle.playerMax = st.hp;
  battle.playerHp = Math.max(1, Math.round(st.hp * next.hpFrac));
  battle.cooldowns = MOVES.map(() => 0);
  logBattle("➡️ <b>" + esc(speciesOf(next).name) + "</b> entrou na batalha!");
  buildHotbar(); refreshTop();
}
function syncActiveHp() {
  const c = activeCreature();
  if (c && battle) c.hpFrac = clamp(battle.playerHp / battle.playerMax, 0, 1);
}
function endBattle() {
  syncActiveHp();
  battle = null;
  $("#battle").classList.add("hidden");
  save(); refreshTop();
}
function winBattle() {
  const esp = speciesOf(battle.enemy);
  const c = activeCreature();
  S.stats.wins++;
  const xpGain = Math.round((26 + battle.enemy.level * 9) * (1 + esp.rarity * 0.35) * battle.rewardMul);
  const coinsGain = Math.round((18 + battle.enemy.level * 7) * (1 + esp.rarity * 0.4) * battle.rewardMul);
  const leveled = gainCreatureXp(c, xpGain);
  gainPlayerXp(Math.round(xpGain * 0.45));
  S.player.coins += coinsGain;
  if (Math.random() < 0.16 + esp.rarity * 0.05) {
    const stone = esp.stone;
    S.bag.stones[stone] = (S.bag.stones[stone] || 0) + 1;
    logBattle("💎 Caiu uma <b>Pedra " + ELEMENTS[stone].name + "</b>!");
  }
  logBattle("🏆 Vitória! +" + xpGain + " XP, +" + coinsGain + " moedas" + (leveled ? " · " + esc(speciesOf(c).name) + " subiu para o nível " + c.level + "!" : ""));
  beep(880); vibrate(70);
  if (battle.type === "gym") {
    const gym = GYMS[battle.gymIndex];
    S.stats.gymWins++;
    if (!S.badges.includes(gym.badge)) S.badges.push(gym.badge);
    S.player.gems += 10;
    toast("🏅 " + gym.badge + " conquistada! +10 gemas");
  }
  if (battle.type === "arena") { S.stats.arenaWins++; S.arenaRating += 24; }
  if (battle.type === "tower") { S.towerFloor++; S.player.gems += 2; toast("🗼 Andar " + S.towerFloor + " liberado! +2 gemas"); }
  if (battle.type === "dungeon") { S.dungeonFloor++; toast("🕳️ Dungeon: andar " + S.dungeonFloor + " liberado!"); }
  if (battle.capture) {
    battle.phase = "capture";
    const chance = captureChance(false);
    $("#btn-capture").textContent = "🔮 Capturar (" + Math.round(chance * 100) + "%)";
    $("#capture-row").classList.remove("hidden");
    logBattle("O <b>" + esc(esp.name) + "</b> está atordoado. Tente capturar!");
    updateBattleUi(); save(); refreshTop();
    const autoCapture = S.helper.capture === "all" ||
      (S.helper.capture === "new" && (!(S.caught[battle.enemy.species] || 0) || esp.rarity >= 3 || battle.enemy.shiny));
    if (autoCapture) setTimeout(() => { if (battle && battle.phase === "capture") attemptCapture(); }, 350);
  } else {
    setTimeout(() => { if (battle) endBattle(); }, 900);
    battle.phase = "done";
    updateBattleUi(); save(); refreshTop();
  }
}
function captureChance(prisma) {
  const esp = speciesOf(battle.enemy);
  let chance = 0.82 - esp.rarity * 0.13 - (battle.enemy.shiny ? 0.18 : 0);
  if (prisma) chance += 0.25;
  return clamp(chance, 0.08, 0.97);
}
function attemptCapture() {
  if (!battle || battle.phase !== "capture") return;
  const usePrisma = S.bag.orb <= 0 && S.bag.orbPlus > 0;
  if (S.bag.orb <= 0 && S.bag.orbPlus <= 0) {
    toast("Sem esferas! Compre na Mochila > Loja.");
    return;
  }
  if (usePrisma) S.bag.orbPlus--; else S.bag.orb--;
  const chance = captureChance(usePrisma);
  if (Math.random() < chance) {
    const caught = battle.enemy;
    caught.hpFrac = 0.55;
    addToCollection(caught);
    S.stats.captures++;
    toast("🎉 " + speciesOf(caught).name + " capturado! IV " + caught.iv + " " + "★".repeat(caught.stars) + (caught.shiny ? " ✨ SHINY!" : ""));
    beep(1174); vibrate(90);
  } else {
    toast("💨 " + speciesOf(battle.enemy).name + " escapou da esfera e fugiu...");
    beep(300);
  }
  endBattle();
}
function loseBattle() {
  S.stats.losses++;
  const lost = Math.min(S.player.coins, 40 + S.player.level * 6);
  S.player.coins -= lost;
  toast("😵 Time desmaiou. Você acordou na Cidade Aurora (-" + lost + " moedas).");
  S.player.x = 470; S.player.y = 940;
  companion.x = S.player.x - 46; companion.y = S.player.y + 26; trail = []; camera.x = null; camera.y = null; tapTarget = null;
  healTeam(false);
  battle = null;
  $("#battle").classList.add("hidden");
  save(); refreshTop();
}
function healTeam(announce) {
  S.team.map(byUid).forEach((c) => { if (c) c.hpFrac = 1; });
  if (battle) { battle.playerHp = battle.playerMax; updateBattleUi(); }
  if (announce) toast("🏥 Time curado por completo!");
  save(); refreshTop();
}
function updateBattle(dt) {
  if (!battle || battle.phase !== "fight") return;
  if (S.helper.autoPotion && S.bag.potion > 0 && battle.playerHp <= battle.playerMax * 0.3) {
    S.bag.potion--;
    const heal = Math.round(battle.playerMax * 0.4);
    battle.playerHp = clamp(battle.playerHp + heal, 0, battle.playerMax);
    logBattle("🤖 Poção automática: +" + heal + " HP.");
    dmgNumber("player", "+" + heal, "heal");
    save(); updateBattleUi();
  }
  const step = dt * S.settings.speed;
  battle.cooldowns = battle.cooldowns.map((cd) => Math.max(0, cd - step));
  battle.atkBuff = Math.max(0, battle.atkBuff - step);
  battle.defBuff = Math.max(0, battle.defBuff - step);
  battle.basicTimer -= step;
  if (battle.basicTimer <= 0) {
    battle.basicTimer = clamp(2.4 - statsOf(activeCreature()).spd / 60, 1.1, 2.4);
    const r = calcDamage(activeCreature(), battle.enemy, 0.55);
    const total = Math.round(r.dmg * (battle.atkBuff > 0 ? 1.6 : 1));
    battle.enemyHp -= total;
    hitSprite("enemy");
    dmgNumber("enemy", "-" + total, r.crit ? "crit" : "");
    if (battle.enemyHp <= 0) { winBattle(); return; }
  }
  if (S.settings.auto) {
    battle.autoTimer -= step;
    if (battle.autoTimer <= 0) {
      battle.autoTimer = 0.45;
      const ready = battle.cooldowns.map((cd, i) => ({ cd, i })).filter((m) => m.cd <= 0);
      if (ready.length) {
        const best = ready.sort((a, b) => MOVES[b.i].power - MOVES[a.i].power)[0];
        if (MOVES[best.i].power > 0) useMove(best.i);
      }
    }
  }
  battle.enemyTimer -= step;
  if (battle.enemyTimer <= 0) {
    battle.enemyTimer = clamp(2.9 - statsOf(battle.enemy).spd / 70, 1.5, 2.9);
    enemyAttack();
    if (!battle) return;
  }
  updateBattleUi();
}

/* ---------- Painéis ---------- */
let currentPanel = null;
const PANEL_TITLES = { team: "🐾 Meu Time", collection: "📖 Coleção e Bestiário", bag: "🎒 Mochila e Loja",
  missions: "🎯 Missões", challenges: "🏆 Desafios", life: "🎣 Vida e Profissões",
  social: "👥 Social (simulado)", more: "☰ Mais e Configurações" };
function openPanel(name) {
  currentPanel = name;
  $("#panel-title").textContent = PANEL_TITLES[name];
  $("#panel").classList.remove("hidden");
  document.querySelectorAll("#bottomnav button").forEach((b) => b.classList.toggle("on", b.dataset.panel === name));
  renderPanel();
}
function closePanel() {
  currentPanel = null;
  $("#panel").classList.add("hidden");
  document.querySelectorAll("#bottomnav button").forEach((b) => b.classList.remove("on"));
}
function renderPanel() {
  if (!currentPanel) return;
  const body = $("#panel-body");
  body.innerHTML = PANELS[currentPanel]();
  bindPanel(body);
}
function creatureCard(c, opts) {
  opts = opts || {};
  const sp = speciesOf(c), st = statsOf(c);
  const inTeam = S.team.includes(c.uid);
  const stoneCount = S.bag.stones[sp.stone] || 0;
  const canEvo = sp.evo >= 0;
  return '<div class="card creature-card"><div class="creature-face" style="' + faceStyle(sp, c.shiny) + '">' + sp.icon + "</div>" +
    "<div style='flex:1;min-width:0'><h3>" + esc(sp.name) + (c.shiny ? " ✨" : "") + " <span class='stars'>" + "★".repeat(c.stars) + "☆".repeat(5 - c.stars) + "</span></h3>" +
    "<span class='tag' style='color:" + ELEMENTS[sp.element].color + "'>" + ELEMENTS[sp.element].icon + " " + ELEMENTS[sp.element].name + "</span>" +
    "<span class='tag' style='color:" + RARITY_COLORS[sp.rarity] + "'>" + RARITIES[sp.rarity] + "</span>" +
    (c.shiny ? "<span class='tag shiny'>SHINY</span>" : "") +
    "<p>Lv " + c.level + " · IV " + c.iv + " · Poder " + fmt(st.power) + "<br>❤️ " + st.hp + " ⚔️ " + st.atk + " 🛡️ " + st.def + " 💨 " + st.spd +
    "<br>XP " + fmt(c.xp) + "/" + fmt(xpNeed(c.level)) + (c.held ? " · Segurando " + HELD_ITEMS.find((h) => h.id === c.held).icon + " " + HELD_ITEMS.find((h) => h.id === c.held).name : "") + "</p>" +
    '<div class="progress"><i style="width:' + Math.round(clamp(c.hpFrac, 0, 1) * 100) + '%"></i></div>' +
    '<div class="row">' +
    (inTeam && c.uid !== S.activeUid ? '<button class="btn" data-act="set-active" data-id="' + c.uid + '">Acompanhar</button>' : "") +
    (c.uid === S.activeUid ? '<span class="tag">⭐ Acompanhando</span>' : "") +
    (inTeam ? '<button class="btn plain" data-act="remove-team" data-id="' + c.uid + '">Tirar do time</button>'
            : '<button class="btn" data-act="add-team" data-id="' + c.uid + '">Por no time</button>') +
    '<button class="btn plain" data-act="potion-on" data-id="' + c.uid + '">🧪 Poção (' + S.bag.potion + ")</button>" +
    '<button class="btn plain" data-act="candy-on" data-id="' + c.uid + '">🍬 Doce XP (' + S.bag.xpCandy + ")</button>" +
    (canEvo ? '<button class="btn gold" data-act="evolve" data-id="' + c.uid + '">Evoluir p/ ' + SPECIES[sp.evo].name +
      " (Pedra " + ELEMENTS[sp.stone].name + ": " + stoneCount + ")</button>" : '<span class="tag">Forma final</span>') +
    '<button class="btn plain" data-act="cycle-held" data-id="' + c.uid + '">🎁 Item segurado</button>' +
    (opts.release ? '<button class="btn danger" data-act="release" data-id="' + c.uid + '">Soltar</button>' : "") +
    "</div></div></div>";
}
const PANELS = {
  team() {
    const teamCards = S.team.map(byUid).filter(Boolean).map((c) => creatureCard(c)).join("");
    const bench = S.collection.filter((c) => !S.team.includes(c.uid))
      .sort((a, b) => statsOf(b).power - statsOf(a).power);
    return '<p class="note">Time de até 6. A criatura ⭐ acompanha você no mapa e luta primeiro. ' +
      "Evolução usa 1 pedra do elemento e nível de treinador " + "(forma final pede treinador Lv 8).</p>" +
      '<div class="row" style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">' +
      '<button class="btn gold" data-act="heal-team">🏥 Curar time grátis (cidade)</button>' +
      '<button class="btn plain" data-act="sort-team">Ordenar por poder</button></div>' +
      '<h3 class="section-title">Time (' + S.team.length + '/6)</h3><div class="grid">' + teamCards + "</div>" +
      '<h3 class="section-title">Reserva (' + bench.length + ')</h3>' +
      (bench.length ? '<div class="grid">' + bench.map((c) => creatureCard(c, { release: true })).join("") + "</div>"
                    : '<p class="note">Nenhuma criatura na reserva. Capture selvagens nas rotas!</p>');
  },
  collection() {
    const seenCount = Object.keys(S.seen).length;
    const caughtCount = Object.keys(S.caught).length;
    const speciesCards = SPECIES.map((sp) => {
      const seen = S.seen[sp.id], caught = S.caught[sp.id] || 0;
      const best = S.collection.filter((c) => c.species === sp.id).sort((a, b) => b.iv - a.iv)[0];
      return '<div class="card creature-card"><div class="creature-face" style="' +
        (seen ? faceStyle(sp, best && best.shiny) : "background:#2b335e") + '">' + (seen ? sp.icon : "❔") + "</div>" +
        "<div><h3>" + (seen ? esc(sp.name) : "???") + "</h3>" +
        "<span class='tag' style='color:" + ELEMENTS[sp.element].color + "'>" + ELEMENTS[sp.element].icon + " " + ELEMENTS[sp.element].name + "</span>" +
        "<span class='tag' style='color:" + RARITY_COLORS[sp.rarity] + "'>" + RARITIES[sp.rarity] + "</span>" +
        "<p>" + (seen ? "Capturados: " + caught + (best ? " · Melhor IV " + best.iv + " " + "★".repeat(best.stars) + (best.shiny ? " ✨" : "") : " · ainda não capturado") +
          (sp.evo >= 0 ? "<br>Evolui para " + SPECIES[sp.evo].name + " com Pedra " + ELEMENTS[sp.stone].name : "<br>Forma final")
          : "Não encontrado ainda. Explore as zonas!") + "</p></div></div>";
    }).join("");
    const deckBtns = ["A", "B", "C"].map((d) =>
      '<div class="card"><h3>Deck ' + d + "</h3><p>" +
      (S.decks[d] ? S.decks[d].map((id) => { const c = byUid(id); return c ? speciesOf(c).name : "?"; }).join(", ") : "Vazio") +
      '</p><div class="row"><button class="btn" data-act="save-deck" data-id="' + d + '">Salvar time atual</button>' +
      '<button class="btn plain" data-act="load-deck" data-id="' + d + '"' + (S.decks[d] ? "" : " disabled") + ">Carregar</button></div></div>").join("");
    return '<p class="note">Bestiário: ' + seenCount + "/" + SPECIES.length + " espécies vistas · " +
      caughtCount + " capturadas · " + S.collection.length + " criaturas na coleção. Shiny é raro (1%) e mais forte.</p>" +
      '<h3 class="section-title">Decks de coleção</h3><div class="grid">' + deckBtns + "</div>" +
      '<h3 class="section-title">Espécies originais (' + SPECIES.length + ')</h3><div class="grid">' + speciesCards + "</div>";
  },
  bag() {
    const stones = STONES.map((s) =>
      "<span class='tag' style='color:" + ELEMENTS[s].color + "'>" + ELEMENTS[s].icon + " Pedra " + ELEMENTS[s].name + ": " + (S.bag.stones[s] || 0) + "</span>").join("");
    const shop = SHOP.map((item) =>
      '<div class="card"><h3>' + item.icon + " " + item.name + "</h3><p>" + item.desc + "</p>" +
      '<div class="row"><button class="btn gold" data-act="buy" data-id="' + item.id + '">Comprar · ' +
      (item.cur === "coins" ? "🪙 " : "💎 ") + item.price + "</button></div></div>").join("");
    const held = HELD_ITEMS.map((h) =>
      '<div class="card"><h3>' + h.icon + " " + h.name + " · Forja Lv " + S.heldForge[h.id] + "</h3><p>" + h.desc +
      '. Equipe pelo botão "Item segurado" no Time.</p><div class="row">' +
      '<button class="btn" data-act="forge" data-id="' + h.id + '">🔨 Melhorar na forja (🪙 ' + (200 * S.heldForge[h.id]) + " + ⛏️ 2 minérios)</button></div></div>").join("");
    return '<div class="card"><h3>🎒 Seus itens</h3><p>🔮 Esferas: ' + S.bag.orb + " · 🌈 Prismas: " + S.bag.orbPlus +
      " · 🧪 Poções: " + S.bag.potion + " · 🍯 Elixires: " + S.bag.elixir + " · 🍬 Doces XP: " + S.bag.xpCandy +
      " · 🥚 Ovos: " + S.bag.egg + " (" + S.bag.eggSteps + "/120 passos)<br>🪵 Madeira: " + S.bag.wood +
      " · ⛏️ Minério: " + S.bag.ore + " · 🌿 Ervas: " + S.bag.herb + " · 🐟 Peixes: " + S.bag.fish + "</p>" +
      "<p>" + stones + '</p><div class="row">' +
      '<button class="btn" data-act="use-elixir">🍯 Usar elixir (cura o time)</button>' +
      '<button class="btn plain" data-act="sell-fish">🐟 Vender peixes (🪙 35 cada)</button></div></div>' +
      '<h3 class="section-title">Loja</h3><div class="grid">' + shop + "</div>" +
      '<h3 class="section-title">Held items e forja</h3><div class="grid">' + held + "</div>";
  },
  missions() {
    checkMissionDay();
    const cards = MISSIONS.map((m) => {
      const prog = Math.min(S.stats[m.stat] || 0, m.target);
      const claimed = S.missionsClaimed.includes(m.id);
      const done = prog >= m.target;
      return '<div class="card"><h3>' + (claimed ? "✅ " : done ? "🎁 " : "🎯 ") + m.name + "</h3>" +
        '<div class="progress"><i style="width:' + Math.round((prog / m.target) * 100) + '%"></i></div>' +
        "<p>" + fmt(prog) + "/" + fmt(m.target) + " · Recompensa: 🪙 " + m.coins + " + 💎 " + m.gems + "</p>" +
        '<div class="row"><button class="btn gold" data-act="claim-mission" data-id="' + m.id + '"' +
        (done && !claimed ? "" : " disabled") + ">" + (claimed ? "Resgatada" : "Resgatar") + "</button></div></div>";
    }).join("");
    return '<p class="note">Missões diárias renovam à meia-noite. Estatísticas: ' + S.stats.wins + " vitórias · " +
      S.stats.captures + " capturas · " + fmt(S.stats.steps) + " passos · " + S.stats.losses + " derrotas.</p>" +
      '<div class="grid">' + cards + "</div>" +
      '<h3 class="section-title">Recompensas</h3><div class="grid">' +
      '<div class="card"><h3>📅 Login diário</h3><p>Volte todo dia e resgate moedas e gemas.</p>' +
      '<div class="row"><button class="btn gold" data-act="daily-login">Resgatar hoje</button></div></div>' +
      '<div class="card"><h3>🎡 Roleta da sorte</h3><p>Gire por 💎 3 e ganhe moedas, itens ou gemas.</p>' +
      '<div class="row"><button class="btn" data-act="wheel">Girar (💎 3)</button></div></div>' +
      '<div class="card"><h3>🎟️ Código promocional</h3><p>Tem um código? Resgate aqui. Dica: tente MIRANDA.</p>' +
      '<div class="chat-row"><input type="text" id="code-input" placeholder="Digite o código">' +
      '<button class="btn" data-act="redeem-code">Resgatar</button></div></div></div>';
  },
  challenges() {
    const gyms = GYMS.map((g, i) => {
      const has = S.badges.includes(g.badge);
      return '<div class="card"><h3>' + (has ? "🏅 " : "🏟️ ") + g.name + "</h3><p>" + g.leader +
        " · " + ELEMENTS[g.element].icon + " " + ELEMENTS[g.element].name + " Lv " + g.level +
        "<br>Prêmio: " + g.badge + " + 💎 10</p>" +
        '<div class="row"><button class="btn gold" data-act="gym" data-id="' + i + '">' +
        (has ? "Revanche" : "Desafiar") + "</button></div></div>";
    }).join("");
    return '<h3 class="section-title">Ginásios (' + S.badges.length + "/" + GYMS.length + ' insígnias)</h3><div class="grid">' + gyms + "</div>" +
      '<h3 class="section-title">Arena e torneios</h3><div class="grid">' +
      '<div class="card"><h3>⚔️ Arena ranqueada</h3><p>Rating: <b>' + S.arenaRating + "</b> · Vitórias: " + S.stats.arenaWins +
      '<br>Rival simulado no seu nível. Vença para subir.</p><div class="row">' +
      '<button class="btn gold" data-act="arena">Lutar na arena</button></div></div>' +
      '<div class="card"><h3>🏆 Torneio relâmpago (simulado)</h3><p>Chave de 8 treinadores simulados. Seu poder de time decide.</p>' +
      '<div class="row"><button class="btn" data-act="tournament">Entrar (🪙 150)</button></div></div>' +
      '<div class="card"><h3>🕳️ Dungeon profunda</h3><p>Andar atual: <b>' + S.dungeonFloor + "</b>. Cada andar, um guardião mais forte e recompensa maior.</p>" +
      '<div class="row"><button class="btn" data-act="dungeon">Descer ao andar ' + S.dungeonFloor + "</button></div></div>" +
      '<div class="card"><h3>🗼 Torre infinita</h3><p>Andar atual: <b>' + S.towerFloor + "</b>. +💎 2 por andar vencido.</p>" +
      '<div class="row"><button class="btn" data-act="tower">Subir ao andar ' + S.towerFloor + "</button></div></div>" +
      '<div class="card"><h3>👹 Chefe do evento</h3><p>Um lendário furioso Lv ' + (20 + S.player.level * 2) + " guarda um tesouro.</p>" +
      '<div class="row"><button class="btn danger" data-act="boss">Enfrentar o chefe</button></div></div></div>';
  },
  life() {
    const p = S.professions;
    const route = HUNT_ROUTES.find((z) => z.name === S.hunt.route) || HUNT_ROUTES[0];
    const captureModes = { off: "Desligada", new: "Novas e raras", all: "Todas" };
    return '<div class="grid">' +
      '<div class="card"><h3>🧭 Caçada offline</h3><p>Escolha uma rota para seu time buscar recompensas enquanto você estiver fora. A estamina só é consumida durante o progresso offline; descansar em uma cidade a recupera.</p>' +
      '<p><b>Estamina:</b> ' + Math.floor(S.hunt.staminaMinutes) + '/ ' + HUNT_STAMINA_MAX + ' min · <b>Estado:</b> ' +
      (S.hunt.active ? "ativa" : "pausada") + '</p><label for="hunt-route">Rota</label><div class="row">' +
      '<select id="hunt-route">' + HUNT_ROUTES.map((z) => '<option value="' + esc(z.name) + '"' +
        (z.name === route.name ? " selected" : "") + ">" + esc(z.name) + " · Lv " + z.min + "–" + z.max + "</option>").join("") +
      '</select><button class="btn ' + (S.hunt.active ? "plain" : "gold") + '" data-act="toggle-hunt">' +
      (S.hunt.active ? "Pausar caçada" : "Iniciar caçada") + '</button></div></div>' +
      '<div class="card"><h3>🤖 Assistente de campo</h3><p>Configure ações automáticas para batalhas e capturas. As opções são aplicadas somente neste navegador.</p>' +
      '<div class="row"><button class="btn plain" data-act="helper-capture">Captura automática: ' +
      captureModes[S.helper.capture] + '</button><button class="btn plain" data-act="helper-potion">Poção automática: ' +
      (S.helper.autoPotion ? "ligada" : "desligada") + '</button></div></div>' +
      '<div class="card"><h3>🎣 Pesca · Lv ' + p.pesca + '</h3><p>Pesque na Praia Serena ou em qualquer lago. Peixes vendem por 🪙 35.</p>' +
      '<div class="row"><button class="btn gold" data-act="fish">🎣 Lançar a isca</button></div>' +
      '<p id="fish-status"></p></div>' +
      '<div class="card"><h3>⛏️ Mineração · Lv ' + p.mineracao + '</h3><p>Colete minério para a forja. Você tem ' + S.bag.ore + '.</p>' +
      '<div class="row"><button class="btn" data-act="gather" data-id="ore">Minerar</button></div></div>' +
      '<div class="card"><h3>🌿 Herbalismo · Lv ' + p.herbalismo + '</h3><p>Colete ervas para poções. Você tem ' + S.bag.herb + '.</p>' +
      '<div class="row"><button class="btn" data-act="gather" data-id="herb">Colher ervas</button></div></div>' +
      '<div class="card"><h3>🪵 Lenha e madeira</h3><p>Madeira para melhorar sua casa. Você tem ' + S.bag.wood + '.</p>' +
      '<div class="row"><button class="btn" data-act="gather" data-id="wood">Cortar madeira</button></div></div>' +
      '<div class="card"><h3>🧪 Alquimia (fabricar)</h3><p>2 ervas = 1 poção · 1 minério + 1 madeira = 1 esfera.</p>' +
      '<div class="row"><button class="btn" data-act="craft" data-id="potion">Fazer poção</button>' +
      '<button class="btn plain" data-act="craft" data-id="orb">Fazer esfera</button></div></div>' +
      '<div class="card"><h3>🏠 Sua casa · Lv ' + S.houseLevel + '</h3><p>Descansar cura o time e dá bônus de XP offline. Melhorar aumenta o bônus.</p>' +
      '<div class="row"><button class="btn gold" data-act="rest">😴 Descansar (curar)</button>' +
      '<button class="btn plain" data-act="upgrade-house">Melhorar (🪙 ' + (400 * S.houseLevel) + " + 🪵 " + (5 * S.houseLevel) + ")</button></div></div>" +
      '<div class="card"><h3>🥚 Incubadora</h3><p>Ovos: ' + S.bag.egg + " · Progresso: " + S.bag.eggSteps + "/120 passos. Ande pelo mundo para chocar.</p>" +
      '<div class="row"><button class="btn" data-act="buy-egg">Comprar ovo (💎 25)</button></div></div>' +
      '<div class="card"><h3>🔬 Laboratório</h3><p>Troque 3 criaturas da reserva por uma pedra de evolução aleatória e XP.</p>' +
      '<div class="row"><button class="btn" data-act="lab">Trocar 3 da reserva</button></div></div></div>';
  },
  social() {
    const chatHtml = S.chat.slice(-30).map((m) => "<div><b>" + esc(m.who) + ":</b> " + esc(m.text) + "</div>").join("") ||
      "<div><b>Sistema:</b> Bem-vindo ao chat simulado!</div>";
    const ranking = [["Lume", 2840], ["Rafa Brasa", 2610], ["Nina Volt", 2405], ["Você (Miranda)", S.arenaRating], ["Caio Umbra", 1980]]
      .sort((a, b) => b[1] - a[1])
      .map((r, i) => "<p>" + (i + 1) + "º <b>" + r[0] + "</b> · " + fmt(r[1]) + " pts</p>").join("");
    return '<p class="note">⚠️ Social <b>simulado</b>: esta versão web não tem servidor multiplayer. ' +
      "Guilda, chat, mercado e ranking são personagens do jogo, rotulados como simulação.</p>" +
      '<div class="grid" style="margin-top:10px">' +
      '<div class="card"><h3>🛡️ Guilda (simulada)</h3><p>' +
      (S.guild ? "Você está na guilda <b>" + esc(S.guild) + "</b> · Moedas de guilda: " + S.guildCoins
               : "Você ainda não tem guilda.") + '</p><div class="row">' +
      (S.guild
        ? '<button class="btn" data-act="guild-donate">Doar 🪙 100 (+10 moedas de guilda)</button>' +
          '<button class="btn plain" data-act="guild-raid">Raid da guilda (simulada)</button>' +
          '<button class="btn danger" data-act="guild-leave">Sair</button>'
        : '<button class="btn gold" data-act="guild-join" data-id="Lendas de Miranda">Entrar: Lendas de Miranda</button>' +
          '<button class="btn plain" data-act="guild-join" data-id="Guardiões de Magé">Entrar: Guardiões de Magé</button>') +
      "</div></div>" +
      '<div class="card"><h3>💬 Chat global (simulado)</h3><div class="chat-box" id="chat-box">' + chatHtml + "</div>" +
      '<div class="chat-row"><input type="text" id="chat-input" maxlength="120" placeholder="Escreva sua mensagem">' +
      '<button class="btn" data-act="chat-send">Enviar</button></div></div>' +
      '<div class="card"><h3>🏪 Mercado (simulado)</h3><p>Ofertas de treinadores simulados:</p>' +
      '<div class="row"><button class="btn" data-act="market" data-id="orb">5 esferas · 🪙 220</button>' +
      '<button class="btn plain" data-act="market" data-id="stone">Pedra aleatória · 💎 10</button>' +
      '<button class="btn plain" data-act="market" data-id="sell">Vender 1 poção · +🪙 30</button></div></div>' +
      '<div class="card"><h3>🏆 Ranking da arena (simulado)</h3>' + ranking + "</div></div>";
  },
  more() {
    const st = S.settings;
    const row = (label, key) =>
      '<div class="switch-row"><span>' + label + '</span><button class="btn plain" data-act="toggle" data-id="' + key + '">' +
      (st[key] ? "Ligado ✅" : "Desligado") + "</button></div>";
    return '<h3 class="section-title">Configurações</h3>' +
      row("🔊 Sons do jogo", "sound") + row("📳 Vibração", "vibration") + row("🤖 Batalha automática", "auto") +
      '<h3 class="section-title">Servidor autoritativo (opcional)</h3>' +
      '<p class="note">Configure a URL da API e cole temporariamente o Bearer obtido pelo seu provider de identidade. O token não é gravado no save local.</p>' +
      '<div class="chat-row"><input type="text" id="server-url" maxlength="256" placeholder="https://api.example.com" value="' +
      esc(st.serverUrl || "") + '"><button class="btn" data-act="server-connect">Conectar API</button></div>' +
      '<div class="chat-row"><input type="text" id="server-token" maxlength="4096" placeholder="Bearer temporário">' +
      '<button class="btn plain" data-act="server-offline">Sincronizar idle offline</button></div>' +
      '<div class="switch-row"><span>🎨 Qualidade gráfica</span><button class="btn plain" data-act="quality">' +
      (st.quality === "alta" ? "Alta" : "Economia") + "</button></div>" +
      '<div class="switch-row"><span>⏩ Velocidade da batalha</span><button class="btn plain" data-act="speed">x' + st.speed + "</button></div>" +
      '<h3 class="section-title">Ajuda</h3><div class="row" style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button class="btn gold" data-act="tutorial">📖 Tutorial completo</button>' +
      '<button class="btn plain" data-act="controls">🎮 Controles</button>' +
      '<button class="btn plain" data-act="offline-info">🌙 Farm offline</button></div>' +
      '<h3 class="section-title">Save (localStorage)</h3>' +
      '<p class="note">O jogo salva sozinho neste navegador. Exporte para guardar uma cópia ou levar para outro aparelho.</p>' +
      '<div class="row" style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">' +
      '<button class="btn" data-act="export-save">⬇️ Exportar save</button>' +
      '<button class="btn plain" data-act="import-save">⬆️ Importar do texto abaixo</button>' +
      '<button class="btn danger" data-act="reset-save">🗑️ Resetar jogo</button></div>' +
      '<textarea id="save-text" placeholder="O save exportado aparece aqui. Cole um save aqui para importar."></textarea>' +
      '<h3 class="section-title">Créditos</h3>' +
      '<p class="note">Miranda Idle Legends v1.1.0 · Criado por <b>Allan Miranda (Mirandadeveloper)</b>, Magé, RJ, Brasil.<br>' +
      "Criaturas, nomes e sistemas 100% originais. Sem material de terceiros. Social é simulado (sem servidor).</p>";
  },
};
function checkMissionDay() {
  const today = new Date().toDateString();
  if (S.missionsDate !== today) { S.missionsDate = today; S.missionsClaimed = []; }
}
function teamPower() {
  return S.team.map(byUid).filter(Boolean).reduce((sum, c) => sum + statsOf(c).power, 0);
}

/* ---------- Ações dos painéis ---------- */
let fishing = null;
function bindPanel(body) {
  body.querySelectorAll("[data-act]").forEach((btn) => {
    btn.addEventListener("click", () => panelAction(btn.dataset.act, btn.dataset.id));
  });
  const huntRoute = body.querySelector("#hunt-route");
  if (huntRoute) huntRoute.addEventListener("change", () => {
    if (HUNT_ROUTES.some((z) => z.name === huntRoute.value)) {
      S.hunt.route = huntRoute.value;
      save();
      toast("🧭 Rota de caçada definida: " + huntRoute.value + ".");
    }
  });
  const chatInput = $("#chat-input");
  if (chatInput) chatInput.addEventListener("keydown", (e) => { if (e.key === "Enter") panelAction("chat-send"); });
  const chatBox = $("#chat-box");
  if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;
}
function spend(cur, amount) {
  if (S.player[cur] < amount) { toast(cur === "coins" ? "🪙 Moedas insuficientes!" : "💎 Gemas insuficientes!"); beep(280); return false; }
  S.player[cur] -= amount;
  return true;
}
function startChallengeBattle(type, level, element, title, rewardMul, gymIndex) {
  const pool = SPECIES.filter((sp) => sp.element === element && sp.rarity >= 1);
  const sp = choice(pool.length ? pool : SPECIES);
  closePanel();
  startBattle({ type, species: sp.id, level, capture: false, title, rewardMul: rewardMul || 1.4, gymIndex, iv: irand(55, 95) });
}
function panelAction(act, id) {
  const c = id ? byUid(id) : null;
  switch (act) {
    case "set-active": S.activeUid = id; toast(speciesOf(c).name + " agora acompanha você."); break;
    case "add-team":
      if (S.team.length >= 6) { toast("Time cheio (6). Tire alguém antes."); return; }
      S.team.push(id); toast(speciesOf(c).name + " entrou no time!"); break;
    case "remove-team":
      if (S.team.length <= 1) { toast("O time precisa de pelo menos 1 criatura."); return; }
      S.team = S.team.filter((t) => t !== id);
      if (S.activeUid === id) S.activeUid = S.team[0];
      toast(speciesOf(c).name + " foi para a reserva."); break;
    case "potion-on":
      if (S.bag.potion <= 0) { toast("Sem poções! Compre na loja ou fabrique."); return; }
      if (c.hpFrac >= 1) { toast(speciesOf(c).name + " já está com vida cheia."); return; }
      S.bag.potion--; c.hpFrac = clamp(c.hpFrac + 0.4, 0, 1);
      toast("🧪 " + speciesOf(c).name + " recuperou vida."); beep(760); break;
    case "candy-on":
      if (S.bag.xpCandy <= 0) { toast("Sem doces de XP! Compre na loja."); return; }
      S.bag.xpCandy--;
      toast("🍬 " + speciesOf(c).name + " ganhou 150 XP" + (gainCreatureXp(c, 150) ? " e subiu para Lv " + c.level + "!" : ".")); break;
    case "evolve": {
      const sp = speciesOf(c);
      const next = SPECIES[sp.evo];
      if ((S.bag.stones[sp.stone] || 0) < 1) { toast("Falta 1 Pedra " + ELEMENTS[sp.stone].name + ". Cai de selvagens e na loja."); return; }
      if (next.rarity >= 3 && S.player.level < 8) { toast("Forma final pede treinador Lv 8. Você está no Lv " + S.player.level + "."); return; }
      if (c.level < 10 && sp.rarity === 0) { toast(sp.name + " precisa estar Lv 10 para evoluir (atual Lv " + c.level + ")."); return; }
      S.bag.stones[sp.stone]--;
      c.species = sp.evo; c.hpFrac = 1;
      markSeen(c.species, true);
      toast("🌟 " + sp.name + " evoluiu para " + next.name + "!");
      beep(1046); vibrate(90); break;
    }
    case "cycle-held": {
      const order = [null].concat(HELD_ITEMS.map((h) => h.id));
      c.held = order[(order.indexOf(c.held) + 1) % order.length];
      toast(c.held ? speciesOf(c).name + " segura " + HELD_ITEMS.find((h) => h.id === c.held).name
                   : speciesOf(c).name + " não segura item.");
      break;
    }
    case "release":
      showModal("Soltar " + speciesOf(c).name + "?",
        "<p>Ela voltará para a natureza e sairá da sua coleção para sempre.</p>",
        [{ label: "Cancelar", fn: closeModal },
         { label: "Soltar", gold: true, fn: () => {
             S.collection = S.collection.filter((o) => o.uid !== id);
             S.player.coins += 25;
             closeModal(); toast("🍃 " + speciesOf(c).name + " foi solta. +🪙 25 de agradecimento do laboratório.");
             save(); refreshTop(); renderPanel();
           } }]);
      return;
    case "heal-team": healTeam(true); break;
    case "sort-team":
      S.team.sort((a, b) => statsOf(byUid(b)).power - statsOf(byUid(a)).power);
      toast("Time ordenado por poder."); break;
    case "save-deck": S.decks[id] = S.team.slice(); toast("💾 Deck " + id + " salvo."); break;
    case "load-deck": {
      const valid = (S.decks[id] || []).filter((uid2) => byUid(uid2));
      if (!valid.length) { toast("Deck vazio ou criaturas indisponíveis."); return; }
      S.team = valid.slice(0, 6);
      if (!S.team.includes(S.activeUid)) S.activeUid = S.team[0];
      toast("Deck " + id + " carregado!"); break;
    }
    case "buy": {
      const item = SHOP.find((i) => i.id === id);
      if (!spend(item.cur, item.price)) return;
      if (item.id === "stoneBox") {
        const stone = choice(STONES);
        S.bag.stones[stone] = (S.bag.stones[stone] || 0) + 1;
        toast("📦 Veio uma Pedra " + ELEMENTS[stone].name + "!");
      } else { S.bag[item.id] = (S.bag[item.id] || 0) + 1; toast(item.icon + " " + item.name + " comprado!"); }
      beep(840); break;
    }
    case "use-elixir":
      if (S.bag.elixir <= 0) { toast("Sem elixires! Compre na loja."); return; }
      S.bag.elixir--; healTeam(true); break;
    case "sell-fish":
      if (S.bag.fish <= 0) { toast("Sem peixes para vender. Pesque em Vida!"); return; }
      toast("🐟 Vendeu " + S.bag.fish + " peixes por 🪙 " + S.bag.fish * 35 + ".");
      S.player.coins += S.bag.fish * 35; S.bag.fish = 0; break;
    case "forge": {
      const cost = 200 * S.heldForge[id];
      if (S.bag.ore < 2) { toast("Precisa de 2 minérios. Minere em Vida!"); return; }
      if (!spend("coins", cost)) return;
      S.bag.ore -= 2; S.heldForge[id]++; S.professions.forja++;
      toast("🔨 " + HELD_ITEMS.find((h) => h.id === id).name + " agora é forja Lv " + S.heldForge[id] + "!");
      beep(620); break;
    }
    case "claim-mission": {
      checkMissionDay();
      const m = MISSIONS.find((x) => x.id === id);
      if ((S.stats[m.stat] || 0) < m.target || S.missionsClaimed.includes(id)) return;
      S.missionsClaimed.push(id);
      S.player.coins += m.coins; S.player.gems += m.gems;
      toast("🎁 Missão resgatada: +🪙 " + m.coins + " +💎 " + m.gems); beep(960); break;
    }
    case "daily-login": {
      const today = new Date().toDateString();
      if (S.lastDaily === today) { toast("📅 Login de hoje já resgatado. Volte amanhã!"); return; }
      S.lastDaily = today;
      S.player.coins += 300; S.player.gems += 5; S.bag.orb += 3;
      toast("📅 Login diário: +🪙 300 +💎 5 +🔮 3"); beep(960); break;
    }
    case "wheel": {
      if (!spend("gems", 3)) return;
      const prizes = [
        () => { S.player.coins += 500; return "🪙 500 moedas"; },
        () => { S.player.gems += 8; return "💎 8 gemas"; },
        () => { S.bag.orbPlus += 2; return "🌈 2 esferas prisma"; },
        () => { const s = choice(STONES); S.bag.stones[s] = (S.bag.stones[s] || 0) + 1; return "Pedra " + ELEMENTS[s].name; },
        () => { S.bag.potion += 4; return "🧪 4 poções"; },
        () => { S.player.coins += 150; return "🪙 150 moedas"; },
      ];
      toast("🎡 A roleta parou em: " + choice(prizes)() + "!"); beep(880); break;
    }
    case "redeem-code": {
      const code = ($("#code-input").value || "").trim().toUpperCase();
      if (!code) { toast("Digite um código."); return; }
      if (S.codesUsed.includes(code)) { toast("Código já resgatado."); return; }
      if (code === "MIRANDA" || code === "MAGE" || code === "MAGÉ") {
        S.codesUsed.push(code);
        S.player.gems += 20; S.player.coins += 500;
        toast("🎟️ Código aceito: +💎 20 +🪙 500!"); beep(1046);
      } else toast("Código inválido.");
      break;
    }
    case "gym": {
      const gym = GYMS[Number(id)];
      startChallengeBattle("gym", gym.level, gym.element, gym.name + " · " + gym.leader, 1.8, Number(id));
      return;
    }
    case "arena": {
      const level = clamp(activeCreature().level + irand(-2, 3), 2, 100);
      startChallengeBattle("arena", level, choice(Object.keys(ELEMENTS)), "Arena ranqueada · rating " + S.arenaRating, 1.5);
      return;
    }
    case "tournament": {
      if (!spend("coins", 150)) return;
      const power = teamPower();
      let rounds = 0;
      const names = ["Bia", "Rafa", "Nina", "Caio", "Marina", "Lume", "Otávio"];
      let log = "";
      for (let r = 0; r < 3; r++) {
        const foePower = power * rand(0.55, 1.25) + r * 120;
        if (power * rand(0.85, 1.2) >= foePower) { rounds++; log += "✅ Venceu " + names[r * 2] + " nas " + ["quartas", "semifinais", "final"][r] + ". "; }
        else { log += "❌ Caiu para " + names[r * 2] + " nas " + ["quartas", "semifinais", "final"][r] + "."; break; }
      }
      const prize = [0, 250, 600, 1500][rounds];
      const gemsPrize = [0, 2, 6, 15][rounds];
      S.player.coins += prize; S.player.gems += gemsPrize;
      showModal("🏆 Torneio relâmpago (simulado)",
        "<p>" + log + "</p><p><b>" + (rounds === 3 ? "CAMPEÃO! 🏆" : rounds + " vitória(s)") +
        "</b> · Prêmio: 🪙 " + prize + " + 💎 " + gemsPrize + "</p>",
        [{ label: "Beleza", gold: true, fn: closeModal }]);
      break;
    }
    case "dungeon":
      startChallengeBattle("dungeon", 6 + S.dungeonFloor * 3, choice(["sombra", "veneno", "pedra", "mistico"]),
        "Dungeon · andar " + S.dungeonFloor, 1.6);
      return;
    case "tower":
      startChallengeBattle("tower", 5 + S.towerFloor * 2, choice(Object.keys(ELEMENTS)),
        "Torre infinita · andar " + S.towerFloor, 1.5);
      return;
    case "boss": {
      const legendaries = SPECIES.filter((sp) => sp.rarity === 4);
      const sp = choice(legendaries);
      closePanel();
      startBattle({ type: "boss", species: sp.id, level: 20 + S.player.level * 2, capture: false,
        title: "👹 Chefe do evento", rewardMul: 3.2, iv: irand(80, 100) });
      return;
    }
    case "toggle-hunt":
      if (S.hunt.active) {
        S.hunt.active = false;
        toast("🧭 Caçada pausada. Descanse em uma cidade para recuperar estamina.");
      } else if (S.hunt.staminaMinutes <= 0) {
        toast("🔋 Sem estamina. Descanse em uma cidade antes de iniciar outra caçada.");
        return;
      } else {
        S.hunt.active = true;
        toast("🧭 Caçada offline ativada na rota " + S.hunt.route + ".");
      }
      break;
    case "helper-capture":
      S.helper.capture = ({ off: "new", new: "all", all: "off" })[S.helper.capture] || "off";
      toast("🤖 Captura automática: " +
        ({ off: "desligada", new: "espécies novas e raras", all: "todas as criaturas" })[S.helper.capture] + ".");
      break;
    case "helper-potion":
      S.helper.autoPotion = !S.helper.autoPotion;
      toast("🤖 Poção automática " + (S.helper.autoPotion ? "ligada." : "desligada."));
      break;
    case "fish": {
      if (fishing) { /* fisgar */ 
        clearTimeout(fishing.timer);
        const caughtFish = fishing.ready;
        fishing = null;
        if (caughtFish) {
          S.bag.fish++; S.stats.fished++; S.professions.pesca += Math.random() < 0.4 ? 1 : 0;
          gainPlayerXp(12);
          toast("🐟 Pescou um peixe! Total: " + S.bag.fish + " (venda na Mochila)");
          beep(920);
        } else toast("💨 Puxou cedo demais, o peixe escapou.");
        break;
      }
      fishing = { ready: false, timer: null };
      const status = $("#fish-status");
      if (status) status.textContent = "🎣 Isca na água... espere o peixe morder e clique de novo para fisgar!";
      toast("🎣 Isca lançada... fique de olho!");
      fishing.timer = setTimeout(() => {
        if (!fishing) return;
        fishing.ready = true;
        const st = $("#fish-status");
        if (st) st.textContent = "🐟 MORDEU! Clique em Lançar a isca agora para fisgar!";
        toast("🐟 O peixe mordeu! Fisgue agora!");
        beep(1100); vibrate(80);
        fishing.timer = setTimeout(() => {
          if (fishing && fishing.ready) { fishing = null; toast("💨 O peixe escapou... tente de novo."); renderPanel(); }
        }, 2600);
      }, rand(1400, 3400));
      return;
    }
    case "gather": {
      const names = { ore: "⛏️ minério", herb: "🌿 ervas", wood: "🪵 madeira" };
      const amount = irand(1, 3);
      S.bag[id] += amount;
      if (id === "ore") S.professions.mineracao += Math.random() < 0.35 ? 1 : 0;
      if (id === "herb") S.professions.herbalismo += Math.random() < 0.35 ? 1 : 0;
      gainPlayerXp(6);
      toast("Coletou " + amount + "x " + names[id] + ".");
      beep(580); break;
    }
    case "craft":
      if (id === "potion") {
        if (S.bag.herb < 2) { toast("Precisa de 2 ervas."); return; }
        S.bag.herb -= 2; S.bag.potion++; toast("🧪 Poção fabricada!");
      } else {
        if (S.bag.ore < 1 || S.bag.wood < 1) { toast("Precisa de 1 minério + 1 madeira."); return; }
        S.bag.ore--; S.bag.wood--; S.bag.orb++; toast("🔮 Esfera fabricada!");
      }
      S.stats.crafted++; beep(720); break;
    case "rest": healTeam(true); gainPlayerXp(10); toast("🏠 Você descansou em casa. Time curado!"); break;
    case "upgrade-house": {
      const coinCost = 400 * S.houseLevel, woodCost = 5 * S.houseLevel;
      if (S.bag.wood < woodCost) { toast("Precisa de " + woodCost + " madeiras."); return; }
      if (!spend("coins", coinCost)) return;
      S.bag.wood -= woodCost; S.houseLevel++;
      toast("🏠 Casa melhorada para Lv " + S.houseLevel + "! Farm offline mais forte."); break;
    }
    case "buy-egg":
      if (!spend("gems", 25)) return;
      S.bag.egg++; toast("🥚 Ovo na incubadora. Ande 120 passos para chocar!"); break;
    case "lab": {
      const bench = S.collection.filter((o) => !S.team.includes(o.uid));
      if (bench.length < 3) { toast("Precisa de 3 criaturas na reserva (você tem " + bench.length + ")."); return; }
      const traded = bench.slice(0, 3);
      S.collection = S.collection.filter((o) => !traded.includes(o));
      const stone = choice(STONES);
      S.bag.stones[stone] = (S.bag.stones[stone] || 0) + 1;
      gainPlayerXp(40);
      toast("🔬 Laboratório agradece: +Pedra " + ELEMENTS[stone].name + " e XP."); break;
    }
    case "guild-join":
      S.guild = id; toast("🛡️ Você entrou na guilda " + id + " (simulada)."); beep(880); break;
    case "guild-leave": S.guild = null; toast("Você saiu da guilda."); break;
    case "guild-donate":
      if (!spend("coins", 100)) return;
      S.guildCoins += 10; toast("🛡️ Doação feita: +10 moedas de guilda."); break;
    case "guild-raid": {
      const win = teamPower() * rand(0.8, 1.3) > 900;
      if (win) { S.guildCoins += 25; S.player.gems += 4; toast("⚔️ Raid vencida (simulada): +25 moedas de guilda +💎 4"); }
      else toast("⚔️ A raid falhou (simulada). Fortaleça o time e tente de novo.");
      break;
    }
    case "chat-send": {
      const input = $("#chat-input");
      const text = (input.value || "").trim();
      if (!text) return;
      S.chat.push({ who: "Você (Miranda)", text });
      const replies = ["Boa! 🔥", "Alguém já pegou um shiny?", "A Rota Verde tá rendendo hoje.",
        "Miranda Idle Legends é bom demais!", "Bora raid da guilda?", "Acabei de evoluir meu Vulkarion!"];
      setTimeout(() => {
        S.chat.push({ who: choice(["Bia", "Rafa", "Nina", "Caio", "Marina"]) + " (simulado)", text: choice(replies) });
        save();
        if (currentPanel === "social") renderPanel();
      }, 900);
      break;
    }
    case "market":
      if (id === "orb") {
        if (!spend("coins", 220)) return;
        S.bag.orb += 5; toast("🏪 Comprou 5 esferas no mercado simulado.");
      } else if (id === "stone") {
        if (!spend("gems", 10)) return;
        const stone = choice(STONES);
        S.bag.stones[stone] = (S.bag.stones[stone] || 0) + 1;
        toast("🏪 Comprou Pedra " + ELEMENTS[stone].name + " no mercado simulado.");
      } else {
        if (S.bag.potion <= 0) { toast("Sem poções para vender."); return; }
        S.bag.potion--; S.player.coins += 30; toast("🏪 Vendeu 1 poção por 🪙 30 (simulado).");
      }
      break;
    case "toggle":
      S.settings[id] = !S.settings[id];
      toast("Configuração " + (S.settings[id] ? "ligada" : "desligada") + ".");
      break;
    case "quality":
      S.settings.quality = S.settings.quality === "alta" ? "economia" : "alta";
      toast("Qualidade gráfica: " + S.settings.quality + "."); break;
    case "speed":
      S.settings.speed = S.settings.speed >= 3 ? 1 : S.settings.speed + 1;
      toast("Velocidade da batalha: x" + S.settings.speed); break;
    case "server-connect": {
      const url = (($("#server-url") && $("#server-url").value) || "").trim();
      if (!/^https?:\/\//i.test(url)) { toast("URL da API inválida. Use http:// ou https://."); return; }
      S.settings.serverUrl = url;
      if (window.GameApiClient) {
        const token = (($("#server-token") && $("#server-token").value) || "").trim();
        if (token) sessionStorage.setItem("mirandaApiToken", token);
        const client = new window.GameApiClient(url, () => sessionStorage.getItem("mirandaApiToken") || "");
        client.health().then(() => toast("🌐 API conectada e saudável.")).catch((error) =>
          toast("Falha ao conectar à API: " + error.message));
      } else toast("Cliente da API não carregado.");
      break;
    }
    case "server-offline": {
      const url = S.settings.serverUrl || (($("#server-url") && $("#server-url").value) || "").trim();
      const token = (($("#server-token") && $("#server-token").value) || "").trim();
      if (token) sessionStorage.setItem("mirandaApiToken", token);
      if (!url || !window.GameApiClient) { toast("Configure e conecte a API primeiro."); return; }
      const client = new window.GameApiClient(url, () => sessionStorage.getItem("mirandaApiToken") || "");
      client.claimOfflineProgress().then((report) =>
        toast("🌐 Servidor: +" + report.xp + " XP, " + report.captures + "/" + report.captureAttempts + " capturas.")
      ).catch((error) => toast("Falha no idle server: " + error.message));
      break;
    }
    case "tutorial": showTutorial(0); return;
    case "controls":
      showModal("🎮 Controles",
        "<p><span class='kbd'>W A S D</span> ou <span class='kbd'>setas</span>: andar<br>" +
        "🕹️ Joystick na tela: andar no celular<br>" +
        "<span class='kbd'>1</span> a <span class='kbd'>0</span>: golpes da hotbar<br>" +
        "<span class='kbd'>E</span>: falar com moradores / explorar<br>" +
        "<span class='kbd'>Esc</span>: fechar painel</p>",
        [{ label: "Entendi", gold: true, fn: closeModal }]);
      return;
    case "offline-info":
      showModal("🌙 Farm offline",
        "<p>Em <b>Vida &gt; Caçada offline</b>, escolha uma rota e deixe a caçada ativa. " +
        "Ela consome até <b>8 horas de estamina</b> e calcula recompensas conforme a rota e o nível do time. " +
        "Com a caçada pausada em uma cidade segura, a estamina se recupera.</p>",
        [{ label: "Beleza", gold: true, fn: closeModal }]);
      return;
    case "export-save": {
      saveNow();
      const text = JSON.stringify(S);
      const area = $("#save-text");
      if (area) area.value = text;
      const blob = new Blob([text], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "miranda-idle-legends-save.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast("⬇️ Save exportado (arquivo + texto).");
      return;
    }
    case "import-save": {
      const area = $("#save-text");
      try {
        const parsed = JSON.parse(area.value);
        if (!parsed || !parsed.player || !Array.isArray(parsed.collection)) throw new Error("formato");
        localStorage.setItem(SAVE_KEY, JSON.stringify(parsed));
        toast("⬆️ Save importado! Recarregando...");
        setTimeout(() => location.reload(), 700);
      } catch (e) { toast("Save inválido. Cole o texto completo do save exportado."); }
      return;
    }
    case "reset-save":
      showModal("🗑️ Resetar o jogo?",
        "<p>Todo o progresso (time, coleção, moedas) será apagado deste navegador. Isso não tem volta.</p>",
        [{ label: "Cancelar", fn: closeModal },
         { label: "Resetar tudo", gold: true, fn: () => {
             localStorage.removeItem(SAVE_KEY);
             location.reload();
           } }]);
      return;
    default: return;
  }
  save(); refreshTop(); renderPanel();
}

/* ---------- Tutorial, offline e início ---------- */
const TUTORIAL = [
  ["Bem-vindo a Miranda Idle Legends!", "Você é um treinador em um mundo de criaturas originais. Ande em <b>8 direções</b> com <b>WASD/setas</b>, <b>joystick</b> ou <b>toque no mapa</b>. Segure <b>Shift</b> ou empurre o joystick até o fim para correr. Sua criatura acompanha você pelo mapa."],
  ["Cace nas rotas", "Saia da cidade para a <b>Rota Verde</b> (leste) e outras zonas. Selvagens surgem no mapa: encoste neles ou toque em <b>Explorar</b> para lutar."],
  ["Batalha idle", "Seu time luta sozinho em tempo real. Acelere com os <b>10 golpes da hotbar</b> (teclas 1 a 0), cada um com recarga. Elemento com vantagem causa 50% a mais."],
  ["Capture e monte o time", "Ao derrotar um selvagem, tente <b>capturar</b> com uma esfera. Monte um time de 6, observe <b>IV, estrelas e shiny</b>, e evolua com pedras do elemento."],
  ["Desafios e vida", "Vença <b>ginásios</b>, suba na <b>arena, dungeon e torre</b>, pesque, fabrique itens, melhore sua casa e a forja. Social (guilda/chat/mercado) é simulado e rotulado."],
  ["Offline e save", "Em <b>Vida</b>, escolha uma rota e deixe a caçada ativa. A estamina limita o progresso offline e se recupera em uma cidade segura com a caçada pausada. O save fica neste navegador, com exportar/importar em <b>Mais</b>."],
];
function showTutorial(step) {
  const page = TUTORIAL[step];
  const actions = [];
  if (step > 0) actions.push({ label: "Voltar", fn: () => showTutorial(step - 1) });
  if (step < TUTORIAL.length - 1) actions.push({ label: "Próximo", gold: true, fn: () => showTutorial(step + 1) });
  else actions.push({ label: "Começar a jogar!", gold: true, fn: () => { S.tutorialDone = true; save(); closeModal(); } });
  showModal("📖 " + page[0] + " (" + (step + 1) + "/" + TUTORIAL.length + ")", "<p>" + page[1] + "</p>", actions);
}
function showStarterChoice() {
  const starters = [0, 3, 6];
  const html = "<p>Escolha sua primeira criatura parceira. As outras você captura pelo mundo!</p>" +
    '<div class="starter-row">' + starters.map((id) => {
      const sp = SPECIES[id];
      return '<button class="starter" data-starter="' + id + '"><span class="face" style="' + faceStyle(sp, false) + '">' +
        sp.icon + "</span><b>" + sp.name + "</b><span>" + ELEMENTS[sp.element].icon + " " + ELEMENTS[sp.element].name + "</span></button>";
    }).join("") + "</div>";
  showModal("🌟 Escolha seu parceiro", html, []);
  $("#modal-actions").innerHTML = "";
  document.querySelectorAll("[data-starter]").forEach((b) => b.addEventListener("click", () => {
    const starter = newCreature(Number(b.dataset.starter), 5);
    starter.iv = irand(55, 90);
    starter.stars = clamp(Math.ceil(starter.iv / 20), 1, 5);
    S.collection = [starter];
    S.team = [starter.uid];
    S.activeUid = starter.uid;
    S.starterChosen = true;
    markSeen(starter.species, true);
    save(); refreshTop(); closeModal();
    toast("🎉 " + speciesOf(starter).name + " é seu parceiro!");
    beep(1046);
    if (!S.tutorialDone) setTimeout(() => showTutorial(0), 450);
  }));
}
function processOfflineHunt(elapsedMs) {
  const now = Date.now();
  const route = HUNT_ROUTES.find((z) => z.name === S.hunt.route) || HUNT_ROUTES[0];
  const elapsedMinutes = Math.min(elapsedMs / 60000, HUNT_STAMINA_MAX);
  if (!S.hunt.active) {
    if (zoneAt(S.player.x, S.player.y).safe) {
      S.hunt.staminaMinutes = clamp(S.hunt.staminaMinutes + elapsedMinutes, 0, HUNT_STAMINA_MAX);
    }
    S.hunt.updatedAt = now;
    return null;
  }
  const huntMinutes = Math.min(elapsedMinutes, Math.max(0, S.hunt.staminaMinutes));
  if (huntMinutes < 1) {
    S.hunt.active = false;
    S.hunt.updatedAt = now;
    return null;
  }
  S.hunt.staminaMinutes = Math.max(0, S.hunt.staminaMinutes - huntMinutes);
  const averageLevel = S.team.map(byUid).filter(Boolean).reduce((sum, c, _, team) => sum + c.level / team.length, 0);
  const efficiency = clamp(0.65 + (averageLevel - (route.min + route.max) / 2) * 0.025, 0.35, 1.1);
  const battles = Math.min(300, Math.max(1, Math.floor(huntMinutes / 60 * 24 * efficiency)));
  const commonPool = SPECIES.filter((sp) => route.elements.includes(sp.element) && sp.rarity <= 2);
  const rarePool = SPECIES.filter((sp) => route.elements.includes(sp.element));
  let xp = 0, coins = 0, stones = 0, captures = 0, captureAttempts = 0;
  for (let i = 0; i < battles; i++) {
    const sp = Math.random() < 0.12 ? choice(rarePool) : choice(commonPool.length ? commonPool : SPECIES);
    const level = irand(route.min, route.max);
    const enemy = newCreature(sp.id, level);
    const wasUncaught = !(S.caught[sp.id] || 0);
    markSeen(sp.id, false);
    xp += Math.round((22 + level * 5) * (1 + sp.rarity * 0.2));
    coins += 14 + level * 4;
    S.stats.wins++;
    if (Math.random() < 0.06 + sp.rarity * 0.015) {
      S.bag.stones[sp.element] = (S.bag.stones[sp.element] || 0) + 1;
      stones++;
    }
    const mode = S.helper.capture;
    const wantsCapture = mode === "all" ||
      (mode === "new" && (wasUncaught || sp.rarity >= 3 || enemy.shiny));
    const orb = S.bag.orb > 0 ? "orb" : S.bag.orbPlus > 0 ? "orbPlus" : null;
    if (wantsCapture && orb) {
      captureAttempts++;
      S.bag[orb]--;
      const chance = clamp(0.58 - sp.rarity * 0.08 + (enemy.shiny ? 0.15 : 0) + (orb === "orbPlus" ? 0.2 : 0), 0.12, 0.92);
      if (Math.random() < chance) {
        enemy.hpFrac = 0.55;
        addToCollection(enemy);
        S.stats.captures++;
        captures++;
      }
    }
  }
  S.player.coins += coins;
  gainCreatureXp(activeCreature(), xp);
  gainPlayerXp(Math.round(xp * 0.45));
  S.hunt.active = S.hunt.staminaMinutes > 0;
  S.hunt.updatedAt = now;
  save();
  return { route: route.name, minutes: huntMinutes, battles, xp, coins, stones, captures, captureAttempts,
    stamina: Math.floor(S.hunt.staminaMinutes) };
}
function checkOffline() {
  const elapsedMs = Math.max(0, Date.now() - (S.lastSeen || Date.now()));
  if (elapsedMs < 60 * 1000 || !S.starterChosen) return;
  const report = processOfflineHunt(elapsedMs);
  if (!report) return;
  showModal("🌙 Relatório da caçada",
    "<p>Na rota <b>" + esc(report.route) + "</b>, seu time caçou por <b>" +
    (report.minutes / 60).toFixed(1).replace(".", ",") + "h</b> e venceu <b>" + report.battles +
    " encontros</b>.</p><p>⭐ <b>" + fmt(report.xp) + " XP</b><br>🪙 <b>" + fmt(report.coins) +
    " moedas</b><br>💎 <b>" + report.stones + " pedras</b><br>🐾 <b>" + report.captures +
    " capturas</b> (" + report.captureAttempts + " tentativas automáticas)</p><p>🔋 Estamina restante: " +
    report.stamina + " min</p>",
    [{ label: "Continuar", gold: true, fn: () => {
        save(); refreshTop(); closeModal();
        toast("🌙 Recompensas da caçada adicionadas!");
      } }]);
}
function explore() {
  if (battle) return;
  const nearNpc = NPCS.find((n) => Math.hypot(n.x - S.player.x, n.y - S.player.y) < 90);
  if (nearNpc) {
    showModal("💬 " + nearNpc.name, "<p>" + esc(nearNpc.line) + "</p>",
      [{ label: "Valeu!", gold: true, fn: closeModal }]);
    return;
  }
  const z = zoneAt(S.player.x, S.player.y);
  if (z.safe) {
    toast("🏙️ Zona segura: ande até uma rota de caça (ex.: Rota Verde, a leste) para encontrar selvagens.");
    return;
  }
  const pool = SPECIES.filter((sp) => z.elements.includes(sp.element) && sp.rarity <= 2);
  const rarePool = SPECIES.filter((sp) => z.elements.includes(sp.element));
  const sp = Math.random() < 0.12 ? choice(rarePool) : choice(pool.length ? pool : SPECIES);
  startBattle({ type: "wild", species: sp.id, level: irand(z.min, z.max), capture: true,
    title: "Batalha selvagem · " + z.name });
}

/* ---------- Entrada: teclado, joystick, botões ---------- */
window.addEventListener("keydown", (e) => {
  const tag = (document.activeElement || {}).tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  const key = e.key.toLowerCase();
  keys[key] = true;
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) e.preventDefault();
  if (battle && /^[0-9]$/.test(key)) useMove((Number(key) + 9) % 10);
  if (key === "e") explore();
  if (key === "escape") { closePanel(); closeModal(); }
});
window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });

function setupJoystick() {
  const joy = $("#joystick"), knob = $("#joy-knob");
  let pointerId = null;
  function setKnob(dx, dy) {
    knob.style.transform = "translate(calc(-50% + " + dx + "px), calc(-50% + " + dy + "px))";
  }
  joy.addEventListener("pointerdown", (e) => {
    pointerId = e.pointerId;
    joy.setPointerCapture(pointerId);
    move(e);
  });
  joy.addEventListener("pointermove", (e) => { if (e.pointerId === pointerId) move(e); });
  function end(e) {
    if (e.pointerId !== pointerId) return;
    pointerId = null; joyVec = { x: 0, y: 0 }; setKnob(0, 0);
  }
  joy.addEventListener("pointerup", end);
  joy.addEventListener("pointercancel", end);
  function move(e) {
    const r = joy.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const max = r.width / 2 - 8;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
    const dead = .14;
    joyVec = len / max < dead ? { x: 0, y: 0 } : { x: dx / max, y: dy / max };
    setKnob(dx, dy);
  }
}
function setupUi() {
  document.querySelectorAll("#bottomnav button").forEach((b) =>
    b.addEventListener("click", () => {
      if (currentPanel === b.dataset.panel) closePanel();
      else openPanel(b.dataset.panel);
      beep(600);
    }));
  $("#panel-close").addEventListener("click", closePanel);
  $("#btn-tutorial").addEventListener("click", () => showTutorial(0));
  $("#btn-settings").addEventListener("click", () => openPanel("more"));
  $("#btn-explore").addEventListener("click", explore);
  $("#btn-heal").addEventListener("click", () => {
    const z = zoneAt(S.player.x, S.player.y);
    if (z.safe) healTeam(true);
    else toast("🏥 Cura grátis só nas cidades. Use poções na Mochila!");
  });
  $("#btn-flee").addEventListener("click", () => {
    if (!battle) return;
    if (battle.type !== "wild") { toast("Não dá para fugir deste desafio!"); return; }
    toast("💨 Você fugiu da batalha.");
    endBattle();
  });
  $("#btn-capture").addEventListener("click", attemptCapture);
  $("#btn-skip-capture").addEventListener("click", () => { toast("🍃 Você deixou a criatura ir."); endBattle(); });
  $("#btn-potion").addEventListener("click", () => {
    if (!battle || battle.phase !== "fight") return;
    if (S.bag.potion <= 0) { toast("Sem poções!"); return; }
    S.bag.potion--;
    const heal = Math.round(battle.playerMax * 0.4);
    battle.playerHp = clamp(battle.playerHp + heal, 0, battle.playerMax);
    dmgNumber("player", "+" + heal, "heal");
    logBattle("🧪 Poção usada: +" + heal + " HP.");
    updateBattleUi(); save(); refreshTop();
  });
  $("#btn-switch").addEventListener("click", () => {
    if (!battle || battle.phase !== "fight") return;
    syncActiveHp();
    const alive = S.team.map(byUid).filter((t) => t && t.hpFrac > 0 && t.uid !== S.activeUid);
    if (!alive.length) { toast("Nenhuma outra criatura viva no time."); return; }
    S.activeUid = alive[0].uid;
    const st = statsOf(alive[0]);
    battle.playerMax = st.hp;
    battle.playerHp = Math.max(1, Math.round(st.hp * alive[0].hpFrac));
    battle.cooldowns = MOVES.map(() => 0);
    logBattle("🔁 <b>" + esc(speciesOf(alive[0]).name) + "</b> entrou na batalha!");
    buildHotbar(); updateBattleUi(); refreshTop();
  });
  $("#btn-auto").addEventListener("click", () => {
    S.settings.auto = !S.settings.auto;
    $("#btn-auto").textContent = "🤖 Auto: " + (S.settings.auto ? "ligado" : "desligado");
    save();
  });
  $("#btn-speed").addEventListener("click", () => {
    S.settings.speed = S.settings.speed >= 3 ? 1 : S.settings.speed + 1;
    $("#btn-speed").textContent = "⏩ x" + S.settings.speed;
    save();
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (battle) return;
    const r = canvas.getBoundingClientRect();
    const wx = clamp((camera.x || 0) + (e.clientX - r.left), 50, WORLD.w - 50);
    const wy = clamp((camera.y || 0) + (e.clientY - r.top), 50, WORLD.h - 50);
    const nearNpc = NPCS.find((n) => Math.hypot(n.x - wx, n.y - wy) < 58);
    if (nearNpc && Math.hypot(nearNpc.x - S.player.x, nearNpc.y - S.player.y) < 105) { explore(); return; }
    if (!collides(wx, wy)) tapTarget = { x: wx, y: wy };
    else toast("🧭 Não dá para andar até aí: tem obstáculo no caminho.");
  });
  window.addEventListener("beforeunload", saveNow);
  document.addEventListener("visibilitychange", () => { if (document.hidden) saveNow(); });
  setInterval(save, 20000);
}

/* ---------- Laço principal ---------- */
let lastFrame = performance.now();
function loop(now) {
  const dt = clamp((now - lastFrame) / 1000, 0, 0.05);
  lastFrame = now;
  updateWorld(dt, now);
  updateBattle(dt);
  drawWorld(now);
  requestAnimationFrame(loop);
}
function init() {
  resize();
  setupJoystick();
  setupUi();
  checkMissionDay();
  refreshTop();
  companion = { x: S.player.x - 46, y: S.player.y + 26, dir: "right", phase: 0, movingPet: false };
  requestAnimationFrame(loop);
  if (!S.starterChosen) showStarterChoice();
  else {
    checkOffline();
    if (!S.tutorialDone) setTimeout(() => showTutorial(0), 600);
  }
}
document.addEventListener("DOMContentLoaded", init);
