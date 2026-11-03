import { useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronDown,
  CircleHelp,
  MoveUpRight,
  Phone,
  Ruler,
  Truck,
} from "lucide-react";
import "./_group.css";

const sizes = [
  { label: "2×3", area: "6", price120: "300", price160: "360", note: "компактний кузов" },
  { label: "3×4", area: "12", price120: "360", price160: "480", note: "поширений формат" },
  { label: "3×5", area: "15", price120: "390", price160: "540", note: "довша платформа" },
  { label: "4×5", area: "20", price120: "520", price160: "720", note: "більший причіп" },
  { label: "4×6", area: "24", price120: "624", price160: "864", note: "з запасом на звис" },
  { label: "5×6", area: "30", price120: "780", price160: "1 080", note: "просторе накриття" },
];

const questions = [
  {
    q: "Як точно підібрати розмір?",
    a: "Виміряйте вантажну платформу без дишла, врахуйте висоту борту та потрібний звис для кріплення. Габарити виробу можуть відрізнятися на ±5%.",
  },
  {
    q: "Чим відрізняються 120 і 160 г/м²?",
    a: "У каталозі є два варіанти щільності: 120 г/м² та 160 г/м². Щільніший тент важчий — при виборі врахуйте спосіб фіксації та умови використання.",
  },
  {
    q: "Як відправляєте замовлення?",
    a: "Відправлення Новою Поштою по Україні. Доставку оплачує покупець безпосередньо перевізнику за його чинним тарифом.",
  },
];

type Selection = { size: string; density: number; price: string };

export function Professional() {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [openQuestion, setOpenQuestion] = useState<number | null>(0);

  const chooseSize = (size: (typeof sizes)[number], density: number) => {
    setSelection({
      size: size.label,
      density,
      price: density === 120 ? size.price120 : size.price160,
    });
  };

  return (
    <div className="pro-page">
      <style>{`
        .pro-page {
          --pro-ink: #202832;
          --pro-paper: #f3f0e7;
          --pro-panel: #fffdf7;
          --pro-line: #d9d5ca;
          --pro-orange: #e95f22;
          --pro-yellow: #f2bd32;
          --pro-muted: #666d70;
          min-height: 100vh;
          overflow: hidden;
          background: var(--pro-paper);
          color: var(--pro-ink);
          font-family: var(--app-font-sans);
        }
        .pro-page * { box-sizing: border-box; }
        .pro-page a, .pro-page button { -webkit-tap-highlight-color: transparent; }
        .pro-page a:focus-visible, .pro-page button:focus-visible, .pro-page summary:focus-visible {
          outline: 3px solid var(--pro-orange); outline-offset: 4px;
        }
        .pro-wrap { width: min(1160px, calc(100% - 48px)); margin: 0 auto; }
        .pro-topbar { position: sticky; top: 0; z-index: 20; background: var(--pro-ink); color: #f5f2e8; }
        .pro-nav { display: flex; align-items: center; justify-content: space-between; min-height: 72px; gap: 20px; }
        .pro-brand { display: inline-flex; align-items: center; gap: 11px; color: inherit; text-decoration: none; }
        .pro-mark { display: grid; width: 39px; height: 39px; place-items: center; background: var(--pro-orange); }
        .pro-eyelet { display: block; width: 15px; height: 15px; border: 4px solid #c8cbca; border-radius: 50%; background: #f4f0e4; box-shadow: 0 0 0 1px #31363b; }
        .pro-brand small { display: block; color: var(--pro-yellow); font-size: 9px; line-height: 1; font-weight: 800; letter-spacing: .26em; text-transform: uppercase; }
        .pro-brand strong { display: block; margin-top: 4px; font-family: var(--app-font-serif); font-size: 18px; letter-spacing: -.05em; }
        .pro-links { display: flex; align-items: center; gap: clamp(15px, 3vw, 38px); }
        .pro-links a { color: #f5f2e8; font-size: 12px; font-weight: 700; text-decoration: none; }
        .pro-links a:hover { color: var(--pro-yellow); }
        .pro-head-cta { display: inline-flex; align-items: center; gap: 9px; padding: 12px 15px; background: var(--pro-yellow); color: var(--pro-ink); font-size: 12px; font-weight: 800; text-decoration: none; white-space: nowrap; }
        .pro-tape { height: 5px; background: repeating-linear-gradient(135deg, #ec6427 0 19px, #f2bd32 19px 38px, #202832 38px 57px); }
        .pro-hero { position: relative; background: var(--pro-ink); color: #f5f2e8; }
        .pro-hero::after { position: absolute; right: -70px; bottom: -148px; width: 340px; height: 340px; border: 1px solid rgb(255 255 255 / 9%); border-radius: 50%; content: ""; pointer-events: none; }
        .pro-crumb { padding-top: 23px; color: #bac0bf; font-size: 11px; font-weight: 600; }
        .pro-crumb span { padding: 0 9px; color: var(--pro-yellow); }
        .pro-hero-grid { display: grid; grid-template-columns: 1.05fr .95fr; align-items: center; gap: 46px; padding: 38px 0 78px; }
        .pro-kicker { display: inline-flex; align-items: center; gap: 9px; padding: 8px 10px; border: 1px solid rgb(242 189 50 / 50%); color: var(--pro-yellow); font-size: 10px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; }
        .pro-kicker i { display: block; width: 7px; height: 7px; border-radius: 50%; background: var(--pro-yellow); }
        .pro-hero h1 { max-width: 610px; margin: 22px 0 19px; font-family: var(--app-font-serif); font-size: clamp(38px, 5.1vw, 68px); font-weight: 900; line-height: 1.02; letter-spacing: -.065em; }
        .pro-hero h1 em { color: var(--pro-yellow); font-style: normal; }
        .pro-lede { max-width: 540px; margin: 0; color: #d0d4d2; font-size: 15px; line-height: 1.8; }
        .pro-hero-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 20px; margin-top: 29px; }
        .pro-button { display: inline-flex; min-height: 49px; align-items: center; justify-content: center; gap: 12px; padding: 0 18px; background: var(--pro-orange); color: white; font-size: 13px; font-weight: 800; text-decoration: none; border: 0; cursor: pointer; transition: transform .18s ease, background .18s ease; }
        .pro-button:hover { transform: translateY(-2px); background: #cf4f19; }
        .pro-text-link { display: inline-flex; align-items: center; gap: 8px; color: #f5f2e8; font-size: 12px; font-weight: 700; text-decoration: none; }
        .pro-hero-photo { position: relative; aspect-ratio: 1.65; background: #e9e7df; }
        .pro-hero-photo img { position: absolute; width: 100%; height: 100%; object-fit: cover; object-position: center top; }
        .pro-photo-tag { position: absolute; right: 14px; bottom: 14px; left: 14px; display: flex; align-items: center; justify-content: space-between; gap: 15px; padding: 14px 16px; background: rgb(32 40 50 / 92%); color: #fff; }
        .pro-photo-tag strong { font-family: var(--app-font-serif); font-size: 14px; }
        .pro-photo-tag span { color: #d9dcd7; font-size: 10px; }
        .pro-eyebrow { color: var(--pro-orange); font-family: var(--app-font-mono); font-size: 11px; font-weight: 700; letter-spacing: .09em; }
        .pro-quickfacts { position: relative; z-index: 1; display: grid; grid-template-columns: repeat(3, 1fr); margin-top: -1px; background: var(--pro-yellow); }
        .pro-fact { display: flex; align-items: center; gap: 14px; min-height: 94px; padding: 18px clamp(14px, 3vw, 34px); border-right: 1px solid rgb(32 40 50 / 17%); }
        .pro-fact:last-child { border-right: 0; }
        .pro-fact svg { width: 23px; height: 23px; flex: 0 0 auto; }
        .pro-fact b { display: block; font-family: var(--app-font-serif); font-size: 15px; }
        .pro-fact small { display: block; margin-top: 4px; font-size: 10px; line-height: 1.4; }
        .pro-section { padding: 88px 0; }
        .pro-section-head { display: flex; align-items: end; justify-content: space-between; gap: 28px; margin-bottom: 30px; }
        .pro-section h2 { margin: 9px 0 0; font-family: var(--app-font-serif); font-size: clamp(28px, 3.4vw, 42px); line-height: 1.08; letter-spacing: -.055em; }
        .pro-section-intro { max-width: 415px; margin: 0; color: var(--pro-muted); font-size: 13px; line-height: 1.75; }
        .pro-fit-grid { display: grid; grid-template-columns: repeat(3, 1fr); border-top: 1px solid var(--pro-line); border-bottom: 1px solid var(--pro-line); }
        .pro-fit { min-height: 188px; padding: 23px 25px 24px 0; }
        .pro-fit + .pro-fit { padding-left: 25px; border-left: 1px solid var(--pro-line); }
        .pro-fit-top { display: flex; justify-content: space-between; align-items: center; color: var(--pro-orange); }
        .pro-fit-top span { font-family: var(--app-font-mono); font-size: 13px; font-weight: 700; }
        .pro-fit h3 { margin: 21px 0 8px; font-family: var(--app-font-serif); font-size: 18px; letter-spacing: -.04em; }
        .pro-fit p { max-width: 285px; margin: 0; color: var(--pro-muted); font-size: 12px; line-height: 1.65; }
        .pro-size-section { background: #e9e6dc; }
        .pro-size-header { display: grid; grid-template-columns: 1fr .7fr; align-items: end; gap: 32px; margin-bottom: 29px; }
        .pro-price-note { display: flex; align-items: start; gap: 10px; color: var(--pro-muted); font-size: 11px; line-height: 1.6; }
        .pro-price-note svg { width: 17px; flex: 0 0 auto; color: var(--pro-orange); }
        .pro-size-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
        .pro-size-card { position: relative; display: flex; min-height: 282px; flex-direction: column; padding: 20px; background: var(--pro-panel); border: 1px solid #d8d3c6; transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease; }
        .pro-size-card:hover { transform: translateY(-3px); border-color: var(--pro-orange); box-shadow: 0 10px 24px rgb(32 40 50 / 7%); }
        .pro-card-top { display: flex; align-items: start; justify-content: space-between; gap: 10px; }
        .pro-card-top h3 { margin: 0; font-family: var(--app-font-serif); font-size: 24px; letter-spacing: -.06em; }
        .pro-area { padding: 5px 7px; background: #f1eee4; color: var(--pro-muted); font-family: var(--app-font-mono); font-size: 10px; }
        .pro-size-visual { display: flex; align-items: center; justify-content: center; height: 76px; margin: 12px 0 13px; background: #f0eee8; }
        .pro-tarp-shape { position: relative; display: grid; width: 88px; height: 46px; place-items: center; background: linear-gradient(138deg, #aeb3b3, #d2d3cd 52%, #929a9c); box-shadow: 6px 7px 0 #d0cdc4; transform: skewY(-8deg); }
        .pro-tarp-shape::before { position: absolute; inset: 6px; border: 1px dashed rgb(63 73 77 / 52%); content: ""; }
        .pro-tarp-shape::after { position: absolute; right: -5px; bottom: -4px; width: 7px; height: 7px; border: 2px solid #737b7d; border-radius: 50%; background: #f5f2e8; content: ""; }
        .pro-card-caption { margin: 0 0 13px; color: var(--pro-muted); font-size: 10px; }
        .pro-price-row { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; margin-top: auto; }
        .pro-price-pick { display: flex; min-height: 55px; align-items: center; justify-content: space-between; gap: 5px; padding: 9px; border: 1px solid #d8d3c6; background: #fffdf7; color: var(--pro-ink); cursor: pointer; text-align: left; transition: border .15s ease, background .15s ease; }
        .pro-price-pick:hover, .pro-price-pick.is-selected { border-color: var(--pro-orange); background: #fff5e9; }
        .pro-price-pick span { display: block; font-size: 9px; font-weight: 700; }
        .pro-price-pick strong { display: block; margin-top: 3px; font-family: var(--app-font-mono); font-size: 12px; }
        .pro-price-pick svg { width: 14px; flex: 0 0 auto; color: var(--pro-orange); }
        .pro-order-bar { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-top: 16px; padding: 19px 21px; background: var(--pro-ink); color: #f5f2e8; }
        .pro-order-bar p { margin: 0; color: #d0d4d2; font-size: 11px; line-height: 1.55; }
        .pro-order-bar b { display: block; margin-bottom: 3px; color: white; font-size: 13px; }
        .pro-order-cta { display: inline-flex; align-items: center; gap: 9px; padding: 12px 15px; background: var(--pro-yellow); color: var(--pro-ink); font-size: 11px; font-weight: 800; text-decoration: none; white-space: nowrap; }
        .pro-order-cta.is-disabled { opacity: .55; }
        .pro-delivery { display: grid; grid-template-columns: 1.1fr .9fr; align-items: center; gap: 40px; padding: 31px; background: var(--pro-panel); border: 1px solid var(--pro-line); }
        .pro-delivery-lead { display: flex; align-items: start; gap: 15px; }
        .pro-delivery-icon { display: grid; width: 45px; height: 45px; flex: 0 0 auto; place-items: center; background: var(--pro-yellow); }
        .pro-delivery h3 { margin: 0 0 7px; font-family: var(--app-font-serif); font-size: 20px; letter-spacing: -.04em; }
        .pro-delivery p { margin: 0; color: var(--pro-muted); font-size: 12px; line-height: 1.7; }
        .pro-delivery-right { padding-left: 27px; border-left: 1px solid var(--pro-line); }
        .pro-delivery-right b { display: block; font-size: 11px; }
        .pro-delivery-right a { display: inline-flex; align-items: center; gap: 8px; margin-top: 8px; color: var(--pro-ink); font-family: var(--app-font-mono); font-size: 16px; font-weight: 700; text-decoration: none; }
        .pro-proof { display: grid; grid-template-columns: .82fr 1.18fr; gap: 55px; align-items: center; }
        .pro-proof-photo { position: relative; height: 410px; overflow: hidden; background: #e8e5dd; }
        .pro-proof-photo img { display: block; width: 300%; max-width: none; height: auto; transform: translate(-33.333%, 0); }
        .pro-proof-photo::after { position: absolute; inset: auto 0 0; height: 40%; background: linear-gradient(transparent, rgb(32 40 50 / 60%)); content: ""; pointer-events: none; }
        .pro-proof-label { position: absolute; z-index: 1; right: 18px; bottom: 17px; left: 18px; display: flex; justify-content: space-between; color: white; font-size: 10px; font-weight: 700; }
        .pro-proof-copy h2 { max-width: 430px; }
        .pro-proof-copy > p { max-width: 465px; margin: 17px 0 0; color: var(--pro-muted); font-size: 13px; line-height: 1.8; }
        .pro-detail { display: flex; gap: 14px; align-items: center; margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--pro-line); }
        .pro-detail img { width: 74px; height: 74px; object-fit: cover; }
        .pro-detail b { display: block; font-size: 12px; }
        .pro-detail span { display: block; margin-top: 5px; color: var(--pro-muted); font-size: 10px; line-height: 1.5; }
        .pro-faq { padding: 76px 0 90px; background: #e9e6dc; }
        .pro-faq-grid { display: grid; grid-template-columns: .8fr 1.2fr; gap: 60px; }
        .pro-faq-intro p { max-width: 280px; margin: 15px 0 0; color: var(--pro-muted); font-size: 12px; line-height: 1.7; }
        .pro-faq-item { border-top: 1px solid #cbc7bc; }
        .pro-faq-item:last-child { border-bottom: 1px solid #cbc7bc; }
        .pro-faq-item button { display: flex; width: 100%; align-items: center; justify-content: space-between; gap: 20px; padding: 18px 0; border: 0; background: transparent; color: var(--pro-ink); cursor: pointer; text-align: left; }
        .pro-faq-item button strong { font-size: 13px; }
        .pro-faq-item button svg { width: 17px; transition: transform .18s ease; }
        .pro-faq-item button[aria-expanded="true"] svg { transform: rotate(180deg); }
        .pro-faq-answer { max-width: 580px; margin: -4px 0 18px; color: var(--pro-muted); font-size: 12px; line-height: 1.75; }
        .pro-footer { background: var(--pro-ink); color: #f5f2e8; }
        .pro-footer-inner { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 27px 0; }
        .pro-footer p { margin: 5px 0 0; color: #b9bfbe; font-size: 10px; }
        .pro-footer strong { font-family: var(--app-font-serif); font-size: 15px; letter-spacing: -.04em; }
        .pro-footer a { color: var(--pro-yellow); font-size: 12px; font-weight: 700; text-decoration: none; }
        .pro-mobile-order { display: none; }
        @media (max-width: 760px) {
          .pro-wrap { width: min(100% - 36px, 560px); }
          .pro-nav { min-height: 64px; }
          .pro-links { display: none; }
          .pro-head-cta { min-height: 40px; padding: 0 11px; font-size: 10px; }
          .pro-hero-grid { grid-template-columns: 1fr; gap: 28px; padding: 27px 0 40px; }
          .pro-crumb { padding-top: 17px; font-size: 9px; }
          .pro-hero h1 { max-width: 520px; margin-top: 17px; font-size: clamp(39px, 11vw, 58px); }
          .pro-lede { font-size: 13px; }
          .pro-hero-photo { aspect-ratio: 1.55; }
          .pro-hero-actions { gap: 15px; margin-top: 22px; }
          .pro-button { min-height: 46px; }
          .pro-quickfacts { grid-template-columns: 1fr; }
          .pro-fact { min-height: 68px; padding: 12px 19px; border-right: 0; border-bottom: 1px solid rgb(32 40 50 / 17%); }
          .pro-fact:last-child { border-bottom: 0; }
          .pro-fact b { font-size: 13px; }
          .pro-section { padding: 60px 0; }
          .pro-section-head { display: block; margin-bottom: 23px; }
          .pro-section-intro { margin-top: 14px; }
          .pro-fit-grid { grid-template-columns: 1fr; }
          .pro-fit { min-height: auto; padding: 18px 0; }
          .pro-fit + .pro-fit { padding-left: 0; border-left: 0; border-top: 1px solid var(--pro-line); }
          .pro-fit h3 { margin: 13px 0 5px; font-size: 16px; }
          .pro-fit p { max-width: none; }
          .pro-size-header { grid-template-columns: 1fr; gap: 12px; }
          .pro-size-grid { grid-template-columns: 1fr 1fr; gap: 9px; }
          .pro-size-card { min-height: 260px; padding: 13px; }
          .pro-card-top h3 { font-size: 21px; }
          .pro-size-visual { height: 63px; margin: 10px 0; }
          .pro-tarp-shape { width: 74px; height: 40px; }
          .pro-price-pick { min-height: 52px; padding: 7px; }
          .pro-price-pick span { font-size: 8px; }
          .pro-price-pick strong { font-size: 10px; }
          .pro-order-bar { align-items: stretch; flex-direction: column; gap: 13px; padding: 16px; }
          .pro-order-cta { justify-content: center; min-height: 43px; }
          .pro-delivery { grid-template-columns: 1fr; gap: 21px; padding: 20px; }
          .pro-delivery-right { padding: 18px 0 0; border-left: 0; border-top: 1px solid var(--pro-line); }
          .pro-proof { grid-template-columns: 1fr; gap: 26px; }
          .pro-proof-photo { height: min(92vw, 380px); }
          .pro-proof-copy h2 { max-width: 100%; }
          .pro-faq { padding: 57px 0 69px; }
          .pro-faq-grid { grid-template-columns: 1fr; gap: 25px; }
          .pro-footer-inner { align-items: start; flex-direction: column; padding: 24px 0 84px; }
          .pro-mobile-order { position: fixed; z-index: 30; right: 0; bottom: 0; left: 0; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 16px calc(10px + env(safe-area-inset-bottom)); background: rgb(32 40 50 / 97%); box-shadow: 0 -7px 22px rgb(32 40 50 / 15%); color: white; }
          .pro-mobile-order span { display: block; color: #c2c8c6; font-size: 9px; }
          .pro-mobile-order b { display: block; margin-top: 2px; font-family: var(--app-font-mono); font-size: 12px; }
          .pro-mobile-order a { display: inline-flex; align-items: center; gap: 8px; min-height: 42px; padding: 0 12px; background: var(--pro-yellow); color: var(--pro-ink); font-size: 10px; font-weight: 800; text-decoration: none; white-space: nowrap; }
        }
        @media (max-width: 380px) {
          .pro-wrap { width: calc(100% - 28px); }
          .pro-size-grid { grid-template-columns: 1fr; }
          .pro-size-card { min-height: 245px; }
          .pro-head-cta { padding: 0 8px; }
          .pro-brand strong { font-size: 16px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .pro-page *, .pro-page *::before, .pro-page *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; }
        }
      `}</style>

      <header className="pro-topbar">
        <div className="pro-wrap pro-nav">
          <a className="pro-brand" href="#top" aria-label="PLANDEKA — на початок сторінки">
            <span className="pro-mark"><i className="pro-eyelet" /></span>
            <span><small>Тенти</small><strong>PLANDEKA</strong></span>
          </a>
          <nav className="pro-links" aria-label="Основна навігація">
            <a href="#sizes">Розміри й ціни</a>
            <a href="#how-to-choose">Як підібрати</a>
            <a href="#delivery">Доставка</a>
          </nav>
          <a className="pro-head-cta" href="#sizes"><span>До вибору</span><ArrowRight size={15} aria-hidden="true" /></a>
        </div>
        <div className="pro-tape" />
      </header>

      <main id="top">
        <section className="pro-hero">
          <div className="pro-wrap">
            <div className="pro-crumb" aria-label="Навігаційний шлях">Тенти PLANDEKA <span>/</span> Для причепа</div>
            <div className="pro-hero-grid">
              <div>
                <div className="pro-kicker"><i /> Підібрати тент на причіп</div>
                <h1>Накрийте вантаж. <em>Розмір — ваш.</em></h1>
                <p className="pro-lede">Сірий тент PLANDEKA з металевими люверсами для тимчасового накриття вантажу на причепі. Спершу звірте розмір кузова, потім оберіть щільність і ціну.</p>
                <div className="pro-hero-actions">
                  <a className="pro-button" href="#sizes">Знайти свій розмір <ArrowRight size={16} aria-hidden="true" /></a>
                  <a className="pro-text-link" href="#how-to-choose">Як виміряти <ArrowDown size={14} aria-hidden="true" /></a>
                </div>
              </div>
              <div className="pro-hero-photo">
                <img src="/__mockup/images/IMG_9193.jpeg" alt="Складений сірий тент PLANDEKA з металевими люверсами" />
                <div className="pro-photo-tag"><strong>Сірий тент із люверсами</strong><span>Реальне фото товару</span></div>
              </div>
            </div>
          </div>
        </section>

        <div className="pro-wrap">
          <section className="pro-quickfacts" aria-label="Основні характеристики">
            <div className="pro-fact"><Ruler aria-hidden="true" /><div><b>Розміри від 2×3 до 5×6 м</b><small>Шість прикладів із цінами нижче</small></div></div>
            <div className="pro-fact"><span className="pro-eyelet" aria-hidden="true" /><div><b>Люверси по периметру</b><small>Для кріплення тента на причепі</small></div></div>
            <div className="pro-fact"><Truck aria-hidden="true" /><div><b>Нова Пошта по Україні</b><small>За чинним тарифом перевізника</small></div></div>
          </section>
        </div>

        <section className="pro-section" id="how-to-choose">
          <div className="pro-wrap">
            <div className="pro-section-head">
              <div><div className="pro-eyebrow">01 / ПЕРЕД ВИБОРОМ</div><h2>Спочатку замір — потім тент</h2></div>
              <p className="pro-section-intro">Точний вибір починається з вантажної платформи. Врахуйте борт і те, як саме будете фіксувати полотно.</p>
            </div>
            <div className="pro-fit-grid">
              <article className="pro-fit"><div className="pro-fit-top"><Ruler size={21} /><span>01</span></div><h3>Виміряйте кузов</h3><p>Запишіть довжину й ширину платформи та висоту борту. Дишло до заміру не включайте.</p></article>
              <article className="pro-fit"><div className="pro-fit-top"><MoveUpRight size={21} /><span>02</span></div><h3>Передбачте звис</h3><p>Додайте матеріал з кожного боку для накриття борту й натягування на кріплення.</p></article>
              <article className="pro-fit"><div className="pro-fit-top"><Check size={21} /><span>03</span></div><h3>Звірте щільність</h3><p>120 г/м² — стандартний варіант; 160 г/м² — щільніший і важчий тент.</p></article>
            </div>
          </div>
        </section>

        <section className="pro-section pro-size-section" id="sizes">
          <div className="pro-wrap">
            <div className="pro-size-header">
              <div><div className="pro-eyebrow">02 / РОЗМІРИ Й ЦІНИ</div><h2>Оберіть розмір<br />для свого причепа</h2></div>
              <p className="pro-price-note"><CircleHelp size={17} aria-hidden="true" />Ціна вказана за весь тент. Порівняйте свої заміри з габаритами та залиште потрібний запас на звис.</p>
            </div>
            <div className="pro-size-grid">
              {sizes.map((size) => (
                <article className="pro-size-card" key={size.label}>
                  <div className="pro-card-top"><h3>{size.label} м</h3><span className="pro-area">{size.area} м²</span></div>
                  <div className="pro-size-visual" aria-hidden="true"><div className="pro-tarp-shape" /></div>
                  <p className="pro-card-caption">{size.note} · ціна за весь тент</p>
                  <div className="pro-price-row">
                    {[120, 160].map((density) => {
                      const price = density === 120 ? size.price120 : size.price160;
                      const selected = selection?.size === size.label && selection.density === density;
                      return (
                        <button
                          className={`pro-price-pick${selected ? " is-selected" : ""}`}
                          type="button"
                          key={density}
                          aria-pressed={selected}
                          onClick={() => chooseSize(size, density)}
                        >
                          <span>{density} г/м²<strong>{price} грн</strong></span>
                          {selected ? <Check aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
            <div className="pro-order-bar" id="order">
              <p><b>{selection ? `Обрано: тент ${selection.size} м · ${selection.density} г/м² · ${selection.price} грн` : "Виберіть щільність на картці розміру"}</b>{selection ? "Картка готова до продовження до замовлення в магазині." : "Порівняйте два варіанти й натисніть потрібний — вибір з’явиться тут."}</p>
              <a className={`pro-order-cta${selection ? "" : " is-disabled"}`} href={selection ? "tel:+380966076787" : "#sizes"} aria-disabled={!selection} onClick={(event) => { if (!selection) event.preventDefault(); }}>
                {selection ? "Зателефонувати для замовлення" : "Спершу оберіть розмір"} <ArrowRight size={15} aria-hidden="true" />
              </a>
            </div>
            <div className="pro-delivery" id="delivery">
              <div className="pro-delivery-lead">
                <span className="pro-delivery-icon"><Truck size={22} aria-hidden="true" /></span>
                <div><h3>Доставка по Україні</h3><p>Відправляємо Новою Поштою. Вартість доставки оплачується перевізнику за його чинним тарифом.</p></div>
              </div>
              <div className="pro-delivery-right"><b>Потрібна допомога з розміром?</b><a href="tel:+380966076787"><Phone size={15} aria-hidden="true" />096 607 67 87</a></div>
            </div>
          </div>
        </section>

        <section className="pro-section">
          <div className="pro-wrap pro-proof">
            <div className="pro-proof-photo">
              <img src="/__mockup/images/IMG_9189.jpeg" alt="Тент PLANDEKA накриває причіп; показано посадку полотна та люверси по краю" />
              <div className="pro-proof-label"><span>ПРИКЛАД ВИКОРИСТАННЯ</span><span>ПРИЧІП</span></div>
            </div>
            <div className="pro-proof-copy">
              <div className="pro-eyebrow">03 / КОНСТРУКЦІЯ</div>
              <h2>Підбирайте під спосіб кріплення</h2>
              <p>Металеві люверси розміщені по периметру приблизно через метр. Рівномірно натягніть полотно та надійно зафіксуйте вантаж.</p>
              <div className="pro-detail">
                <img src="/__mockup/images/IMG_9200.webp" alt="Крупний план металевого люверса на сірому полотні PLANDEKA" />
                <div><b>Деталь, яку видно</b><span>Металевий люверс у куті тента — місце для кріплення полотна.</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="pro-faq" id="faq">
          <div className="pro-wrap pro-faq-grid">
            <div className="pro-faq-intro"><div className="pro-eyebrow">04 / КОРОТКО ПРО ГОЛОВНЕ</div><h2>Питання перед вибором</h2><p>Щоб зіставити розмір кузова, запас на звис і габарити тента.</p></div>
            <div>
              {questions.map((item, index) => (
                <article className="pro-faq-item" key={item.q}>
                  <button type="button" aria-expanded={openQuestion === index} onClick={() => setOpenQuestion(openQuestion === index ? null : index)}>
                    <strong>{item.q}</strong><ChevronDown aria-hidden="true" />
                  </button>
                  {openQuestion === index && <p className="pro-faq-answer">{item.a}</p>}
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="pro-footer">
        <div className="pro-tape" />
        <div className="pro-wrap pro-footer-inner">
          <div><strong>PLANDEKA</strong><p>Сірі тенти з металевими люверсами</p></div>
          <a href="tel:+380966076787">096 607 67 87</a>
        </div>
      </footer>

      <div className="pro-mobile-order" aria-label="Швидке замовлення">
        <div><span>{selection ? `Тент ${selection.size} м · ${selection.density} г/м²` : "Підібрати тент"}</span><b>{selection ? `${selection.price} грн` : "Розміри й ціни"}</b></div>
        <a href="#sizes">{selection ? "Перейти до вибору" : "Обрати розмір"} <ArrowRight size={14} aria-hidden="true" /></a>
      </div>
    </div>
  );
}
