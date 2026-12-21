import { useTranslation } from "react-i18next";
import { useLang } from "../../app/lang.tsx";
import { Button } from "../../components/Button.tsx";

/** F-13: available before and after sign-in; names the target language in that language. */
export function LangSwitch() {
  const { t } = useTranslation();
  const { lang, setLang } = useLang();
  return (
    <Button
      variant="text"
      lang={lang === "ar" ? "en" : "ar"}
      aria-label={t("lang.label")}
      onClick={() => setLang(lang === "ar" ? "en" : "ar")}
    >
      {t("lang.switchTo")}
    </Button>
  );
}
