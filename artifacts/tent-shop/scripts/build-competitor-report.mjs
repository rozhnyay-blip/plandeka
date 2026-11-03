import fs from 'node:fs';
import path from 'node:path';
import { jsPDF } from 'jspdf';

const outputDir = path.resolve(process.cwd(), '../../generated-artifacts');
const pdfPath = path.join(outputDir, 'plandeka-seo-competitor-report-uk.pdf');
const htmlPath = path.join(outputDir, 'plandeka-seo-competitor-report-uk.html');
const regularFontPath = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
const boldFontPath = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';

const pages = [
  {
    title: 'Короткий висновок',
    eyebrow: 'SEO-КОНКУРЕНТНИЙ ЗВІТ · УКРАЇНА · 03.11.2026',
    lead: 'Пландека може конкурувати не кількістю URL, а точними відповідями на запит покупця: що накрити, який розмір потрібен, скільки коштує конкретний тент і як його отримати.',
    sections: [
      {
        heading: 'Що показав огляд',
        bullets: [
          'Великі майданчики Epicentr, Rozetka та Prom мають широку індексацію, фільтри, рейтинги продавців і багато товарних сторінок. Їхню силу домену неможливо замінити кількома новими URL.',
          'Нішевий tarpaulin.com.ua охоплює різні щільності й сценарії використання; Budpolimer дає фільтри для вибору за характеристиками та оптову пропозицію.',
          'У PLANDEKA вже є 14 окремих сторінок розмірів, 2 щільності, актуальні ціни й товарний фід. Найбільша можливість — змістовні сторінки під потреби покупців і сильніші сигнали довіри.',
        ],
      },
      {
        heading: 'Що зроблено на сайті',
        bullets: [
          'Додано чотири українськомовні сторінки: тент на причіп, для дров, для сіна й соломи, для навісу.',
          'На сторінках є поради з вимірювання, FAQ, посилання на актуальні розміри й ціни, а також переходи з головної та між сценаріями.',
          'Нові URL додані в sitemap. Замість тисяч однотипних адрес — невеликий набір сторінок з окремою користю.',
        ],
      },
      {
        heading: 'Важливо про результат',
        text: 'Ніхто не може гарантувати позицію вище за всіх конкурентів: на неї впливають історія домену, посилання, ціни, відгуки, наявність і конкуренція за конкретний запит. Тисячі однакових URL не дають переваги й можуть виглядати як спам.',
      },
    ],
  },
  {
    title: 'Конкурентне поле',
    eyebrow: 'ПУБЛІЧНІ СТОРІНКИ, ЩО ПОМІТНІ В ПОШУКУ',
    lead: 'Огляд охоплює помітні українські сайти та майданчики, а не буквально кожного продавця. Частина магазинів працює через маркетплейси, а результати й асортимент змінюються.',
    sections: [
      {
        heading: 'Нішеві продавці',
        bullets: [
          'tarpaulin.com.ua — спеціалізований магазин: окремі категорії за щільністю полотна, зокрема 120 і 160 г/м², а також напрямки для сільського господарства, сіна, будівництва й транспорту. Сильна сторона — тематична глибина.',
          'Budpolimer — каталог для саду й господарства з фільтрами за розміром, щільністю, кольором, матеріалом і виробником; у подачі помітний оптовий напрямок.',
        ],
      },
      {
        heading: 'Маркетплейси',
        bullets: [
          'Epicentr — категорії та фільтри за призначенням, матеріалом і розміром; сильні внутрішній пошук, асортимент і довіра до майданчика.',
          'Rozetka — велика товарна категорія, сортування, ціни, продавці й відгуки. Це сильний конкурент за запитами з готовим наміром купити.',
          'Prom.ua — багато продавців і сторінок під окремі види товару та використання, рейтинги продавців і відгуки. Сильний у довгих запитах; пропозиції можуть суттєво різнитися.',
          'Bigl.ua — додатковий майданчик із лістингами Plandeka та схожих тентів. Ціни залежать від продавця, розміру й щільності.',
        ],
      },
      {
        heading: 'Що не можна чесно виміряти з відкритого перегляду',
        text: 'У цьому звіті немає платних оцінок трафіку, позицій за повним набором запитів, посилального профілю, витрат на рекламу, продажів чи розміру команд. Тому сила доменів і пошукова видимість описані якісно, а не як точні метрики.',
      },
    ],
  },
  {
    title: 'Порівняння пропозицій',
    eyebrow: 'ПОРІВНЮЄМО ТЕ, ЩО МОЖНА ПЕРЕВІРИТИ НА СТОРІНКАХ',
    lead: 'Майданчики перемагають шириною каталогу та відгуками. PLANDEKA може відрізнятися зрозумілим вибором розміру, прямою ціною й відповідями на практичні запитання.',
    matrix: {
      headers: ['Критерій', 'PLANDEKA', 'Tarpaulin', 'Epicentr', 'Rozetka', 'Prom', 'Budpolimer'],
      rows: [
        ['Окрема спеціалізація на тентах', 'Висока', 'Висока', 'Середня', 'Середня', 'Залежить від продавця', 'Середня'],
        ['Вибір за розміром / щільністю', '14 розмірів, 2 щільності', 'Багато категорій щільності', 'Фільтри каталогу', 'Фільтри каталогу', 'Багато різних продавців', 'Фільтри характеристик'],
        ['Сторінки за сценаріями', '4 нові сторінки', 'Окремі категорії', 'Категорії за типом', 'Переважно категорії', 'Сторінки продавців і товарів', 'Загальний каталог'],
        ['Ціна конкретного розміру', 'Ціна за розміром і щільністю', 'Ціна в каталозі', 'Ціна в картках товарів', 'Ціна в картках товарів', 'Ціна в картках продавців', 'Ціна/запит продавцю'],
        ['Відгуки й рейтинги', 'Посилити реальними відгуками', 'Є публічні оцінки', 'Відгуки товарів', 'Відгуки товарів', 'Рейтинги продавців', 'Не основний акцент'],
        ['Пошукова ширина', 'Вузька, цільова', 'Нішева', 'Дуже широка', 'Дуже широка', 'Широка', 'Нішева / оптова'],
      ],
    },
    sections: [
      {
        heading: 'Примітка про ціни',
        text: 'Ціни не зведені в рейтинг «дешевше/дорожче»: для чесного порівняння потрібні однакові габарити, щільність, матеріал, наявність і умови доставки. У конкурентів промоціни й комплектації змінюються; перевіряйте конкретну картку в день замовлення.',
      },
    ],
  },
  {
    title: 'SEO-позиціонування та технічний аудит',
    eyebrow: 'ДЕ ПЛАНДЕКА МОЖЕ ВИГРАТИ',
    lead: 'Позиціонування — не «ще один продавець тента», а простий підбір сірого полотна PLANDEKA за реальним об’єктом, потрібним розміром, щільністю та ціною.',
    sections: [
      {
        heading: 'Запити з наміром купити',
        bullets: [
          'тент на причіп / тент для причепа; розмір кузова, запас на звис і кріплення;',
          'тент для дров / накриття для полінниці; вимірювання штабеля та провітрювання;',
          'тент для сіна й соломи; вибір великих габаритів і кріплення на вулиці;',
          'тент для навісу / сіре тентове полотно; покриття для підготовленого каркаса;',
          'брезент, тент, тентове полотно, сіра плівка / пльонка — формулювання покупців, що ведуть до того самого товару.',
        ],
      },
      {
        heading: 'Знайдений технічний ризик — високий пріоритет',
        text: 'Перевірка сирої HTML-відповіді виробничого сайту показала, що глибокі адреси спочатку віддають заголовок і canonical головної сторінки. React змінює метадані після запуску JavaScript. Google може виконати JavaScript, але це відкладений етап; частина ботів і попередніх переглядів може залишити загальні метадані.',
      },
      {
        heading: 'Що рекомендується далі',
        bullets: [
          'Зробити попередній HTML для кожної сторінки з власними title, description, canonical та основним текстом (SSR або prerender) і перевірити сирі відповіді URL.',
          'Збирати справжні відгуки покупців із дозволом на публікацію; не вигадувати оцінки й не додавати review schema без реальних відгуків.',
          'У Google Search Console окремо перевіряти покази, кліки, індексацію та CTR для чотирьох нових сторінок.',
        ],
      },
    ],
  },
  {
    title: 'План дій і джерела',
    eyebrow: 'ПРІОРИТЕТИ НА НАЙБЛИЖЧІ ТИЖНІ',
    lead: 'Нові сценарні сторінки додані до поточної версії сайту. Щоб вони з’явилися на production, потрібно опублікувати зміни; далі перевірити URL та усунути різницю між метаданими після JavaScript і сирим HTML.',
    sections: [
      {
        heading: 'План',
        bullets: [
          '1. Після публікації перевірити всі чотири URL, sitemap і Google Search Console; запросити індексацію сторінок, якщо потрібно.',
          '2. Вирішити технічне prerender/SSR для глибоких сторінок і повторно перевірити raw HTML: кожен URL має віддавати свій title та canonical.',
          '3. Збирати автентичні відгуки та питання клієнтів; оновлювати тексти реальними запереченнями й прикладами вимірювання.',
          '4. Через 28 днів порівняти покази, кліки, CTR і замовлення з попереднім періодом. Не оцінювати сторінки за позицією в одному ручному пошуку.',
        ],
      },
      {
        heading: 'Джерела',
        sources: [
          ['PLANDEKA — магазин і каталог', 'https://maghazin-tientiv-plandeka.replit.app/'],
          ['PLANDEKA — sitemap', 'https://maghazin-tientiv-plandeka.replit.app/api/sitemap.xml'],
          ['Tarpaulin — головна', 'https://tarpaulin.com.ua/ua/'],
          ['Tarpaulin — тенти 120 г/м²', 'https://tarpaulin.com.ua/ua/g5791353-tenty-plotnye-mocne'],
          ['Tarpaulin — тенти 160 г/м²', 'https://tarpaulin.com.ua/ua/g1196916-tenty-super-mocne'],
          ['Epicentr — тенти від дощу', 'https://epicentrk.ua/ua/shop/tenty/fs/naznachenie-ot-dojdya'],
          ['Epicentr — тенти з тарпауліну', 'https://epicentrk.ua/ua/shop/tenty/fs/material-tarpaulin'],
          ['Rozetka — категорія тентів', 'https://rozetka.com.ua/sadovye-pavilony/c91290/tip-93423=tent'],
          ['Prom — тенти для сіна', 'https://prom.ua/Tenty-dlya-sena.html'],
          ['Prom — тенти й завіси', 'https://prom.ua/Tenty-zavesy'],
          ['Budpolimer — тенти', 'https://budpolimer.com/catalog/dlya-sadu-gorodu/tenti'],
          ['Bigl — водостійкий брезент', 'https://bigl.ua/ua/sc-189746-Brezent-vodostojkij'],
        ],
      },
      {
        heading: 'Межі звіту',
        text: 'Сторінки та пропозиції переглянуті 3 листопада 2026 року; склад і ціни можуть змінитися. Це вибірка помітних конкурентів, а не доказ охоплення кожного продавця чи точна оцінка їхніх позицій.',
      },
    ],
  },
];

if (!fs.existsSync(regularFontPath) || !fs.existsSync(boldFontPath)) {
  throw new Error('Для українського PDF потрібні шрифти DejaVu Sans у /usr/share/fonts/truetype/dejavu/.');
}
fs.mkdirSync(outputDir, { recursive: true });

const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
const regularBase64 = fs.readFileSync(regularFontPath).toString('base64');
const boldBase64 = fs.readFileSync(boldFontPath).toString('base64');
doc.addFileToVFS('DejaVuSans.ttf', regularBase64);
doc.addFont('DejaVuSans.ttf', 'DejaVu', 'normal');
doc.addFileToVFS('DejaVuSans-Bold.ttf', boldBase64);
doc.addFont('DejaVuSans-Bold.ttf', 'DejaVu', 'bold');

const pageWidth = 595.28;
const pageHeight = 841.89;
const margin = 42;
const textWidth = pageWidth - margin * 2;
const lineGap = 14;
let y = 0;

function startPage(page, index) {
  if (index > 0) doc.addPage();
  doc.setFillColor(31, 39, 53);
  doc.rect(0, 0, pageWidth, 105, 'F');
  doc.setFillColor(255, 93, 15);
  doc.rect(0, 101, pageWidth, 4, 'F');
  doc.setFont('DejaVu', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 160, 112);
  doc.text(page.eyebrow, margin, 34);
  doc.setFontSize(23);
  doc.setTextColor(255, 255, 255);
  doc.text(page.title, margin, 68);
  doc.setDrawColor(226, 226, 220);
  doc.line(margin, pageHeight - 40, pageWidth - margin, pageHeight - 40);
  doc.setFont('DejaVu', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(104, 110, 119);
  doc.text('PLANDEKA · SEO для українського ринку · дослідження 03.11.2026', margin, pageHeight - 24);
  doc.text(`${index + 1} / ${pages.length}`, pageWidth - margin, pageHeight - 24, { align: 'right' });
  y = 132;
}

function addText(text, { size = 10, bold = false, color = [47, 53, 63], indent = 0, after = 8 } = {}) {
  doc.setFont('DejaVu', bold ? 'bold' : 'normal');
  doc.setFontSize(size);
  doc.setTextColor(...color);
  const lines = doc.splitTextToSize(text, textWidth - indent);
  doc.text(lines, margin + indent, y);
  y += lines.length * (size * 1.45) + after;
}

function addSectionTitle(title) {
  if (y > pageHeight - 120) return;
  doc.setFont('DejaVu', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(31, 39, 53);
  doc.text(title, margin, y);
  y += 20;
}

function addBullet(text) {
  const lines = doc.splitTextToSize(text, textWidth - 20);
  doc.setFillColor(255, 93, 15);
  doc.circle(margin + 3, y - 4, 2, 'F');
  doc.setFont('DejaVu', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(47, 53, 63);
  doc.text(lines, margin + 12, y);
  y += lines.length * 13 + 6;
}

function addMatrix(matrix) {
  const colWidths = [86, 63, 67, 62, 61, 65, 70];
  const rowHeight = 52;
  const startX = margin;
  let top = y;
  doc.setFillColor(31, 39, 53);
  doc.rect(startX, top, textWidth, 38, 'F');
  let x = startX;
  matrix.headers.forEach((header, i) => {
    doc.setFont('DejaVu', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(255, 255, 255);
    doc.text(doc.splitTextToSize(header, colWidths[i] - 7), x + 4, top + 14);
    x += colWidths[i];
  });
  top += 38;
  matrix.rows.forEach((row, rowIndex) => {
    if (rowIndex % 2 === 0) {
      doc.setFillColor(246, 245, 241);
      doc.rect(startX, top, textWidth, rowHeight, 'F');
    }
    x = startX;
    row.forEach((cell, colIndex) => {
      doc.setFont('DejaVu', colIndex === 0 ? 'bold' : 'normal');
      doc.setFontSize(6.9);
      doc.setTextColor(colIndex === 0 ? 31 : 63, colIndex === 0 ? 39 : 70, colIndex === 0 ? 53 : 78);
      doc.text(doc.splitTextToSize(cell, colWidths[colIndex] - 8), x + 4, top + 13);
      x += colWidths[colIndex];
    });
    doc.setDrawColor(225, 225, 220);
    doc.line(startX, top + rowHeight, startX + textWidth, top + rowHeight);
    top += rowHeight;
  });
  y = top + 18;
}

for (const [index, page] of pages.entries()) {
  startPage(page, index);
  if (page.lead) addText(page.lead, { size: 12, bold: true, color: [31, 39, 53], after: 16 });
  if (page.matrix) addMatrix(page.matrix);
  for (const section of page.sections) {
    addSectionTitle(section.heading);
    if (section.text) addText(section.text, { size: 9.2, after: 10 });
    for (const bullet of section.bullets ?? []) addBullet(bullet);
    if (section.sources) {
      for (const [label, url] of section.sources) {
        addText(`${label} — ${url}`, { size: 7.2, color: [33, 86, 150], after: 4 });
      }
    }
  }
}

doc.setProperties({
  title: 'SEO-конкурентний звіт PLANDEKA для України',
  subject: 'Порівняння відкритих сторінок конкурентів і пріоритети SEO',
  author: 'PLANDEKA',
  keywords: 'SEO, тенти, брезент, Україна, PLANDEKA',
});
doc.save(pdfPath);

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
const pagesHtml = pages.map((page, index) => {
  const blocks = [];
  if (page.lead) blocks.push(`<p class="lead">${escapeHtml(page.lead)}</p>`);
  if (page.matrix) {
    blocks.push(`<div class="table-wrap"><table><thead><tr>${page.matrix.headers.map((cell) => `<th>${escapeHtml(cell)}</th>`).join('')}</tr></thead><tbody>${page.matrix.rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
  }
  for (const section of page.sections) {
    blocks.push(`<section><h2>${escapeHtml(section.heading)}</h2>`);
    if (section.text) blocks.push(`<p>${escapeHtml(section.text)}</p>`);
    if (section.bullets) blocks.push(`<ul>${section.bullets.map((bullet) => `<li>${escapeHtml(bullet)}</li>`).join('')}</ul>`);
    if (section.sources) blocks.push(`<ul class="sources">${section.sources.map(([label, url]) => `<li><a href="${escapeHtml(url)}" target="_blank" rel="noreferrer">${escapeHtml(label)}</a><small>${escapeHtml(url)}</small></li>`).join('')}</ul>`);
    blocks.push('</section>');
  }
  return `<article class="page"><header><p>${escapeHtml(page.eyebrow)}</p><h1>${escapeHtml(page.title)}</h1></header><main>${blocks.join('')}</main><footer>PLANDEKA · SEO для українського ринку · ${index + 1} / ${pages.length}</footer></article>`;
}).join('');

const html = `<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SEO-конкурентний звіт PLANDEKA для України</title>
<meta name="description" content="Порівняння українських сайтів, що продають тенти, та план SEO для PLANDEKA. Дослідження 3 листопада 2026 року.">
<style>
:root{font-family:Arial,"DejaVu Sans",sans-serif;color:#2f3540;background:#eeede8;font-size:15px;line-height:1.55}
*{box-sizing:border-box}body{margin:0;padding:28px 14px 60px}.page{position:relative;max-width:850px;min-height:1100px;margin:0 auto 28px;background:#fff;padding:0 50px 66px;box-shadow:0 12px 38px #19202c1a;overflow:hidden}
header{margin:0 -50px 30px;padding:27px 50px 22px;background:#1f2735;color:#fff;border-bottom:4px solid #ff5d0f}
header p{margin:0 0 13px;color:#ff9f70;font-size:11px;font-weight:700;letter-spacing:.1em}
h1{font-size:30px;line-height:1.2;margin:0}h2{font-size:18px;color:#1f2735;margin:26px 0 8px}
p{margin:0 0 12px}.lead{font-size:18px;line-height:1.5;font-weight:700;color:#1f2735;margin-bottom:28px}
ul{margin:7px 0 18px;padding-left:21px}li{margin:0 0 10px}li::marker{color:#ff5d0f}
.table-wrap{overflow-x:auto;margin:12px 0 20px}table{border-collapse:collapse;width:100%;font-size:12px}th{background:#1f2735;color:white;text-align:left}th,td{padding:9px 7px;border-bottom:1px solid #e2e2dc;vertical-align:top}tbody tr:nth-child(odd){background:#f6f5f1}
.sources{list-style:none;padding:0}.sources li{border-bottom:1px solid #e5e4df;padding:8px 0}.sources small{display:block;color:#6b717a;overflow-wrap:anywhere}
footer{position:absolute;bottom:25px;left:50px;right:50px;border-top:1px solid #e2e2dc;padding-top:10px;color:#737982;font-size:11px}
@media(max-width:600px){body{padding:0}.page{min-height:100vh;margin:0 0 12px;padding:0 20px 60px;box-shadow:none}header{margin:0 -20px 24px;padding:24px 20px 20px}h1{font-size:25px}.lead{font-size:16px}footer{left:20px;right:20px}table{min-width:710px}}
@media print{body{background:white;padding:0}.page{max-width:none;min-height:0;height:297mm;margin:0;box-shadow:none;page-break-after:always;padding-bottom:20mm}header{-webkit-print-color-adjust:exact;print-color-adjust:exact}footer{position:absolute}}
</style>
</head>
<body>${pagesHtml}</body>
</html>`;
fs.writeFileSync(htmlPath, html, 'utf8');
console.log(`Wrote ${pdfPath}`);
console.log(`Wrote ${htmlPath}`);
