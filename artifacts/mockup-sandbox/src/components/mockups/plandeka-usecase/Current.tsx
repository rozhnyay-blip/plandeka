import "./_group.css";

const steps = [
  ["Виміряйте кузов", "Запишіть довжину й ширину вантажної платформи та висоту борту."],
  ["Додайте запас", "Передбачте матеріал для бокового звису та натягування на гачки чи мотузку."],
  ["Оберіть щільність", "120 г/м² — стандартний варіант; 160 г/м² — щільніший і важчий тент."],
];

const sizes = [
  { label: "2×3", area: 6, prices: ["300 грн", "360 грн"] },
  { label: "3×4", area: 12, prices: ["360 грн", "480 грн"] },
  { label: "3×5", area: 15, prices: ["390 грн", "540 грн"] },
  { label: "4×5", area: 20, prices: ["520 грн", "720 грн"] },
  { label: "4×6", area: 24, prices: ["624 грн", "864 грн"] },
  { label: "5×6", area: 30, prices: ["780 грн", "1 080 грн"] },
];

const faq = [
  ["Який розмір тента потрібен на причіп?", "Відштовхуйтеся від розміру кузова та бажаного звису. Звірте фактичні габарити тента на сторінці товару; виробник допускає відхилення розміру ±5%."],
  ["Яку щільність обрати для причепа?", "У магазині є варіанти 120 і 160 г/м². Посилений варіант важчий; обирайте його, якщо це відповідає вашим умовам використання та кріплення."],
  ["Чи можна закріпити тент за люверси?", "Так, металеві люверси розміщені по периметру приблизно через метр. Натягуйте тент рівномірно й надійно фіксуйте вантаж."],
];

export function Current() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 bg-secondary text-secondary-foreground">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <a href="#" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-sm bg-primary"><span className="eyelet" /></span>
            <span className="leading-none"><span className="block text-[10px] font-bold uppercase tracking-[.25em] text-accent">Тенти</span><span className="font-display text-lg font-black">PLANDEKA</span></span>
          </a>
          <nav className="hidden gap-6 text-sm font-semibold md:flex">
            <a href="#sizes">Розміри і ціни</a><a href="#faq">Питання</a><a href="tel:+380966076787">096 607 67 87</a>
          </nav>
          <a href="#sizes" className="rounded-sm bg-accent px-4 py-2 text-sm font-bold text-accent-foreground">Обрати тент</a>
        </div>
        <div className="tape h-1.5" />
      </header>

      <main>
        <section className="bg-secondary text-secondary-foreground">
          <div className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:pb-16">
            <nav aria-label="Навігація" className="flex flex-wrap items-center gap-2 text-xs font-semibold opacity-70">
              <a href="#">Тенти PLANDEKA</a><span>/</span><span className="text-accent">Тент на причіп: як підібрати розмір</span>
            </nav>
            <div className="mt-8 max-w-3xl">
              <p className="inline-flex items-center gap-2 rounded-sm border border-accent/40 px-2.5 py-1 text-xs font-bold uppercase tracking-[.2em] text-accent"><span className="eyelet scale-75" /> Поради й підбір розміру</p>
              <h1 className="font-display mt-4 text-[2.35rem] font-black leading-tight sm:text-5xl">Тент на причіп: як підібрати розмір</h1>
              <div className="mt-5 space-y-3 text-base opacity-80 sm:text-lg">
                <p>Тент PLANDEKA з металевими люверсами підходить для тимчасового накриття вантажу на легковому причепі та його захисту під час зберігання. На сторінці кожного розміру є ціна, площа, орієнтовна вага й кількість люверсів.</p>
                <p>Перед вибором виміряйте саме кузов причепа, а не його габарити разом із дишлом. Додайте запас на звис і кріплення з кожного боку. Потрібний запас залежить від висоти борту та способу фіксації.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto mt-12 grid max-w-6xl gap-4 px-4 md:grid-cols-3">
          {steps.map(([title, text], i) => (
            <article key={title} className="rounded-sm border-2 border-border bg-card p-5">
              <div className="flex items-center justify-between"><span className="text-primary">{["⌖", "✓", "◇"][i]}</span><span className="font-num text-3xl font-bold text-primary/40">0{i + 1}</span></div>
              <h2 className="font-display mt-4 text-xl font-black">{title}</h2><p className="mt-2 text-sm text-muted-foreground">{text}</p>
            </article>
          ))}
        </section>

        <section id="sizes" className="mx-auto mt-14 max-w-6xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><p className="font-num text-sm font-bold text-primary">РОЗМІРИ Й ЦІНИ</p><h2 className="font-display mt-2 text-3xl font-black">Тенти для цього завдання</h2></div>
            <a href="#sizes" className="font-bold text-primary underline underline-offset-4">Усі розміри →</a>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sizes.map((size) => (
              <article key={size.label} className="rounded-sm border-2 border-border bg-card p-5">
                <div className="grid h-32 place-items-center rounded-sm bg-muted/50"><div className="h-16 w-28 border-2 border-slate-500 bg-slate-300" /></div>
                <a href="#sizes" className="font-display mt-4 block text-xl font-black">Тент {size.label} м</a>
                <p className="mt-1 text-sm text-muted-foreground">{size.area} м² · ціна за весь тент від</p><p className="font-num mt-1 text-3xl font-bold text-primary">{size.prices[0]}</p>
                <div className="mt-4 flex flex-wrap gap-2"><span className="rounded-sm bg-muted px-2.5 py-1.5 text-xs font-semibold">120 г/м² · {size.prices[0]}</span><span className="rounded-sm bg-muted px-2.5 py-1.5 text-xs font-semibold">160 г/м² · {size.prices[1]}</span></div>
                <div className="mt-4 grid grid-cols-2 gap-2"><button className="rounded-sm border-2 border-secondary px-2 py-2 text-xs font-bold">Обрати 120</button><button className="rounded-sm border-2 border-secondary px-2 py-2 text-xs font-bold">Обрати 160</button></div>
              </article>
            ))}
          </div>
          <div className="mt-6 rounded-sm bg-secondary p-4 text-sm text-secondary-foreground">Відправляємо Новою Поштою по Україні. Вартість доставки оплачується перевізнику за його чинним тарифом.</div>
        </section>

        <section id="faq" className="mx-auto mt-16 max-w-3xl px-4">
          <p className="font-num text-sm font-bold text-primary">ПОШИРЕНІ ЗАПИТАННЯ</p><h2 className="font-display mt-2 text-3xl font-black">Що варто врахувати</h2>
          <div className="mt-5 divide-y divide-border border-y border-border">{faq.map(([q, a]) => <article key={q} className="py-4"><h3 className="font-bold">{q}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{a}</p></article>)}</div>
        </section>
      </main>
    </div>
  );
}
