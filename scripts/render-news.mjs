import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const locales = {
  en: { title: "Selected News", link: "View all news" },
  ko: { title: "주요 소식", link: "전체 소식 보기" },
  zh: { title: "精选动态", link: "查看全部动态" },
  ja: { title: "主なニュース", link: "すべてのニュースを見る" },
  es: { title: "Noticias destacadas", link: "Ver todas las noticias" },
  fr: { title: "Actualités marquantes", link: "Voir toutes les actualités" },
};

const news = JSON.parse(readFileSync(join(root, "news.json"), "utf8"));
const ids = new Set();
for (const entry of news) {
  const date = new Date(entry.date);
  if (!/^[a-z][a-z0-9-]*$/.test(entry.id) || ids.has(entry.id)) {
    throw new Error("Invalid or duplicate news entry ID: " + entry.id);
  }
  if (!/^\d{4}(-\d{2}){0,2}$/.test(entry.date) || Number.isNaN(date.valueOf()) ||
      !date.toISOString().startsWith(entry.date)) {
    throw new Error("Invalid news date on " + entry.id);
  }
  for (const language of Object.keys(locales)) {
    const copy = entry.text[language];
    if (typeof copy?.headline !== "string" || !copy.headline.trim()) {
      throw new Error("Missing " + language + " headline on " + entry.id);
    }
    if (copy.detail !== undefined && (typeof copy.detail !== "string" || !copy.detail.trim())) {
      throw new Error("Invalid " + language + " detail on " + entry.id);
    }
  }
  ids.add(entry.id);
}
news.sort((first, second) => second.date.localeCompare(first.date));

const selected = news.filter(entry => entry.selected === true);
const years = new Map();
for (const entry of news) {
  const year = entry.date.slice(0, 4);
  if (!years.has(year)) years.set(year, []);
  years.get(year).push(entry);
}

function renderList(entries, language, formatDate, indent) {
  const lines = [indent + '<ul class="dated" role="list">'];
  for (const entry of entries) {
    const { headline, detail } = entry.text[language];
    lines.push(
      indent + '  <li id="' + entry.id + '">',
      indent + '    <time class="when" datetime="' + entry.date + '">' + formatDate(entry.date) + '</time>',
      indent + '    <div class="news-entry">',
      indent + '      <p class="news-headline"><strong>' + headline + '</strong></p>',
    );
    if (detail) lines.push(indent + '      <p class="news-detail">' + detail + '</p>');
    lines.push(indent + '    </div>', indent + '  </li>');
  }
  lines.push(indent + "</ul>");
  return lines.join("\n");
}

function replaceRegion(file, region, render) {
  const html = readFileSync(file, "utf8");
  if (!region.test(html)) throw new Error("Missing news region in " + file);
  const updated = html.replace(region, (_matched, indent, openTag) => render(indent, openTag));
  if (updated !== html) writeFileSync(file, updated);
}

for (const [language, labels] of Object.entries(locales)) {
  const directory = language === "en" ? root : join(root, language);
  const locale = language === "zh" ? "zh-Hans" : language;
  const dateOptions = { year: "numeric", month: "short", timeZone: "UTC" };
  const monthFormatter = new Intl.DateTimeFormat(locale, dateOptions);
  const dayFormatter = new Intl.DateTimeFormat(locale, { ...dateOptions, day: "numeric" });
  const shortDate = date => date.length === 4 ? date : monthFormatter.format(new Date(date));
  const preciseDate = date => date.length === 10 ? dayFormatter.format(new Date(date)) : shortDate(date);
  replaceRegion(join(directory, "index.html"),
    /^([ \t]*)(<section\b(?=[^>]*\bid="news")[^>]*>)[\s\S]*?<\/section>/m,
    (indent, openTag) => [
      indent + openTag,
      indent + '  <h2 id="news-title">' + labels.title + '</h2>',
      renderList(selected, language, shortDate, indent + "  "),
      indent + '  <p class="news-archive-link"><a href="news.html">' + labels.link +
        ' <span aria-hidden="true">→</span></a></p>',
      indent + "</section>",
    ].join("\n"));
  replaceRegion(join(directory, "news.html"),
    /^([ \t]*)(<div\b(?=[^>]*\bid="news-archive")[^>]*>)[\s\S]*?<\/div>(?=\s*<\/div>\s*<\/main>)/m,
    (indent, openTag) => {
      const sections = [indent + openTag];
      for (const [year, entries] of years) {
        sections.push(
          indent + '  <section aria-labelledby="news-' + year + '">',
          indent + '    <h2 id="news-' + year + '">' + year + '</h2>',
          renderList(entries, language, preciseDate, indent + "    "),
          indent + "  </section>",
        );
      }
      return sections.concat(indent + "</div>").join("\n");
    });
}
