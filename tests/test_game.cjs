const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
let fail = 0;
function check(name, ok) {
  console.log((ok ? 'ok' : 'FALHOU') + ' - ' + name);
  if (!ok) fail++;
}
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');

check('index carrega styles.css e app.js locais', html.includes('styles.css') && html.includes('app.js'));
check('sem CDN externo', !/https?:\/\/(cdn|unpkg|jsdelivr|fonts\.googleapis)/i.test(html + css + js));
check('autor Allan Miranda Mirandadeveloper', /Allan Miranda/.test(html + js + readme) && /Mirandadeveloper/.test(html + js + readme));
check('versao 1.1.0 visivel', /1\.1\.0/.test(html + js + readme));
check('canvas do mundo presente', /<canvas/i.test(html));
check('save localStorage', js.includes('localStorage'));
check('farm offline', /offline/i.test(js));
check('caçada offline tem rotas selecionáveis e estamina', js.includes('HUNT_ROUTES') && js.includes('HUNT_STAMINA_MAX') && js.includes('processOfflineHunt'));
check('assistente tem captura automática e poção', js.includes('helper-capture') && js.includes('helper-potion') && js.includes('autoCapture'));
check('shiny e IV', /shiny/i.test(js) && /IV|estrela/i.test(js));
check('evolucao com pedras', /evolu/i.test(js) && /pedra/i.test(js));
check('hotbar de golpes', /hotbar|golpe/i.test(js));
check('social simulado rotulado', /simulad/i.test(js));
check('sem nome copiado de franquia', !/pok[eé]mon|pikachu|charizard/i.test(js + html));
check('tutorial existe', fs.existsSync(path.join(root, 'docs/tutorial.md')));
check('licenca MIT existe', fs.existsSync(path.join(root, 'LICENSE')));
check('SECURITY existe', fs.existsSync(path.join(root, 'SECURITY.md')));
check('sprites anime 8 direcoes', js.includes('DIRS8') && js.includes('down-right') && js.includes('drawAnimePerson'));
check('tiles vivos e minimapa', js.includes('zonePalette') && js.includes('drawMinimap') && js.includes('grama alta'));
check('toque no mapa e corrida', js.includes('tapTarget') && js.includes('keys.shift'));
check('criatura segue trilha', js.includes('trail') && js.includes('companion.movingPet'));
check('npc passeia', js.includes('movingNpc') && js.includes('n.pause'));
check('changelog 1.1.0', fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').includes('[1.1.0]'));

if (fail) { console.error(fail + ' teste(s) falharam'); process.exit(1); }
console.log('Todos os testes passaram.');
