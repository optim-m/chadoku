// Dessins, posés au hasard dans la grille. Chaque chiffre est une zone de la couleur du même numéro (--c0 à --c9).
// 0 rouge, 1 orange, 2 jaune, 3 vert clair, 4 vert foncé, 5 bleu, 6 violet, 7 mauve, 8 rose, 9 marron
// Un dessin trop large ou trop haut est impossible : ses lignes et ses colonnes n'auraient plus assez de chats.
const D = `
cœur       .00.00.|0000000|0000000|.00000.|..000..|...0...
petit cœur 00.00|00000|00000|.000.|..0..
chat       1....1|11..11|111111|111111|111111|.1111.
chaton     1...1|11.11|11111|11111|.111.
poisson    ..55..5|.555.55|5555555|.555.55|..55..5
sardine    .55..5|555555|.55..5
étoile     ...2...|...2...|2222222|.22222.|..222..|.22.22.|.2...2.
sapin      ...4...|..444..|.44444.|..444..|.44444.|4444444|...9...|...9...
petit sapin ..4..|.444.|.444.|44444|44444|..9..|..9..
maison     ..00..|.0000.|000000|222222|222922|222922
champignon .000.|00000|00000|.888.|.888.
lune       ..222|.22..|22...|22...|.22..|..222
parapluie  ..666..|.66666.|6666666|...9...|...9...|.999...
os         77...77|7777777|77...77
fleur      .888.|88288|88288|.888.|..3..|.33..|..3..
couronne   2..2..2|22.2.22|2222222|0000000
fusée      .0.|000|555|555|555|555|111|.1.
glace      .888.|88888|88888|.111.|.111.|..1..|..1..
fantôme    .666.|66666|66666|66666|6.6.6
bateau     ...0...|...00..|...000.|...0...|9999999|.99999.
clé        .22....|2222222|.22.2.2
note       .6666|.6..6|.6..6|66.66|66.66
escargot   ..111..|.11111.|.111113|3333333
canard     ...22..|112222.|...22.2|..22222|..2222.
tulipe     7.7.7|77777|77777|.777.|..3..|.33..
ancre      ..5..|.555.|..5..|5.5.5|55555|..5..
ballon     .000.|00000|00000|.000.|..9..|..99.|...9.
carotte    3.3|333|111|111|111|.1.|.1.
bonhomme   .999.|.555.|.555.|55555|55555|.555.
éclair     ..22|.22.|222.|.222|.22.|22..|2...
pomme      ..33.|.000.|00000|00000|.000.
cactus     ..4..|4.4.4|4.4.4|44444|..4..|..4..
papillon   77.9.88|7779888|.77988.|7779888|77.9.88
lapin      8...8|8...8|88888|88888|.888.`.trim().split('\n');
module.exports = D.map(l => { const i = l.lastIndexOf(' '), map = l.slice(i + 1).split('|'), w = map[0].length; if (map.some(r => r.length !== w)) throw l; return { name: l.slice(0, i).trim(), map, w, h: map.length, z: new Set(map.join('').replace(/\./g, '')).size }; });
// Ce que le jeu annonce à la victoire, quand l'image apparaît.
const UNE = 'sardine étoile maison lune couronne fusée glace clé note tulipe ancre carotte pomme fleur'.split(' ');
module.exports.label = name => name === 'os' ? 'un os' : name === 'petit cœur' ? 'un cœur' : name === 'note' ? 'une note de musique' : name === 'bonhomme' ? 'un bonhomme de neige' : name === 'ballon' ? 'un ballon' : (UNE.includes(name) ? 'une ' : 'un ') + name;
module.exports.fits = (a, n) => a.w <= n && a.h <= n && a.w + a.h <= n + a.z + 2;
