// Sales tab (administrator only): suggested price, its build-up and the estimate of time. Pure: res → html.
import { esc, dec, kr, t } from '../markup.js';
import { residualValue } from '../derived.js';

/** Minutes as "h:mm". @param {number} min */
const hours = (min) => `${Math.floor(min / 60)}:${String(Math.round(min % 60)).padStart(2, '0')}`;

const KNOW = [
  'A handmade piece in 45 mm solid wood is sturdier than most flat-pack furniture, so you can price above the shop, especially at local markets or on Blocket/Facebook Marketplace.',
  'Selling as a hobby in Sweden: you declare the profit (income minus costs) as <em>hobbyverksamhet</em> in your tax return. Below the turnover threshold (120 000 kr per year in 2025) you normally do not charge VAT (moms). Check the current rules with Skatteverket.',
  'The time estimate is a rule of thumb. Track your real hours on your first projects and set the work pace under <em>Sales settings</em>.',
];

export function salesHtml(res) {
  const v = res.sales, ins = v.settings;
  if (v.notForSale) return `<p>${t('No sales price: this is a preliminary design that carries people or a roof. Steel that is made for somebody else to build with falls under EN 1090 (CE marking) in the EU.')}</p>`;
  const rest = residualValue(res), u = dec(v.hours.toFixed(1));
  return `
    <div class="grid2">
      <div class="card"><h3>${t('Suggested price')}</h3><div class="big">${kr(v.advice)}</div><p>${t('cost price + {u} hours × {tariff} kr', { u, tariff: ins.hourlyRate })}</p></div>
      <div class="card"><h3>${t('Minimum')}</h3><div class="big">${kr(v.minimum)}</div><p>${t('materials, mark-up and wear only – you work for free')}</p></div>
      ${v.market ? `<div class="card"><h3>${t('Shop comparison')}</h3><div class="big">${kr(v.market.price)}</div><p>${esc(t(v.market.wording))}<br><small>${esc(v.market.source)}</small></p></div>` : ''}
    </div>
    <h2>${t('Price breakdown')}</h2>
    <div class="tableWrap" tabindex="0"><table><tbody>
      <tr><td>${t('Materials (timber, fasteners, finish)')}</td><td class="n">${kr(v.material)}</td></tr>
      <tr><td>${t('Material mark-up {n}%', { n: ins.markup })} <small>(${t('collection, transport, rejects')})</small></td><td class="n">${kr(v.markup)}</td></tr>
      <tr><td>${t('Tool wear {n} kr/h', { n: ins.wear })}</td><td class="n">${kr(v.wear)}</td></tr>
      <tr class="sum"><td>${t('Cost price')}</td><td class="n">${kr(v.costPrice)}</td></tr>
      <tr><td>${t('Labour {u} h × {tariff} kr/h', { u, tariff: ins.hourlyRate })}</td><td class="n">${kr(v.labour)}</td></tr>
      <tr class="sum"><td>${t('Suggested price (rounded to 50 kr)')}</td><td class="n">${kr(v.advice)}</td></tr>
      ${rest > 1 ? `<tr><td><small>${t('Of which in usable offcuts (yours to keep)')}</small></td><td class="n"><small>${kr(rest)}</small></td></tr>` : ''}
    </tbody></table></div>
    <h2>${t('Time estimate')}</h2>
    <div class="tableWrap" tabindex="0"><table><thead><tr><th>${t('Work')}</th><th class="n">${t('Time')}</th></tr></thead><tbody>
      ${v.time.lines.map((r) => `<tr><td>${esc(t(r.label))}</td><td class="n">${hours(r.min)}</td></tr>`).join('')}
      <tr class="sum"><td>${ins.efficiency !== 100 ? t('Total at work pace {n}%', { n: ins.efficiency }) : t('Total')}</td><td class="n">${hours(v.hours * 60)}</td></tr>
    </tbody></table></div>
    <h2>${t('Good to know')}</h2>
    <ul class="steps">
      ${KNOW.map((w) => `<li>${t(w)}</li>`).join('\n      ')}
    </ul>`;
}
