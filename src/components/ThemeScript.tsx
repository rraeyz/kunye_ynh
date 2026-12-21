// Sayfa boyanmadan önce çalışan küçük script: kayıtlı açık/koyu mod tercihini <html>'e uygular.
// Böylece sayfa yenilendiğinde önce koyu açılıp sonra açığa dönme (yanıp sönme) olmaz.
const script = `(function(){try{
var saved=localStorage.getItem('theme');
var isLight=saved?saved==='light':SYSTEM_LIGHT && window.matchMedia('(prefers-color-scheme: light)').matches;
var root=document.documentElement;
root.classList.toggle('light',isLight);
root.classList.toggle('dark',!isLight);
}catch(e){}})();`

export default function ThemeScript({ preferDark = false }: { preferDark?: boolean }) {
  return <script dangerouslySetInnerHTML={{ __html: script.replace('SYSTEM_LIGHT', String(!preferDark)) }} />
}
