import { Routes, Route } from "react-router-dom";
import { RootLayout } from "@/components/layout/RootLayout";
import { AppLayout } from "@/components/layout/AppLayout";
import { HomePage } from "@/features/home/HomePage";
import { AboutPage } from "@/features/about/AboutPage";
import { KurallarPage } from "@/features/about/KurallarPage";
import { KosullarPage } from "@/features/about/KosullarPage";
import { GizlilikPage } from "@/features/about/GizlilikPage";
import { GuvenlikPage } from "@/features/about/GuvenlikPage";
import { ExplorePage } from "@/features/explore/ExplorePage";
import { ActivitiesPage } from "@/features/activities/ActivitiesPage";
import { BlogPage } from "@/features/blog/BlogPage";
import { BlogPostPage } from "@/features/blog/BlogPostPage";
import { AcademyBrowse } from "@/features/academy/AcademyBrowse";
import { AcademyWatch } from "@/features/academy/AcademyWatch";
import { SignUpPage } from "@/features/auth/SignUpPage";
import { LoginPage } from "@/features/auth/LoginPage";
import { OnboardingPage } from "@/features/onboarding/OnboardingPage";
import { ProfilePage } from "@/features/profile/ProfilePage";
import { PanelPage } from "@/features/app/PanelPage";
import { KesfetPage } from "@/features/app/KesfetPage";
import { MemberProfilePage } from "@/features/app/MemberProfilePage";
import { AktivitelerPage } from "@/features/app/AktivitelerPage";
import { BaglantilarPage } from "@/features/app/BaglantilarPage";
import { MesajlarPage } from "@/features/app/MesajlarPage";
import { KaydedilenlerPage } from "@/features/app/KaydedilenlerPage";
import { BildirimlerPage } from "@/features/app/BildirimlerPage";
import { AbonelikPage } from "@/features/app/AbonelikPage";
import { AktiviteOnayPage } from "@/features/app/AktiviteOnayPage";
import { AyarlarPage } from "@/features/app/AyarlarPage";
import { NotFoundPage } from "@/features/misc/NotFoundPage";
import { RequireAuth } from "@/components/RequireAuth";
import { SeoHead } from "@/lib/SeoHead";

export default function App() {
  return (
    <>
    <SeoHead />
    <Routes>
      {/* Public marketing site */}
      <Route element={<RootLayout />}>
        <Route index element={<HomePage />} />
        <Route path="hakkimizda" element={<AboutPage />} />
        <Route path="kurallar" element={<KurallarPage />} />
        <Route path="kosullar" element={<KosullarPage />} />
        <Route path="gizlilik" element={<GizlilikPage />} />
        <Route path="guvenlik" element={<GuvenlikPage />} />
        <Route path="kesfet" element={<ExplorePage />} />
        <Route path="aktiviteler" element={<ActivitiesPage />} />
        <Route path="blog" element={<BlogPage />} />
        <Route path="blog/:slug" element={<BlogPostPage />} />
        <Route path="akademi" element={<AcademyBrowse base="/akademi" />} />
        <Route path="akademi/:slug" element={<AcademyWatch base="/akademi" />} />
        <Route path="kayit" element={<SignUpPage />} />
        <Route path="giris" element={<LoginPage />} />
        <Route path="onboarding" element={<RequireAuth><OnboardingPage /></RequireAuth>} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Member app (behind auth) */}
      <Route path="app" element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route index element={<PanelPage />} />
        <Route path="kesfet" element={<KesfetPage />} />
        <Route path="aktiviteler" element={<AktivitelerPage />} />
        <Route path="aktiviteler/:id" element={<AktivitelerPage />} />
        <Route path="akademi" element={<AcademyBrowse base="/app/akademi" />} />
        <Route path="akademi/:slug" element={<AcademyWatch base="/app/akademi" />} />
        <Route path="uye/:id" element={<MemberProfilePage />} />
        <Route path="baglantilar" element={<BaglantilarPage />} />
        <Route path="mesajlar" element={<MesajlarPage />} />
        <Route path="mesajlar/:connectionId" element={<MesajlarPage />} />
        <Route path="kaydedilenler" element={<KaydedilenlerPage />} />
        <Route path="bildirimler" element={<BildirimlerPage />} />
        <Route path="profil" element={<ProfilePage />} />
        <Route path="abonelik" element={<AbonelikPage />} />
        <Route path="aktivite-onay" element={<AktiviteOnayPage />} />
        <Route path="ayarlar" element={<AyarlarPage />} />
      </Route>
    </Routes>
    </>
  );
}
