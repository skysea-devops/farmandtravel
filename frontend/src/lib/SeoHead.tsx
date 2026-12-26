import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useI18n } from "@/lib/i18n";

// Rota başına SEO head etiketlerini yönetir. İki domain aynı SPA'yı sunduğu için
// (topraklayeniden.com = TR, reconnectwithsoil.com = EN) her sayfa KENDİ domainine
// self-canonical verir ve hreflang ile TR↔EN birbirinin dil alternatifi olarak
// işaretlenir. Böylece Google bunları "duplicate" değil "aynı içeriğin dil
// versiyonları" sayar; biri diğerinin SEO değerini düşürmez.
const TR_BASE = "https://topraklayeniden.com";
const EN_BASE = "https://reconnectwithsoil.com";
// Üyelik/giriş akışı — indexlenmemeli.
const NOINDEX_PREFIXES = ["/app", "/giris", "/kayit", "/onboarding"];

function upsertLink(key: string, rel: string, hreflang: string | null, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[data-seo="${key}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("data-seo", key);
    document.head.appendChild(el);
  }
  el.setAttribute("rel", rel);
  if (hreflang) el.setAttribute("hreflang", hreflang);
  el.setAttribute("href", href);
}

// og:url / og:image zaten index.html'de statik var; yenisini oluşturmak yerine
// mevcut etiketi güncelle (duplicate olmasın).
function upsertMeta(property: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[property="${property}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute("property", property);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function removeSeo(key: string) {
  document.head.querySelectorAll(`[data-seo="${key}"]`).forEach((n) => n.remove());
}

export function SeoHead() {
  const { pathname } = useLocation();
  const { lang } = useI18n();

  useEffect(() => {
    const path = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
    const noindex = NOINDEX_PREFIXES.some((p) => path === p || path.startsWith(p + "/"));

    if (noindex) {
      // Giriş/üyelik sayfaları: indexleme, dil alternatifi verme.
      let robots = document.head.querySelector<HTMLMetaElement>('meta[data-seo="robots"]');
      if (!robots) {
        robots = document.createElement("meta");
        robots.setAttribute("data-seo", "robots");
        robots.setAttribute("name", "robots");
        document.head.appendChild(robots);
      }
      robots.setAttribute("content", "noindex, nofollow");
      removeSeo("canonical");
      removeSeo("alt-tr");
      removeSeo("alt-en");
      removeSeo("alt-x");
      return;
    }

    removeSeo("robots");
    const selfBase = lang === "en" ? EN_BASE : TR_BASE;
    const canonical = selfBase + path;
    upsertLink("canonical", "canonical", null, canonical);
    upsertLink("alt-tr", "alternate", "tr", TR_BASE + path);
    upsertLink("alt-en", "alternate", "en", EN_BASE + path);
    upsertLink("alt-x", "alternate", "x-default", TR_BASE + path);
    upsertMeta("og:url", canonical);
    upsertMeta("og:image", selfBase + (lang === "en" ? "/og-en.jpg" : "/og-tr.jpg"));
  }, [pathname, lang]);

  return null;
}
