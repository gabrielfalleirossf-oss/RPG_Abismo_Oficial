const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(ROOT, 'racas-visuais-v89.js'), 'utf8');
const names = {
  Uchiha: 'uchiha-cenario-v80.png', Ghoul: 'ghoul-cenario-v76.png',
  Vampiro: 'vampiro-cenario-v77.png', Kitsune: 'kitsune-cenario-v77.png',
  Fada: 'fada-cenario-v77.png', Elfo: 'elfo-cenario-v77.png'
};
function style() { const values = new Map(); return { setProperty: (k, v) => values.set(k, v), removeProperty: k => values.delete(k), getPropertyValue: k => values.get(k) || '' }; }
function fixture(prefix = '', rpg = 'abismo') {
  const elements = new Map();
  const body = { dataset: { rpg }, style: style(), prepend: el => elements.set(el.id, el) };
  const document = {
    body, currentScript: { src: `https://site.example${prefix}/racas-visuais-v89.js?v=89` },
    getElementById: id => elements.get(id) || null,
    createElement: () => { const el = { style: style(), attributes: {}, setAttribute: (k, v) => { el.attributes[k] = v; }, remove: () => elements.delete(el.id) }; return el; }
  };
  const window = {};
  vm.runInNewContext(source, { window, document, URL });
  return { api: window.RPG_VISUAIS_RACIAIS, body, elements, window, document };
}
for (const prefix of ['', '/RPG_Abismo_Oficial']) {
  test(`all six backgrounds resolve existing assets under '${prefix || '/'}'`, () => {
    const { api, body, elements } = fixture(prefix);
    let previous;
    for (const [race, file] of Object.entries(names)) {
      api.aplicar({ raca: race });
      assert.equal(body.dataset.racaVisual, race.toLowerCase());
      assert.equal(elements.size, 1);
      const layer = elements.get('cenario-racial-v89');
      if (previous) assert.equal(layer, previous, 'one layer reused when race changes');
      previous = layer;
      const url = `https://site.example${prefix}/assets/${file}`;
      assert.equal(api.cenario(race), url);
      assert.equal(layer.style.getPropertyValue('--cenario-racial-v89'), `url("${url}")`);
      assert.equal(layer.attributes['aria-hidden'], 'true');
      assert.ok(fs.statSync(path.join(ROOT, 'assets', file)).size > 0);
    }
  });
  test(`zero-based stages 0–3 select exactly the four approved images under '${prefix || '/'}'`, () => {
    const { api } = fixture(prefix);
    for (let stage = 0; stage < 4; stage++) {
      const art = api.arteHabilidade({ origem_habilidade: 'racial', chave_racial: 'controle-kagune' }, { raca: 'Ghoul', etapa_raca: stage });
      assert.equal(art.quantidade, stage + 1);
      const file = `ghoul/expor-kagune/expor-kagune-${stage + 1}.webp`;
      assert.equal(art.url, `https://site.example${prefix}/assets/${file}`);
      assert.ok(fs.statSync(path.join(ROOT, 'assets', file)).size > 0);
      assert.ok(art.alt.includes(String(stage + 1)));
    }
  });
}
test('clears missing/unknown race without carrying the previous character background', () => {
  const { api, elements, body } = fixture();
  for (const raca of [null, '', 'Desconhecida', undefined]) {
    api.aplicar({ raca: 'Ghoul' }); api.aplicar({ raca });
    assert.equal(elements.size, 0); assert.equal(body.dataset.racaVisual, undefined);
    assert.equal(body.style.getPropertyValue('--raca-accent-v89'), '');
    assert.equal(body.style.getPropertyValue('--raca-rgb-v89'), '');
  }
});
test('normalizes accents, case and surrounding spaces', () => {
  const { api } = fixture();
  assert.equal(api.cenario(' Ghóul '), api.cenario('Ghoul'));
  assert.equal(api.cenario('FADA'), api.cenario('Fada'));
});
test('invalid stages remain bounded to a valid image', () => {
  const { api } = fixture(), h = { origem_habilidade: 'racial', chave_racial: 'controle-kagune' };
  for (const [stage, expected] of [[null, 1], [undefined, 1], ['bad', 1], [-50, 1], [90, 4], [Infinity, 1], ['2', 3], [1.8, 2]]) {
    assert.equal(api.arteHabilidade(h, { raca: 'Ghoul', etapa_raca: stage }).quantidade, expected);
  }
});
test('does not replace photos for common, copied or unrelated racial abilities', () => {
  const { api } = fixture(), p = { raca: 'Ghoul' };
  for (const h of [null, {}, { origem_habilidade: 'comum', chave_racial: 'controle-kagune' }, { origem_habilidade: 'copiada', chave_racial: 'controle-kagune' }, { origem_habilidade: 'racial', chave_racial: 'outra-habilidade' }]) assert.equal(api.arteHabilidade(h, p), null);
  assert.equal(api.arteHabilidade({ origem_habilidade: 'racial', chave_racial: 'controle-kagune' }, { raca: 'Uchiha' }), null);
});
test('does not apply Ghoul graphics to Marvel', () => {
  const { api, elements } = fixture('', 'marvel');
  api.aplicar({ raca: 'Ghoul' }); assert.equal(elements.size, 0);
  assert.equal(api.arteHabilidade({ origem_habilidade: 'racial', chave_racial: 'controle-kagune' }, { raca: 'Ghoul' }), null);
});
test('manual theme is not cleared by applying or removing a race', () => {
  const { api, body } = fixture(); body.dataset.temaFicha = 'roxo';
  api.aplicar({ raca: 'Ghoul' }); api.aplicar({ raca: null });
  assert.equal(body.dataset.temaFicha, 'roxo');
});
test('module can be loaded repeatedly without redefining the API', () => {
  const f = fixture(); vm.runInNewContext(source, { window: f.window, document: f.document, URL });
  assert.equal(f.api, f.window.RPG_VISUAIS_RACIAIS);
});
test('both Abismo pages load new module and cache-busted resource entrypoints', () => {
  for (const [file, script] of [['rpg/jogadores/ficha/index.html', 'personagem.js'], ['rpg/mestre/ficha/index.html', 'mestre-ficha-completa.js']]) {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.ok(text.includes('racas-visuais-v89.css?v=89'));
    assert.ok(text.includes('racas-visuais-v89.js?v=98'));
    assert.ok(text.includes(`${script}?v=${script==='personagem.js'?102:101}`));
    assert.ok(text.includes('vontade-humana-v92.js?v=101'));
    assert.ok(fs.readFileSync(path.join(ROOT, script), 'utf8').includes('ficha-recursos.js?v=101'));
  }
  for (const file of ['marvel/jogadores/ficha/index.html', 'marvel/mestre/ficha/index.html']) assert.ok(!fs.readFileSync(path.join(ROOT, file), 'utf8').includes('racas-visuais-v89'));
});
test('CSS uses fixed non-interactive background and uncropped 3:1 ability art', () => {
  const css = fs.readFileSync(path.join(ROOT, 'racas-visuais-v89.css'), 'utf8');
  assert.match(css, /position:\s*fixed/); assert.match(css, /pointer-events:\s*none/);
  assert.match(css, /aspect-ratio:\s*3\s*\/\s*1/); assert.match(css, /object-fit:\s*contain/);
  assert.ok(css.includes(':not([data-tema-ficha])'));
});
