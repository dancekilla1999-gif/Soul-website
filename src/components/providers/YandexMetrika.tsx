"use client";

import { Suspense, useEffect, useRef } from "react";
import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Счётчик SOUL (soul.msk.ru) — можно переопределить через env
 * NEXT_PUBLIC_YANDEX_METRIKA_ID.
 *
 * ⚠️ Этот ID принадлежит именно SOUL. Если копируете этот файл в другой
 * проект (как уже случайно произошло с smoke-dog — весь трафик sd.msk.ru
 * улетал в этот счётчик, пока не поставили свой NEXT_PUBLIC_YANDEX_METRIKA_ID) —
 * ОБЯЗАТЕЛЬНО замените DEFAULT_COUNTER_ID на счётчик нового сайта или уберите
 * fallback вовсе.
 */
const DEFAULT_COUNTER_ID = "111369375";

/**
 * Старый счётчик SOUL, по которому Егору приходят отчёты.
 * Захардкожен: env не трогаем. Работает рядом с основным счётчиком
 * (tag.js общий, ym поддерживает несколько счётчиков на странице).
 */
const OLD_COUNTER_ID = 112094142;

function getCounterId(): string {
  const fromEnv = process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID?.replace(/\D/g, "");
  return fromEnv || DEFAULT_COUNTER_ID;
}

/**
 * SPA-переходы (next/link) не перезагружают страницу, поэтому Метрика сама
 * не фиксирует просмотр. Отправляем hit в старый счётчик 112094142 при смене
 * маршрута. Основной счётчик не трогаем.
 * init без defer:true — первый просмотр уже засчитан при init,
 * поэтому первый запуск эффекта пропускаем.
 */
function OldCounterRouteHits() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isFirst = useRef(true);
  const search = searchParams?.toString() ?? "";

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    // @ts-expect-error ym injects globally
    const ym = window.ym;
    if (typeof ym !== "function") return;
    try {
      ym(OLD_COUNTER_ID, "hit", window.location.href);
    } catch {
      // ignore
    }
  }, [pathname, search]);

  return null;
}

/**
 * Яндекс.Метрика для soul.msk.ru
 * Цели: reservation (бронь), banquet (банкет)
 */
export function YandexMetrika() {
  const counterId = getCounterId();
  if (!counterId) return null;

  return (
    <>
      <Script id="yandex-metrika" strategy="afterInteractive">{`
(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
m[i].l=1*new Date();
for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
(window, document, "script", "https://mc.yandex.ru/metrika/tag.js?id=${counterId}", "ym");
ym(${counterId}, "init", {
  ssr: true,
  clickmap: true,
  trackLinks: true,
  accurateTrackBounce: true,
  webvisor: true,
  ecommerce: "dataLayer"
});
// Без ssr:true: tag.js загружен как tag.js?id=<основной счётчик>, и при
// ssr:true Метрика молча пропускает init любого другого номера счётчика.
ym(${OLD_COUNTER_ID}, "init", {
  clickmap: true,
  trackLinks: true,
  accurateTrackBounce: true,
  webvisor: true,
  ecommerce: "dataLayer"
});
      `}</Script>
      <noscript>
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://mc.yandex.ru/watch/${counterId}`}
            style={{ position: "absolute", left: "-9999px" }}
            alt=""
          />
        </div>
      </noscript>
      <noscript>
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://mc.yandex.ru/watch/${OLD_COUNTER_ID}`}
            style={{ position: "absolute", left: "-9999px" }}
            alt=""
          />
        </div>
      </noscript>
      <Suspense fallback={null}>
        <OldCounterRouteHits />
      </Suspense>
    </>
  );
}

/** Отправка цели в Метрику */
export function reachGoal(goal: string, params?: Record<string, string | number>) {
  if (typeof window === "undefined") return;
  const id = getCounterId();
  // @ts-expect-error ym injects globally
  const ym = window.ym;
  if (!id || typeof ym !== "function") return;
  try {
    if (params) ym(Number(id), "reachGoal", goal, params);
    else ym(Number(id), "reachGoal", goal);
  } catch {
    // ignore
  }
}
