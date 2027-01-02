// UI test in a real browser: the tasks a person does, on a desktop and a phone, in every language.
//
//   npm run uitest                    all tests; exit code 1 when one fails
//   npm run uitest -- drag phone      only tests with these words in their name
//
// Every test starts in a clean browser profile and fails on a console error, a failed request, a text without translation or
// a page wider than the screen. Tests wait for something visible or for `data-ready` (calculated and measured), never for a
// fixed time. A failure leaves a screenshot in tools/out/uitest/.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { ROOT, startServer, startBrowser } from './server.mjs';
import { takeShard } from './pool.mjs';
import { photo } from './receiptocr.mjs';

const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const OUT = path.join(ROOT, 'tools/out/uitest');
const SIZES = { desktop: { viewport: { width: 1440, height: 900 } }, tablet: { viewport: { width: 768, height: 1024 } }, phone: { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' } };
const LANGUAGES = ['en', 'nl', 'sv'];
const books = Object.fromEntries(['nl', 'sv'].map((l) => {
  const { ui, designs, model, pages } = JSON.parse(fs.readFileSync(path.join(ROOT, `configurator/i18n/${l}.json`), 'utf8'));
  return [l, { ...model, ...designs, ...pages, ...ui }];
}));

/** @type {{ name: string, size: string, language: string, scheme: string, run: (u: any) => Promise<void> }[]} */
const tests = [];
const test = (name, run, { sizes = ['desktop', 'phone'], languages = ['en'], scheme = 'light' } = {}) => {
  for (const size of sizes) for (const language of languages) tests.push({ name: `${name} · ${size} · ${language}${scheme === 'dark' ? ' · dark' : ''}`, size, language, scheme, run });
};

/** What a test can do with the page. */
class User {
  constructor(page, basis, language, size) {
    Object.assign(this, { page, basis, language, size });
    /** text in the language of the test */
    this.t = (s) => (language === 'en' ? s : books[language][s] ?? assert.fail(`no ${language} text for "${s}"`));
  }

  async open(hash = '#coffeeTable', search = `?lang=${this.language}`) {
    await this.page.goto(`${this.basis}${search}${hash}`);
    await this.ready();
  }

  /** Calculated, shown and measured. */
  async ready() { await this.page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 }); }

  field(label) { return this.page.locator('#form').getByLabel(this.t(label), { exact: true }).and(this.page.locator('[id^="p_"]')); }
  button(name) { return this.page.getByRole('button', { name: this.t(name) }); }
  handle(name) { return this.page.locator('.handle').and(this.page.getByRole('slider', { name: this.t(name) })); }
  /** Chooses a design in the dialog of the head, by searching for its English name. */
  async choose(id) {
    await this.page.locator('#design').click();
    await this.page.locator(`#pick_${id}`).click();
  }
  design() { return this.page.locator('#design').getAttribute('data-id'); }
  /** The bar at the bottom of a phone; a wide screen has everything beside each other. @param {'model' | 'form' | 'results'} part */
  async part(part) { if (this.size === 'phone' || this.size === 'tablet') await this.page.locator(`.parts [data-part=${part}]`).click(); }
  /** The settings, when they are not there. */
  async form() { if (!await this.page.locator('#panel').isVisible()) await this.part('form'); }
  async tab(name) {
    if (this.size !== 'desktop') { await this.part(name === '3D' ? 'model' : 'results'); if (name === '3D') return; }
    await this.page.getByRole('tab', { name: name === '3D' ? name : this.t(name) }).click();
  }
  /** Something from the menu in the head. */
  async speak(code) { await this.page.locator('#menuBtn').click(); await this.page.locator('#language').selectOption(code); await this.page.waitForFunction((l) => document.documentElement.lang === l && document.body.dataset.ready, code); }
  title() { return this.page.locator('#partTitle'); }
  async fill(label, value) { await this.form(); const f = this.field(label); await f.fill(String(value)); await f.press('Tab'); await this.ready(); }
  link() { return this.page.evaluate(() => location.hash); }
  async linkHas(part, yes = true) { await this.page.waitForFunction(([p, y]) => location.hash.includes(p) === y, [part, yes]); }

  /** Clicks a part in the 3D model: tries points of the view until one with this name is hit. */
  async pick3d(x = 0.5, y = 0.45) {
    const b = await this.page.locator('#viewer').boundingBox();
    await this.page.mouse.click(b.x + b.width * x, b.y + b.height * y);
    await this.title().waitFor();
  }

  async noOverflow(where) {
    const [w, max] = await this.page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    assert.ok(w <= max, `${where}: page is ${w} px wide on a screen of ${max} px`);
    const [inside, room] = await this.page.locator('body').evaluate(() => { const p = document.querySelector('#panel'); return p ? [p.scrollWidth, p.clientWidth] : [0, 0]; });
    assert.ok(inside <= room, `${where}: content of the side panel is ${inside} px wide in ${room} px`);
  }

  async axe(where) {
    if (!await this.page.evaluate(() => 'axe' in window)) await this.page.evaluate(AXE);
    const bad = await this.page.evaluate(async () => {
      const r = await /** @type {any} */ (window).axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] });
      return r.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
    });
    assert.deepEqual(bad, [], `axe, ${where}`);
  }

  /** Clicks and waits for a file of this kind: the drawings come as several files, the last ones after the next click. */
  async download(selector, kind) {
    const [d] = await Promise.all([this.page.waitForEvent('download', (x) => x.suggestedFilename().endsWith(`.${kind}`)), this.page.locator(selector).click()]);
    return { name: d.suggestedFilename(), data: fs.readFileSync(await d.path()) };
  }
}

// ---------- every view, every language ----------
const TABS = [['3D', '#viewer canvas'], ['Drawings', '#pages .page svg'], ['Instructions', '#manual .page svg'], ['Cut list', '#saw table'], ['Shopping & costs', '#purchase table'], ['Assembly & checks', '#mounting li']];
async function tour(u) {
  await u.open();
  assert.equal(await u.page.locator('html').getAttribute('lang'), u.language);
  for (const [name, content] of TABS) {
    await u.tab(name);
    await u.page.locator(content).first().waitFor();
    await u.noOverflow(name);
    if (name !== 'Instructions') await u.axe(name);
  }
  await u.tab('3D');
  await u.pick3d();
  await u.noOverflow('picked part'); await u.axe('picked part');
}
test('all views', tour, { languages: LANGUAGES, sizes: ['desktop', 'phone'] });
test('all views', tour, { sizes: ['tablet'], languages: ['nl'] });
test('all views', tour, { scheme: 'dark', languages: ['sv'] });

test('gallery leads to a design', async (u) => {
  await u.page.goto(`${u.basis}../gallery/?lang=${u.language}`);
  await u.page.waitForFunction((l) => document.documentElement.lang === l, u.language);
  await u.noOverflow('gallery'); await u.axe('gallery');
  await u.page.getByRole('link', { name: u.t('Coffee table') }).first().click();
  await u.ready();
  assert.match(await u.link(), /^#coffeeTable/);
}, { languages: LANGUAGES, sizes: ['phone'] });

test('page for search engines leads to the design', async (u) => {
  for (const p of [{ en: '', nl: 'nl/', sv: 'sv/' }[u.language], { en: 'en/picnic-table/', nl: 'nl/picknicktafel/', sv: 'sv/picknickbord/' }[u.language]]) {
    await u.page.goto(`${u.basis}../${p}`);
    await u.noOverflow(p); await u.axe(p);
  }
  await u.page.getByRole('link', { name: u.t('Change the sizes in 3D') }).click();
  await u.ready();
  assert.match(await u.link(), /^#picnicTable/);
  assert.equal(await u.page.locator('html').getAttribute('lang'), u.language);
}, { languages: LANGUAGES });
test('page for search engines in the dark', async (u) => {
  await u.page.goto(`${u.basis}../nl/picknicktafel/`); await u.axe('dark page');
}, { scheme: 'dark', sizes: ['phone'] });
test('old links to the root still open their design', async (u) => {
  await u.page.goto(`${u.basis}../#picnicTable?v=2&length=2000`);
  await u.ready();
  assert.match(await u.link(), /^#picnicTable.*length=2000/);
}, { sizes: ['desktop'] });

// ---------- finding a design ----------
/** "kippen" finds the hen house and the run beside it, the hen house first; other designs may come to match too. */
const henHouseBeforeRun = async (found) => {
  const ids = await found.evaluateAll((l) => l.map((e) => e.dataset.id));
  const house = ids.indexOf('henHouse'), run = ids.indexOf('chickenRun');
  assert.ok(house >= 0 && run > house, `kippen: ${ids.join(', ')}`);
};
const options = (u) => u.page.locator('#designList [role=option]');
const search = (u) => u.page.getByRole('combobox', { name: u.t('Search designs') });
const focused = (locator) => locator.evaluate((e) => e === document.activeElement);

test('find a design: type, choose by keyboard, focus comes back', async (u) => {
  await u.open();
  await u.fill('Length', 1500);
  await u.page.locator('#design').focus(); await u.page.keyboard.press('Enter');
  assert.ok(await focused(search(u)), 'focus in the search box');
  assert.equal(await options(u).count(), await u.page.locator('#designList img').count());
  assert.equal(await u.page.locator('#designList [aria-selected=true]').getAttribute('data-id'), 'coffeeTable', 'starts at the design on the screen');
  await u.axe('choosing'); await u.noOverflow('choosing');
  await u.page.keyboard.press('Escape');
  assert.ok(await focused(u.page.locator('#design')), 'Escape: focus back on the button');
  assert.equal(await u.design(), 'coffeeTable');
  await u.page.keyboard.press('Enter');
  // Dutch and Swedish words on a page in any language
  await u.page.keyboard.type('kippen');
  await henHouseBeforeRun(options(u));
  await search(u).fill('badrumspall');
  assert.equal(await options(u).first().getAttribute('data-id'), 'bathroomStool');
  await search(u).fill('bank');
  const ids = await options(u).evaluateAll((l) => l.map((e) => e.dataset.id));
  await u.page.keyboard.press('ArrowDown'); await u.page.keyboard.press('ArrowDown'); await u.page.keyboard.press('ArrowUp');
  assert.equal(await search(u).getAttribute('aria-activedescendant'), `pick_${ids[1]}`);
  await u.page.waitForFunction((id) => /kr/.test(document.querySelector(`#pick_${id} .price`).textContent), ids[1]);
  await u.page.waitForFunction((id) => document.querySelector(`#pick_${id} img`).naturalWidth > 0, ids[1]);
  await u.axe('search results'); await u.noOverflow('search results');
  await u.page.keyboard.press('Enter'); await u.ready();
  assert.equal(await u.design(), ids[1]);
  await u.linkHas(`#${ids[1]}`);
  assert.ok(await focused(u.page.locator('#design')), 'focus back on the button');
  assert.ok(await u.button('Undo').isDisabled(), 'another design starts clean');
  assert.equal(await u.page.locator('#notice .message').count(), 1, 'the changed design before is one click away');
}, { languages: LANGUAGES });

test('find a design: nothing found, category, Ctrl+Z stays in the box', async (u) => {
  await u.open();
  await u.fill('Length', 1500);
  await u.page.locator('#design').click();
  await search(u).fill('qqqq');
  assert.equal(await options(u).count(), 0);
  assert.equal(await search(u).getAttribute('aria-expanded'), 'false');
  assert.ok((await u.page.locator('#designEmpty').innerText()).includes('qqqq'));
  await u.axe('nothing found'); await u.noOverflow('nothing found');
  await u.page.keyboard.press('Control+z');   // undoes the typing, not the design (checked at the end)
  await search(u).fill('qqqq');
  await u.page.getByRole('button', { name: u.t('Show all designs') }).click();
  assert.ok(await options(u).count() > 100);
  await u.page.locator('#designCategory').selectOption('Animals');
  assert.equal(await u.page.locator('#designList [role=group]').count(), 1);
  assert.ok(await options(u).count() < 100, 'only the designs of the category');
  await search(u).fill('schutting');
  assert.equal(await options(u).count(), 0, 'the category and the words together');
  await u.page.keyboard.press('Escape');
  assert.ok(await u.page.locator('#designDialog').isVisible(), 'the first Escape only empties the box');
  assert.equal(await search(u).inputValue(), '');
  await u.page.keyboard.press('Escape');
  assert.equal(await u.page.locator('#designDialog').isVisible(), false);
  assert.equal(await u.field('Length').inputValue(), '1500', 'nothing changed');
}, { languages: ['en', 'sv'] });

test('find a design: names follow the language', async (u) => {
  await u.open();
  await u.speak('nl');
  assert.equal((await u.page.locator('#design span').innerText()).trim(), 'Salontafel');
  await u.page.locator('#design').click();
  await u.page.getByRole('combobox', { name: 'Ontwerpen zoeken' }).fill('bastu');
  assert.match(await options(u).first().innerText(), /Sauna/);
}, { sizes: ['desktop'] });

const cards = (u) => u.page.locator('.card:visible');
const openGallery = async (u, query = '') => {
  await u.page.goto(`${u.basis}../gallery/?lang=${u.language}${query}`);
  await u.page.locator('#count', { hasText: /\d/ }).waitFor();
};

test('gallery: search and filters, kept in the address', async (u) => {
  await openGallery(u);
  const all = await cards(u).count();
  await u.page.locator('#q').fill('kippen');
  await henHouseBeforeRun(cards(u));
  await u.page.locator('#q').fill('bank');
  await u.page.locator('#price').selectOption('0-1000');
  await u.page.locator('#place').selectOption('out');
  const n = await cards(u).count();
  assert.ok(n > 0 && n < all);
  assert.equal(await u.page.locator('#count').innerText(), u.t('{n} of {total} designs').replace('{n}', n).replace('{total}', all));
  assert.match(u.page.url(), /q=bank&price=0-1000&place=out/);
  for (const fact of await u.page.locator('.card:visible .fact').all()) assert.equal(await fact.getAttribute('data-outside'), '');
  await u.noOverflow('filtered gallery'); await u.axe('filtered gallery');
  await u.page.reload(); await u.page.locator('#count', { hasText: /\d/ }).waitFor();
  assert.equal(await u.page.locator('#q').inputValue(), 'bank');
  assert.equal(await cards(u).count(), n, 'a shared address shows the same');
  await u.page.locator('#clear').focus(); await u.page.keyboard.press('Enter');
  assert.equal(await cards(u).count(), all);
  assert.ok(await focused(u.page.locator('#q')));
  assert.doesNotMatch(u.page.url(), /q=|price=|place=/);
  await u.page.locator('#weld').selectOption('yes');
  const welded = await cards(u).count();
  for (const fact of await u.page.locator('.card:visible .fact').all()) assert.match(await fact.innerText(), new RegExp(u.t('welding needed')));
  await u.page.locator('#weld').selectOption('no');
  assert.equal(await cards(u).count(), all - welded);
  await u.page.locator('#clear').click();
  await u.page.locator('#cat').selectOption('animals');
  assert.equal(await u.page.locator('h2:visible').count(), 1);
  await u.page.locator('#q').fill('schutting');
  assert.equal(await cards(u).count(), 0);
  await u.axe('nothing in the gallery'); await u.noOverflow('nothing in the gallery');
  await u.page.getByRole('button', { name: u.t('Clear the filters') }).click();
  assert.equal(await cards(u).first().getAttribute('data-id'), 'fence');
  await u.page.locator('#q').fill('qqqq');
  await u.page.getByRole('button', { name: u.t('Show all designs') }).click();
  assert.equal(await cards(u).count(), all);
}, { languages: LANGUAGES });

test('gallery without JavaScript shows every design', async (u) => {
  const context = await u.page.context().browser().newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${u.basis}../gallery/?q=bank`);
  assert.equal(await page.locator('.card:visible').count(), Number(await page.locator('#intro').getAttribute('data-n')));
  assert.equal(await page.locator('.filters').isVisible(), false);
  await context.close();
}, { sizes: ['desktop'] });

test('find a design and filter on a narrow phone', async (u) => {
  await u.page.setViewportSize({ width: 360, height: 640 });
  await u.open();
  await u.noOverflow('head');
  await u.page.locator('#design').click();
  await search(u).fill('tunnel');
  await u.noOverflow('choosing'); await u.axe('choosing');
  const box = await u.page.locator('#designDialog').boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 360 && box.height <= 640);
  await openGallery(u, '&cat=decks-fences-paths');
  await u.noOverflow('gallery'); await u.axe('gallery');
}, { sizes: ['phone'], languages: LANGUAGES, scheme: 'dark' });

// ---------- changing a design ----------
test('type a length: model, price and link follow', async (u) => {
  await u.open();
  const price = await u.page.locator('#total').innerText();
  await u.fill('Length', 1500);
  await u.linkHas('length=1500');
  assert.notEqual(await u.page.locator('#total').innerText(), price);
  await u.tab('3D'); assert.equal(await u.handle('Length').getAttribute('aria-valuenow'), '1500'); await u.form();
  await u.page.locator('.field[data-param="length"] .standard').click();
  await u.linkHas('length', false);
}, { languages: ['en', 'nl'] });

test('drag the length: grows live, one undo step', async (u) => {
  await u.open();
  const h = u.handle('Length'), b = await h.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  await u.page.mouse.move(x, y); await u.page.mouse.down();
  await u.page.mouse.move(x + 10, y + 4, { steps: 3 }); await u.page.mouse.move(x + 24, y + 10, { steps: 4 });
  const during = Number(await h.getAttribute('aria-valuenow'));
  await u.page.waitForFunction(() => Number(document.querySelector('[data-handle=length]').getAttribute('aria-valuenow')) > 1100);
  await u.page.mouse.up(); await u.ready();
  const after = Number(await u.field('Length').inputValue());
  assert.ok(after > 1100 && after >= during, `length ${after}`);
  await u.form(); await u.button('Undo').click(); await u.ready();
  assert.equal(await u.field('Length').inputValue(), '1100');
  assert.ok(await u.button('Undo').isDisabled(), 'the whole drag is one step');
  await u.form(); await u.button('Redo').click(); await u.ready();
  assert.equal(await u.field('Length').inputValue(), String(after));
});

test('pick a leg in the list, make it thicker, back', async (u) => {
  await u.open(); await u.form();
  await u.page.locator('#partsBlock summary').click();
  const row = u.page.locator('#partsList button', { hasText: u.t('Leg') }).first();
  await row.click();
  assert.equal(await u.title().innerText(), u.t('Leg'));
  assert.ok(await u.title().evaluate((e) => e === document.activeElement), 'focus on the title');
  const facts = await u.page.locator('#partFacts').innerText();
  await u.page.locator('#p_leg').selectOption('95x95'); await u.ready();
  assert.notEqual(await u.page.locator('#partFacts').innerText(), facts);
  assert.equal(await u.page.locator('#p_leg').isVisible(), true);
  assert.equal(await u.page.locator('#p_topGap').isVisible(), false, 'settings of other parts are out of sight');
  await u.button('Whole design').click();
  assert.ok(await row.evaluate((e) => e === document.activeElement), 'focus back on the row');
  assert.equal(await u.field('Length').isVisible(), true);
}, { languages: LANGUAGES });

test('pick on the drawing: also picked in 3D and in the panel', async (u) => {
  await u.open();
  await u.tab('Drawings');
  await u.page.locator('#pages [data-part]').last().waitFor();
  await u.page.locator('#pages .page').first().locator('[data-part]').first().dispatchEvent('click');
  const name = await u.title().innerText();
  await u.page.locator('#pages .page').first().evaluate((e) => e.parentElement.dispatchEvent(new MouseEvent('click', { bubbles: true })));   // beside the parts: nothing happens
  assert.ok(await u.page.locator('#pages .picked').count() > 0);
  await u.tab('3D');
  assert.equal(await u.title().innerText(), name);
  await u.pick3d();
  assert.ok((await u.title().innerText()).length > 2);
});

test('everything with the keyboard', async (u) => {
  await u.open();
  await u.page.locator('#viewer').focus();
  await u.page.keyboard.press('PageDown');
  const first = await u.title().innerText();
  assert.match(await u.page.locator('#say').innerText(), new RegExp(first));
  await u.page.keyboard.press('PageDown');
  assert.notEqual(await u.title().innerText(), first);
  await u.page.keyboard.press('PageUp');
  assert.equal(await u.title().innerText(), first);
  await u.page.keyboard.press('Enter');
  assert.ok(await u.title().evaluate((e) => e === document.activeElement));
  await u.page.keyboard.press('Escape');
  assert.equal(await u.page.locator('#partView').isVisible(), false);
  assert.ok(await u.page.locator('#viewer').evaluate((e) => e === document.activeElement));
  const h = u.handle('Height'); await h.focus();
  await u.page.keyboard.press('ArrowUp'); await u.page.keyboard.press('Shift+ArrowUp'); await u.ready();
  assert.equal(await h.getAttribute('aria-valuenow'), '530');
  assert.equal(await u.field('Height').inputValue(), '530');
  await u.page.keyboard.press('Control+z'); await u.ready();
  assert.equal(await u.field('Height').inputValue(), '430');
  await u.page.getByRole('tab', { name: '3D' }).focus();
  await u.page.keyboard.press('ArrowRight');
  await u.page.locator('#pages .page svg').first().waitFor();
}, { sizes: ['desktop'] });

test('typing goes on while the design changes', async (u) => {
  await u.open();
  await u.field('Length').focus(); await u.field('Length').fill('1300'); await u.page.keyboard.press('Tab');
  const at = await u.page.evaluate(() => document.activeElement.outerHTML);
  await u.ready();
  assert.equal(await u.page.evaluate(() => document.activeElement.outerHTML), at, 'the focus stays');
}, { sizes: ['desktop'] });

test('the shadow follows every change of the model', async (u) => {
  await u.open();
  // turning does not draw the shadow again; after a change the picture has to be the same as with a fresh shadow
  await u.page.evaluate(async () => {
    const { Viewer } = await import(new URL('js/output/viewer3d.js', location.href).href), draw = Viewer.prototype.draw;
    Viewer.prototype.draw = function () { /** @type {any} */ (window).viewer = this; draw.call(this); };
  });
  const fresh = async (what) => {
    await u.page.waitForFunction(() => 'viewer' in window);
    const same = await u.page.evaluate(() => {
      const v = /** @type {any} */ (window).viewer, png = () => { v.draw(); return v.renderer.domElement.toDataURL(); }, shown = png();
      v.renderer.shadowMap.needsUpdate = true;
      return shown === png();
    });
    assert.ok(same, `old shadow after: ${what}`);
  };
  await u.fill('Length', 1500); await fresh('a size change');
  const b = await u.page.locator('#viewer').boundingBox();
  await u.page.mouse.move(b.x + b.width / 2, b.y + 40); await u.page.mouse.down(); await u.page.mouse.move(b.x + b.width / 2 + 90, b.y + 60, { steps: 4 }); await u.page.mouse.up();
  await fresh('turning');
  await u.page.locator('#explode').fill('0.5'); await fresh('exploded view');
  await u.page.locator('#explode').fill('0'); await fresh('assembled again');
  await u.pick3d(); await fresh('a picked part');
  await u.button('Whole design').click();
  await u.choose('nightstand'); await u.ready(); await fresh('another design');
}, { sizes: ['desktop'] });

test('a phone: a design chosen and made longer in the settings is whole in the model after that', async (u) => {
  await u.open(); const at = () => u.page.evaluate(() => /** @type {any} */ (window).viewer.camera.position.distanceTo(/** @type {any} */ (window).viewer.centreOf));
  await u.page.evaluate(async () => { const { Viewer } = await import(new URL('js/output/viewer3d.js', location.href).href), draw = Viewer.prototype.draw; Viewer.prototype.draw = function () { /** @type {any} */ (window).viewer = this; draw.call(this); }; });
  await u.part('form'); await u.choose('gardenBench'); await u.ready(); await u.part('form'); await u.fill('Length', 2000); await u.part('model');
  await u.page.waitForFunction(() => /** @type {any} */ (window).viewer?.camera.aspect < 0.9); const far = await at();
  await u.page.locator('#resetView').click(); assert.ok(Math.abs(far - await at()) < far * 0.02, 'as Reset view shows it');
}, { sizes: ['phone'] });
test('a phone: back from a part, the focus is on something that shows', async (u) => {
  await u.open(); await u.form(); await u.page.locator('#partsBlock summary').click(); await u.page.locator('#partsList button').first().click(); await u.part('model'); await u.button('Whole design').click();
  assert.ok(await u.page.evaluate(() => document.activeElement !== document.body && document.activeElement.getClientRects().length > 0));
}, { sizes: ['phone'] });

/** With a device that can do augmented reality, played by tools/fakexr.js: put down, turned, lined up, on the table, and away again. */
const inAr = async (u) => {
  const { page } = u, panel = page.locator('#ar'), fake = (f) => page.evaluate(f), t = (k) => u.t(k);
  const hint = (k) => panel.locator('p[role=status]').filter({ hasText: t(k) }).waitFor({ timeout: 20000 }), press = (k) => panel.getByRole('button', { name: t(k), exact: true }).click();
  const shot = async (n) => { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `ar-${n}.png`) }); }, PLACED = 'Drag to move it, turn it with two fingers.';
  await page.addInitScript({ path: path.join(ROOT, 'tools/fakexr.js') });
  for (const id of ['coffeeTable', 'carport']) {
    await u.open(`#${id}`); await u.tab('3D'); await page.locator('#arOpen').click();
    await hint('The lines show where it comes. Tap to put it down; you can still move it after that.');
    await fake(() => { window.fakeXr.aim = [0, -4]; }); await page.waitForTimeout(300); await fake(() => window.fakeXr.tap()); await hint(PLACED); await shot(`${id}-real`);
    await fake(() => window.fakeXr.drag([[0, -4], [1, -4]], [[0, -4], [0.8, -3.4]])); await press('Undo');
    await fake(() => { window.fakeXr.aim = [0, -2.5]; }); await press('On the table'); await hint('Aim at a table or the floor and tap to put it there.'); await page.waitForTimeout(300); await fake(() => window.fakeXr.tap());
    await hint('Drag to move it; with two fingers you turn it and change its size.'); await shot(`${id}-table`);
    await press('Stop'); await panel.waitFor({ state: 'detached' });
    await page.locator('#arOpen').click(); await panel.waitFor(); await press('Stop'); await panel.waitFor({ state: 'detached' });   // once more
  }
};
test('augmented reality: put down, turned, on the table, and away again', inAr, { sizes: ['phone'], languages: LANGUAGES });
test('augmented reality: a device without it says which can', async (u) => {
  await u.page.addInitScript(() => Object.defineProperty(navigator, 'xr', { configurable: true, value: undefined })); await u.open(); await u.tab('3D'); await u.page.locator('#arOpen').click();
  await u.page.locator('.tell').getByText(u.t('iPhone or iPad: Safari.')).waitFor(); await u.axe('no augmented reality'); await u.page.locator('.tell .primary').click(); await u.page.locator('.tell').waitFor({ state: 'detached' });
});
test('a phone: one part at a time, and the settings have the whole screen', async (u) => {
  await u.open(); const high = async (id) => (await u.page.locator(id).boundingBox())?.height ?? 0, all = u.page.viewportSize().height;
  assert.ok(await high('#viewer') > all * 0.5, 'the model is large'); assert.equal(await u.page.locator('#panel').isVisible(), false);
  const b = await u.page.locator('#arOpen').boundingBox(); assert.ok(b.x >= 0 && b.x + b.width <= u.page.viewportSize().width, 'the button for augmented reality is on the screen');
  await u.page.locator('#undoHere').waitFor({ state: 'hidden' });
  const h = u.handle('Length'); await h.focus(); await u.page.keyboard.press('ArrowUp'); await u.ready(); await u.page.locator('#undoHere').click(); await u.ready(); assert.equal(await u.field('Length').inputValue(), '1100', 'undo on the model');
  await u.part('form'); assert.ok(await high('#panel') > all * 0.7, 'the settings are large'); assert.equal(await u.page.locator('#viewer').isVisible(), false); assert.ok(await u.page.locator('#status').isVisible() && await u.page.locator('#total').isVisible(), 'the check and the price stay'); await u.axe('settings'); await u.noOverflow('settings');
  await u.part('results'); await u.tab('Shopping & costs'); await u.noOverflow('results');
  const row = await u.page.locator('#purchase tr td:last-child').first().boundingBox(); assert.ok(row.x + row.width <= u.page.viewportSize().width, 'the price of a line is on the screen');
  await u.part('form'); await u.part('results'); assert.ok(await u.page.locator('#purchase').isVisible(), 'the result that was open'); await u.part('model'); await u.pick3d(); await u.part('results'); assert.equal(await u.page.locator('#panel').isVisible(), false, 'a picked part does not take half of a list');
  await u.page.locator('#menuBtn').click(); await u.axe('menu'); await u.page.locator('#install').click(); await u.page.locator('.tell').waitFor(); await u.axe('install'); await u.page.locator('.tell .primary').click(); await u.page.waitForFunction(() => document.activeElement?.id === 'menuBtn');
}, { sizes: ['phone'], languages: LANGUAGES });

test('choose by picture', async (u) => {
  await u.open('#carport'); await u.form();
  const pictures = u.page.locator('.field[data-param="lShape"] .pictures button');
  assert.equal(await pictures.count(), 3);
  assert.equal(await u.page.locator('#p_lWidth').isVisible(), false, 'the wing has no size without a wing');
  await pictures.nth(1).click(); await u.ready();
  await u.linkHas('lShape=left');
  assert.equal(await u.page.locator('#p_lShape').inputValue(), 'left');
  assert.equal(await u.page.locator('#p_lWidth').isVisible(), true);
});

test('more options stay open and say what differs', async (u) => {
  await u.open(); await u.form();
  const more = u.page.locator('details.more').last();
  assert.equal(await u.page.locator('#p_topRipping').isVisible(), false);
  await more.locator('summary').click();
  await u.page.locator('#p_topRipping').click(); await u.ready();
  assert.match(await more.locator('summary').innerText(), /1 changed/);
  assert.equal(await u.page.locator('#p_topRipping').isVisible(), true);
});

// ---------- keeping and sharing ----------
test('reload keeps design, settings, offcuts and language', async (u) => {
  await u.open('#nightstand');
  await u.fill('Height', 600);
  await u.form(); await u.page.locator('#stockBlock summary').click();
  await u.page.locator('#stock').fill('45x95 1200, 800'); await u.ready();
  await u.linkHas('height=600');
  await u.page.goto(u.page.url().replace(/\?lang=\w+/, '')); await u.ready();
  assert.equal(await u.page.locator('html').getAttribute('lang'), u.language);
  assert.equal(await u.design(), 'nightstand');
  assert.equal(await u.field('Height').inputValue(), '600');
  assert.equal(await u.page.locator('#stock').inputValue(), '45x95 1200, 800');
}, { languages: ['sv'] });

/** Everything the stock dialogs show when they have just opened. */
const stockDialog = async (u, id) => { await u.page.locator(`#${id}[open]`).waitFor(); await u.noOverflow(id); await u.axe(id); const [w, room] = await u.page.locator(`#${id}`).evaluate((d) => [d.scrollWidth, d.clientWidth]); assert.ok(w <= room, `${id}: ${w} px wide in ${room} px`); };

test('stock: add, the cutting plan uses it, made, offcuts back, undo', async (u) => {
  await u.open('#nightstand');
  const total = () => u.page.locator('#total').innerText(), empty = await total();
  await u.form(); await u.page.locator('#stockBlock summary').click(); await u.page.locator('#stockOpen').click();
  await stockDialog(u, 'stockDialog');
  await u.page.locator('#stockAdd summary').click();
  const form = u.page.locator('.stockForm'), put = async (fields) => { for (const [k, v] of Object.entries(fields)) await form.locator(`[name=${k}]`).fill(v); await form.locator('button').click(); };
  await put({ size: '45x45', length: '2400', count: '2' });
  await form.locator('[name=kind]').selectOption('finish'); await form.locator('[name=id]').selectOption('sandpaper'); await put({ count: '25' });
  await u.axe('stock with the form open'); await u.ready();
  assert.equal(await u.page.locator('#stockList li').count(), 2);
  assert.equal(await u.page.locator('#stock').inputValue(), '45x45 2400, 2400');
  await u.page.waitForFunction((e) => /** @type {HTMLElement} */ (document.querySelector('#total')).innerText !== e, empty);
  await u.page.keyboard.press('Escape');
  await u.tab('Cut list'); assert.ok(await u.page.locator('#saw .stick.stock').count(), 'a board from the stock in the cutting plan');
  await u.tab('Shopping & costs'); await u.page.locator('#stockMade').click();
  await stockDialog(u, 'builtDialog');
  assert.ok(await u.page.locator('#builtDialog [data-out]').count() >= 2);
  await u.page.locator('#bookBuilt').click(); await u.ready();
  const after = await u.page.locator('#stock').inputValue();
  assert.ok(!after.includes('45x45 2400, 2400'), after);
  await u.page.locator('#stockMade').click();
  await u.page.locator('#builtDialog .message.warning').waitFor();   // booked before
  await u.page.keyboard.press('Escape');
  await u.page.reload(); await u.ready();
  assert.equal(await u.page.locator('#stock').inputValue(), after, 'kept');
  await u.form();
  await u.page.locator('#stockOpen').click(); await u.page.locator('#stockLog summary').click();
  await u.page.locator('#stockLog [data-do=undo]').first().click();
  await u.page.locator('#stockLog li.done').waitFor(); await u.ready();
  assert.equal(await u.page.locator('#stock').inputValue(), '45x45 2400, 2400');
  const { data } = await u.download('#stockDialog [data-do=save]', 'json');
  await u.page.locator('#stockDialog input[type=file]').setInputFiles({ name: 'stock.json', mimeType: 'application/json', buffer: data });
  await u.page.getByText(u.t('Everything in the file was here already.')).waitFor();
}, { languages: ['nl'] });
test('stock: glue in litres, metres are refused, and what another tab adds while typing stays', async (u) => {
  await u.open('#nightstand');
  await u.form(); await u.page.locator('#stockBlock summary').click(); await u.page.locator('#stockOpen').click();
  await u.page.locator('#stockAdd summary').click();
  const form = u.page.locator('.stockForm');
  await form.locator('[name=kind]').selectOption('hardware');
  assert.match(await form.innerText(), new RegExp(u.t('Number')));
  await form.locator('[name=name]').fill(u.t('Indoor wood glue'));
  assert.match(await form.innerText(), new RegExp(u.t('Litres'))); assert.equal(await form.locator('[name=count]').inputValue(), '0.75', 'one bottle');
  await form.locator('[name=count]').fill('0.1'); await form.locator('button').click();
  assert.equal(await u.page.locator('#stockList input[type=number]').inputValue(), '0.1');
  await u.page.keyboard.press('Escape');
  const box = u.page.locator('#stock');
  await box.fill('45x95 2.4, 1200'); assert.equal(await u.page.locator('.tooShort').first().innerText(), '');
  await box.blur(); assert.match(await u.page.locator('.tooShort').first().innerText(), /2\.4/); await u.noOverflow('the warning');
  await box.click();   // the box has the focus and keeps its text
  const tab = await u.page.context().newPage(); await tab.goto(u.page.url()); await tab.waitForFunction(() => document.body.dataset.ready);
  const second = tab.locator('#stock'); if (!await tab.locator('#panel').isVisible()) await tab.locator('.parts [data-part=form]').click(); if (!await second.isVisible()) await tab.locator('#stockBlock summary').click();
  await second.fill('45x95 2.4, 1200\n45x145 5400'); await second.blur(); await tab.close();
  await box.fill('45x95 1200, 900'); await box.blur(); await u.ready();
  assert.equal(await box.inputValue(), '45x95 1200, 900\n45x145 5400');
}, { languages: ['nl'] });
test('stock: dark', async (u) => { await u.open(); await u.form(); await u.page.locator('#stockBlock summary').click(); await u.page.locator('#stock').fill('45x95 2400'); await u.page.locator('#stockOpen').click(); await stockDialog(u, 'stockDialog'); }, { scheme: 'dark', sizes: ['phone'] });

test('what can I make from my timber', async (u) => {
  await u.open();
  await u.page.locator('#design').click(); await u.page.locator('#designFind').click();
  await stockDialog(u, 'finderDialog');
  const ready = () => u.page.waitForFunction(() => document.querySelector('#finderList')?.getAttribute('aria-busy') === 'false' && document.querySelector('#finderList li'));
  await u.page.locator('#finderStock').fill('45x95 3600, 3600, 2400, 2400, 1200\n22x95 3000, 3000, 3000'); await ready();
  const ids = await u.page.locator('#finderList [data-id]').evaluateAll((l) => l.map((x) => x.dataset.id));
  assert.ok(ids.length > 6, ids.join());
  await stockDialog(u, 'finderDialog');
  await u.page.locator('#finderList [data-id]').first().click();
  await u.page.waitForFunction((id) => document.body.dataset.ready === id, ids[0]);
  await u.tab('Cut list'); assert.equal(await u.page.locator('#saw .stick:not(.stock)').count(), 0, 'nothing to buy, as it said');
}, { languages: LANGUAGES });
test('what can I make: dark', async (u) => { await u.open(); await u.form(); await u.page.locator('#stockBlock summary').click(); await u.page.locator('#stockFind').click(); await u.page.locator('#finderStock').fill('45x145 4200, 4200'); await u.page.locator('#finderList li').first().waitFor(); await stockDialog(u, 'finderDialog'); }, { scheme: 'dark', sizes: ['phone'] });

test('matching furniture: one style on this design and on a set', async (u) => {
  await u.open('#sideTable');
  const openIt = async () => { await u.form(); await u.page.locator('#matching').click(); await stockDialog(u, 'styleDialog'); };
  await openIt();
  assert.equal(await u.page.locator('#style_leg').inputValue(), '45x45', 'starts with the style of this design');
  await u.page.locator('#style_leg').selectOption('70x70'); await u.page.locator('#style_pulls').selectOption('wood');
  await u.page.locator('#styleDialog [data-do=use]').click(); await u.ready();
  await u.linkHas('leg=70x70');
  await u.form(); await u.page.locator('#undo').click(); await u.ready();
  assert.ok(!u.page.url().includes('leg=') || (await u.page.locator('#p_leg').inputValue()) === '45x45', 'one step back');
  await openIt();
  assert.equal(await u.page.locator('#style_leg').inputValue(), '70x70', 'kept');
  for (const id of ['diningTable', 'sideboard']) await u.page.locator(`#styleDialog .pieces input[value=${id}]`).check();
  await u.page.locator('#styleDialog [data-do=set]').click();
  await u.page.locator('#projectDialog[open] #projectList li').nth(1).waitFor();
  assert.equal(await u.page.locator('#projectList li').count(), 2);
  await stockDialog(u, 'projectDialog');
  await u.page.locator('#projectList .projectOpen').filter({ hasText: u.language === 'nl' ? /dressoir/i : u.language === 'sv' ? /sideboard|skänk/i : /sideboard/i }).click(); await u.ready();
  assert.equal(await u.page.locator('#p_pulls').inputValue(), 'wood');
}, { languages: LANGUAGES });
test('matching furniture: dark', async (u) => { await u.open(); await u.form(); await u.page.locator('#matching').click(); await stockDialog(u, 'styleDialog'); }, { scheme: 'dark', sizes: ['phone'] });

test('a link of the Dutch version opens the same design', async (u) => {
  await u.open('#salontafel?lengte=1400&hoogte=450');
  assert.equal(await u.field('Length').inputValue(), '1400');
  assert.equal(await u.field('Height').inputValue(), '450');
  await u.linkHas('#coffeeTable?v=2');
});

test('another design starts clean', async (u) => {
  await u.open(); await u.pick3d();
  await u.choose('gardenBench'); await u.ready();
  assert.equal(await u.page.locator('#partView').isVisible(), false);
  await u.form(); assert.ok(await u.button('Undo').isDisabled());
  assert.match(await u.link(), /^#gardenBench/);
});

test('downloads are complete and without highlight', async (u) => {
  await u.open();
  const plain = await u.download('#dlGlb', 'glb');
  await u.pick3d();
  const glb = await u.download('#dlGlb', 'glb');
  assert.equal(glb.data.subarray(0, 4).toString(), 'glTF');
  assert.equal(glb.data.length, plain.data.length, 'the picked part does not show in the export');
  assert.equal((await u.download('#dlPng', 'png')).data.subarray(1, 4).toString(), 'PNG');
  assert.match((await u.download('#dlObj', 'obj')).data.toString(), /^v /m);
  await u.tab('Drawings');
  const svg = (await u.download('#dlSvg', 'svg')).data.toString();
  assert.match(svg, /^<svg/); assert.doesNotMatch(svg, /data-part|picked/);
  await u.tab('Cut list');
  const csv = (await u.download('#dlSaw', 'csv')).data.toString();
  assert.match(csv, /Top board/); assert.ok(csv.split('\n').length > 8);
  await u.tab('Shopping & costs');
  const list = await u.download('#dlPurchase', 'csv');
  assert.match(list.name, /shopping-list/); assert.ok(list.data.length > 200);
}, { sizes: ['desktop'] });

// ---------- projects ----------
const dialog = (u) => u.page.locator('#projectDialog');
const rows = (u) => u.page.locator('#projectList li');
const doIn = (u, what, i = 0) => rows(u).nth(i).locator(`[data-do="${what}"]`);
async function saveAs(u, name) {
  await u.page.locator('#projects').click();
  await u.page.locator('#newName').fill(name); await u.page.locator('#newName').press('Enter');
  await rows(u).filter({ hasText: name }).waitFor();
}
/** The length in the one project that is saved. */
const savedLength = (u, n) => u.page.waitForFunction((x) => Object.keys(localStorage).some((k) => k.startsWith('buildplans.project.') && JSON.parse(localStorage[k]).link.includes(`length=${x}&`)), String(n));

test('projects: save, change, reload, another one, open again', async (u) => {
  await u.open();
  await u.fill('Length', 1500);
  await saveAs(u, 'Table <b>Anna</b>');
  await u.axe('projects'); await u.noOverflow('projects');
  await u.page.keyboard.press('Escape');
  assert.match(await u.page.locator('#projects').innerText(), /Table <b>Anna<\/b>/);
  await u.fill('Length', 1600); await savedLength(u, 1600);
  await u.page.reload(); await u.ready();
  assert.match(await u.page.locator('#projectName').innerText(), /Anna/, 'a reload keeps the project open');
  await u.choose('stool'); await u.ready();
  assert.equal(await u.page.locator('#projectName').innerText(), '', 'another design leaves the project');
  assert.equal(await u.page.locator('#notice .message').count(), 0, 'nothing was lost, so nothing to say');
  const height = Number(await u.field('Height').inputValue()) + 10;
  await u.fill('Height', height);
  await u.page.locator('#projects').click(); await doIn(u, 'open').click(); await u.ready();
  assert.equal(await u.design(), 'coffeeTable');
  assert.equal(await u.field('Length').inputValue(), '1600');
  await u.button('Back to it').click(); await u.ready();
  assert.equal(await u.field('Height').inputValue(), String(height), 'the loose design is not lost');
  await u.page.locator('#projects').click(); await doIn(u, 'open').click(); await u.ready();
  await u.page.locator('#projects').click(); await u.button('Start a new design').click(); await u.ready();
  assert.equal(await u.field('Length').inputValue(), '1100');
  await savedLength(u, 1600);
}, { languages: LANGUAGES });

test('projects: rename, duplicate, delete and undo, with the keyboard', async (u) => {
  await u.open();
  await saveAs(u, 'One');
  assert.ok(await doIn(u, 'open').evaluate((e) => e === document.activeElement), 'focus on the new project');
  await doIn(u, 'rename').press('Enter');
  await u.page.keyboard.type('First'); await u.page.keyboard.press('Enter');
  assert.match(await rows(u).first().innerText(), /First/);
  assert.ok(await doIn(u, 'rename').evaluate((e) => e === document.activeElement), 'focus back on the button');
  await doIn(u, 'rename').press('Enter'); await u.page.keyboard.press('Escape');
  assert.ok(await dialog(u).isVisible(), 'Escape stops only the renaming');
  await doIn(u, 'copy').press('Enter');
  await rows(u).nth(1).waitFor(); assert.match(await rows(u).nth(0).innerText(), /First \(2\)/);
  await rows(u).filter({ hasNotText: '(2)' }).locator('[data-do=delete]').press('Enter');
  assert.equal(await rows(u).count(), 1);
  await u.axe('projects with a message');
  await dialog(u).getByRole('button', { name: u.t('Undo') }).press('Enter');
  assert.equal(await rows(u).count(), 2);
  await u.page.keyboard.press('Escape');
  assert.equal(await u.page.locator('#projectName').innerText(), 'First', 'open again after the undo');
}, { languages: ['en', 'sv'] });

test('projects: a share link does not touch the project that is open', async (u) => {
  await u.open('#coffeeTable?v=2&length=1500'); await saveAs(u, 'Mine'); await u.page.keyboard.press('Escape');
  await u.page.evaluate(() => { location.hash = '#coffeeTable?v=2&length=1300'; });
  await u.linkHas('length=1300'); await u.ready();
  assert.equal(await u.page.locator('#projectName').innerText(), '');
  await u.fill('Length', 1250); await u.linkHas('length=1250'); await savedLength(u, 1500);
  await u.page.goBack(); await u.linkHas('length=1500'); await u.ready();
  assert.equal(await u.page.locator('#projectName').innerText(), 'Mine', 'back in the browser: the project again');
  await u.speak('nl');
  assert.equal(await u.page.locator('#projectName').innerText(), 'Mine', 'another language keeps it open');
}, { sizes: ['desktop'] });

test('projects: two tabs with the same project', async (u) => {
  await u.open(); await saveAs(u, 'Shared'); await u.page.keyboard.press('Escape');
  await u.fill('Length', 1250); await savedLength(u, 1250);
  const other = new User(await u.page.context().newPage(), u.basis, u.language, u.size);
  await other.open('#stool'); await other.page.locator('#projects').click(); await doIn(other, 'open').click(); await other.ready();
  await other.fill('Length', 1500); await savedLength(other, 1500);
  await u.page.bringToFront(); await u.linkHas('length=1500'); assert.equal(await u.page.locator('#notice .warning').count(), 0, 'nothing was changed here: it follows');
  await u.form(); await u.button('Undo').click(); await u.ready(); await savedLength(u, 1250); await other.page.bringToFront(); await other.linkHas('length=1250');
  await other.fill('Length', 1500); await u.page.bringToFront(); await u.linkHas('length=1500');
  // changed in both tabs at the same moment: this one has not heard of the other yet
  await u.page.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.startsWith('buildplans.project.')) ?? '', p = JSON.parse(localStorage[k]); localStorage[k] = JSON.stringify({ ...p, link: p.link.replace('length=1500', 'length=1550') }); });
  await u.fill('Length', 1400); await u.page.locator('#notice .warning').waitFor();
  await u.axe('two tabs'); await u.noOverflow('two tabs');
  await u.fill('Length', 1300); await u.linkHas('length=1300');
  await savedLength(u, 1550);
  await u.button('Use the saved settings').click(); await u.ready();
  assert.equal(await u.field('Length').inputValue(), '1550');
  await u.form(); await u.button('Undo').click(); await u.ready(); await savedLength(u, 1300); await other.page.bringToFront(); await other.linkHas('length=1300');
  await u.page.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.startsWith('buildplans.project.')) ?? '', p = JSON.parse(localStorage[k]); localStorage[k] = JSON.stringify({ ...p, link: p.link.replace('length=1300', 'length=1550') }); });
  await u.fill('Length', 1200); await u.button('Save these as a copy').click();
  assert.equal(await u.page.locator('#projectName').innerText(), 'Shared (2)');
  await savedLength(u, 1200); await savedLength(u, 1550);
}, { languages: ['nl'] });

test('no room or no storage: says so, and the design stays', async (u) => {
  await u.page.addInitScript(() => { if (sessionStorage.full) Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await u.open(); await saveAs(u, 'Small'); await u.page.keyboard.press('Escape');
  await u.page.evaluate(() => { sessionStorage.full = '1'; }); await u.page.reload(); await u.ready();
  await u.fill('Length', 1500);
  await u.page.locator('#notice .warning').waitFor(); await u.linkHas('length=1500');
  await u.tab('Shopping & costs'); await u.page.locator('#showChecklist').click();
  await u.page.locator('#checklist input').first().click();
  assert.match(await u.page.locator('#notice .warning').innerText(), new RegExp(u.t('The ticks are not saved: this browser has no room left or does not allow storage. They are gone when you close this page.').slice(0, 30)));
  assert.ok(await u.page.locator('#checklist input').first().isChecked());
  const blocked = await u.page.context().newPage();
  await blocked.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }));
  const b = new User(blocked, u.basis, u.language, u.size);
  await b.open('#coffeeTable?v=2&length=1400');
  await blocked.locator('#projects').click(); await blocked.locator('#newName').press('Enter');
  await blocked.locator('#noticeDialog .warning').waitFor();
  await blocked.keyboard.press('Escape');
  assert.equal(await b.field('Length').inputValue(), '1400');
}, { languages: ['sv'], sizes: ['phone'] });

// ---------- projects in a file ----------
/** The choice of a file is a window of the browser that a test cannot click: it gives a real file in the browser's own folder. */
const fakeFiles = () => {
  const pick = async () => (await navigator.storage.getDirectory()).getFileHandle('buildplans.json', { create: true });
  Object.assign(window, { showSaveFilePicker: pick, showOpenFilePicker: async () => [await pick()] });
  FileSystemFileHandle.prototype.queryPermission = async () => localStorage.noPermission ? 'prompt' : 'granted';
  FileSystemFileHandle.prototype.requestPermission = async () => { delete localStorage.noPermission; return 'granted'; };
};
const fileText = (u) => u.page.evaluate(async () => (await (await (await navigator.storage.getDirectory()).getFileHandle('buildplans.json')).getFile()).text());
const fileSaved = (u, yes) => u.page.waitForFunction(async (x) => (await (await (await navigator.storage.getDirectory()).getFileHandle('buildplans.json')).getFile()).text().then((s) => s.includes(x)), yes);
const act = (u, what) => u.page.locator(`[data-sync="${what}"]`);
async function inFile(u) {
  await u.page.addInitScript(fakeFiles); await u.open('#stool');
  await saveAs(u, 'In a file'); await act(u, 'new').focus(); await u.page.keyboard.press('Enter');
  await u.page.locator('#cloud[data-state="saved"]').waitFor(); await u.axe('file'); await u.noOverflow('file');
  await fileSaved(u, 'In a file');
  // another device wrote in the same file
  await u.page.evaluate(async () => {
    const h = await (await navigator.storage.getDirectory()).getFileHandle('buildplans.json'), x = JSON.parse(await (await h.getFile()).text());
    x.projects.other1 = { name: 'From a phone', made: 1, saved: 1, link: '#bench?v=2' };
    const w = await h.createWritable(); await w.write(JSON.stringify(x)); await w.close(); document.dispatchEvent(new Event('visibilitychange'));
  });
  await rows(u).filter({ hasText: 'From a phone' }).waitFor();
  // after a new start the browser asks again
  await u.page.evaluate(() => { localStorage.noPermission = '1'; }); await u.page.reload(); await u.ready();
  await u.page.locator('#cloud[data-state="permission"]').waitFor(); await u.axe('permission');
  await u.page.locator('#notice').getByRole('button', { name: u.t('Go on with {file}').replace('{file}', 'buildplans.json') }).click();
  await u.page.locator('#cloud[data-state="saved"]').waitFor();
  await u.page.locator('#projects').click(); await act(u, 'stop').click();
  assert.ok(await u.page.locator('#cloud').isHidden()); assert.equal(await rows(u).count(), 2, 'everything stays here');
  assert.match(await fileText(u), /From a phone/, 'and in the file');
}
test('file: keep projects in it, news from another device, permission, stop', inFile);
test('file: keep projects in it, news from another device, permission, stop', inFile, { languages: ['nl', 'sv'], sizes: ['phone'], scheme: 'dark' });
test('file: a copy by hand where the browser cannot keep one', async (u) => {
  await u.page.addInitScript(() => { delete window.showSaveFilePicker; });
  await u.open('#stool'); await saveAs(u, 'Mine');
  assert.equal(await act(u, 'new').count(), 0);
  const { name, data } = await u.download('[data-sync="save"]', 'json');
  assert.equal(name, 'buildplans.json');
  await doIn(u, 'delete').click(); await u.page.locator('#projectList .hint').waitFor();
  const open = (text) => u.page.locator('#syncOpen').setInputFiles({ name: 'copy.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await open(data); await rows(u).filter({ hasText: 'Mine' }).waitFor();
  await open('{"something":"else"}'); await u.page.locator('#noticeDialog .warning').waitFor(); assert.equal(await rows(u).count(), 1);
});

// ---------- inside Nextcloud: every project a file ----------
/** The page as Nextcloud hands it out, with files in memory: nextcloudtest.mjs has the real one. */
async function inNextcloud(u) {
  const root = '/remote.php/dav/files/anna', files = new Map(), seen = []; let n = 0;
  const put = (at, text) => { const old = files.get(at); files.set(at, { id: old?.id ?? String(++n), rev: `"${++n}"`, time: 1e12 + n * 1000, text }); };
  const info = (at, f) => `<d:response><d:href>${encodeURI(at)}</d:href><d:propstat><d:prop><oc:fileid>${f.id}</oc:fileid><d:getetag>${f.rev.replace(/"/g, '&quot;')}</d:getetag><d:getlastmodified>${new Date(f.time).toUTCString()}</d:getlastmodified><oc:permissions>RGDNVW</oc:permissions><oc:owner-id>anna</oc:owner-id></d:prop></d:propstat></d:response>`;
  const xml = (list) => `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns">${list.map(([at, f]) => info(at, f)).join('')}</d:multistatus>`;
  await u.page.route('**/remote.php/**', async (route) => {
    const r = route.request(), at = decodeURIComponent(new URL(r.url()).pathname), method = r.method(), h = r.headers(), f = files.get(at);
    const end = (status, body = '', more = {}) => route.fulfill({ status, body, headers: { 'X-User-Id': 'anna', ...more } });
    seen.push(`${method} ${at.split('/').pop()}`);
    if (method === 'MKCOL') return end(201);
    if (method === 'SEARCH') return end(207, xml([...files].filter(([x]) => x.endsWith('.buildplans.json'))));
    if (method === 'PUT') {
      if (h['if-none-match'] ? f : f?.rev !== h['if-match']) return end(412);
      put(at, r.postData()); return end(f ? 204 : 201, '', { 'OC-ETag': files.get(at).rev });
    }
    if (!f) return end(404);
    if (method === 'PROPFIND') return end(207, xml([[at, f]]));
    if (method === 'GET') return h['if-none-match'] === f.rev ? end(304) : end(200, f.text, { 'OC-ETag': f.rev });
    if (method === 'DELETE') { if (h['if-match'] !== f.rev) return end(412); files.delete(at); return end(204); }
    if (method === 'MOVE') { const to = decodeURIComponent(new URL(h.destination).pathname); if (files.has(to)) return end(412); files.delete(at); files.set(to, f); return end(201); }
    return end(405);
  });
  const site = new URL('../', u.basis).pathname, host = { uid: 'anna', dav: '/remote.php/dav', data: site, web: site, files: '/files', show: '/f/', share: 'https://example.test/configurator/', lang: 'en' };
  await u.page.route((url) => url.href.split(/[?#]/)[0] === u.basis, async (route) => {
    const r = await route.fetch(), html = (await r.text()).replace('<head>', `<head><meta name="nextcloud" content='${JSON.stringify(host)}'>`);
    await route.fulfill({ response: r, body: html });
  });
  const cloud = u.page.locator('#cloud'), read = (name) => { const f = files.get(`${root}/Buildplans/${name}`); return f ? JSON.parse(f.text) : null; };
  const until = async (fn, what) => { for (const end = Date.now() + 20000; Date.now() < end; await new Promise((ok) => setTimeout(ok, 100))) if (await fn()) return; assert.fail(`${what}: ${[...files.keys()].join(', ')}; ${seen.slice(-8).join(', ')}; ${await cloud.getAttribute('data-state')}`); };
  return { files, seen, read, until, cloud, box: u.page.locator('.cloud-box'), state: (s) => until(async () => await cloud.isVisible() && await cloud.getAttribute('data-state') === s, `state ${s}`),
    names: () => [...files.keys()].map((x) => x.split('/').pop()).sort(),
    /** Somebody else, or another device, saves. */ other: (name, change) => put(`${root}/Buildplans/${name}`, JSON.stringify(change(read(name)))),
    look: () => u.page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); }) };
}
test('in Nextcloud: every project a file, news from another device, both changed, rename, delete', async (u) => {
  const c = await inNextcloud(u); await u.open(''); await c.state('loose');
  await c.cloud.click(); await c.box.getByText(u.t('Save this design as a project, under Projects: then it is a file too.')).waitFor(); await u.axe('files'); await u.noOverflow('files'); await u.page.keyboard.press('Escape');
  await saveAs(u, 'Bench'); await u.page.keyboard.press('Escape'); await c.state('saved');
  assert.deepEqual(c.names(), ['Bench.buildplans.json']); const made = c.read('Bench.buildplans.json'); assert.equal(made.app, 'buildplans'); assert.ok(made.key);
  await u.fill('Length', 1100); await c.until(() => /length=1100/.test(c.read('Bench.buildplans.json').link), 'the change is in the file'); await c.state('saved');
  // another device: what is open here follows
  c.other('Bench.buildplans.json', (p) => ({ ...p, saved: p.saved + 1, link: p.link.replace('length=1100', 'length=1200') }));
  await c.look(); await c.until(async () => await u.field('Length').inputValue() === '1200', 'it follows'); await c.state('saved');
  // both changed it: a question, and both stay
  c.other('Bench.buildplans.json', (p) => ({ ...p, saved: p.saved + 1, link: p.link.replace('length=1200', 'length=1300') }));
  await u.fill('Length', 1000); await c.box.locator('button[value=theirs]').waitFor(); await u.axe('conflict'); await c.box.locator('button[value=theirs]').click();
  await c.until(() => c.names().length === 2, 'two files'); await u.ready(); await c.state('saved'); assert.equal(await u.field('Length').inputValue(), '1300');
  const both = c.names().map((x) => c.read(x)); assert.deepEqual(both.map((p) => p.link.match(/length=(\d+)/)[1]).sort(), ['1000', '1300']); assert.equal(new Set(both.map((p) => p.key)).size, 2, 'each its own stock and tasks');
  // another one from the list, and its name
  await c.cloud.click(); await c.box.locator('li', { hasNotText: u.t('open now') }).getByRole('button').click(); await c.until(async () => await u.field('Length').inputValue() === '1000', 'opened'); await u.ready();
  await u.page.locator('#projects').click(); assert.equal(await u.page.locator('#projectList li').count(), 1, 'the other files are in the other list');
  await u.page.locator('[data-do=rename]').click(); await u.page.locator('#rename').fill('Short one'); await u.page.locator('#rename').press('Enter');
  await c.until(() => c.names().includes('Short one.buildplans.json'), 'the file has the new name');
  await c.until(async () => await c.cloud.getAttribute('data-state') === 'saved', 'saved'); await u.page.locator('[data-do=delete]').click(); await c.until(() => c.names().length === 1, 'the file is gone too');
  await u.page.locator('#noticeDialog').getByRole('button', { name: u.t('Undo') }).click(); await c.until(() => c.names().includes('Short one.buildplans.json'), 'back');
});
test('in Nextcloud: mine goes on as a new file with a stock and tasks of its own', async (u) => {
  const c = await inNextcloud(u); await u.open('#stool'); await saveAs(u, 'Stool'); await u.page.keyboard.press('Escape'); await c.state('saved');
  c.other('Stool.buildplans.json', (p) => ({ ...p, saved: p.saved + 1, tasks: { bo: 'his' }, link: '#stool?v=2&width=420' }));
  await u.fill('Width', 400); await c.box.locator('button[value=new]').click(); await c.until(() => c.names().length === 2, 'two files'); await c.state('saved');
  const [mine, theirs] = ['Stool (2).buildplans.json', 'Stool.buildplans.json'].map((x) => c.read(x));
  assert.match(theirs.link, /width=420/); assert.match(mine.link, /width=400/); assert.notEqual(mine.key, theirs.key); assert.equal(mine.tasks, undefined); assert.equal(mine.name, 'Stool (2)');
}, { sizes: ['desktop'] });
test('in Nextcloud: the stock in a file of its own, and a new device opens the last project', async (u) => {
  const c = await inNextcloud(u); await u.open('#stool'); await saveAs(u, 'Stool'); await u.page.keyboard.press('Escape'); await c.state('saved');
  await u.form(); await u.page.locator('#stockBlock summary').click(); await u.page.locator('#stock').fill('45x95 2400'); await u.page.locator('#stock').press('Tab');
  await c.until(() => c.read('stock.json')?.stock?.bookings.length === 1, 'the stock is saved'); assert.equal(c.read('stock.json').projects, undefined);
  await u.page.evaluate(() => localStorage.clear()); await u.page.goto('about:blank'); await u.open(''); await c.state('saved');
  assert.equal(await u.design(), 'stool'); await u.form(); await u.page.locator('#stockBlock summary').click(); await c.until(async () => /2400/.test(await u.page.locator('#stock').inputValue()), 'the stock came along');
  assert.equal(c.names().length, 2, 'nothing double');
  await u.part('model'); assert.ok(!await u.page.locator('#arOpen').isVisible(), 'no camera inside the frame of Nextcloud'); await u.page.locator('#menuBtn').click(); await u.page.locator('#language').waitFor(); assert.ok(!await u.page.locator('#install').isVisible(), 'Nextcloud has an app of its own');
});

// ---------- without internet ----------
test('without internet after the first visit, also a design that was used', async (u) => {
  const ready = u.page.getByText(u.t('From now on this app also works without internet.'));
  await u.open('#stool', `?lang=${u.language}&offline=1`); await ready.waitFor({ timeout: 60000 });
  await u.page.context().setOffline(true); await u.page.reload(); await u.ready(); assert.equal(await u.design(), 'stool');
  await u.fill('Width', 400); await u.page.context().setOffline(false);
}, { sizes: ['desktop'] });

// ---------- checklist for the store ----------
test('checklist: tick offline, progress, kept per project, clear and undo', async (u) => {
  await u.open(); await saveAs(u, 'Shopping'); await u.page.keyboard.press('Escape');
  await u.tab('Shopping & costs'); await u.page.locator('#showChecklist').click();
  const boxes = u.page.locator('#checklist input'), n = await boxes.count(), progress = u.page.locator('#progress');
  const says = async (k) => assert.equal(await progress.innerText(), u.t('{n} of {total}').replace('{n}', k).replace('{total}', n));
  await says(0);
  await u.page.context().setOffline(true);
  await u.page.locator('#checklist label').first().click(); await boxes.nth(1).focus(); await u.page.keyboard.press('Space');
  await says(2);
  assert.ok(await boxes.nth(1).evaluate((e) => e === document.activeElement), 'the focus stays');
  for (const b of await u.page.locator('#checklist label').all()) { const r = await b.boundingBox(); assert.ok(r.height >= 48 && r.width >= 300, 'large rows'); }
  await u.page.locator('#checklist li').last().scrollIntoViewIfNeeded();
  assert.ok(await progress.isVisible()); const p = await progress.boundingBox(); assert.ok(p.y > 0 && p.y < 500, 'progress stays in view');
  await u.noOverflow('checklist'); await u.axe('checklist');
  await u.page.context().setOffline(false);
  await u.page.reload(); await u.ready(); await u.tab('Shopping & costs'); await says(2);
  await u.page.locator('#clearTicks').click(); await says(0);
  await u.page.locator('#notice').getByRole('button', { name: u.t('Undo') }).click(); await says(2);
  await u.choose('stool'); await u.ready();
  assert.equal(await u.page.locator('#checklist input:checked').count(), 0, 'another design has its own ticks');
}, { languages: LANGUAGES });

test('checklist: a change of the design never leaves a tick silently', async (u) => {
  await u.open(); await u.tab('Shopping & costs'); await u.page.locator('#showChecklist').click();
  const boxes = u.page.locator('#checklist input'), n = await boxes.count();
  for (let i = 0; i < n; i++) await boxes.nth(i).click();
  assert.equal(await u.page.locator('#checklist li.done').count(), n);
  const buy = () => u.page.locator('#checklist li:has(input)').evaluateAll((l) => l.map((e) => [e.querySelector('strong').textContent, e.querySelector('.buy').textContent, e.querySelector('input').checked]));
  const before = await buy();
  await u.tab('3D'); await u.fill('Length', 2000); await u.tab('Shopping & costs');
  const after = await buy();
  for (const [title, amount, on] of after) assert.equal(on, before.some((x) => x[0] === title && x[1] === amount), title);
  assert.ok(after.some((x) => !x[2]), 'something changed');
  assert.ok(await u.page.locator('#checklist li.changed').count() > 0, 'and is shown as changed');
  await u.noOverflow('changed ticks'); await u.axe('changed ticks');
  await u.tab('3D'); await saveAs(u, 'Kept'); await u.page.keyboard.press('Escape'); await u.tab('Shopping & costs');
  assert.deepEqual(await buy(), after, 'the ticks go with the design into the project');
}, { languages: ['en', 'nl'], sizes: ['phone'] });
test('checklist: dark', async (u) => { await u.open(); await u.tab('Shopping & costs'); await u.page.locator('#showChecklist').click(); await u.page.locator('#checklist label').first().click(); await u.axe('checklist'); await saveAs(u, 'Dark'); await u.axe('projects'); }, { scheme: 'dark' });

// ---------- what goes wrong ----------
test('wrong input: limited with an explanation, never lost', async (u) => {
  await u.open();
  const max = await u.field('Length').getAttribute('max');
  await u.fill('Length', 99999);
  assert.equal(await u.field('Length').inputValue(), max);
  assert.match(await u.page.locator('.field[data-param="length"] .limit').innerText(), new RegExp(max));
  await u.fill('Length', '');
  assert.equal(await u.field('Length').inputValue(), max, 'an empty field keeps the old value');
  await u.open('#coffeeTable?v=2&length=abc&leg=nonsense&nothing=1'); await u.page.reload(); await u.ready();
  assert.equal(await u.field('Length').inputValue(), '1100');
}, { languages: ['en', 'nl'] });

test('impossible settings: red line above every tab, the last good model stays', async (u) => {
  await u.open('#cornerLoungeBench');
  assert.equal(await u.page.locator('#viewer .rejected:not(.adjusted)').count(), 0);
  await u.form(); await u.page.locator('#p_backHeight').fill('600'); await u.page.locator('#p_backHeight').press('Tab');
  await u.page.locator('#viewer .rejected:not(.adjusted)').waitFor({ state: 'attached' });
  await u.tab('3D'); await u.page.locator('#viewer .rejected:not(.adjusted)').waitFor();
  const red = await u.page.locator('#viewer .rejected').boundingBox(), ar = await u.page.locator('#arOpen').boundingBox(); assert.ok(red.y >= ar.y + ar.height, 'the message leaves the buttons on the model free');
  await u.tab('Cut list');
  const line = u.page.locator('#status');
  assert.match(await line.getAttribute('class'), /error/); assert.match(await line.innerText(), /cannot be built/);
  await line.click();
  assert.ok(await u.page.locator('#messages .message.error').first().isVisible(), 'the line leads to the message');
  await u.form(); await u.button('Undo').click();
  await u.page.locator('#viewer .rejected:not(.adjusted)').waitFor({ state: 'detached' });
});

test('a link that cannot be built says so, also after another design', async (u) => {
  await u.open(); await u.pick3d();
  await u.page.evaluate(() => { location.hash = '#cornerLoungeBench?v=2&backHeight=600'; });
  const box = u.page.locator('#viewer .rejected:not(.adjusted)');
  await box.waitFor(); await u.ready();
  assert.doesNotMatch(await box.innerText(), /last valid design/, 'there is no last valid design of this kind');
  assert.equal(await u.page.locator('#partView').isVisible(), false);
  await u.form(); await u.button('Defaults').click(); await u.ready();
  assert.equal(await box.count(), 0);
});

test('another design while the last part of a large one is picked', async (u) => {
  await u.open('#carport');
  await u.page.locator('#viewer').focus(); await u.page.keyboard.press('PageUp');   // backwards from nothing: the last kind of part
  await u.title().waitFor();
  await u.page.evaluate(() => { location.hash = '#stool'; });
  await u.linkHas('#stool'); await u.ready();
  assert.equal(await u.page.locator('#partView').isVisible(), false);
  assert.match(await u.page.locator('#total').innerText(), /\d/);
}, { sizes: ['desktop'] });

test('printed manual: the detail drawings stay inside their circle', async (u) => {
  await u.open('#coffeeTable'); await u.tab('Instructions');
  await u.page.locator('#manual .page svg').first().waitFor();
  await u.page.pdf({ format: 'A4' });                        // really prints, so the page prepares its print copy
  await u.page.emulateMedia({ media: 'print' });
  const r = await u.page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id), out = [];
    const groups = [...document.querySelectorAll('#printPages [clip-path]')];
    for (const g of groups) {
      const id = /#([^)'"]+)/.exec(g.getAttribute('clip-path'))[1], circle = g.parentElement.querySelector(`[id="${id}"] circle`);
      const svg = /** @type {any} */ (g).ownerSVGElement, [cx, cy, R] = ['cx', 'cy', 'r'].map((k) => Number(circle.getAttribute(k)));
      g.scrollIntoView({ block: 'center' });
      for (let i = 0; i < 48; i++) for (const f of [1.05, 1.2, 1.5]) {
        const at = new DOMPoint(cx + f * R * Math.cos(i * Math.PI / 24), cy + f * R * Math.sin(i * Math.PI / 24)).matrixTransform(svg.getScreenCTM());
        if (document.elementsFromPoint(at.x, at.y).some((e) => g.contains(e))) { out.push(id); i = 48; break; }
      }
    }
    return { double: ids.filter((x, i) => ids.indexOf(x) !== i), groups: groups.length, out };
  });
  assert.ok(r.groups > 0, 'the printed manual has detail circles');
  assert.deepEqual(r.out, [], 'details drawn outside their circle');
  assert.deepEqual(r.double, [], 'every id once in the document');
}, { sizes: ['desktop'] });

test('a design is loaded when it is chosen: failing, trying again, and the last choice counts', async (u) => {
  const asked = [], file = (name) => (url) => url.pathname.endsWith(`/designs/${name}`);
  u.page.on('request', (r) => { const m = r.url().match(/\/designs\/(.+)$/); if (m) asked.push(m[1]); });
  await u.open('#coffeeTable?v=2&length=1300');
  assert.ok(asked.length < 15 && !asked.includes('index.js'), `only the design on the screen: ${asked}`);
  const bench = file('gardenBench.js');
  await u.page.route(bench, (r) => r.abort('aborted'));
  await u.choose('gardenBench');
  await u.button('Try again').waitFor(); await u.ready();
  assert.equal(await u.design(), 'coffeeTable', 'the design before it stays');
  await u.linkHas('#coffeeTable?v=2&length=1300');
  await u.page.unroute(bench);
  await u.button('Try again').click(); await u.page.waitForFunction(() => document.body.dataset.ready === 'gardenBench');
  await u.linkHas('#gardenBench');
  // a slow design, and another choice before it is there
  let arrived = () => {}, let_go = () => {};
  const waiting = new Promise((ok) => { arrived = () => ok(null); }), free = new Promise((ok) => { let_go = () => ok(null); });
  await u.page.route(file('compostBin.js'), async (r) => { arrived(); await free; await r.continue(); });
  await u.page.evaluate(() => { location.hash = '#compostBin'; });
  await waiting;
  await u.page.evaluate(() => { location.hash = '#workbench'; });
  await u.page.waitForFunction(() => document.body.dataset.ready === 'workbench');
  const late = u.page.waitForResponse((r) => r.url().endsWith('/compostBin.js'));
  let_go(); await (await late).finished();
  await u.page.evaluate(async () => { await import(new URL('js/designs/compostBin.js', document.baseURI).href); });
  assert.equal(await u.design(), 'workbench'); await u.linkHas('#workbench');
}, { sizes: ['desktop'] });

test('only the texts of the design are fetched; all of them when one is missing', async (u) => {
  const asked = [];
  u.page.on('request', (r) => { const m = r.url().match(/\/i18n\/(.+)$/); if (m) asked.push(m[1]); });
  await u.open('#coffeeTable');
  assert.deepEqual([...asked].sort(), ['nl/common.json', 'nl/tables.json']);
  await u.choose('gardenBench'); await u.page.waitForFunction(() => document.body.dataset.ready === 'gardenBench');
  assert.deepEqual(asked.slice(2), ['nl/gardenBench.json']);
  assert.deepEqual(await u.page.evaluate(() => /** @type {any} */ (window).missing()), []);
  await u.page.route((url) => url.pathname.endsWith('/i18n/nl/cabinets.json'), (r) => r.abort('aborted'));
  const whole = u.page.waitForResponse((r) => r.url().endsWith('/i18n/nl.json'));
  await u.choose('bookcase'); await whole;
  await u.page.waitForFunction(() => document.body.dataset.ready === 'bookcase' && !/** @type {any} */ (window).missing().length);
}, { sizes: ['desktop'], languages: ['nl'] });

// ---------- a receipt into the stock ----------
/** Opens the dialog on its own; what is booked comes in window.booked. */
async function openReceipt(u) {
  await u.open();
  await u.page.evaluate(async () => {
    const load = (f) => import(/** @type {any} */ (new URL(f, document.baseURI).href)), w = /** @type {any} */ (window);
    const [{ openReceiptDialog }, { Catalogue }, { t }, yaml] = await Promise.all(['js/app/stock/receiptDialog.js', 'js/core/catalogue.js', 'js/language.js', 'vendor/js-yaml/js-yaml.js'].map(load));
    const files = await Promise.all(['timber_se', 'fastening_se', 'finish_se', 'steel_se'].map(async (f) => (yaml.load ?? yaml.default.load)(await (await fetch(`../catalogue/${f}.yaml`)).text())));
    document.querySelector('#design').focus();
    openReceiptDialog({ cat: new /** @type {any} */ (Catalogue)(...files), t, onBook: (items) => { w.booked = items; } });
  });
}
const receiptText = (name) => fs.readFileSync(path.join(ROOT, `tests/fixtures/receipts/${name}.txt`), 'utf8');

const receiptByText = async (u) => {
  await openReceipt(u);
  const d = u.page.locator('#receiptDialog'), line = (s) => d.getByRole('group', { name: s });
  await u.axe('receipt dialog, start');
  await d.getByLabel(u.t('Or paste the text of a receipt or order confirmation')).fill(receiptText('gamma-nl'));
  await u.button('Read the text').press('Enter');
  await line('VUREN BALK').waitFor();
  assert.equal(await d.locator('[data-line]').count(), 7);
  assert.ok(!(await d.innerText()).includes('1234'), 'nothing of the card or the loyalty card');
  await d.evaluate((x) => x.scrollTo(0, x.scrollHeight));   // the bar with the buttons sticks to the bottom: at the end it lies over nothing
  await u.axe('receipt dialog, lines'); await u.noOverflow('receipt dialog');
  const [inside, room] = await d.evaluate((x) => [x.scrollWidth, x.clientWidth]); assert.ok(inside <= room, `dialog ${inside} px wide in ${room} px`);
  assert.equal(await line('KOFFIE').getByRole('checkbox').isChecked(), false);
  assert.equal(await line('VUREN BALK').getByRole('checkbox').isChecked(), true);
  // a correction; and a line that was not recognised becomes a board, first without its size
  await line('VUREN BALK').getByLabel(u.t('Number')).fill('3');
  await line('KOFFIE').getByRole('combobox').selectOption({ label: u.t('Another board: fill in the size') });
  const book = d.locator('[data-do=book]');
  await book.press('Enter');
  const section = line('KOFFIE').getByLabel(u.t('Section (mm)'));
  assert.equal(await section.getAttribute('aria-invalid'), 'true'); assert.ok(await section.evaluate((x) => x === document.activeElement), 'focus on the field that is wrong');
  await section.fill('95 x 45'); await line('KOFFIE').getByLabel(u.t('Length (mm)')).fill('1800'); await u.page.keyboard.press('Tab');
  await book.press('Enter');
  await d.waitFor({ state: 'detached' });
  const items = await u.page.evaluate(() => /** @type {any} */ (window).booked);
  assert.ok(items.some((i) => i.kind === 'hardware' && i.id === 'woodScrew' && i.count === 200));
  assert.deepEqual(items[0], { kind: 'timber', size: '45x95', group: 'structural', length: 2400, count: 3, price: 373.56, unit: 'pcs' });
  assert.deepEqual(items.at(-1), { kind: 'timber', size: '45x95', length: 1800, count: 1, price: 27.5, unit: 'pcs' });
  assert.equal(await u.page.evaluate(() => document.activeElement.id), 'design', 'focus back where it was');
};
test('receipt: pasted text, check, book', receiptByText, { languages: LANGUAGES });
test('receipt: pasted text, check, book', receiptByText, { scheme: 'dark' });

test('receipt: a photo is read on this device', async (u) => {
  await openReceipt(u);
  const hosts = new Set(); u.page.on('request', (r) => { if (r.url().startsWith('http')) hosts.add(new URL(r.url()).host); });
  const d = u.page.locator('#receiptDialog'), file = d.locator('input[type=file]').last();
  await file.setInputFiles({ name: 'receipt.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a picture') });
  await d.getByText(u.t('This browser cannot open that file as a picture. Choose a JPEG or PNG, or paste the text.')).waitFor();
  await file.setInputFiles({ name: 'receipt.jpg', mimeType: 'image/jpeg', buffer: await photo(u.page, receiptText('byggmax-se'), { angle: 3, noise: 15 }) });
  await d.getByRole('group', { name: 'REGEL 45X95' }).waitFor({ timeout: 100000 });
  assert.ok(await d.locator('[data-line]').count() >= 7);
  assert.deepEqual([...hosts], [new URL(u.basis).host], 'only from this site');
}, { sizes: ['desktop'] });

test('receipt: photo, check, booked, the cutting plan uses it, undo', async (u) => {
  await u.open('#nightstand');
  await u.form(); await u.page.locator('#stockBlock summary').click(); await u.page.locator('#stockOpen').click();
  await u.page.locator('#stockDialog [data-do=scan]').click();
  const d = u.page.locator('#receiptDialog'), text = 'BYGGMAX EXEMPELSTAD\nKvitto 1001\n\nREGEL 45X45 2400\n  2 st x 41,90               83,80\nTRALLSKRUV C4 4,2X55 250ST  149,00\nMÄSSA BLÅ STL 54             39,00\n\nTOTALT                     271,80\nKORT  VISA ************1234';
  await d.locator('input[type=file]').last().setInputFiles({ name: 'receipt.jpg', mimeType: 'image/jpeg', buffer: await photo(u.page, text, { angle: 2, noise: 15 }) });
  const board = d.getByRole('group', { name: 'REGEL 45X45' }); await board.waitFor({ timeout: 100000 });
  assert.equal(await d.getByRole('group', { name: 'STL 54' }).getByRole('checkbox').isChecked(), false);
  assert.equal(await board.getByLabel(u.t('Number')).inputValue(), '2');
  await d.locator('[data-do=book]').click(); await d.waitFor({ state: 'detached' });
  await u.page.getByText(u.t('The receipt is in your stock.')).waitFor(); await u.ready();
  assert.equal(await u.page.locator('#stockList li').count(), 2);
  assert.equal(await u.page.locator('#stock').inputValue(), '45x45 2400, 2400');
  await u.page.keyboard.press('Escape');
  await u.tab('Cut list'); assert.ok(await u.page.locator('#saw .stick.stock').count(), 'a board of the receipt in the cutting plan');
  await u.form();
  await u.page.locator('#stockOpen').click(); await u.page.locator('#stockLog summary').click();
  await u.page.locator('#stockLog [data-do=undo]').first().click(); await u.page.locator('#stockLog li.done').waitFor(); await u.ready();
  assert.equal(await u.page.locator('#stock').inputValue(), '');
  await u.page.keyboard.press('Escape'); await u.tab('Cut list');
  assert.equal(await u.page.locator('#saw .stick.stock').count(), 0, 'nothing from the stock after undo');
});

// ---------- running ----------
const words = process.argv.slice(2), shard = takeShard(words);   // --shard 1/2: the first of two equal parts (CI)
const chosen = tests.filter((x) => words.every((w) => x.name.includes(w))).filter((_, i) => !shard || i % shard.n === shard.k - 1);
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const server = await startServer(), browser = await startBrowser(), t0 = Date.now();
let failed = 0;

async function one(x) {
  const context = await browser.newContext({ ...SIZES[x.size], colorScheme: /** @type {any} */ (x.scheme), locale: 'en-GB', acceptDownloads: true, reducedMotion: 'reduce' });
  context.setDefaultTimeout(20000);
  const page = await context.newPage(), errors = [], start = Date.now();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('/remote.php/')) errors.push(`${r.status()} ${r.url()}`); });
  page.on('requestfailed', (r) => { if (r.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(`${r.url()}: ${r.failure()?.errorText}`); });
  let problem = null;
  try {
    await x.run(new User(page, server.basis, x.language, x.size));
    const lacking = await page.evaluate(() => /** @type {any} */ (window).missing?.() ?? []);
    assert.deepEqual(lacking, [], 'texts without translation');
    assert.deepEqual(errors, [], 'console errors or failed requests');
  } catch (e) {
    problem = e; failed++;
    await page.screenshot({ path: path.join(OUT, `${x.name.replace(/[^\w]+/g, '-')}.png`) }).catch(() => {});
  }
  console.log(`${problem ? '✗' : '✓'} ${x.name} (${((Date.now() - start) / 1000).toFixed(1)} s)${problem ? `\n    ${String(problem.stack ?? problem).split('\n').slice(0, 14).join('\n    ')}${errors.length ? `\n    console: ${errors.join(' | ')}` : ''}` : ''}`);
  await context.close();
}

// the long ones first, so the last worker is not left alone with one
const LONG = /^(the shadow|choose by picture|projects: save|another design while)/;
const queue = [...chosen.filter((x) => LONG.test(x.name)), ...chosen.filter((x) => !LONG.test(x.name))], workers = Math.min(3, queue.length);
await Promise.all(Array.from({ length: workers }, async () => { for (let x = queue.shift(); x; x = queue.shift()) await one(x); }));
await browser.close(); server.close();
console.log(`\n${chosen.length - failed} of ${chosen.length} tests passed in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(failed || !chosen.length ? 1 : 0);
