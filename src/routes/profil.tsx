import { createFileRoute, Link } from "@tanstack/react-router";
import { useSyncExternalStore } from "react";
import { LogOut } from "lucide-react";
import { AppShell, TokenBadge } from "@/components/AppShell";
import { LocalPrivacy } from "@/components/LocalPrivacy";
import { useAppState } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { getAgeGroup, subscribeAgeGroup } from "@/lib/age";

// Hesap sayfası. "Başrol Ol" (yüz fotoğrafı yükleme ve afiş önizlemesi) uygulamadan kaldırıldı.
export const Route = createFileRoute("/profil")({
  head: () => ({
    meta: [
      { title: "Hesabım — AI Multiverse Cinema" },
      { name: "description", content: "AI Multiverse Cinema hesabın." },
      { property: "og:title", content: "Hesabım — AI Multiverse Cinema" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Profile,
});

function Profile() {
  const { user, signOut } = useAppState();
  const { t } = useT();
  const child = useSyncExternalStore(subscribeAgeGroup, getAgeGroup, () => "adult" as const) === "child";

  return (
    <AppShell>
      <header className="flex items-center justify-between px-5 pt-6">
        <h1 className="text-xl font-bold">{t("account")}</h1>
        <TokenBadge />
      </header>

      <div className="mx-5 mt-8 rounded-3xl bg-card p-5">
        {user ? (
          <>
            <p className="text-xs text-muted-foreground">{t("account")}</p>
            <p className="mt-1 break-all text-sm font-semibold">{user.email}</p>
            <button
              onClick={() => void signOut()}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-secondary py-3 text-sm font-semibold"
            >
              <LogOut className="h-4 w-4" /> {t("logout")}
            </button>
          </>
        ) : child ? (
          <>
            <p className="text-sm font-semibold">{t("no_need")}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t("guest_note")}</p>
          </>
        ) : (
          <>
            <p className="text-sm font-semibold">{t("no_account")}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("guest_note")}
            </p>
            <Link
              to="/giris"
              className="mt-4 block rounded-full bg-neon py-3 text-center text-sm font-bold text-primary-foreground shadow-neon"
            >
              {t("sign_in")} / {t("sign_up")}
            </Link>
          </>
        )}
      </div>
      <LocalPrivacy />
    </AppShell>
  );
}
