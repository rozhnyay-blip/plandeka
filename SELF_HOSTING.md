# Перенесення PLANDEKA на власний ПК (VS Code + 24/7 хостинг)

Цей посібник описує повний перенос інтернет-магазину PLANDEKA з Replit на ваш комп’ютер через GitHub та запуск у режимі 24/7.

---

## 1. Що потрібно встановити на ПК

1. **Git** — https://git-scm.com/downloads
2. **VS Code** — https://code.visualstudio.com/
3. **Node.js 22 LTS (або 24 LTS)** — https://nodejs.org/
4. **pnpm** — після встановлення Node.js відкрийте термінал у VS Code й виконайте:
   ```bash
   corepack enable
   corepack prepare pnpm@10 --activate
   ```
5. **PostgreSQL 16** — один із двох варіантів:
   - **Варіант А (простий для Windows):** встановити PostgreSQL 16 з https://www.postgresql.org/download/windows/ (запам’ятайте пароль користувача `postgres`, створіть базу `plandeka`).
   - **Варіант Б (через Docker Desktop):** встановити Docker Desktop і в папці проєкту виконати `docker compose up -d` — база підніметься сама за файлом `docker-compose.yml`.
6. **PM2** (щоб сайт працював у фоні 24/7 та сам перезапускався після збоїв і перезавантажень ПК):
   ```bash
   npm install -g pm2
   ```
7. **Cloudflare Tunnel (`cloudflared`)** — безкоштовний спосіб відкрити сайт в інтернет із вашого ПК **без білого IP і без відкриття портів на роутері**, одразу з HTTPS:
   - https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/

---

## 2. Перенесення коду через GitHub у VS Code

1. У Replit відкрийте вкладку **Git** і прив’яжіть свій **приватний** репозиторій на GitHub, після чого зробіть **Commit & Push**.
   - Файли `.env`, `backups/`, `logs/`, `*.sql` уже додані в `.gitignore`, тому паролі й дампи бази не потраплять на GitHub.
2. На вашому ПК відкрийте **VS Code** → `Ctrl+Shift+P` → **Git: Clone** → вставте посилання на ваш GitHub-репозиторій.
3. Відкрийте термінал у VS Code (`Ctrl + ~`) і встановіть залежності:
   ```bash
   pnpm install
   ```

---

## 3. Налаштування файлу `.env`

1. Скопіюйте `.env.example` у файл `.env` в корені проєкту.
2. Заповніть значення:
   - **`DATABASE_URL`** — рядок підключення до вашого локального PostgreSQL.
     - Якщо запускали через `docker compose up -d`, залиште:
       `postgresql://plandeka:plandeka_password@localhost:5432/plandeka`
   - **`CLERK_PUBLISHABLE_KEY`**, **`CLERK_SECRET_KEY`**, **`VITE_CLERK_PUBLISHABLE_KEY`**:
     - **Важливо:** ключі Clerk на Replit прив’язані до Replit. Для власного ПК зареєструйте безкоштовний акаунт на https://clerk.com, створіть застосунок PLANDEKA і вставте ключі з розділу **API Keys** (до 10 000 користувачів на місяць безкоштовно, а в кабінет заходите лише ви).
     - **`OWNER_EMAILS`** — ваша пошта (наприклад, `rozhnyay@gmail.com`), з якою ви входите в Clerk.
   - **`SITE_URL`** і **`VITE_SITE_URL`**:
     - Для перевірки на ПК: `http://localhost:3000`
     - Коли підключите свій домен (наприклад, `https://plandeka.com.ua`), вкажіть його в обох полях і перезберіть сайт (`pnpm run pc:build`).
   - **`MOYE_CRM_BASE_URL`**, **`MOYE_CRM_WEBHOOK_URL`**, **`MOYE_CRM_TOKEN`** — ті самі дані підключення до вашої CRM.

---

## 4. Перенесення бази даних із Replit на ПК

Якщо хочете перенести всі наявні товари, ціни, залишки складу, SEO-сторінки та замовлення:

1. **У Replit (вкладка Shell)** зробіть дамп бази:
   ```bash
   pnpm run db:backup
   ```
   У папці `backups/` з’явиться файл `plandeka-....sql`. Завантажте його на ПК (вручну через дерево файлів Replit — **не комітьте в GitHub**).
2. **На ПК у VS Code** завантажте дамп у вашу локальну базу:
   ```bash
   psql "postgresql://plandeka:plandeka_password@localhost:5432/plandeka" -f backups/plandeka-XXXX.sql
   ```
3. Перевірте, що схема актуальна:
   ```bash
   pnpm run db:push
   ```

*(Якщо починаєте з чистої бази, виконайте лише `pnpm run db:push`.)*

---

## 5. Збірка та запуск на ПК

### Для розробки й редагування у VS Code:
```bash
pnpm run pc:dev
```
Відкриється сайт на `http://localhost:5173` (запити `/api` автоматично йдуть на локальний API-сервер `8080`).

### Для бойової роботи 24/7 (продакшн):
```bash
pnpm run pc:build
pnpm run pc:start
```
Сайт і API працюватимуть разом на одному порту: `http://localhost:3000`.

### Запуск через PM2 (автоперезапуск 24/7):
```bash
pm2 start ecosystem.config.cjs
pm2 save
```
Щоб PM2 автоматично піднімав сайт після перезавантаження ПК:
- **На Linux / Ubuntu:** виконайте `pm2 startup` і запустіть команду, яку він покаже.
- **На Windows:** встановіть `npm install -g pm2-windows-startup` і виконайте `pm2-startup install` (або додайте запуск `pm2 resurrect` у Планувальник завдань Windows при старті системи).

---

## 6. Як відкрити сайт в інтернет (домен + HTTPS)

Найкращий і найбезпечніший спосіб для домашнього ПК — **Cloudflare Tunnel**:

1. Купіть домен (наприклад, `plandeka.com.ua` або `.ua` / `.shop`) і додайте його в безкоштовний акаунт на https://cloudflare.com.
2. У Cloudflare Zero Trust → **Networks → Tunnels** створіть тунель і встановіть службу `cloudflared` на ПК (Cloudflare дасть готову команду для Windows/Linux).
3. У налаштуваннях тунелю додайте Public Hostname:
   - **Domain:** ваш домен (наприклад, `plandeka.com.ua`)
   - **Service:** `http://localhost:3000`
4. Оновіть у `.env`:
   ```env
   SITE_URL=https://plandeka.com.ua
   VITE_SITE_URL=https://plandeka.com.ua
   ```
5. Перезберіть і перезапустіть сервер:
   ```bash
   pnpm run pc:build
   pm2 restart plandeka-shop
   ```
6. Після переїзду на новий домен не забудьте:
   - додати новий домен у **Google Search Console** та **Google Merchant Center** (новий фід: `https://ВАШ_ДОМЕН/api/merchant-feed.xml`);
   - у **Clerk Dashboard** перемкнути ключі на Production для вашого домену.

---

## 7. Поради для стабільного 24/7 хостингу на ПК

- **Живлення та сон:** вимкніть режим сну й гібернацію ПК у налаштуваннях живлення Windows/Linux (екран можна вимикати, сам ПК — ніколи).
- **BIOS:** увімкніть опцію **Restore on AC Power Loss → Power On**, щоб після зникнення й появи світла комп’ютер сам вмикався.
- **ДБЖ (UPS):** обов’язково поставте хоча б базовий ДБЖ на ПК і роутер. Раптове вимкнення електрики може пошкодити файли бази PostgreSQL, а з ДБЖ сайт продовжить працювати або коректно збереже дані.
- **Кабель замість Wi-Fi:** підключіть ПК до роутера мережевим кабелем (Ethernet) — стабільніше й менше обривів.
- **Щоденні бекапи БД:** уже налаштовані. `pm2 start ecosystem.config.cjs` запускає процес `plandeka-backup`, який щодня о 03:00 зберігає копію бази в `backups/` і тримає 30 останніх. Вручну: `pnpm run db:backup`. Щоб копії не загинули разом із диском, вкажіть у `.env` `BACKUP_COPY_DIR` — папку на іншому диску або в хмарі, що синхронізується (Google Drive, Proton Drive тощо). Відновлення: `psql "<DATABASE_URL>" -f backups/plandeka-XXXX.sql` у **порожню** базу.
- **Чесна порада (ПК vs VPS):** домашній ПК добре підходить для старту й економії, але якщо у вас часто зникає світло чи інтернет — покупці та Google-бот бачитимуть «сайт недоступний», і позиції в Google можуть просісти. У такому разі той самий GitHub-репозиторій і цей же `ecosystem.config.cjs` можна за 15 хвилин перенести на недорогий європейський VPS (від ~4–5 €/міс, наприклад Hetzner) з 99,9% аптайму.
