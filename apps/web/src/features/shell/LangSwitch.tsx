import { useTranslation } from "react-i18next";
import { useLang } from "../../app/lang.tsx";
import { Button } from "../../components/Button.tsx";

/**
 * F-13: available before and after sign-in; names the target language in that language.
 * The accessible name starts with the visible text (WCAG 2.5.3), then says what the button does
 * in the current language; each part carries its own `lang` so it is read with the right voice.
 */
export function LangSwitch() {
  const { t } = useTranslation();
  const { lang, setLang } = useLang();
  const target = lang === "ar" ? "en" : "ar";
  return (
    <Button variant="text" onClick={() => setLang(target)}>
      <span lang={target}>{t("lang.switchTo")}</span>
      <span className="visually-hidden"> — {t("lang.label")}</span>
    </Button>
  );
}
