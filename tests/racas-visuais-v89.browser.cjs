// Local-only integration tests. All authentication/database calls are mocked.
// Run with a static server at http://127.0.0.1:8765.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ORIGIN = 'http://127.0.0.1:8765';
const PREFIX = '/RPG_Abismo_Oficial';
const RACES = ['Uchiha', 'Ghoul', 'Vampiro', 'Kitsune', 'Fada', 'Elfo'];

async function fixture(browser, role, race = 'Ghoul', stage = 0, mobile = false, prefix = '') {
  const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1600, height: 1000 } });
  await context.addInitScript(({ role, race, stage }) => {
    window.__testPersonagem = {
      id: 'personagem-teste', usuario_id: 'usuario-teste', rpg: 'abismo', campanha: 'Testes',
      nome: 'Personagem de teste', origem: 'Nerd', raca: race, etapa_raca: stage,
      nivel: 1, experiencia: 0, pontos_atributo: 0,
      agilidade: 4, forca: 4, apt_magica: 3, presenca: 3, resistencia: 3,
      vida_atual: 15, vida_max: 15, energia_atual: 15, energia_max: 15,
      sanidade_atual: 100, sanidade_max: 100, defesa: 10, estado_racial: { kagune_ativa: false }
    };
    window.__testWrites = [];
    const habilidade = () => ({
      id: 'habilidade-teste', personagem_id: 'personagem-teste', nome: 'Expor Kagune',
      descricao: 'Exponha ou recolha as Kagunes.', origem_habilidade: 'racial',
      raca_origem: 'Ghoul', chave_racial: 'controle-kagune', categoria_magica: 'tecnica',
      tipo_uso: 'acao_reacao', duracao: 'Enquanto estiver exposta', recarga: 'Sem recarga',
      protegida: true, passiva: false, foto_path: null
    });
    function consulta(tabela) {
      const data = () => tabela === 'personagens' ? [{ ...window.__testPersonagem }] :
        tabela === 'habilidades_personagem' && window.__testPersonagem.raca === 'Ghoul' ? [habilidade()] : [];
      const q = {};
      for (const name of ['select', 'eq', 'neq', 'order', 'limit', 'in', 'or']) q[name] = () => q;
      for (const name of ['insert', 'update', 'delete']) q[name] = value => { window.__testWrites.push({ tabela, name, value }); return q; };
      q.maybeSingle = q.single = async () => ({ data: data()[0] || null, error: null });
      q.then = (resolve, reject) => Promise.resolve({ data: data(), error: null }).then(resolve, reject);
      return q;
    }
    const channel = () => { const c = { on: () => c, subscribe: () => c, unsubscribe: () => {} }; return c; };
    window.RPG_AUTH = {
      perfil: role, usuario: { id: 'usuario-teste', email: 'teste@example.invalid', user_metadata: { nome_exibicao: 'Teste' } },
      acesso: { nome_exibicao: 'Teste' },
      cliente: {
        from: consulta, channel, removeChannel: async () => {},
        rpc: async name => ({ data: name === 'nome_jogador_da_ficha' ? 'Teste' : null, error: null }),
        storage: { from: () => ({ createSignedUrl: async () => ({ data: null }), upload: async () => ({ error: null }) }) }
      }
    };
  }, { role, race, stage });
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) return route.fulfill({ status: 200, contentType: url.pathname.endsWith('.css') ? 'text/css' : 'text/javascript', body: '' });
    if (url.pathname.endsWith('/auth-guard.js')) return route.fulfill({ contentType: 'text/javascript', body: 'document.addEventListener("DOMContentLoaded",()=>document.querySelector(".pagina").hidden=false);' });
    if (url.pathname.endsWith('/supabase-config.js')) return route.fulfill({ contentType: 'text/javascript', body: '' });
    if (prefix && url.pathname.startsWith(prefix + '/')) {
      const local = new URL(url.href); local.pathname = local.pathname.slice(prefix.length);
      return route.fulfill({ response: await route.fetch({ url: local.href }) });
    }
    return route.continue();
  });
  const page = await context.newPage(), errors = [], failed = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
  const section = role === 'mestre' ? 'mestre' : 'jogadores';
  await page.goto(`${ORIGIN}${prefix}/rpg/${section}/ficha/index.html?id=personagem-teste&campanha=Testes`);
  await page.waitForSelector('#form-dados.dados-novos');
  await page.waitForSelector('#cenario-racial-v89');
  return { context, page, errors, failed };
}

async function update(page, values) {
  await page.evaluate(values => {
    Object.assign(window.__testPersonagem, values);
    window.dispatchEvent(new CustomEvent('rpg:ficha-atualizada', { detail: { id: 'personagem-teste', ...values } }));
  }, values);
}

async function checkScene(page, race, prefix = '') {
  const result = await page.evaluate(() => {
    const el = document.querySelector('#cenario-racial-v89'), style = getComputedStyle(el);
    return {
      race: document.body.dataset.racaVisual, count: document.querySelectorAll('#cenario-racial-v89').length,
      image: style.backgroundImage, position: style.position, pointer: style.pointerEvents,
      old: getComputedStyle(document.querySelector('.fundo')).display,
      url: window.RPG_VISUAIS_RACIAIS.cenario(window.__testPersonagem.raca)
    };
  });
  assert.equal(result.race, race.toLowerCase());
  assert.equal(result.count, 1); assert.equal(result.position, 'fixed');
  assert.equal(result.pointer, 'none'); assert.equal(result.old, 'none');
  assert.ok(result.image.includes(result.url));
  assert.equal(new URL(result.url).pathname.startsWith(`${prefix}/assets/`), true);
  const img = await page.evaluate(async url => {
    const image = new Image(); image.src = url;
    try { await image.decode(); return [image.naturalWidth, image.naturalHeight]; } catch { return [0, 0]; }
  }, result.url);
  assert.ok(img[0] > 0 && img[1] > 0, 'scene asset decodes');
}

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'], ...(process.env.BROWSER_EXECUTABLE_PATH ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH } : {}) });
  try {
    for (const role of ['jogador', 'mestre']) {
      const { context, page, errors, failed } = await fixture(browser, role);
      for (const race of RACES) { await update(page, { raca: race }); await checkScene(page, race); }
      await update(page, { raca: 'Ghoul', etapa_raca: 0 });
      await page.click('[data-aba="habilidades"]');
      for (let stage = 0; stage < 4; stage++) {
        await update(page, { etapa_raca: stage });
        const card = page.locator(`.habilidade-kagune-v89[data-kagunes="${stage + 1}"]`);
        await card.waitFor();
        await page.waitForFunction(n => {
          const img = document.querySelector(`.habilidade-kagune-v89[data-kagunes="${n}"] img`);
          return img?.complete && img.naturalWidth > 0;
        }, stage + 1);
        const image = card.locator('img');
        assert.match(await image.getAttribute('src'), new RegExp(`expor-kagune-${stage + 1}\\.webp$`));
        assert.equal(await image.evaluate(x => getComputedStyle(x).objectFit), 'contain');
        const box = await card.locator('.habilidade-arte-v85').boundingBox();
        assert.ok(Math.abs(box.width / box.height - 3) < 0.03);
      }
      await page.click('[data-aba="combate"]');
      await page.click('.dado-escolha[aria-label="Rolar um D20"]');
      await page.waitForFunction(() => /Total:/.test(document.querySelector('#resultado-dados').textContent));
      assert.equal(await page.locator('.reset-combate-mestre-v87').count(), role === 'mestre' ? 1 : 0);
      await page.evaluate(() => { document.body.dataset.temaFicha = 'roxo'; });
      await checkScene(page, 'Ghoul');
      await update(page, { raca: null });
      assert.equal(await page.locator('#cenario-racial-v89').count(), 0);
      assert.notEqual(await page.locator('.fundo').evaluate(x => getComputedStyle(x).display), 'none');
      await update(page, { raca: 'Ghoul' });
      await checkScene(page, 'Ghoul');
      assert.deepEqual(errors, []); assert.deepEqual(failed, []);
      assert.equal(await page.evaluate(() => window.__testWrites.some(x => x.tabela === 'personagens' || x.tabela === 'habilidades_personagem')), false);
      console.log(`PASS ${role}: six backgrounds, four stages, race/stage updates, dice, reset role, theme and cleanup`);
      await context.close();
    }
    const { context, page, errors, failed } = await fixture(browser, 'jogador', 'Ghoul', 3, true, PREFIX);
    await checkScene(page, 'Ghoul', PREFIX);
    await page.click('[data-aba="habilidades"]');
    await page.waitForFunction(() => document.querySelector('.habilidade-kagune-v89 img')?.naturalWidth > 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.equal(await page.locator('.habilidade-kagune-v89 img').evaluate(x => getComputedStyle(x).objectFit), 'contain');
    assert.deepEqual(errors, []); assert.deepEqual(failed, []);
    console.log('PASS mobile 390px + repository subpath: image/scene URLs, full illustration, no horizontal overflow');
    const helper = await page.evaluate(() => {
      const api = window.RPG_VISUAIS_RACIAIS, h = { origem_habilidade: 'racial', chave_racial: 'controle-kagune' };
      return {
        unknown: api.cenario('Unknown'),
        trimmed: api.cenario(' Ghoul ') === api.cenario('Ghoul'),
        negative: api.arteHabilidade(h, { raca: 'Ghoul', etapa_raca: -8 }).quantidade,
        invalid: api.arteHabilidade(h, { raca: 'Ghoul', etapa_raca: 'oops' }).quantidade,
        high: api.arteHabilidade(h, { raca: 'Ghoul', etapa_raca: 20 }).quantidade,
        common: api.arteHabilidade({ ...h, origem_habilidade: 'comum' }, { raca: 'Ghoul' }),
        other: api.arteHabilidade(h, { raca: 'Uchiha' })
      };
    });
    assert.deepEqual(helper, { unknown: '', trimmed: true, negative: 1, invalid: 1, high: 4, common: null, other: null });
    await page.evaluate(() => {
      document.body.dataset.rpg = 'marvel';
      window.__marvelResult = window.RPG_VISUAIS_RACIAIS.arteHabilidade({ origem_habilidade: 'racial', chave_racial: 'controle-kagune' }, { raca: 'Ghoul' });
    });
    assert.equal(await page.evaluate(() => window.__marvelResult), null);
    console.log('PASS guard cases: unknown race, invalid stages, common abilities and Marvel unchanged');
    await context.close();
    for (const file of ['rpg/jogadores/ficha/index.html', 'rpg/mestre/ficha/index.html']) {
      const text = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
      assert.match(text, /racas-visuais-v89\.js\?v=89/); assert.match(text, /racas-visuais-v89\.css\?v=89/);
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
