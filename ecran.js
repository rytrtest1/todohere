/* L'écran d'accueil du téléphone : où en est-on, et comment y mettre l'appli ici. */
const Ecran = (() => {
  const ua = navigator.userAgent, iphone = /iP(hone|ad|od)/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, android = /Android/.test(ua);
  const dedans = () => !!navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  // une page ouverte dans une autre appli (Instagram, TikTok…) ne peut pas s'ajouter à l'écran d'accueil
  const ailleurs = /Instagram|FBAN|FBAV|musical_ly|BytedanceWebview|TikTok|Snapchat|Line\/|; wv\)/.test(ua) || iphone && !/Safari\//.test(ua);
  let demande = null, fait = false; const E = { iphone, change: null };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); demande = e; if (E.change) E.change(); });
  addEventListener('appinstalled', () => { fait = true; demande = null; if (E.change) E.change(); });
  E.propose = () => window.self === window.top && (iphone || android) && !dedans();
  E.cas = () => fait ? 'fait' : ailleurs ? 'ailleurs' : iphone ? (/(?:CriOS|FxiOS|EdgiOS|OPT)\//.test(ua) ? 'partager' : 'safari') : demande ? 'bouton' : 'menu';
  E.ajouter = async () => { const d = demande; if (!d) return; demande = null; d.prompt(); const { outcome } = await d.userChoice; if (outcome === 'accepted') fait = true; };
  return E;
})();
