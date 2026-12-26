// Version web : hors ligne, sauvegarde durable et invitation à installer. Absent de la version hébergée par Claude.
// Ancienne page servie avec de nouveaux scripts, ou l'inverse : on recharge, une seule fois par version.
if (document.documentElement.dataset.v !== '__VERSION__') try { if (sessionStorage.mix !== '__VERSION__') { sessionStorage.mix = '__VERSION__'; location.reload(); } } catch { }
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker, $ = id => document.getElementById(id); let ready = false, mine = !!sw.controller;
  addEventListener('load', () => sw.register('sw.js').then(r => { const look = () => document.hidden || r.update().catch(() => { }); look(); document.addEventListener('visibilitychange', look); }).catch(() => { }));
  // Nouvelle version reçue pendant que le jeu est ouvert : elle s'installe dès qu'on est sur l'accueil, sans rien en cours à l'écran.
  const swap = () => { if (ready && !$('home').hidden && !document.querySelector('dialog[open]')) { ready = false; location.reload(); } };
  sw.addEventListener('controllerchange', () => {
    if (!mine) return mine = true;       // toute première visite : le cache vient d'arriver, rien n'a changé
    if (!ready) for (const e of document.querySelectorAll('.ver')) e.textContent += '. Une nouvelle version est prête, elle se charge au retour à l\'accueil.';
    ready = true; swap();
  });
  document.addEventListener('click', () => setTimeout(swap, 0)); document.addEventListener('close', () => setTimeout(swap, 0), true);
}
{
  const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  if (installed) navigator.storage?.persist?.().catch(() => { });
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && !installed) {
    const p = document.createElement('p'); p.id = 'install';
    p.innerHTML = /FBA[NV]|Instagram/.test(navigator.userAgent)   // navigateur intégré à Messenger, Facebook ou Instagram
      ? '<b>Pour installer le jeu, ouvre cette page dans Safari.</b> Ce que tu joues ici n\'y sera pas copié.'
      : '<b>Installe le jeu avant de commencer :</b> Partager (parfois dans le menu à côté de l\'adresse), puis « Sur l\'écran d\'accueil ». Ouvre-le une fois avec du réseau. Ce que tu joues ici n\'y sera pas copié. Tu as un code de sauvegarde ? Colle-le dans l\'app installée, pas ici.';
    document.querySelector('.intro').append(p);
    const w = document.createElement('p'); w.className = 'row'; w.textContent = 'Ici, c\'est le navigateur : l\'app de l\'écran d\'accueil a sa propre progression. Restaure ton code dans l\'app.'; document.getElementById('cSay').after(w);
  }
}
