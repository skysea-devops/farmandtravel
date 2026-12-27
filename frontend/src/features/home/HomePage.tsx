import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Map, Handshake, MessageCircle, Sparkles, Sprout, Lock, Play, Check, ArrowRight, Backpack, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import { Avatar } from "@/components/ui/Avatar";
import { CATEGORIES } from "@/data/demo";
import { youtubeThumb } from "@/data/activities";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { activities as actApi, api } from "@/lib/api";
import type { ActivityItem, PublicMember } from "@/lib/types";
import { BandSlider } from "./BandSlider";
import { coordsFor } from "@/data/geo";
import type { MapPin } from "@/features/explore/MembersMap";

const CommunityMap = lazy(() => import("@/features/explore/MembersMap"));

// Community photos for the "life on the farm" slider band.
const BAND_IMAGES = ["/community/s1.jpg", "/community/s2.jpg", "/community/s3.jpg", "/community/s4.jpg", "/community/s5.jpg", "/community/s6.jpg", "/community/s7.jpg", "/community/s8.jpg", "/community/s9.jpg", "/community/s10.jpg", "/community/s11.jpg", "/community/s12.jpg"];

const U = "https://images.unsplash.com/";

// English labels for the marketing category tiles.
const CAT_EN: Record<string, string> = {
  "Organik tarım": "Organic farming",
  "Permakültür": "Permaculture",
  "Eco-village": "Eco-village",
  "Doğa & yaban hayatı": "Nature & wildlife",
  "Gıda ormanı": "Food forest",
  "Off-grid yaşam": "Off-grid living",
  "İnziva merkezi": "Retreat center",
  "Çiftçilik okulu": "Farming school",
  "Hayvan barınağı": "Animal shelter",
};

const hide = (e: React.SyntheticEvent<HTMLImageElement>) => { e.currentTarget.style.display = "none"; };

export function HomePage() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  // Zaten giriş yapmışsa "katıl" paneline gider; değilse kayıt sayfasına.
  const joinTo = user ? "/app" : "/kayit";

  // Real community members for the "TOPLULUKTAN" panel (newest first from the API).
  // Falls back to the static sample cards below when none load yet / platform is empty.
  const [community, setCommunity] = useState<PublicMember[]>([]);
  useEffect(() => {
    api.get<{ members: PublicMember[] }>("/public/members")
      .then((r) => setCommunity(r.members))
      .catch(() => {});
  }, []);

  // "Topluluğa yeni katılanlar": en yeni üyeler (API zaten created_at DESC döner),
  // içinde mutlaka bir çiftlik/yer sahibi olsun — yoksa en son katılan host'u öne al.
  const isHost = (m: PublicMember) => m.category === "host_active" || m.category === "host_idle";
  const newJoiners = useMemo(() => {
    if (community.length === 0) return [];
    const top = community.slice(0, 3);
    if (top.some(isHost)) return top;
    const host = community.find(isHost);
    return host ? [host, ...community.filter((m) => m.id !== host.id).slice(0, 2)] : top;
  }, [community]);
  // Ana sayfa harita önizlemesi için tüm topluluk üyelerinden pin üret (Keşfet ile aynı mantık).
  const mapPins = useMemo<MapPin[]>(() => {
    const out: MapPin[] = [];
    for (const m of community) {
      const c = coordsFor(m.country, m.city, m.id);
      if (c) out.push({ id: m.id, name: m.firstName ?? "Üye", city: m.city, category: m.category, lat: c[0], lng: c[1] });
    }
    return out;
  }, [community]);
  const catLabel = (c: PublicMember["category"]) =>
    c === "host_active" || c === "host_idle" ? t("Çiftlik / yer sahibi", "Farm / place owner")
    : c === "volunteer" ? t("Gönüllü", "Volunteer")
    : t("Topluluk üyesi", "Community member");

  const miniCards = [
    { name: "Marta", role: t("Permakültür çiftliği · Portekiz", "Permaculture farm · Portugal"), photo: U + "photo-1544005313-94ddf0286df2?w=160&q=80", tags: [["offer", t("yer & deneyim sunuyor", "offering place & experience")], ["seek", t("gönüllü arıyor", "looking for volunteers")]] },
    { name: "Jonas", role: t("Ekolog · Almanya", "Ecologist · Germany"), photo: U + "photo-1507003211169-0a1dd7228f2d?w=160&q=80", tags: [["offer", t("uzmanlık sunuyor", "offering expertise")], ["topic", t("ağaçlandırma", "reforestation")]] },
    { name: "Elif", role: t("Çiftlik hayali kuruyor · Türkiye", "Dreaming of a farm · Türkiye"), photo: U + "photo-1438761681033-6461ffad8d80?w=160&q=80", tags: [["seek", t("mentor arıyor", "looking for a mentor")], ["seek", t("bilgi arıyor", "looking for knowledge")]] },
  ] as const;

  const steps = [
    { n: "01", ttl: t("Profilini Oluştur", "Create your profile"),
      d: t("İster gönüllü ol, ister bilgi ve deneyim paylaş, ister sadece öğren; amacına uygun profilini oluştur.", "Whether you want to volunteer, share knowledge and experience, or just learn, create the profile that fits your goal."),
      cta: t("Profil Oluştur", "Create profile"), to: joinTo },
    { n: "02", ttl: t("Topluluğu Keşfet", "Explore the community"),
      d: t("Şehir, ilgi duyduğun alanlar veya aktiflik durumuna göre insanları bul.", "Find people by city, the areas you're interested in, or how active they are."),
      cta: t("Haritada Ara", "Search the map"), to: "/kesfet" },
    { n: "03", ttl: t("Birlikte Üret ve Paylaş", "Grow & share together"),
      d: t("Çiftlik ziyaretlerine katıl, bilgi alışverişi yap ya da topluluk etkinliklerinde bir araya gel.", "Join farm visits, exchange knowledge, or meet up at community events."),
      cta: t("Etkinlikleri İncele", "Browse events"), to: "/aktiviteler" },
  ];

  const personas: { Icon: LucideIcon; ttl: string; d: string; cta: string; to: string }[] = [
    { Icon: Sprout, ttl: t("Emeğini, toprağını veya tecrübeni paylaş.", "Share your work, land or experience."),
      d: t("İster hasat zamanı destek arayın, ister benzer vizyondaki üreticilerle bilgi paylaşın.", "Whether you're after a hand at harvest time or just want to share knowledge with like-minded producers."),
      cta: t("Ev Sahibi Olarak Katıl", "Join as a host"), to: joinTo },
    { Icon: Backpack, ttl: t("Doğanın içinde yerinde deneyim kazan.", "Gain hands-on experience in nature."),
      d: t("Teoriden pratiğe geçin; sürdürülebilir tarım pratiklerini sahadaki üreticilerle birlikte uygulayın.", "Go from theory to practice; apply sustainable farming practices alongside producers in the field."),
      cta: t("Gönüllü Fırsatlarını Gör", "See volunteer opportunities"), to: "/kesfet" },
    { Icon: Users, ttl: t("Doğa odaklı bir çevrenin parçası ol.", "Be part of a nature-focused circle."),
      d: t("Henüz toprağınız veya vaktiniz olmasa bile topluluk etkinliklerine katılın ve dayanışmayı büyütün.", "Even without land or time yet, join community events and help grow the solidarity."),
      cta: t("Topluluk Ağına Katıl", "Join the community network"), to: joinTo },
  ];

  const [feed, setFeed] = useState<ActivityItem[]>([]);
  useEffect(() => {
    actApi.list<{ items: ActivityItem[] }>(6).then((r) => setFeed(r.items)).catch(() => {});
  }, []);

  // Sabit/herkese açık tanıtım videosu (Özgür) öne çıkar; şeritte tekrar etmesin.
  const featured = feed.find((a) => a.pinned && a.kind === "video" && a.youtubeId);
  const homeActivities = feed.filter((a) => a.id !== featured?.id).slice(0, 4).map((a) => ({
    id: a.id,
    cap: a.title,
    who: a.author
      ? `${a.author}${a.place ? ` · ${a.place}` : ""}`
      : a.kind === "meeting"
        ? (a.online ? t("Online buluşma", "Online meetup") : t("Yüz yüze buluşma", "In-person meetup"))
        : t("Duyuru", "Announcement"),
    img: a.kind === "video" && a.youtubeId ? youtubeThumb(a.youtubeId) : (a.image ?? U + "photo-1416879595882-3373a0480b5b?w=600&q=80"),
    isVideo: a.kind === "video",
  }));

  const perks: [LucideIcon, string, string][] = [
    [Map, t("Haritada tüm topluluğu keşfet", "Explore the whole community on the map"), t("Yakınındaki ve dünyadaki destek sunan/arayan herkesi konumuyla gör, filtrele.", "See and filter everyone offering or seeking support, near you and around the world, by location.")],
    [Handshake, t("Sınırsız bağlantı kur", "Connect without limits"), t("Dilediğine bağlantı isteği gönder, sana gelenleri yönet. Doğru insanları bul.", "Send a connection request to anyone, manage the ones you receive. Find the right people.")],
    [MessageCircle, t("Güvenli mesajlaşma", "Safe messaging"), t("İki taraf da kabul edince iletişim açılır; sohbet platformda, güvende.", "Contact opens once both sides accept; chat stays on the platform, safely.")],
    [Sparkles, t("Sana özel eşleşmeler", "Personalized matches"), t("Aradığın ile sunduğun, karşındakinin sunduğu/aradığıyla akıllıca eşleştirilir.", "What you seek and offer is intelligently matched with what others offer and seek.")],
    [Sprout, t("Profilini öne çıkar", "Showcase your profile"), t("Çiftliğini, projeni ya da uzmanlığını galerin ve etiketlerinle sergile.", "Show off your farm, project or expertise with your gallery and tags.")],
    [Lock, t("Gizlilik sende", "Privacy is yours"), t("İletişim bilgin sen istemeden kimseye görünmez. Kontrol tamamen sende.", "Your contact details stay hidden until you choose. You're fully in control.")],
  ];

  const testimonials = [
    { q: t("Çiftliğimde hasat için gönüllü arıyordum. İki hafta içinde tam aradığım üç kişiyle tanıştım; biri hâlâ bizimle.", "I was looking for volunteers for the harvest on my farm. Within two weeks I met exactly the three people I needed, and one is still with us."), n: "Marta", r: t("Permakültür çiftliği · Sintra", "Permaculture farm · Sintra"), photo: "/community/t-marta.jpg" },
    { q: t("Ekoloji bilgimi paylaşacak bir yer arıyordum. Şimdi üç farklı projeye mentorluk yapıyorum. Tam da hayalini kurduğum topluluk.", "I was looking for somewhere to share my ecology knowledge. Now I mentor three different projects. Exactly the community I dreamed of."), n: "Jonas", r: t("Ekolog · Berlin", "Ecologist · Berlin"), photo: "/community/t-jonas.jpg" },
    { q: t("Çiftlik hayalim vardı ama nereden başlayacağımı bilmiyordum. Burada bulduğum mentor sayesinde ilk adımı attım.", "I had a dream of a farm but didn't know where to start. Thanks to the mentor I found here, I took my first step."), n: "Elif", r: t("Yeni çiftçi · İzmir", "New farmer · İzmir"), photo: "/community/t-elif.jpg" },
  ];

  return (
    <>
      {/* Hero */}
      <section className="bg-linear-160 from-forest-900 to-forest-700 text-sand-100">
        <div className="container-x grid items-center gap-10 py-16 md:grid-cols-[1.05fr_0.95fr]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-[13px] font-medium text-moss-300">
              <Sprout className="size-4 shrink-0" />
              {t("Toprakla Yeniden Buluşanların Dayanışma Topluluğu", "A solidarity community for people reconnecting with the soil")}
            </div>
            <h1 className="font-display mb-4 text-4xl leading-[1.08] font-semibold md:text-5xl">
              {t("Toprakla bağ kurun, birlikte üretin, deneyim paylaşın.", "Connect with the soil, grow together, share experience.")}
            </h1>
            <p className="mb-7 max-w-lg text-[17px] text-moss-300">
              {t("Gönüllü arayan çiftlikler, bilgi paylaşan üreticiler ve sürdürülebilir yaşamı yerinde öğrenmek isteyenler tek bir çatı altında buluşuyor.", "Farms seeking volunteers, producers sharing knowledge, and people who want to learn sustainable living hands-on, all under one roof.")}
            </p>
            <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link to="/kesfet" className="w-full sm:w-auto">
                <Button size="lg" className="w-full justify-center sm:w-auto">{t("Topluluğu Keşfet", "Explore the community")}</Button>
              </Link>
              <Link to={joinTo} className="w-full sm:w-auto">
                <Button variant="onDark" size="lg" className="w-full justify-center sm:w-auto">{t("Toprağını veya Deneyimini Paylaş", "Share your land or experience")}</Button>
              </Link>
            </div>
            <ul className="mt-5 flex flex-col gap-1.5 text-[13.5px] text-moss-300 sm:flex-row sm:flex-wrap sm:gap-x-5 sm:gap-y-1.5">
              <li className="flex items-center gap-1.5"><Check className="size-4 shrink-0 text-moss-300" /> {t("Tamamen ücretsiz katılım", "Completely free to join")}</li>
              <li className="flex items-center gap-1.5"><Check className="size-4 shrink-0 text-moss-300" /> {t("Doğrulanmış profiller", "Verified profiles")}</li>
            </ul>
          </div>
          {/* Community preview panel — shown on all sizes (on mobile it sits below the hero). */}
          <div className="rounded-[var(--radius-lg)] border border-white/12 bg-white/6 p-[18px]">
            <img src={U + "photo-1500382017468-9049fed747ef?w=900&q=80"} alt="" onError={hide}
              className="mb-3.5 h-40 w-full rounded-xl object-cover" />
            <div className="mb-2.5 text-xs font-semibold tracking-wider text-moss-300">{t("TOPLULUKTAN", "FROM THE COMMUNITY")}</div>
            <div className="flex flex-col gap-2.5">
              {community.length > 0 ? (
                community.slice(0, 3).map((m) => (
                  <Link key={m.id} to="/kesfet" className="block rounded-xl bg-surface p-3 transition hover:shadow-sm">
                    <div className="flex items-center gap-2.5">
                      <Avatar url={m.avatarUrl} className="size-10 shrink-0" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-ink-900">{m.firstName}</div>
                        <div className="truncate text-xs text-ink-500">{[m.city, m.country].filter(Boolean).join(", ") || m.headline}</div>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.tags.slice(0, 2).map((tag) => <Tag key={`${tag.axis}-${tag.value}`} axis={tag.axis}>{lang === "en" ? tag.labelEn : tag.labelTr}</Tag>)}
                    </div>
                  </Link>
                ))
              ) : (
                miniCards.map((m) => (
                  <div key={m.name} className="rounded-xl bg-surface p-3">
                    <div className="flex items-center gap-2.5">
                      <div className="size-10 shrink-0 rounded-full bg-cover bg-center" style={{ backgroundImage: `url(${m.photo})`, backgroundColor: "#a9c99a" }} />
                      <div>
                        <div className="text-sm font-semibold text-ink-900">{m.name}</div>
                        <div className="text-xs text-ink-500">{m.role}</div>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.tags.map(([axis, label]) => <Tag key={label} axis={axis as any}>{label}</Tag>)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Nasıl çalışır */}
      <section className="container-x py-14">
        <h2 className="font-display mb-2 text-center text-3xl font-semibold">{t("Toprakla Yeniden Nasıl Çalışır?", "How Reconnect with Soil works")}</h2>
        <p className="mx-auto mb-8 max-w-xl text-center text-ink-500">{t("Üretmek, öğrenmek ve doğaya dönmek isteyen herkes için açık bir alan.", "An open space for anyone who wants to produce, learn and return to nature.")}</p>
        <div className="grid gap-5 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="flex flex-col rounded-[var(--radius-lg)] border border-border bg-surface p-6">
              <div className="font-display mb-3 text-3xl font-semibold text-moss-300">{s.n}</div>
              <h3 className="mb-1.5 text-[17px] font-semibold">{s.ttl}</h3>
              <p className="mb-4 flex-1 text-sm text-ink-500">{s.d}</p>
              <Link to={s.to} className="inline-flex items-center gap-1 text-sm font-semibold text-forest-600 hover:gap-1.5 hover:underline">
                {s.cta} <ArrowRight className="size-4" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Çiftlikte hayat bandı */}
      <section className="relative flex min-h-[300px] items-end overflow-hidden bg-cover bg-center"
        style={{ backgroundImage: `linear-gradient(160deg,#2f5741,#6f9e5c)` }}>
        <BandSlider images={BAND_IMAGES} />
        <div className="absolute inset-0 bg-linear-90 from-forest-900/70 to-forest-900/20" />
        <div className="container-x relative py-8 text-white">
          <h3 className="font-display text-2xl font-semibold [text-shadow:0_1px_8px_rgba(0,0,0,.4)]">{t("Çiftlikte hayat, birlikte üretmek", "Life on the farm, growing together")}</h3>
          <p className="max-w-xl text-[15px] text-sand-100 [text-shadow:0_1px_6px_rgba(0,0,0,.4)]">{t("Toprakla uğraşan, öğrenen, paylaşan bir topluluğun parçası ol.", "Become part of a community that works the land, learns and shares.")}</p>
        </div>
      </section>

      {/* Hedef kitle / persona kartları */}
      <section className="bg-sand-100/60">
        <div className="container-x py-14">
          <h2 className="font-display mb-8 text-center text-3xl font-semibold">{t("Bu toplulukta senin de yerin var", "There's a place for you here")}</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {personas.map((p) => (
              <div key={p.cta} className="flex flex-col rounded-[var(--radius-lg)] border border-border bg-surface p-6">
                <div className="mb-3.5 grid size-11 place-items-center rounded-full bg-forest-600/10 text-forest-600"><p.Icon className="size-5" strokeWidth={1.75} /></div>
                <h3 className="font-display mb-1.5 text-[18px] font-semibold leading-snug">{p.ttl}</h3>
                <p className="mb-5 flex-1 text-sm text-ink-600">{p.d}</p>
                <Link to={p.to}><Button variant="outline" size="sm" className="w-full justify-center">{p.cta}</Button></Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Kategoriler */}
      <section className="container-x py-14">
        <h2 className="font-display mb-2 text-center text-3xl font-semibold">{t("Nasıl bir deneyim arıyorsun?", "What kind of experience are you after?")}</h2>
        <p className="mx-auto mb-8 max-w-xl text-center text-ink-500">
          {t("Çiftlik konaklamalarından eco-village'lara, hayvan bakımından gıda ormanlarına kadar keşfetmeyi bekleyen çeşitli bir deneyim dünyası seni bekliyor.", "From farm stays to eco-villages, animal care to food forests, a diverse world of experiences is waiting to be explored.")}
        </p>
        <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3">
          {CATEGORIES.map((c) => (
            <div key={c.label} className="relative h-40 overflow-hidden rounded-[var(--radius-lg)] bg-linear-135 from-moss-300 to-forest-500">
              <img src={c.photo} alt="" onError={hide} className="h-full w-full object-cover transition duration-300 hover:scale-105" />
              <div className="font-display absolute inset-x-0 bottom-0 bg-linear-0 from-forest-900/85 to-transparent p-3.5 text-base font-semibold text-white">{t(c.label, CAT_EN[c.label] ?? c.label)}</div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-sm text-ink-500">{t("…ve topluluk büyüdükçe çok daha fazlası sizleri bekliyor.", "…and much more as the community grows.")}</p>
      </section>

      {/* Topluluğa yeni katılanlar — gerçek üyeler (host garantili) */}
      {newJoiners.length > 0 && (
        <section className="container-x py-14">
          <div className="mb-8 text-center">
            <h2 className="font-display text-3xl font-semibold">{t("Topluluğa yeni katılanlar", "Newly joined the community")}</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {newJoiners.map((m) => (
              <Link key={m.id} to="/kesfet" className="flex flex-col rounded-[var(--radius-lg)] border border-border bg-surface p-5 transition hover:border-forest-500 hover:shadow-sm">
                <div className="flex items-center gap-3">
                  <Avatar url={m.avatarUrl} className="size-12" />
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{m.firstName}</div>
                    <div className="truncate text-[13px] text-ink-500">{[m.city, m.country].filter(Boolean).join(", ")}</div>
                  </div>
                </div>
                <span className="mt-3 inline-flex w-fit items-center gap-1 rounded-full bg-forest-600/10 px-2.5 py-0.5 text-[12px] font-semibold text-forest-700">
                  {isHost(m) ? <Sprout className="size-3.5" /> : m.category === "volunteer" ? <Backpack className="size-3.5" /> : <Users className="size-3.5" />}
                  {catLabel(m.category)}
                </span>
                {m.headline && <p className="mt-2 line-clamp-2 text-sm text-ink-600">{m.headline}</p>}
                {m.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {m.tags.slice(0, 3).map((tg) => <Tag key={`${tg.axis}-${tg.value}`} axis={tg.axis}>{lang === "en" ? tg.labelEn : tg.labelTr}</Tag>)}
                  </div>
                )}
              </Link>
            ))}
          </div>

          {/* Topluluk haritası önizlemesi — tıklayınca Keşfet'e gider */}
          {mapPins.length > 0 && (
            <Link
              to="/kesfet"
              aria-label={t("Haritada keşfet", "Explore on the map")}
              className="group relative mt-6 block overflow-hidden rounded-[var(--radius-lg)] border border-border shadow-sm transition hover:border-forest-500 hover:shadow-md"
            >
              <Suspense fallback={<div className="h-[300px] animate-pulse bg-sand-100 sm:h-[360px]" />}>
                <CommunityMap pins={mapPins} preview heightClass="h-[300px] sm:h-[360px]" />
              </Suspense>
              <span className="pointer-events-none absolute bottom-3 left-3 z-[600] inline-flex items-center gap-1.5 rounded-full bg-forest-700 px-3.5 py-2 text-[13px] font-semibold text-white shadow-md transition group-hover:bg-forest-600">
                {t("Haritada keşfet", "Explore on the map")} <ArrowRight className="size-4" />
              </span>
            </Link>
          )}
        </section>
      )}

      {/* Topluluk aktiviteleri */}
      <section className="container-x pb-14">
        <div className="mb-2 flex items-end justify-between">
          <h2 className="font-display text-3xl font-semibold">{t("Topluluktan son aktiviteler", "Latest from the community")}</h2>
          <Link to="/aktiviteler" className="text-sm font-medium text-forest-600 hover:underline">{t("Tümünü gör →", "See all →")}</Link>
        </div>
        <p className="mb-8 max-w-xl text-ink-500">{t("Podcast'ler, buluşmalar, paylaşımlar ve duyurular: topluluğun nabzı.", "Podcasts, meetups, posts and announcements: the pulse of the community.")}</p>
          {featured && featured.youtubeId && (
          <Link to="/aktiviteler" className="group mb-6 block overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface transition hover:border-forest-500 hover:shadow-sm md:flex">
            <div className="relative aspect-video bg-forest-900 md:w-3/5">
              <img src={youtubeThumb(featured.youtubeId)} alt="" className="h-full w-full object-cover" />
              <span className="absolute inset-0 grid place-items-center bg-forest-900/20 transition group-hover:bg-forest-900/10">
                <span className="grid size-16 place-items-center rounded-full bg-white/92 text-forest-700 shadow-lg transition group-hover:scale-105"><Play className="size-7 translate-x-0.5 fill-current" strokeWidth={1} /></span>
              </span>
            </div>
            <div className="flex flex-col justify-center gap-2 p-6 md:w-2/5">
              <span className="text-xs font-semibold tracking-wide text-clay-600">{t("Kurucu üyeden", "From the founder")}</span>
              <h3 className="font-display text-2xl font-semibold leading-tight">{featured.title}</h3>
              {featured.desc && <p className="line-clamp-4 text-sm leading-relaxed text-ink-600">{featured.desc}</p>}
              {featured.author && <div className="text-[13px] text-ink-400">{featured.author}</div>}
            </div>
          </Link>
          )}
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
          {homeActivities.map((a) => (
            <Link key={a.id} to="/aktiviteler" className="group relative h-[180px] overflow-hidden rounded-xl bg-cover bg-center bg-linear-135 from-moss-300 to-forest-500" style={{ backgroundImage: `url(${a.img})` }}>
              {a.isVideo && (
                <span className="absolute inset-0 grid place-items-center bg-forest-900/25 transition group-hover:bg-forest-900/35">
                  <span className="grid size-11 place-items-center rounded-full bg-white/90 text-forest-700 shadow"><Play className="size-5 fill-current" /></span>
                </span>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-linear-0 from-forest-900/85 to-transparent p-3 text-white">
                <div className="line-clamp-1 text-sm font-semibold">{a.cap}</div>
                <div className="line-clamp-1 text-xs text-sand-200">{a.who}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Seni neler bekliyor */}
      <section className="bg-linear-160 from-forest-700 to-forest-900 text-sand-100">
        <div className="container-x py-14">
          <h2 className="font-display mb-1.5 text-center text-3xl font-semibold text-white">{t("Seni neler bekliyor?", "What's waiting for you?")}</h2>
          <p className="mx-auto mb-8 max-w-xl text-center text-moss-300">{t("Toprakla Yeniden bir topluluk. Üyeliğinle bu topluluğun tüm kapıları sana açılır.", "This is a community. Your membership opens every door in it.")}</p>
          <div className="grid gap-4 md:grid-cols-3">
            {perks.map(([Ic, title, d]) => (
              <div key={title} className="rounded-[var(--radius-lg)] border border-white/12 bg-white/6 p-[22px]">
                <div className="mb-2.5 text-moss-300"><Ic className="size-6" strokeWidth={1.5} /></div>
                <h3 className="mb-1.5 text-base font-semibold text-white">{title}</h3>
                <p className="text-sm text-moss-300">{d}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 text-center"><Link to={joinTo}><Button size="lg">{t("Topluluğa katıl", "Join the community")}</Button></Link></div>
        </div>
      </section>

      {/* Topluluktan sesler */}
      <section className="container-x py-14">
        <h2 className="font-display mb-6 text-center text-3xl font-semibold">{t("Topluluktan sesler", "Voices from the community")}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {testimonials.map((tt) => (
            <div key={tt.n} className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
              <div className="h-40 bg-cover bg-center bg-moss-300" style={{ backgroundImage: `url(${tt.photo})` }} />
              <div className="p-[18px]">
                <p className="mb-3.5 text-sm leading-relaxed text-ink-700">"{tt.q}"</p>
                <div className="text-sm font-semibold">{tt.n}</div>
                <div className="text-xs text-ink-500">{tt.r}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
