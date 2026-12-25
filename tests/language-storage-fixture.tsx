import {createRoot} from "react-dom/client";
import {LanguageProvider,useTranslation} from "../src/contexts/LanguageContext";
function LanguageFixture(){
 const {language,setLanguage,t}=useTranslation();
 return <><p data-testid="language">{language}</p><p>{t("settings")}</p><button onClick={()=>setLanguage("zu")}>Choose isiZulu</button></>;
}
createRoot(document.getElementById("root")!).render(<LanguageProvider><LanguageFixture/></LanguageProvider>);
