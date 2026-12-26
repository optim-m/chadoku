// Version web : hors ligne, sauvegarde durable et invitation à installer. Absent de la version hébergée par Claude.
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(r => { const look = () => document.hidden || r.update().catch(() => { }); look(); document.addEventListener('visibilitychange', look); }).catch(() => { }));
{
  const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  if (installed) navigator.storage?.persist?.().catch(() => { });
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && !installed) {
    const p = document.createElement('p'); p.id = 'install';
    p.innerHTML = /FBA[NV]|Instagram/.test(navigator.userAgent)   // navigateur intégré à Messenger, Facebook ou Instagram
      ? '<b>Pour installer le jeu, ouvre cette page dans Safari.</b> Ce que tu joues ici n\'y sera pas copié.'
      : '<b>Installe le jeu avant de commencer :</b> Partager (parfois dans le menu à côté de l\'adresse), puis « Sur l\'écran d\'accueil ». Ouvre-le une fois avec du réseau. Ce que tu joues ici n\'y sera pas copié.';
    document.querySelector('.intro').append(p);
  }
}
