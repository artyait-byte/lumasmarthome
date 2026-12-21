# LUMA Smart Home: сайт lumasmarthome.com

Маркетинговый сайт студии smart home (Sarasota и Manatee). Это SPA на React (`js/app.js`),
для которого собираются SEO-оболочки и prerender. Хостинг Netlify, деплой идёт из `main`.
Общие правила работы лежат в `~/.claude/CLAUDE.md`. Долгие задачи ведутся по скиллу `long-run`.

## Команды
- Сборка (то же, что на Netlify): `npm run build`. Шаги: `generate-seo-pages.py`, `prerender.mjs`, `agent-files.mjs`.
- Только SEO-оболочки, sitemap и robots: `python3 scripts/generate-seo-pages.py`.
- Превью: `.claude/launch.json`, имя `luma`, порт 8766 (`scripts/devserver.py`, без кэша).
- Картинки: `scripts/make-webp.py`, OG: `scripts/make-og.py`, грейд кадра: `scripts/photo_grade.sh`.

## Где что лежит
- Контент страниц и городов: `scripts/seo_content.py`, `scripts/content.py`. Сгенерированный HTML руками не правят.
- Реестр картинок: `js/images.js`. Кейсы: `LUMA_CASES` в `js/app.js`.
- Редизайн под Fusion: `docs/HANDOFF-REDESIGN.md`. SEO: `docs/SEO-PLAYBOOK.md`. Фото: `docs/IMAGE-GUIDE.md`, `docs/IMAGE-REFERENCES.md`.
- Редиректы, CSP и сборка: `netlify.toml`. README про «сборки нет» устарел, верен `netlify.toml`.

## Как работать в этом репо
- Своя ветка или worktree, результат уходит PR'ом в `main`. Merge и `netlify deploy --prod` только с «да» Артёма.
- После правки ассетов поднять cache-buster: `?v=` в `app.js` и `images.js`.
- «Готово» значит, что `npm run build` прошёл, страница проверена в превью JS-замером или скриншотом, а вывод показан.
- Скриншотам из browser pane не доверять: размеры проверять JS-замерами. Hover в pane не вызывает
  React-события, поэтому шлём синтетические mouseover и mouseout.

## Подводные камни (что уже ломали)
- Ничего не выдумывать: ни кейсов, ни отзывов, ни цифр, ни сертификатов. Только реальные кейсы, даже со средними фото.
- На /work только подтверждённые локации. Кейс гольф-симулятора идёт без имени и адреса клиента и без модели проектора.
- Зона обслуживания только Sarasota и Manatee. Naples, Fort Myers и Punta Gorda редиректят 301 на хаб.
- Бренды раздельно: на этом сайте не упоминать LUMA Christmas Lighting.
- Нельзя делать 301 с реальных страниц (/lighting, /about, …) на `/`: Google схлопывал сайт в один URL.
- Кредиты Higgsfield тратить только после «да» на конкретный кадр, сначала `higgsfield generate cost`.
- Сертификаты на About подаются как сертификаты нашей монтажной команды (SmartNova), подтверждение по запросу.
