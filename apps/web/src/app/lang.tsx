import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { applyLang, createI18n, readLang, type Lang } from "../shared/i18n/index.ts";

const storage = typeof localStorage === "undefined" ? undefined : localStorage;
const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({
  lang: "ar",
  setLang: () => {},
});

/** F-13: one i18n instance; switching updates strings, `<html lang dir>` and the stored choice. */
export function LangProvider({ children }: { children: ReactNode }) {
  const [i18n] = useState(() => {
    const instance = createI18n(readLang(storage));
    applyLang(instance, instance.language as Lang, undefined, document);
    return instance;
  });
  const [lang, setLangState] = useState<Lang>(i18n.language as Lang);
  const setLang = useCallback(
    (l: Lang) => {
      applyLang(i18n, l, storage, document);
      setLangState(l);
    },
    [i18n],
  );
  return (
    <I18nextProvider i18n={i18n}>
      <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>
    </I18nextProvider>
  );
}

export const useLang = () => useContext(LangContext);
