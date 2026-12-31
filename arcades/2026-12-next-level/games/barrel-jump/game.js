/*!
 * games/barrel-jump/game.js
 * Barrel Jump, Location No. 4. After Donkey Kong (1981).
 *
 * Classic: the four boards in their first order, 25 m to 100 m. Barrels follow
 * the slope, and take a ladder more often when you lean towards them. The bonus
 * clock is a real clock: at zero you are done.
 * Remix: new towers, a grapple earned with trick jumps, powder barrels, drones,
 * steam, and a rooftop showdown every fifth board.
 *
 * The hero and every hazard move through pure step functions, so the autopilot
 * can ask "what if" by running the real rules a second ahead.
 */
(function () {
  'use strict';

  const W = 800, H = 600, TAU = Math.PI * 2;
  const CYAN = '#00f0ff', PINK = '#ff2ec4', GOLD = '#ffe600', WHITE = '#eaf6ff', RED = '#ff3355', LIME = '#39ff6a', ORANGE = '#ff8a00', VIOLET = '#a94dff';
  const WALK = 132, CLIMB = 108, JUMP = 280, LEAP = 150, G = 780, SAFE_FALL = 70, ZIP = 480;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mod = (v, n) => ((v % n) + n) % n;
  const pick = (a, r) => a[Math.floor(r() * a.length)];

  // ---- pixel art --------------------------------------------------------------
  const PAL = {
    h: '#ff8a00', H: '#ffc04d', d: '#c45f00', y: '#fff27a', k: '#1c1030', s: '#ffc9a0', v: '#c8ff3d', w: '#ffffff', b: '#2f8fd8', B: '#1c5f9a', n: '#7a4320',
    m: '#9a5524', M: '#c47a3c', D: '#5e2f12', t: '#f0b878', r: '#ff3355', p: '#ff5fcf', P: '#c22a96', o: '#ff8a00', Y: '#ffe600', g: '#8b93a8', G: '#c9d2e6', q: '#535a70', c: '#00f0ff', l: '#39ff6a', x: '#b0202f'
  };
  const wide = (n, rows) => rows.map((r) => (r + '................................').slice(0, n));
  const half = (n, rows) => rows.map((r) => ('................................' + r).slice(-n));
  const HEAD = ['....hhhhh', '...hhHHhhh', '...hhhhhhyy', '..ddddddddyd', '...kkssss', '...kksskss', '...kssssssss', '....ssssss'];
  const HERO = [
    HEAD.concat(['...vvwvvv', '..vvvwvvvv', '..svvwvvvs', '..s.vwvv.s', '....bbbbb', '....bbbbb', '...bbb.bb', '...nnn.nnn']),
    HEAD.concat(['...vvwvvv', '.svvvwvvvvs', '.s.vvwvvv.s', '....vwvv', '....bbbbbb', '...bbbbbbbb', '.nbbb...bbn', '.nn......nn']),
    HEAD.concat(['...vvwvv', '...vvwvvv', '...vssvvv', '....vwvv', '....bbbbb', '....bbbb', '....bbbb', '....nnnn'])
  ].map((r) => wide(14, r));
  const HERO_JUMP = [wide(14, HEAD.concat(['s..vvwvvv..s', '.svvvwvvvvs', '...vvwvvv', '....vwvv', '...bbbbbbb', '.nbbbb.bbbbn', '.nbb.....bbn', '.n........n']))];
  const HERO_CLIMB = [['....hhhhhh..s.', '...hhHHhhh..s.', '...hhhhhhhh.s.', '..dddddddddvs.', '...kkkkkk..vv.', '...kkkkkkvvv..', '...kkkkkkvv...', '..vvvwwvvvv...', '.vvvvwwvvv....', '.sv.vwwvvv....', '.s..vwwvv.....', '....bbbbbb....', '...bbb.bbb....', '...bb...bb....', '...nn...bb....', '........nn....']];
  const SWING = [
    HEAD.concat(['..s.vwvvv.s', '..svvwvvvvs', '...vvwvvv', '....vwvv', '....bbbbb', '....bbbbbb', '...bbb.bbb', '...nnn.nnn']),
    HEAD.concat(['...vvwvvsss', '...vvwvvvvss', '...vvwvvvs', '....vwvv', '....bbbbb', '...bbbbbbb', '..nbb...bb', '..nn....nnn'])
  ].map((r) => wide(14, r));
  const HERO_OUT = [wide(16, ['', '', '', '', '', '', '', '', '....vv......kk', '..sswwvvbbb.kksh', 'nnbbvwvvbbbssskh', 'nnbbbwvvbb.ssshh', '...bbwvv...ssshh', '..ssvvvvs...sshh', '......s......hh', ''])];
  const LADY = [
    ['.....kkkk', '....kkkkkk', '...kkkssskk', '...kkssksk', '...kksssss', '..kkkkrss', '..kkk.ss', '..kk.pppp', '....ppppps', '...sspwpps', '...s.pppps', '.....pppp', '....pppppp', '....pPpppp', '...ppPppPpp', '...pPppppPp', '..ppPppPppPp', '..pppppppppp', '....ss..ss', '....rr..rr'],
    ['.....kkkk', '....kkkkkk', '...kkkssskks', '...kkssksk.s', '...kksssss.s', '..kkkkrss.ss', '..kkk.ss.ss', '..kk.pppps', '.s..ppppp', '..sspwppp', '...s.pppp', '.....pppp', '....pppppp', '...pPppppp', '..ppPppPppp', '..pPppppPpp', '.ppPppPppPpp', '.ppppppppppp', '...ss...ss', '...rr...rr']
  ].map((r) => wide(14, r));
  const FACE = ['mmmmm', 'mmmmmmmm', 'mmmmMMMMM', 'mmmDDDDtt', 'mmtttwwDt', 'ttmttwkktt', 'ttmtttwwtt', 'mtttttttt'];
  const APE = [
    FACE.concat(['mmmmm..tttttttkk', 'mmmmmmmmmttttttttt', 'mmmMMmmmmmtkkkkkkk', 'mmMMmmmmmmmttttttt', 'mmMMmmmmmmmmmttttt', 'mmmmmmmmmmmmmmmmmm', 'mmmmDmmmmmmtttttmm', 'mmmDDmmmmmttttttttt', 'mmm.DDmmmmttttttttt', 'mmmm.Dmmmmttttttttt', 'mmmm..Dmmmmtttttttt', '.tttt..mmmmmmttttttm', '.tttt.mmmmmmmmmmmmmm', '..tt..mmmmmmmmmmmmmm', '.....mmmmMmmmmmmDDD', '.....mmmMMmmmmD', '.....mmmmmmmmD', '.....mmmmmmmD', '....tttttttt', '...tttttttttt']),
    ['..ttt..........mmmmm', '.ttttt......mmmmmmmm', '.ttttt.....mmmmMMMMM', '.mtttm.....mmmDDDDtt', '.mmmmm.....mmtttwwDt', '..mmmmm...ttmttwkktt', '..mmmmm...ttmtttwwtt', '...mmmmm...mtttttttt', '...mmMmmm..ttttttttkk', '....mMMmmm.ttkkkkkkk', '....mmMMmmmtkrrrrrrr', '.....mmMMmmtkwkwwkww', '......mmmmmmtkkkkkkk', '.......mmmmmmmmttttt', '.......Dmmmmtttttmmm', '........Dmmttttttttt', '........mmmttttttttt', '........mmmttttttttt', '........mmmmtttttttt', '........mmmmmttttttm', '.......mmmmmmmmmmmmm', '......mmmmmmmmmmmmmm', '.....mmmmMmmmmmmDDDD', '.....mmmMMmmmmD', '.....mmmmmmmmD', '.....mmmmmmmD', '....tttttttt', '...tttttttttt'].map((r) => wide(20, [r])[0]),
    FACE.concat(['mmmm..ttttttttkk', 'mmmmmmmmtttttttttt', 'mmMMmmmmmtkkkkkkkk', 'mmMMmmmmmmtwwkwwkw', 'mmMMmmmmmmmtkkkkkk', 'mmmmmmmmmmmmmmmmmm', 'mmmmmmmmmmmttttmm', 'mmmmmmmmmmtttttttt', 'mmmmmmmmtttttttttt', 'Dmmmmmmmtttttttttt', 'DDmmmmmttttttttttt', 'mmmmmmtttttttttt', 'mmmmmmmmmmmmmm', 'mmmmmmmmmmmmmmm', '.....mmmmMmmmmmmDDD', '.....mmmMMmmmmD', '.....mmmmmmmmD', '.....mmmmmmmD', '....tttttttt', '...tttttttttt']),
    ['mmmmm', 'mmmmmmmm', 'mmmmMMMMM', 'mmmtttttt', 'mmttktkttt', 'ttmtttkttt', 'ttmttktktt', 'mtttttttt', 'mmmmm..tttttttkk', 'mmmmmmmmmttttttttt', 'mmmMMmmmmmtttkkkkk', 'mmMMmmmmmmmtttkrrr', 'mmMMmmmmmmmmmttrrr', 'mmmmmmmmmmmmmmmmmm', 'mmmmDmmmmmmtttttmm', 'mmmDDmmmmmttttttttt', 'mmm.DDmmmmttttttttt', 'mmmm.Dmmmmttttttttt', 'mmmm..Dmmmmtttttttt', '.tttt..mmmmmmttttttm', '.tttt.mmmmmmmmmmmmmm', '..tt..mmmmmmmmmmmmmm', '.....mmmmMmmmmmmDDD', '.....mmmMMmmmmD', '.....mmmmmmmmD', '.....mmmmmmmD', '....tttttttt', '...tttttttttt']
  ].map((rows) => rows.map((r) => (r.length < 11 ? half(20, [r])[0] : r.length > 15 || r[0] === 'm' ? r + r.slice(-1).repeat(Math.max(0, 20 - r.length)) : wide(20, [r])[0])));
  const BARREL = ['....mmmm....', '..mmMMMMmm..', '.mMMggggMMm.', '.mMgMMMMgMm.', 'mMgMMDDMMgMm', 'mMgMDDDMMgMm', 'mMgMMDDDMgMm', 'mMgMMDDMMgMm', '.mMgMMMMgMm.', '.mMMggggMMm.', '..mmMMMMmm..', '....mmmm....'];
  const BARREL_UP = [['.mmmmmmmmmmmm.', 'gggggggggggggg', 'mMMDMMMMDMMMDm', 'mMMDMMMMDMMMDm', 'mMMMMDMMMMDMMm', 'mMMMMDMMMMDMMm', 'gggggggggggggg', '.mmmmmmmmmmmm.'], ['.mmmmmmmmmmmm.', 'gggggggggggggg', 'mDMMMDMMMMDMMm', 'mDMMMDMMMMDMMm', 'mMMDMMMMDMMMMm', 'mMMDMMMMDMMMMm', 'gggggggggggggg', '.mmmmmmmmmmmm.']];
  const FIRE = [['...r........', '...rr...r...', '..roor.rr...', '..rooorror..', '.rooooooor..', '.rooYYYoorr.', 'rooYYYYYoor.', 'rooYkYkYoor.', 'rooYkYkYoorr', '.roYYYYYoor.', '.rroYYYoorr.', '...rrrrrr...'], ['.......r....', '..r...rr....', '..rr.roor...', '..roorooor..', '..roooooorr.', '.rrooYYYoor.', '.rooYYYYYoor', '.rooYkYkYoor', 'rrooYkYkYoor', '.rooYYYYYor.', '.rrooYYYorr.', '...rrrrrr...']];
  const ART = {
    pie: { frames: [half(9, ['.ww.www', 'wGwwwww', '.wwwGwwww', 'wwwwwwwww', 'ooooooooo', 'dooooooo', 'dooooo'])], mirror: true },
    spring: { frames: [['gGGGGGGg', '.g....g.', '..gggg..', '.g....g.', '..gggg..', '.g....g.', '..gggg..', 'gGGGGGGg'], ['........', '........', '........', 'gGGGGGGg', '..gggg..', '.g....g.', '..gggg..', 'gGGGGGGg']] },
    hammer: { frames: [wide(12, ['.GGGGGGGG', 'GGGGGGGGGG', 'GggggggggG', 'GggggggggG', 'gggggggggg', '.qqqqnqqq', '....tm', '....tm', '....tm', '....tm', '....tm'])] },
    hat: { frames: [half(8, ['.HHhh', 'HHhhhh', 'hhhhhhh', 'dddddddd'])], mirror: true },
    lunch: { frames: [half(8, ['.gggg', 'g...', 'rrrrrrr', 'rxrrrrrr', 'rrrrrrYY', 'rxrrrrrr', 'rrrrrrrr'])], mirror: true },
    parasol: { frames: [half(8, ['p', 'pppp', 'ppPppp', 'pPppPppp', 'P..P..PG', 'G', 'G', 'G', 'GG'])], mirror: true },
    drum: { frames: [half(9, ['bbbbbbbb', 'gggggggg', 'bBbbbbbb', 'bBbbwwww', 'bBbbwbbb', 'gggggggg', 'bBbbwwww', 'bBbbwbbb', 'bBbbbbbb', 'gggggggg', 'BBBBBBBB'])], mirror: true },
    drone: { frames: [half(10, ['GGGGG....', 'q....', 'ggggggg', 'gGGGGGGG', 'gGqqqqqq', 'ggqrrrrr', '.gggqqqq', 'g..ggg']), half(10, ['GGGG', 'q....', 'ggggggg', 'gGGGGGGG', 'gGqqqqqq', 'ggqrrrrr', '.gggqqqq', 'g..ggg'])], mirror: true },
    gear: { frames: [half(5, ['.YY', 'YYYYY', 'YYooo', 'YYo..', 'YYo..', 'YYooo', 'YYYYY', '.YY']), half(5, ['YY', '.YYY', '.Yoo', 'YYo.', 'YYo.', '.Yoo', '.YYY', 'YY'])], mirror: true },
    hook: { frames: [['....cc....', '...cwwc...', '....cc....', '....cc....', 'c...cc...c', 'cc..cc..cc', '.cc.cc.cc.', '..cccccc..', '....cc....']] },
    heart: { frames: [half(6, ['.rrr', 'rrrrr', 'rwrrrr', 'rrrrrr', '.rrrrr', '..rrrr', '...rrr', '....rr', '.....r'].map((r) => r)), half(6, ['.rrr', 'rrrrk', 'rwrrrk', 'rrrrk', '.rrrrk', '..rrk', '...rrk', '....k', '.....k'].map((r) => wide(6, [r])[0]))], mirror: true }
  };
  const flip = (frames) => frames.map((f) => f.map((r) => r.split('').reverse().join('')));

  function defineSprites(S) {
    const both = (name, frames) => { S.define(name, { pal: PAL, frames: frames, scale: 2 }); S.define(name + 'L', { pal: PAL, frames: flip(frames), scale: 2 }); };
    both('hero', HERO); both('jump', HERO_JUMP); both('climb', HERO_CLIMB); both('swing', SWING); both('lady', LADY); both('out', HERO_OUT);
    const pals = { ape: PAL, rage: Object.assign({}, PAL, { m: '#a8322a', M: '#e0603c', D: '#5e1220' }) };
    Object.keys(pals).forEach((k) => S.define(k, { pal: pals[k], frames: APE, mirror: true, scale: 2.4 }));
    const kinds = { barrel: {}, blue: { m: '#1c4fa8', M: '#4a90f0', D: '#ffffff', g: '#a8c8ff' }, powder: { m: '#8a1424', M: '#e03a3a', D: '#ffe600', g: '#ffd0a0' } };
    Object.keys(kinds).forEach((k) => {
      const pal = Object.assign({}, PAL, kinds[k]);
      S.define(k, { pal: pal, frames: [BARREL], scale: 2 }); S.define(k + 'Up', { pal: pal, frames: BARREL_UP, scale: 2 });
    });
    S.define('fire', { pal: PAL, frames: FIRE, scale: 2 });
    S.define('scared', { pal: Object.assign({}, PAL, { r: '#2f4fd8', o: '#3fb0ff', Y: '#d8f4ff' }), frames: FIRE, scale: 2 });
    Object.keys(ART).forEach((k) => S.define(k, { pal: PAL, frames: ART[k].frames, mirror: ART[k].mirror, scale: 2 }));
  }

  // ---- boards ---------------------------------------------------------------------
  // floors: [x0, x1, y0, y1, extras]   ladders: [x, lower floor, upper floor, extras]
  // Everything can be mirrored, so every tower is really two.
  const BOARDS = {
    girders: {
      title: '25 M', look: 0, song: 'stage', throws: true,
      floors: [[0, 400, 572], [400, 800, 572, 560], [0, 740, 480, 504], [60, 800, 424, 400], [0, 740, 320, 344], [60, 800, 264, 240], [0, 470, 168], [470, 740, 168, 184], [290, 432, 92]],
      ladders: [[620, 1, 2], [290, 0, 2, { cut: 1 }], [130, 2, 3], [370, 2, 3], [660, 3, 4], [430, 3, 4], [250, 3, 4, { cut: 1 }], [110, 4, 5], [290, 4, 5], [590, 4, 5, { cut: 1 }], [660, 5, 7], [330, 5, 6, { cut: 1 }], [410, 6, 8]],
      ape: [96, 6], lady: [350, 8], start: [190, 0], drum: [34, 0], hammers: [[570, 3], [220, 5]]
    },
    pies: {
      title: '50 M', look: 1, song: 'belts',
      floors: [[0, 800, 572], [0, 800, 480, 480, { belt: 1, rev: 9 }], [0, 170, 388], [240, 560, 388], [630, 800, 388], [0, 360, 296, 296, { belt: 1 }], [360, 440, 296], [440, 800, 296, 296, { belt: -1 }], [110, 690, 204, 204, { belt: 1, rev: 7 }], [330, 470, 112]],
      ladders: [[60, 0, 1], [290, 0, 1], [510, 0, 1], [740, 0, 1], [90, 1, 2], [300, 1, 3], [500, 1, 3], [710, 1, 4], [40, 2, 5], [280, 3, 5], [520, 3, 7], [760, 4, 7], [150, 5, 8, { slide: 1 }], [650, 7, 8, { slide: 1 }], [345, 8, 9], [455, 8, 9]],
      ape: [400, 8], rides: true, lady: [400, 9], start: [150, 0], drum: [400, 6], hammers: [[400, 3], [775, 4]], items: [[30, 2, 'parasol'], [655, 4, 'hat'], [330, 3, 'lunch']], fires: 2, pies: [[1, 0], [5, 0], [7, 1]]
    },
    lifts: {
      title: '75 M', look: 2, song: 'high',
      floors: [[0, 110, 540], [0, 110, 420], [0, 110, 300], [235, 365, 300], [235, 365, 420], [235, 365, 530], [490, 590, 480], [622, 700, 446], [732, 800, 412], [540, 800, 326], [0, 680, 204], [330, 470, 112]],
      ladders: [[34, 0, 1], [80, 1, 2], [330, 4, 3], [265, 5, 4], [776, 8, 9], [580, 9, 10], [400, 10, 11]],
      lifts: [{ x: 172, a: 230, b: 625, v: -56, n: 3 }, { x: 427, a: 230, b: 625, v: 56, n: 3 }],
      ape: [90, 10], lady: [360, 11], start: [40, 0], springs: true, items: [[24, 2, 'parasol'], [300, 5, 'lunch'], [660, 7, 'hat']], fires: 2, fireAt: [[300, 4], [700, 9]]
    },
    rivets: {
      title: '100 M', look: 3, song: 'high',
      floors: [[0, 800, 572], [70, 730, 480], [105, 695, 388], [140, 660, 296], [175, 625, 204], [330, 470, 112]],
      ladders: [[100, 0, 1], [400, 0, 1], [700, 0, 1], [135, 1, 2], [330, 1, 2], [470, 1, 2], [665, 1, 2], [170, 2, 3], [400, 2, 3], [630, 2, 3], [205, 3, 4], [595, 3, 4]],
      rivets: [1, 2, 3, 4].reduce((a, f) => a.concat([[255, f], [545, f]]), []),
      ape: [400, 4], lady: [400, 5], start: [160, 0], hammers: [[360, 2], [440, 3]], items: [[600, 1, 'hat'], [200, 2, 'parasol'], [640, 3, 'lunch']], fires: 5, fireAt: [[90, 1], [690, 2], [150, 3], [710, 1], [120, 2]]
    },
    // ---- Remix towers ----
    skyline: {
      title: 'SKYLINE', look: 4, song: 'stage', throws: true,
      floors: [[0, 800, 572], [0, 330, 496, 508], [410, 740, 480, 500], [60, 350, 428, 416], [430, 800, 412, 396], [0, 320, 322, 336], [400, 740, 318, 336], [60, 800, 260, 238], [0, 740, 166, 184], [290, 432, 92]],
      ladders: [[240, 0, 1], [640, 0, 2], [110, 1, 3], [480, 2, 4], [660, 2, 4, { cut: 1 }], [300, 3, 5], [130, 3, 5, { cut: 1 }], [700, 4, 6], [450, 4, 6], [90, 5, 7], [560, 6, 7], [660, 7, 8], [300, 7, 8, { cut: 1 }], [410, 8, 9]],
      ape: [96, 8], lady: [350, 9], start: [60, 0], drum: [766, 0], hammers: [[180, 3], [600, 7]], drones: [[600, 448, 90]]
    },
    steam: {
      title: 'BOILER ROOM', look: 1, song: 'belts',
      floors: [[0, 800, 572], [0, 370, 480, 480, { belt: 1 }], [430, 800, 480, 480, { belt: -1 }], [90, 710, 388], [0, 300, 296, 296, { belt: 1, rev: 8 }], [500, 800, 296, 296, { belt: -1, rev: 8 }], [350, 450, 296], [110, 690, 204], [330, 470, 112]],
      ladders: [[60, 0, 1], [740, 0, 2], [330, 0, 1], [470, 0, 2], [150, 1, 3], [650, 2, 3], [260, 3, 4], [540, 3, 5], [400, 3, 6], [160, 4, 7], [640, 5, 7], [345, 7, 8], [455, 7, 8]],
      ape: [400, 7], rides: true, lady: [400, 8], start: [400, 0], drum: [30, 0], hammers: [[620, 3], [40, 4]], fires: 2, pies: [[1, 0], [2, 1]], vents: [[200, 0], [600, 0], [300, 3], [500, 3], [250, 7], [550, 7]]
    },
    crane: {
      title: 'CRANE YARD', look: 2, song: 'high',
      floors: [[0, 150, 560], [0, 120, 440], [260, 540, 500], [260, 400, 390], [440, 540, 420], [650, 800, 520], [680, 800, 400], [600, 800, 290], [230, 400, 280], [0, 690, 190], [330, 470, 100]],
      ladders: [[40, 0, 1], [300, 2, 3], [500, 2, 4], [740, 5, 6], [770, 6, 7], [640, 7, 9], [270, 3, 8], [400, 9, 10]],
      lifts: [{ x: 188, a: 230, b: 625, v: -52, n: 3 }, { x: 595, a: 300, b: 625, v: -46, n: 2 }],
      ape: [80, 9], lady: [360, 10], start: [70, 0], springs: true, fires: 1, fireAt: [[320, 3]], drones: [[720, 350, 60], [330, 340, 60]]
    },
    bolts: {
      title: 'BOLT WORKS', look: 5, song: 'high',
      floors: [[0, 800, 572], [30, 340, 480], [460, 770, 480], [150, 650, 388], [60, 330, 296], [470, 740, 296], [175, 625, 204], [330, 470, 112]],
      ladders: [[70, 0, 1], [300, 0, 1], [500, 0, 2], [730, 0, 2], [180, 1, 3], [620, 2, 3], [180, 3, 4], [400, 3, 6, { cut: 1 }], [620, 3, 5], [210, 4, 6], [590, 5, 6]],
      rivets: [[120, 1], [240, 1], [560, 2], [680, 2], [300, 3], [500, 3], [270, 6], [530, 6], [110, 4], [690, 5]],
      ape: [400, 6], lady: [400, 7], start: [400, 0], hammers: [[400, 3], [90, 4]], fires: 4, fireAt: [[100, 1], [700, 2], [600, 3], [100, 4]], vents: [[180, 0], [620, 0], [430, 3]]
    },
    roof: {
      title: 'THE ROOFTOP', look: 6, song: 'boss', boss: true,
      floors: [[0, 800, 556], [40, 270, 464], [530, 760, 464], [200, 600, 372, 372, { prop: 1 }], [310, 490, 280, 280, { prop: 1 }], [350, 450, 188, 188, { crane: 1 }]],
      ladders: [[70, 0, 1], [730, 0, 2], [232, 1, 3], [568, 2, 3]],
      ape: [400, 4], lady: [400, 5], start: [400, 0], bolts: [[[120, 1], [680, 2], [340, 3], [460, 3]], [[200, 1], [600, 2], [280, 3], [400, 3], [520, 3]], [[110, 1], [190, 1], [610, 2], [690, 2], [300, 3], [500, 3]]]
    }
  };
  const CLASSIC = ['girders', 'pies', 'lifts', 'rivets'], REMIX = ['skyline', 'steam', 'crane', 'bolts', 'roof', 'girders', 'pies', 'lifts', 'rivets', 'roof'];

  // ---- geometry -------------------------------------------------------------------
  /** Height of floor f under x at board time t. Lift cars are floors that move. */
  function fy(f, x, t) {
    if (f.lift) { const L = f.lift; return L.v > 0 ? L.a + mod(f.off + L.v * t, L.b - L.a) : L.b - mod(f.off - L.v * t, L.b - L.a); }
    return f.y0 === f.y1 ? f.y0 : f.y0 + (f.y1 - f.y0) * clamp((x - f.x0) / (f.x1 - f.x0), 0, 1);
  }
  function on(f, x) {
    if (f.gone || x < f.x0 - 4 || x > f.x1 + 4) return false;
    for (let i = 0; i < f.holes.length; i++) if (Math.abs(f.holes[i] - x) < 10) return false;
    return true;
  }
  const beltV = (f, t) => (f.belt ? f.belt * 48 * (f.rev && Math.floor(t / f.rev) % 2 ? -1 : 1) : 0);
  /** Top of a ladder. Sliding ladders spend part of each cycle pulled back. */
  function ladTop(l, t) {
    if (!l.slide) return l.top;
    const k = mod(t + l.x * 0.01, 6);
    return l.top + 46 * (k < 3.6 ? 0 : k < 4.2 ? (k - 3.6) / 0.6 : k < 5.4 ? 1 : (6 - k) / 0.6);
  }
  /** The next piece of floor when walking off the edge of one, or -1. */
  function beside(S, i, x, t) {
    const y = fy(S.floors[i], x, t);
    for (let k = 0; k < S.floors.length; k++) if (k !== i && !S.floors[k].lift && on(S.floors[k], x) && Math.abs(fy(S.floors[k], x, t) - y) < 7) return k;
    return -1;
  }
  /** Which floor was crossed from above between py and y, or -1. */
  function caught(S, x, py, y, dt, t, skip) {
    let best = -1, by = 1e9;
    for (let k = 0; k < S.floors.length; k++) {
      const f = S.floors[k];
      if (k === skip || !on(f, x)) continue;
      const b = fy(f, x, t);
      if (y < b || b >= by) continue;
      if (py <= (f.lift ? fy(f, x, t - dt) : b) + 3) { best = k; by = b; }
    }
    return best;
  }

  // ---- the hero, as a pure step ----------------------------------------------------
  // inp: {dx, dy, jump}. h.ev reports what happened; the caller does the noise.
  function stepHero(S, h, inp, dt, t) {
    h.ev = '';
    if (h.st === 'climb') {
      const l = h.l, top = ladTop(l, t);
      h.y += inp.dy * CLIMB * dt; h.pace += Math.abs(inp.dy) * CLIMB * dt;
      if (l.cut) h.y = h.low ? Math.max(h.y, l.cut[1] + 6) : Math.min(h.y, l.cut[0]);
      if (h.y <= top) { h.y = top; if (top <= l.top + 2 && inp.dy <= 0) { h.st = 'walk'; h.f = l.up; } }
      if (h.y >= l.bot) { h.y = l.bot; h.st = 'walk'; h.f = l.lo; }
      return;
    }
    if (h.st === 'zip') {
      h.y -= ZIP * dt;
      const f = S.floors[h.f], b = fy(f, h.x, t);
      if (h.y <= b) { h.y = b; h.st = 'walk'; h.ev = 'zipped'; if (!on(f, h.x)) { h.st = 'air'; h.vy = h.vx = 0; h.from = h.y; } }
      return;
    }
    if (h.st === 'walk') {
      if (inp.dy && !h.hammer) {
        const reach = inp.dx ? 8 : 16;
        let l = null;
        for (const q of S.ladders) if ((inp.dy < 0 ? q.lo : q.up) === h.f && Math.abs(q.x - h.x) < (l ? Math.abs(l.x - h.x) : reach) && !(inp.dy > 0 && ladTop(q, t) > q.top + 2)) l = q;
        if (l) { h.st = 'climb'; h.l = l; h.low = inp.dy < 0; h.slip = h.x - l.x; h.x = l.x; h.y += inp.dy * 2; h.ev = 'grab'; return; }
      }
      if (inp.dx) h.face = inp.dx;
      const f = S.floors[h.f];
      if (inp.jump && !h.hammer) { h.st = 'air'; h.vy = -JUMP; h.vx = inp.dx * LEAP; h.from = h.y; h.coy = 0; h.ev = 'jump'; return; }
      h.x = clamp(h.x + (inp.dx * WALK + beltV(f, t)) * dt, 10, W - 10);
      h.pace += Math.abs(inp.dx) * WALK * dt;
      if (on(f, h.x)) { h.y = fy(f, h.x, t); return; }
      const n = f.gone ? -1 : beside(S, h.f, h.x, t);
      if (n >= 0) { h.f = n; h.y = fy(S.floors[n], h.x, t); return; }
      h.st = 'air'; h.vy = 0; h.vx = inp.dx * 60; h.from = h.y; h.coy = 0.09;
      return;
    }
    // in the air: the arc is fixed at take-off, as it was in 1981
    if (h.coy > 0) {
      h.coy -= dt;
      if (inp.jump && !h.hammer) { h.vy = -JUMP; h.vx = inp.dx * LEAP; h.coy = 0; h.ev = 'jump'; inp = { dx: inp.dx, dy: 0, jump: false }; }
    }
    if (inp.jump && h.hooks > 0 && !h.hammer) {
      let best = -1, by = -1e9;
      for (let k = 0; k < S.floors.length; k++) { const f = S.floors[k], y = fy(f, h.x, t); if (!f.crane && on(f, h.x) && y < h.y - 12 && y > h.y - 175 && y > by) { best = k; by = y; } }
      if (best >= 0) { h.hooks--; h.st = 'zip'; h.f = best; h.from = by; h.ev = 'zip'; return; }
    }
    const py = h.y;
    h.x = clamp(h.x + h.vx * dt, 10, W - 10);
    h.y += h.vy * dt + 0.5 * G * dt * dt; h.vy = Math.min(620, h.vy + G * dt);
    if (h.vy > 0) {
      const k = caught(S, h.x, py, h.y, dt, t);
      if (k >= 0) { h.y = fy(S.floors[k], h.x, t); h.f = k; h.st = 'walk'; h.ev = h.y - h.from > SAFE_FALL && !h.soft ? 'splat' : 'land'; h.soft = false; }
    }
    if (h.y > H + 40) h.ev = 'pit';
  }

  // ---- hazards ----------------------------------------------------------------------
  // step(S, o, dt, t, live): live is null in the autopilot's forecasts, so a
  // forecast can never draw random numbers, make noise or score.
  const rollSpeed = (S) => 112 + S.diff * 9;
  const barrelish = (o) => o.kind === 'barrel' || o.kind === 'blue' || o.kind === 'powder';

  function stepBarrel(S, o, dt, t, live) {
    const sp = o.sp;
    if (o.mode === 'roll') {
      const f = S.floors[o.f], s = Math.sign(f.y1 - f.y0), px = o.x;
      if (s) o.dir = s;
      o.x += o.dir * sp * dt; o.rot += o.dir * sp * dt / 12;
      if (!on(f, o.x)) {
        const n = f.gone ? -1 : beside(S, o.f, o.x, t);
        if (n >= 0) o.f = n; else { o.mode = 'drop'; o.vx = o.dir * sp * 0.5; o.vy = 0; return; }
      }
      o.y = fy(S.floors[o.f], o.x, t);
      for (const l of S.ladders) if (l.up === o.f && (px - l.x) * (o.x - l.x) <= 0 && px !== o.x) {
        if (live ? takesLadder(live, S, o, l) : S.hero.y > o.y + 20 && Math.abs(S.hero.x - l.x) < 40 && !o.ghost) {
          if (live) { o.mode = 'climb'; o.l = l; o.x = l.x; return; }
          S.ghosts.push(Object.assign({}, o, { mode: 'climb', l: l, x: l.x, ghost: true }));
        }
      }
      if (S.drum && o.f === S.drum.f && Math.abs(o.x - S.drum.x) < 20) { o.dead = true; if (live) feedDrum(live, S, o); }
    } else if (o.mode === 'climb') {
      o.y += 98 * dt; o.rot += dt * 7;
      if (o.y >= o.l.bot) { o.y = o.l.bot; o.mode = 'roll'; o.f = o.l.lo; if (!Math.sign(S.floors[o.f].y1 - S.floors[o.f].y0)) o.dir = S.drum && S.drum.x > 400 ? 1 : -1; }
    } else { // drop, wild, plunge
      const py = o.y;
      o.x += (o.vx || 0) * dt; o.y += o.vy * dt + 0.5 * G * dt * dt; o.vy = Math.min(o.mode === 'plunge' ? 330 : 420, o.vy + G * dt); o.rot += (o.vx || 60) * dt / 14;
      const k = o.vy > 0 ? caught(S, o.x, py, o.y, dt, t, o.skip) : -1;
      if (k >= 0) {
        o.y = fy(S.floors[k], o.x, t);
        if (o.mode === 'wild' && k > 1) { o.vy = -120; o.skip = k; if (live) live.audio.play('thud', { x: o.x }); return; }
        if (o.mode === 'plunge' && k !== 0) { o.skip = k; if (live) live.audio.play('thud', { x: o.x, rate: 1.3 }); return; }
        const s = Math.sign(S.floors[k].y1 - S.floors[k].y0);
        o.dir = s || (o.vx ? Math.sign(o.vx) : S.drum && S.drum.x > 400 ? 1 : -1); o.f = k; o.mode = 'roll'; o.skip = -1;
        if (live) live.audio.play('thud', { x: o.x });
      }
    }
    if (o.kind === 'powder') {
      o.fuse -= dt;
      if (o.fuse <= 0) { o.dead = true; if (live) blast(live, S, o); }
    }
    if (o.x < -30 || o.x > W + 30 || o.y > H + 40) o.dead = true;
  }
  /** The 1981 rule: never below or beside you, otherwise likelier when you lean its way. */
  function takesLadder(g, S, o, l) {
    const h = S.hero;
    if (h.y < o.y + 12 || o.mode !== 'roll') return false;
    if (S.drum && !S.drum.lit) return false;
    const r = g.rng('barrels' + g.level);
    if (r() * 4 > 1.4 + S.diff * 0.4) return false;
    if (h.st === 'climb' && Math.abs(h.x - l.x) < 6) return !S.boss; // the roof is busy enough without this one
    if (S.lean && Math.sign(h.x - o.x) === S.lean) return true;
    return r() < 0.3;
  }

  function stepFire(S, o, dt, t, live) {
    o.age += dt;
    if (o.mode === 'climb') {
      o.y += o.vd * 66 * dt;
      if (o.vd < 0 ? o.y <= o.l.top : o.y >= o.l.bot) { o.f = o.vd < 0 ? o.l.up : o.l.lo; o.y = o.vd < 0 ? o.l.top : o.l.bot; o.mode = 'roll'; }
      return;
    }
    const f = S.floors[o.f], px = o.x;
    o.x += (o.dir * o.sp + beltV(f, t) * 0.5) * dt;
    if (f.gone) { o.dead = true; return; }
    if (!on(f, o.x) || o.x < 12 || o.x > W - 12) {
      const n = o.x > 12 && o.x < W - 12 ? beside(S, o.f, o.x, t) : -1;
      if (n >= 0) o.f = n; else { o.x = clamp(px, f.x0, f.x1); o.dir = -o.dir; }
    }
    o.y = fy(S.floors[o.f], o.x, t);
    if (!live) return;
    if (o.ttl && o.age > o.ttl + 9) o.dead = true;
    o.think -= dt;
    const r = live.rng('fire' + live.level), h = S.hero;
    if (o.think <= 0) { o.think = 0.5 + r() * 1.4; o.dir = r() < 0.4 + Math.min(0.3, S.diff * 0.07) ? Math.sign(h.x - o.x) || 1 : r() < 0.5 ? 1 : -1; }
    for (const l of S.ladders) {
      if (l.cut || l.slide || (px - l.x) * (o.x - l.x) > 0 || px === o.x) continue;
      const v = l.lo === o.f ? -1 : l.up === o.f ? 1 : 0;
      if (!v || (h.st === 'climb' && h.l === l) || r() > (v * (h.y - o.y) > 10 ? 0.6 : 0.2) || (S.lady && l.up === S.lady.f)) continue;
      o.mode = 'climb'; o.l = l; o.vd = v; o.x = l.x; return;
    }
  }

  const STEP = {
    barrel: stepBarrel, blue: stepBarrel, powder: stepBarrel, fire: stepFire,
    pie(S, o, dt, t) {
      const f = S.floors[o.f];
      o.x += beltV(f, t) * 1.15 * dt; o.y = f.y0;
      if (o.x < -20 || o.x > W + 20 || !on(f, o.x)) o.dead = true;
    },
    spring(S, o, dt, t, live) {
      const f = S.floors[o.f];
      o.x += o.vx * dt; o.y += o.vy * dt + 0.5 * 1248 * dt * dt; o.vy += 1248 * dt;
      if (o.vy > 0 && on(f, o.x) && o.y >= f.y0 && !o.off) { o.y = f.y0; o.vy = -387; if (live) live.audio.play('spring', { x: o.x }); }
      if (!o.off && !on(f, o.x)) { o.off = true; o.vx *= 0.25; if (live) live.audio.play('drop', { x: o.x }); }
      if (o.y > H + 30) o.dead = true;
    },
    drone(S, o, dt, t) { o.x = o.cx + Math.sin(t * 0.8 + o.ph) * o.w; o.y = o.cy + Math.sin(t * 2.1 + o.ph) * 5; },
    vent() {},
    shock(S, o, dt) {
      const f = S.floors[o.f];
      o.x += o.dir * 205 * dt; o.age += dt;
      if (o.x < f.x0 || o.x > f.x1 || f.gone) o.dead = true;
    },
    mark(S, o, dt, t, live) { // a shadow, then the thing that casts it
      o.age += dt;
      if (o.age > 1.1) { o.dead = true; if (live) S.haz.push(barrel(S, 'barrel', o.x, -20, { mode: 'drop', vy: 200, vx: 0, sp: 105 })); }
    },
    boom(S, o, dt) { o.age += dt; if (o.age > 0.32) o.dead = true; }
  };
  const droneOn = (o, t) => mod(t + o.ph, 4.2) - 3; // -0.8..0 warns, 0..1.2 fires
  const ventOn = (o, t) => mod(t + o.ph, 3.8) - 2.8; // -0.8..0 hisses, 0..1 blows

  /** Hit box as [half width, top offset, bottom offset] or null while harmless. */
  function reach(o, t) {
    switch (o.kind) {
      case 'fire': return [8, 20, 2];
      case 'pie': return [13, 12, 0];
      case 'spring': return [8, 15, 0];
      case 'drone': return droneOn(o, t) > 0 ? [9, 14, -52] : [13, 14, 0];
      case 'vent': return ventOn(o, t) > 0 ? [9, 62, 0] : null;
      case 'shock': return [9, 18, 0];
      case 'boom': return [44, 44, -30];
      case 'mark': return null;
      default: return [8, 20, 2];
    }
  }
  function touches(o, h, t, pad) {
    const q = reach(o, t);
    return !!q && Math.abs(o.x - h.x) < q[0] + 6 + pad && o.y - q[1] - pad < h.y - 3 && o.y - q[2] + pad > h.y - 26;
  }

  // ---- building a board ---------------------------------------------------------------
  function barrel(S, kind, x, y, o) { return Object.assign({ kind: kind, x: x, y: y, f: 0, dir: 1, sp: rollSpeed(S), mode: 'roll', vy: 0, vx: 0, rot: 0, skip: -1, fuse: 6.5, dead: false }, o); }
  function flame(S, x, f, r) { return { kind: 'fire', x: x, y: fy(S.floors[f], x, 0), f: f, dir: r() < 0.5 ? 1 : -1, sp: 56 + S.diff * 7, mode: 'roll', age: r() * 9, think: 1, dead: false }; }

  function build(g, S, keep) {
    const remix = g.rules === 'remix', list = remix ? REMIX : CLASSIC, id = list[(g.level - 1) % list.length], B = BOARDS[id];
    const mirror = remix && g.level > 5 && Math.floor((g.level - 1) / 5) % 2 === 1 && !B.boss, r = g.rng('board' + g.level);
    const mx = (x) => (mirror ? W - x : x), old = S.rivets;
    S.id = id; S.B = B; S.mirror = mirror; S.loop = 1 + Math.floor((g.level - 1) / (remix ? 5 : 4));
    S.diff = Math.min(6, S.loop - (remix ? 0.4 : 0)); S.t = 0; S.haz = []; S.ghosts = []; S.win = null; S.dead = 0; S.marks = 0; S.lean = 0; S.over = [];
    S.floors = B.floors.map((q) => {
      const y1 = q[3] == null ? q[2] : q[3], e = q[4] || {};
      return { x0: mirror ? W - q[1] : q[0], x1: mirror ? W - q[0] : q[1], y0: mirror ? y1 : q[2], y1: mirror ? q[2] : y1, belt: (e.belt || 0) * (mirror ? -1 : 1), rev: e.rev || 0, prop: !!e.prop, crane: !!e.crane, holes: [], gone: false, lift: null };
    });
    S.fixed = S.floors.length;
    S.shafts = (B.lifts || []).map((L) => Object.assign({}, L, { x: mx(L.x) }));
    S.shafts.forEach((L) => { for (let i = 0; i < L.n; i++) S.floors.push({ x0: L.x - 31, x1: L.x + 31, y0: 0, y1: 0, belt: 0, rev: 0, holes: [], gone: false, lift: L, off: i * (L.b - L.a) / L.n }); });
    S.ladders = B.ladders.map((q) => {
      const x = mx(q[0]), bot = fy(S.floors[q[1]], x, 0), top = fy(S.floors[q[2]], x, 0), e = q[3] || {}, h = bot - top;
      return { x: x, lo: q[1], up: q[2], top: top, bot: bot, cut: e.cut ? [top + h * 0.3, top + h * 0.62] : null, slide: !!e.slide };
    });
    const place = (q) => ({ x: mx(q[0]), f: q[1], y: fy(S.floors[q[1]], mx(q[0]), 0), kind: q[2] || '', got: false });
    S.ape = Object.assign(place(B.ape), { act: 'idle', k: 1.1, n: 0, dir: mirror ? -1 : 1, hot: 0, vx: 0, home: 0, jug: '' });
    S.ape.home = S.ape.y;
    S.lady = place(B.lady); S.drum = B.drum ? Object.assign(place(B.drum), { lit: !B.throws, flare: 0 }) : null;
    S.hammers = (B.hammers || []).map(place);
    S.items = (B.items || []).map(place);
    S.rivets = (B.rivets || (B.boss ? B.bolts[0] : [])).map(place);
    if (B.fires && !B.drum) for (let i = 0; i < Math.min(B.fires, 1 + Math.ceil(S.diff)); i++) { const q = B.fireAt[i]; if (q) S.haz.push(flame(S, mx(q[0]), q[1], r)); }
    (B.drones || []).forEach((d, i) => { if (i < 1 + S.loop) S.haz.push({ kind: 'drone', x: mx(d[0]), y: d[1], cx: mx(d[0]), cy: d[1], w: d[2], ph: i * 1.7, dead: false }); });
    (B.vents || []).forEach((d, i) => { const v = place(d); S.haz.push({ kind: 'vent', x: v.x, y: v.y, f: v.f, ph: i * 1.3, dead: false }); });
    if (remix && !B.boss) { // gears to collect, dealt from the board's own stream
      const fl = S.floors.slice(0, S.fixed).map((f, i) => i).filter((i) => i !== S.lady.f);
      for (let i = 0; i < 5; i++) { const k = pick(fl, r), f = S.floors[k], x = f.x0 + 24 + r() * Math.max(1, f.x1 - f.x0 - 48); S.items.push({ x: x, f: k, y: fy(f, x, 0), kind: 'gear', got: false }); }
    }
    S.gears = 0;
    S.throwT = 1.3; S.pieT = 0.5; S.springT = 1; S.fireT = 5; S.thrown = 0;
    if (keep && old && old.length === S.rivets.length) S.rivets.forEach((v, i) => { v.got = old[i].got; if (v.got) S.floors[v.f].holes.push(v.x); });
    if (B.boss) S.boss = keep && S.boss ? Object.assign(S.boss, { act: '', k: 1.6 }) : { phase: 0, act: '', k: 2, turn: 0, fall: 0, down: 0, hot: 0, stomped: false };
    else S.boss = null;
    if (B.boss && S.boss.phase) S.rivets = S.boss.bolts;
    if (!keep) { S.bonus = remix ? 5000 + 500 * S.loop : Math.min(8000, 4000 + S.loop * 1000); S.bonusMax = S.bonus; } else S.bonus = Math.max(S.bonus, S.bonusMax * 0.6);
    S.tick = 0;
    const st = place(B.start);
    S.hero = { x: st.x, y: st.y, f: st.f, st: 'walk', vx: 0, vy: 0, face: mirror ? -1 : 1, from: 0, coy: 0, pace: 0, hammer: 0, hooks: keep ? S.hero.hooks : remix ? Math.max(2, S.hero ? S.hero.hooks : 0) : 0, l: null, low: false, ev: '', slip: 0, soft: false };
    S.buf = 0; S.smashed = 0; S.safe = keep ? 1.6 : 0.8; S.nav = null; S.plan = null; S.planAt = -1;
    S.banner = { t: 1.9, a: B.title, b: B.boss ? 'PULL THE BOLTS OUT FROM UNDER HIM' : keep ? '' : B.rivets ? 'WALK OVER EVERY RIVET' : pick(['SHE IS UP THERE SOMEWHERE', 'MIND THE GAP', 'NO REFUNDS ABOVE THIS POINT', 'HARD HATS REQUIRED'], Math.random) };
    if (B.boss && !keep) S.hat = true; // nobody goes up on that roof without one
    g.music.play(B.song);
  }

  // ---- scoring ---------------------------------------------------------------------------
  const mult = (S) => Math.min(4, 1 + S.chain);
  function points(g, S, n, x, y, color) {
    const k = g.rules === 'remix' ? mult(S) : 1;
    g.addScore(n * k);
    g.fx.text(x, y, n * k, { size: n >= 500 ? 12 : 9, color: color || GOLD });
  }
  /** Remix: every trick within six seconds of the last raises the multiplier; three earn a hook. */
  function trick(g, S, name) {
    if (g.rules !== 'remix') return;
    S.chain = Math.min(3, S.chain + 1); S.chainT = 6; S.tricks++;
    g.fx.text(S.hero.x, S.hero.y - 62, name, { size: 8, color: CYAN });
    if (S.tricks % 3 === 0) { S.hero.hooks = Math.min(4, S.hero.hooks + 1); g.audio.play('coin'); g.fx.text(S.hero.x, S.hero.y - 78, 'GRAPPLE +1', { size: 9, color: LIME }); }
  }

  function feedDrum(g, S, o) {
    const d = S.drum;
    d.flare = 0.6; g.audio.play('ignite', { x: d.x });
    if (o.kind !== 'blue') return;
    d.lit = true;
    if (S.haz.filter((q) => q.kind === 'fire').length < Math.min(5, 1 + Math.ceil(S.diff))) { const q = flame(S, d.x, d.f, g.rng('fire' + g.level)); q.dir = d.x < 400 ? 1 : -1; S.fresh.push(q); }
  }
  function blast(g, S, o) {
    S.fresh.push({ kind: 'boom', x: o.x, y: o.y, age: 0, dead: false });
    g.fx.explode(o.x, o.y - 12, { color: ORANGE, scale: 1.7 }); g.fx.shake(6, 0.25); g.audio.play('bigExplode', { x: o.x, vol: 0.7 });
    let n = 0;
    for (const q of S.haz) if (q !== o && !q.dead && (barrelish(q) || q.kind === 'fire') && Math.abs(q.x - o.x) < 80 && Math.abs(q.y - o.y) < 50) { q.dead = true; n++; g.fx.explode(q.x, q.y - 12, { color: ORANGE }); points(g, S, 200, q.x, q.y - 24); }
    if (n) trick(g, S, 'CHAIN REACTION');
  }

  // ---- the ape ------------------------------------------------------------------------------
  function throwBarrel(g, S, kind) {
    const a = S.ape, d = a.dir;
    a.jug = '';
    if (kind === 'plunge') S.haz.push(barrel(S, 'blue', a.x - d * 26, a.y - 20, { mode: 'plunge', f: a.f, skip: a.f, sp: 100 }));
    else if (kind === 'wild') S.haz.push(barrel(S, 'barrel', a.x + d * 44, a.y - 26, { mode: 'wild', vx: d * (60 + g.rng('ape' + g.level)() * 110), vy: -60 }));
    else { const x = a.x + d * 46; S.haz.push(barrel(S, kind, x, a.y, { f: a.f, dir: d })); }
    g.audio.play('throw', { x: a.x });
  }
  function updateApe(g, S, dt) {
    const a = S.ape, B = S.B, r = g.rng('ape' + g.level), remix = g.rules === 'remix';
    a.k -= dt; a.hot = Math.max(0, a.hot - dt);
    if (B.rides) { // carried by his belt, back and forth
      a.x += a.dir * (34 + S.diff * 5) * dt;
      const m = S.mirror ? 0 : 0;
      if (a.x > 545 + m) a.dir = -1; if (a.x < 255 + m) a.dir = 1;
      if (a.k <= 0) { a.act = a.act === 'beat' ? 'idle' : 'beat'; a.k = a.act === 'beat' ? 0.9 : 2.2 + r() * 2; }
      return;
    }
    if (B.throws) { // he throws faster while you hold the hammer: panic, and more to smash
      if (a.act === 'idle' && a.k <= 0) {
        S.thrown++;
        a.jug = S.thrown === 1 ? 'plunge' : S.thrown % 8 === 0 ? 'blue' : remix && r() < 0.14 + S.loop * 0.05 ? 'powder' : S.diff > 1 && r() < Math.min(0.32, S.diff * 0.08) ? 'wild' : 'barrel';
        if (S.thrown > 3 && r() < 0.16) { a.act = 'beat'; a.k = 0.8; a.n = 3; g.audio.play('roar', { x: a.x }); } else { a.act = 'grab'; a.k = 0.38; }
      } else if (a.act === 'beat' && a.k <= 0) { a.act = 'grab'; a.k = 0.3; a.jug = 'barrel'; } else if (a.act === 'grab' && a.k <= 0) { a.act = 'hold'; a.k = a.n > 0 ? 0.1 : 0.3; } else if (a.act === 'hold' && a.k <= 0) {
        if (S.haz.filter(barrelish).length < 7 + S.diff) throwBarrel(g, S, a.jug);
        a.act = 'idle';
        if (a.n > 1) { a.n--; a.act = 'grab'; a.k = 0.12; a.jug = 'barrel'; } else { a.n = 0; a.k = Math.max(0.7, 1.95 - S.diff * 0.17) * (0.8 + r() * 0.5) * (S.hero.hammer > 0 ? 0.6 : 1); }
      }
      return;
    }
    if (B.springs) {
      S.springT -= dt;
      if (S.springT < 0.35 && a.act !== 'hold') { a.act = 'hold'; a.jug = 'spring'; }
      if (S.springT <= 0) {
        S.springT = Math.max(1.5, 2.7 - S.diff * 0.2) + r() * 0.5; a.act = 'idle'; a.jug = '';
        S.haz.push({ kind: 'spring', x: a.x + a.dir * 40, y: a.y - 40, vx: a.dir * (140 + S.diff * 7 + r() * 22), vy: 0, f: a.f, off: false, dead: false });
      }
      return;
    }
    if (a.k <= 0) { a.act = a.act === 'beat' ? 'idle' : 'beat'; a.k = a.act === 'beat' ? 1.2 : 2 + r() * 2; if (a.act === 'beat') g.audio.play('roar', { x: a.x, vol: 0.6 }); }
  }

  // ---- the rooftop ----------------------------------------------------------------------------
  // Pull every bolt and the scaffold drops with him on it. Three times.
  function updateBoss(g, S, dt) {
    const b = S.boss, a = S.ape, r = g.rng('boss' + g.level), rage = 1 + b.phase * 0.12 + (S.loop - 1) * 0.1;
    b.hot = Math.max(0, b.hot - dt);
    const props = S.floors.filter((f) => f.prop);
    if (b.down > 0) { // knocked out: stars, and a free swing for the brave
      b.down -= dt; a.act = 'ko'; a.y = Math.min(556, a.y + 420 * dt);
      props.forEach((f) => { f.y0 = f.y1 = f.y0 + 520 * dt; });
      const h = S.hero;
      if (!b.stomped && a.y >= 556 && h.st === 'air' && h.vy > 0 && Math.abs(h.x - a.x) < 44 && h.y > a.y - 60) {
        b.stomped = true; h.vy = -JUMP; h.from = h.y; points(g, S, 1000, h.x, h.y - 40); trick(g, S, 'STOMP'); g.audio.play('hit', { x: h.x }); g.fx.hitstop(0.07); g.fx.shake(6, 0.2); b.hot = 0.15;
      }
      if (b.down <= 0) {
        if (b.phase >= 3) { S.win = { t: 0, kind: 'boss' }; g.medal('boss'); g.addScore(5000 * Math.floor(g.level / 5)); g.fx.text(400, 200, 5000 * Math.floor(g.level / 5), { size: 18, life: 2 }); a.act = 'ko'; g.audio.play('bigExplode'); g.fx.shake(14, 0.8); g.music.stop(); return; }
        const src = BOARDS.roof.floors;
        S.floors.forEach((f, i) => { if (f.prop) { f.gone = false; f.y0 = f.y1 = src[i][2]; } f.holes = []; });
        S.rivets = b.bolts = S.B.bolts[b.phase].map((q) => ({ x: q[0], f: q[1], y: S.floors[q[1]].y0, got: false }));
        a.x = 400; a.y = 280; a.act = 'beat'; b.act = ''; b.k = 1.5; S.hat = true; g.audio.play('roar'); g.fx.shake(8, 0.4);
        S.banner = { t: 1.4, a: b.phase === 1 ? 'HE BUILT IT AGAIN' : 'LAST ONE', b: '' };
      }
      return;
    }
    if (S.rivets.every((v) => v.got)) {
      b.phase++; b.down = 3.4; b.stomped = false; b.act = '';
      S.haz = S.haz.filter((o) => o.kind === 'drone' || o.kind === 'vent');
      props.forEach((f) => { f.gone = true; });
      if (S.hero.st === 'walk' && S.floors[S.hero.f].gone) { S.hero.st = 'air'; S.hero.vy = -120; S.hero.vx = 0; }
      if (S.hero.st === 'climb') { S.hero.st = 'air'; S.hero.vy = 0; S.hero.vx = 0; }
      S.hero.soft = true; S.safe = Math.max(S.safe, 2); // the player earned this fall, so it does not hurt
      g.audio.play('bigExplode'); g.fx.shake(14, 0.7); g.fx.hitstop(0.12); g.fx.flash(ORANGE, 0.2);
      for (let i = 0; i < 6; i++) g.fx.explode(220 + i * 72, 372, { color: ORANGE });
      points(g, S, 1500, 400, 330); trick(g, S, 'TIMBER');
      return;
    }
    b.k -= dt * rage;
    if (!b.act) {
      a.act = 'idle';
      if (b.k <= 0) { const acts = [['lob', 'slam'], ['lob', 'slam', 'fire'], ['rain', 'lob', 'slam', 'fire']][b.phase]; b.act = acts[b.turn++ % acts.length]; b.k = b.act === 'slam' ? 1 : 0.7; b.n = b.act === 'lob' ? 2 + b.phase : b.act === 'rain' ? 4 : 1; if (b.act !== 'lob') g.audio.play('roar'); }
      return;
    }
    if (b.act === 'lob' || b.act === 'fire') {
      a.act = 'hold'; a.jug = b.act === 'lob' ? 'barrel' : 'fire';
      if (b.k <= 0) {
        const dir = (b.n + b.turn) % 2 ? 1 : -1, vx = dir * (70 + r() * 170);
        if (b.act === 'lob') S.haz.push(barrel(S, r() < 0.25 ? 'powder' : 'barrel', a.x + dir * 20, a.y - 70, { mode: 'drop', vx: vx, vy: -170, sp: 100 + S.loop * 8, skip: 4, fuse: 5 }));
        else if (S.haz.filter((o) => o.kind === 'fire').length < S.loop) { const f = flame(S, dir > 0 ? 560 : 240, 3, r); f.dir = dir; f.sp = 60; f.ttl = 10; S.haz.push(f); g.audio.play('ignite', { x: f.x }); }
        g.audio.play('throw', { x: a.x }); b.k = 0.85; a.jug = '';
        if (--b.n <= 0) { b.act = ''; b.k = 2; }
      }
    } else if (b.act === 'slam') {
      a.act = 'up'; a.y = 280 - Math.max(0, Math.sin((1 - b.k) * Math.PI)) * 26;
      if (b.k <= 0) {
        a.y = 280; a.act = 'idle'; g.fx.shake(9, 0.35); g.audio.play('slam');
        [-1, 1].forEach((d) => { S.haz.push({ kind: 'shock', x: 400 + d * 20, y: 372, f: 3, dir: d, age: 0, dead: false }); if (b.phase > 1) S.haz.push({ kind: 'shock', x: 400 + d * 20, y: 556, f: 0, dir: d, age: 0, dead: false }); });
        b.act = ''; b.k = 1.6;
      }
    } else {
      a.act = 'up';
      if (b.k <= 0) { S.haz.push({ kind: 'mark', x: b.n % 2 ? clamp(S.hero.x, 40, 760) : 60 + r() * 680, y: 556, age: 0, dead: false }); b.k = 0.42; if (--b.n <= 0) { b.act = ''; b.k = 1.8; } }
    }
  }

  // ---- play -------------------------------------------------------------------------------------
  function die(g, S, why) {
    if (S.dead > 0 || S.win) return;
    if (S.hat && why === 'hit') { S.hat = false; S.safe = 1.4; g.audio.play('hit', { x: S.hero.x }); g.fx.burst(S.hero.x, S.hero.y - 30, { color: ORANGE, count: 14 }); g.fx.text(S.hero.x, S.hero.y - 50, 'GOOD HAT', { color: ORANGE }); return; }
    S.dead = 2.1; S.hero.hammer = 0; S.chain = 0; S.why = why;
    g.setLives(g.lives - 1); g.music.stop();
    g.audio.play('die', { x: S.hero.x }); g.fx.shake(9, 0.35); g.fx.hitstop(0.12);
    g.fx.burst(S.hero.x, S.hero.y - 14, { color: [RED, ORANGE], count: 18, speed: 170 });
  }

  function clear(g, S, kind) {
    S.win = { t: 0, kind: kind }; S.hero.hammer = 0;
    const n = Math.round(S.bonus / 100) * 100;
    g.addScore(n); S.banner = { t: 2.6, a: 'BONUS ' + n, b: '' };
    g.audio.play(kind === 'rivets' ? 'bigExplode' : 'heart'); g.music.stop();
    S.haz.forEach((o) => { if (o.kind !== 'vent' && o.kind !== 'drone') g.fx.burst(o.x, o.y - 10, { color: ORANGE, count: 6 }); });
    S.haz = [];
    if (kind === 'rivets') { g.medal('rivets'); g.fx.shake(12, 0.7); S.floors.forEach((f, i) => { if (i && i < S.floors.length - 1) f.gone = true; }); }
  }

  function smash(g, S, o) {
    const r = g.rng('hammer' + g.level);
    o.dead = true; S.smashed++;
    if (S.smashed >= 5) g.medal('hammer');
    trick(g, S, 'SMASH');
    points(g, S, o.kind === 'fire' ? 500 : pick([300, 300, 500, 800], r), o.x, o.y - 34);
    g.fx.explode(o.x, o.y - 10, { color: o.kind === 'fire' ? CYAN : ORANGE, scale: 1.1 }); g.fx.hitstop(0.09); g.fx.shake(4, 0.12);
    g.audio.play('smash', { x: o.x });
    if (o.kind === 'powder') blast(g, S, o);
  }

  function updateHero(g, S, dt) {
    const h = S.hero, i = g.input, remix = g.rules === 'remix';
    const dx = (i.isDown('right') ? 1 : 0) - (i.isDown('left') ? 1 : 0), dy = (i.isDown('down') ? 1 : 0) - (i.isDown('up') ? 1 : 0);
    S.lean = dx; S.safe = Math.max(0, S.safe - dt); S.buf = i.pressed('a') ? 0.12 : Math.max(0, S.buf - dt);
    // A press just before landing still counts, unless it can fire the grapple now.
    const inp = { dx: dx, dy: dy, jump: h.st === 'air' && h.coy <= 0 ? i.pressed('a') && remix : S.buf > 0 };
    const wasPace = h.pace;
    stepHero(S, h, inp, dt, S.t);
    h.slip *= Math.exp(-dt * 18);
    if (inp.jump && h.ev) S.buf = 0;
    if (h.st === 'walk' && Math.floor(wasPace / 26) !== Math.floor(h.pace / 26)) g.audio.play('step', { x: h.x, rate: 1 + (Math.floor(h.pace / 26) % 2) * 0.25 });
    if (h.st === 'climb' && Math.floor(wasPace / 18) !== Math.floor(h.pace / 18)) g.audio.play('rung', { x: h.x });
    switch (h.ev) {
      case 'jump': S.over = []; g.audio.play('jump', { x: h.x }); break;
      case 'zip': g.audio.play('zip', { x: h.x }); trick(g, S, 'GRAPPLE'); break;
      case 'zipped': g.fx.burst(h.x, h.y, { color: CYAN, count: 10, speed: 120 }); S.over = []; break;
      case 'splat': g.fx.burst(h.x, h.y, { color: WHITE, count: 12 }); die(g, S, 'fall'); return;
      case 'pit': die(g, S, 'fall'); return;
      case 'land': {
        const n = S.over.length;
        g.audio.play('land', { x: h.x });
        if (n) {
          points(g, S, n >= 3 ? 800 : n === 2 ? 300 : 100, h.x, h.y - 40);
          trick(g, S, n >= 3 ? 'TRIPLE' : n === 2 ? 'DOUBLE' : 'JUMP');
          g.audio.play(n > 1 ? 'powerup' : 'pickup', { x: h.x });
          if (n >= 3) g.medal('triple');
        }
        S.over = [];
      }
    }
    if (h.hammer > 0) {
      h.hammer -= dt;
      if (h.hammer <= 0) { h.hammer = 0; g.music.play(S.B.song); }
      const down = Math.floor(h.hammer * 6.5) % 2 === 0, x = h.x + (down ? h.face * 24 : 0), y = h.y - (down ? 10 : 42);
      for (const o of S.haz) if (!o.dead && (barrelish(o) || o.kind === 'fire' || o.kind === 'pie' || o.kind === 'shock') && Math.abs(o.x - x) < 24 && Math.abs(o.y - 10 - y) < 22) smash(g, S, o);
    } else for (const q of S.hammers) if (!q.got && h.st !== 'climb' && Math.abs(q.x - h.x) < 18 && Math.abs(q.y - 48 - (h.y - 16)) < 26) {
      q.got = true; h.hammer = 11; S.smashed = 0; g.audio.play('powerup', { x: h.x }); g.music.play('hammer'); g.fx.ring(h.x, h.y - 16, { color: GOLD, r: 50 });
      if (h.st === 'air') h.vy = Math.max(h.vy, 0);
    }
    for (const q of S.items) if (!q.got && Math.abs(q.x - h.x) < 18 && Math.abs(q.y - 12 - (h.y - 14)) < 24) {
      q.got = true;
      if (q.kind === 'gear') {
        S.gears++; points(g, S, 100, q.x, q.y - 24); g.audio.play('coin', { x: q.x });
        if (S.gears === 5) { S.hat = true; h.hooks = Math.min(4, h.hooks + 1); g.addScore(2000); g.fx.text(h.x, h.y - 56, 'ALL FIVE! SPARE HAT', { color: ORANGE, size: 11, life: 1.6 }); g.audio.play('powerup'); }
      } else { points(g, S, S.loop >= 3 ? 800 : S.loop === 2 ? 500 : 300, q.x, q.y - 24, PINK); g.audio.play('pickup', { x: q.x }); }
    }
    for (const v of S.rivets) {
      if (!v.got && h.st === 'walk' && h.f === v.f && Math.abs(h.x - v.x) < 9) { v.got = true; v.open = false; points(g, S, 100, v.x, v.y - 34); g.audio.play('rivet', { x: v.x }); g.fx.burst(v.x, v.y, { color: GOLD, count: 10, speed: 130, gravity: 300 }); S.nav = null; }
      if (v.got && !v.open && Math.abs(h.x - v.x) > 15) { v.open = true; S.floors[v.f].holes.push(v.x); } // it only opens once you are clear of it
    }
    if (S.B.rivets && S.rivets.every((v) => v.got)) { clear(g, S, 'rivets'); return; }
    if (!S.B.rivets && !S.B.boss && h.st === 'walk' && h.f === S.lady.f) clear(g, S, 'lady');
  }

  function updateHazards(g, S, dt) {
    const h = S.hero, B = S.B, r = g.rng('haz' + g.level);
    S.fresh = [];
    if (B.pies) {
      S.pieT -= dt;
      if (S.pieT <= 0) {
        S.pieT = Math.max(1.5, 3 - S.diff * 0.25) + r();
        const q = pick(B.pies, r), f = S.floors[q[0]], v = beltV(f, S.t);
        if (S.haz.filter((o) => o.kind === 'pie').length < 5 + S.diff) S.haz.push({ kind: 'pie', x: v > 0 ? f.x0 : f.x1, y: f.y0, f: q[0], dead: false });
      }
    }
    if (B.fires && S.drum && S.haz.filter((o) => o.kind === 'fire').length < Math.min(B.fires + S.loop - 1, 5)) {
      S.fireT -= dt;
      if (S.fireT <= 0) { S.fireT = 9; S.drum.flare = 0.6; S.haz.push(flame(S, S.drum.x, S.drum.f, r)); g.audio.play('ignite', { x: S.drum.x }); }
    }
    if (S.drum) S.drum.flare = Math.max(0, S.drum.flare - dt);
    for (const o of S.haz) {
      if (o.dead) continue;
      STEP[o.kind](S, o, dt, S.t, g);
      if (o.dead) continue;
      if (o.kind === 'vent') { const v = ventOn(o, S.t); if (v >= 0 && v < dt) g.audio.play('steam', { x: o.x }); }
      if (o.kind === 'drone') { const v = droneOn(o, S.t); if (v >= 0 && v < dt) g.audio.play('laser', { x: o.x, vol: 0.5 }); }
      if (h.st === 'air' && S.over.indexOf(o) < 0 && o.kind !== 'mark' && o.kind !== 'boom' && o.kind !== 'vent' && Math.abs(o.x - h.x) < 9 && o.y - h.y > 8 && o.y - h.y < 58) S.over.push(o);
      if (S.safe <= 0 && h.st !== 'zip' && touches(o, h, S.t, -2)) { die(g, S, 'hit'); if (S.dead > 0) return; o.dead = true; }
    }
    S.haz = S.haz.filter((o) => !o.dead).concat(S.fresh);
    const a = S.ape;
    if (S.safe <= 0 && a.act !== 'ko' && Math.abs(a.x - h.x) < 34 && h.y > a.y - 62 && h.y - 26 < a.y) die(g, S, 'ape');
  }

  // ---- autopilot -------------------------------------------------------------------------------------
  /** Nobody walks through the ape. */
  const blocked = (S, f, a, b) => f === S.ape.f && !S.B.rides && (a - S.ape.x) * (b - S.ape.x) < 0;
  /** Cost-to-goal at every ladder end, edge and lift, relaxed until it settles. */
  function chart(S) {
    const N = [], E = [], fl = S.floors;
    const node = (f, x, goal) => { N.push({ f: f, x: x, d: goal ? 0 : 1e6 }); return N.length - 1; };
    if (S.rivets.some((v) => !v.got)) S.rivets.forEach((v) => { if (!v.got) node(v.f, v.x, true); }); else if (S.lady) { node(S.lady.f, S.lady.x, true); }
    if (S.lady && !S.rivets.length) S.ladders.forEach((l) => { if (l.up === S.lady.f) node(l.up, l.x, true); });
    S.ladders.forEach((l) => { if (l.cut || fl[l.up].gone) return; const a = node(l.lo, l.x), b = node(l.up, l.x), w = (l.bot - l.top) * 1.4 + (l.slide ? 90 : 0); E.push([a, b, w], [b, a, w]); });
    for (let i = 0; i < S.fixed; i++) for (let k = 0; k < S.fixed; k++) {
      if (i === k || fl[i].gone || fl[k].gone) continue;
      const a = fl[i], b = fl[k];
      [[a.x1, b.x0, 1], [a.x0, b.x1, -1]].forEach((q) => { // off one edge, on to the next
        const gap = (q[1] - q[0]) * q[2], up = fy(a, q[0], 0) - fy(b, q[1], 0);
        if (gap > -90 && gap < 92 && up < 38 && up > -62 && (gap > -2 || (up < -30 && gap > -90))) E.push([node(i, q[0]), node(k, gap < 0 ? q[0] + q[2] * 12 : q[1]), Math.abs(gap) + (Math.abs(up) < 7 && gap < 3 ? 0 : 30)]);
      });
    }
    S.shafts.forEach((L) => {
      const ex = [];
      for (let i = 0; i < S.fixed; i++) { const f = fl[i], e = f.x1 < L.x ? f.x1 : f.x0; if (Math.abs(e - L.x) < 85 && f.y0 > L.a && f.y0 < L.b && (f.x1 < L.x || f.x0 > L.x)) ex.push([node(i, e), f.y0]); }
      L.exits = ex.map((q) => ({ n: q[0], y: q[1] }));
      ex.forEach((a) => ex.forEach((b) => { if (a !== b && (b[1] - a[1]) * L.v >= -30 * Math.abs(L.v)) E.push([a[0], b[0], 330 + Math.abs(b[1] - a[1]) * WALK / Math.abs(L.v) * 0.6]); }));
    });
    for (let pass = 0; pass < 30; pass++) {
      let moved = false;
      for (const e of E) { const d = e[2] + N[e[1]].d; if (d < N[e[0]].d - 0.01) { N[e[0]].d = d; moved = true; } }
      for (const a of N) for (const b of N) if (a !== b && a.f === b.f && !blocked(S, a.f, a.x, b.x)) { const d = b.d + Math.abs(a.x - b.x); if (d < a.d - 0.01) { a.d = d; moved = true; } }
      if (!moved) break;
    }
    return N;
  }
  function cost(S, h, t) {
    const N = S.nav;
    let c = 1e6;
    if (h.st === 'climb') { for (const n of N) { if (n.f === h.l.up && n.x === h.l.x && !h.l.cut) c = Math.min(c, n.d + (h.y - h.l.top) * 1.4); if (n.f === h.l.lo && n.x === h.l.x) c = Math.min(c, n.d + (h.l.bot - h.y) * 1.4); } return c < 1e6 ? c : 5e5 + (h.l.bot - h.y); }
    const f = S.floors[h.f];
    if (f.lift) { for (const e of f.lift.exits) { const left = (e.y - h.y) * Math.sign(f.lift.v); if (left > -34) c = Math.min(c, N[e.n].d + 60 + Math.max(0, left) * WALK / Math.abs(f.lift.v) * 0.6); } return c < 1e6 ? c : 9e5; }
    for (const n of N) if (n.f === h.f && !blocked(S, h.f, h.x, n.x)) c = Math.min(c, n.d + Math.abs(n.x - h.x));
    return c;
  }

  const LOOK = 26, TICK = 0.05;
  /** Run every hazard ahead with the real rules. tracks[i][k] is hazard i after k ticks. */
  function forecast(S) {
    const list = S.haz.filter((o) => o.kind !== 'mark').map((o) => Object.assign({}, o));
    S.haz.forEach((o) => { if (o.kind === 'mark') list.push(barrel(S, 'barrel', o.x, o.y - 330 + o.age * 300, { mode: 'drop', vy: 300 })); });
    S.ghosts = [];
    const tracks = [];
    const run = (o, from) => {
      const tr = [];
      for (let k = 0; k <= LOOK; k++) {
        if (k > from && !o.dead) STEP[o.kind](S, o, TICK, S.t + k * TICK, null);
        tr.push(o.dead || k < from ? null : { kind: o.kind, x: o.x, y: o.y, ph: o.ph });
        while (S.ghosts.length) list.push(Object.assign(S.ghosts.pop(), { bornAt: k }));
      }
      tracks.push(tr);
    };
    for (let i = 0; i < list.length && i < 60; i++) run(list[i], list[i].bornAt || 0);
    return tracks;
  }
  function trial(S, plan, tracks, c0) {
    const h = Object.assign({}, S.hero), walkOnly = !plan.jump && !plan.dy && h.st === 'walk';
    let bad = -1, landed = plan.jump || h.st === 'air' ? -1 : 0, c1 = c0, T = 0.3, k = 1;
    const danger = walkOnly ? 9 : plan.dy ? 25 : LOOK, startF = h.f, ride = Object.assign({}, h);
    for (; k <= LOOK; k++) {
      const t = S.t + k * TICK, inp = { dx: landed > 0 || (walkOnly && k > 5) ? 0 : plan.dx, dy: plan.dy, jump: (plan.jump && k === 1) || k === plan.hook };
      stepHero(S, h, inp, TICK, t);
      if (plan.dy && h.st === 'walk' && k > 1) { plan = { dx: 0, dy: 0 }; if (!landed) landed = k; }
      if (h.ev === 'splat' || h.ev === 'pit') { bad = k; break; }
      if (landed < 0 && h.st === 'walk') { landed = k; T = k * TICK; c1 = cost(S, h, t); } else if (landed === 0 && k <= 6) c1 = k === 1 ? cost(S, h, t) : Math.min(c1, cost(S, h, t));
      const a = S.ape;
      if (S.safe < k * TICK && a.act !== 'ko' && Math.abs(a.x + (S.B.rides ? a.dir * 40 * k * TICK : 0) - h.x) < 42 && h.y > a.y - 64 && h.y - 26 < a.y + 4) { bad = k; break; }
      if (k <= danger && S.safe < k * TICK && h.st !== 'zip') {
        for (const tr of tracks) {
          const o = tr[k];
          if (!o || !touches(o, h, t, o.kind === 'fire' ? 5 : 2)) continue;
          if (h.hammer > 0.4 && (barrelish(o) || o.kind === 'fire') && (o.x - h.x) * h.face >= -4) continue;
          bad = k; break;
        }
        if (bad >= 0) break;
      }
      if (landed > 0 && k > landed + 5) break;
      if (walkOnly && k >= danger && h.st !== 'air') break;
    }
    if (bad < 0 && h.st === 'air') bad = LOOK; // still falling, nobody knows where
    let s = (c0 - c1) / T;
    if (plan.jump) s -= S.over.length ? 0 : 48; else if (plan.dy) s += 20;
    if (plan.hook) s -= 60;
    if (bad >= 0) s -= 4000 - bad * 110;
    if (ride.f !== startF) s -= 1;
    return s;
  }
  function think(g, S) {
    const h = S.hero, tracks = forecast(S);
    if (!S.nav) S.nav = chart(S);
    const c0 = h.st === 'air' || h.st === 'zip' ? 1e5 : cost(S, h, S.t), plans = [];
    if (h.st === 'climb') plans.push({ dx: 0, dy: -1 }, { dx: 0, dy: 0 }, { dx: 0, dy: 1 });
    else if (h.st === 'air') { plans.push({ dx: 0, dy: 0 }); if (h.hooks) plans.push({ dx: 0, dy: 0, hook: 1 }); } else if (h.st === 'walk') {
      plans.push({ dx: 0, dy: 0 }, { dx: 1, dy: 0 }, { dx: -1, dy: 0 });
      if (!h.hammer) {
        plans.push({ dx: 1, dy: 0, jump: true }, { dx: -1, dy: 0, jump: true }, { dx: 0, dy: 0, jump: true });
        for (const l of S.ladders) if (Math.abs(l.x - h.x) < 14) { if (l.lo === h.f && !l.cut) plans.push({ dx: 0, dy: -1 }); if (l.up === h.f && !l.cut) plans.push({ dx: 0, dy: 1 }); }
        if (h.hooks) plans.push({ dx: 0, dy: 0, jump: true, hook: 6 });
      }
    }
    let best = plans[0] || { dx: 0, dy: 0 }, top = -1e9;
    for (const p of plans) { const s = trial(S, p, tracks, c0) + (S.plan && S.plan.dx === p.dx && S.plan.dy === p.dy && !p.jump ? 4 : 0); if (s > top) { top = s; best = p; } }
    return best;
  }
  function autopilot(g, out) {
    const S = g.state;
    if (S.dead > 0 || S.win || !S.hero) return;
    const fresh = !S.plan || S.t - S.planAt >= 0.05 || S.t < S.planAt;
    if (fresh) { S.plan = think(g, S); S.planAt = S.t; }
    const p = S.plan;
    out.left = p.dx < 0; out.right = p.dx > 0; out.up = p.dy < 0; out.down = p.dy > 0;
    out.a = fresh && !!(p.jump || p.hook === 1);
  }

  // ---- drawing ------------------------------------------------------------------------------------------
  // steel, highlight, shadow, ladder, sky top, sky low
  const LOOKS = [
    ['#e0483c', '#ff9a7a', '#7a1a28', '#4fd8ff', '#0a0a20', '#3a1a4a'], ['#d88a2c', '#ffd07a', '#6a3a14', '#7fe0ff', '#0c0a1c', '#4a2030'],
    ['#4f9ae8', '#a8dcff', '#1c3a78', '#ffd24a', '#070c22', '#14305a'], ['#3f6cf0', '#9ab8ff', '#1a2a7a', '#ffb040', '#0a0820', '#331a5c'],
    ['#18b8a0', '#8affe0', '#0a4a50', '#ff9ad8', '#060c1c', '#0c3a4a'], ['#b050e8', '#e8b0ff', '#4a1a70', '#ffe07a', '#0c0618', '#3c1450'], ['#e08a30', '#ffd890', '#6a3010', '#6fe8ff', '#0c0614', '#5a1838']
  ];
  function steel(c, x0, x1, y0, y1, L, thin) {
    const n = Math.max(2, Math.round((x1 - x0) / 22)), th = thin || 15, at = (i) => [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n];
    const slab = (o, h, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x0, y0 + o); c.lineTo(x1, y1 + o); c.lineTo(x1, y1 + o + h); c.lineTo(x0, y0 + o + h); c.fill(); };
    slab(0, th, '#0b0716');
    c.strokeStyle = L[2]; c.lineWidth = 2.4; c.beginPath();
    for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1); c.moveTo(a[0], a[1] + 3); c.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + th - 2); c.lineTo(b[0], b[1] + 3); }
    c.stroke();
    slab(0, 4, L[0]); slab(0, 1.4, L[1]); slab(th - 4, 4, L[0]); slab(th - 1.2, 1.2, L[2]);
    c.fillStyle = L[1]; for (let i = 0; i <= n; i += 2) { const a = at(i); c.fillRect(a[0] - 1, a[1] + th - 3, 2, 1.6); }
    c.fillStyle = L[0]; c.fillRect(x0, y0, 3, th); c.fillRect(x1 - 3, y1, 3, th);
  }
  function rungs(c, x, top, bot, col) {
    c.fillStyle = '#0b0716'; c.fillRect(x - 11, top, 5, bot - top); c.fillRect(x + 6, top, 5, bot - top);
    c.fillStyle = col; c.fillRect(x - 10, top, 3, bot - top); c.fillRect(x + 7, top, 3, bot - top);
    c.globalAlpha = 0.8; for (let y = bot - 7; y > top + 2; y -= 9) c.fillRect(x - 8, y, 16, 2.4);
    c.globalAlpha = 1;
  }
  function backdrop(c, L, rise) {
    const q = c.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, L[4]); q.addColorStop(1, L[5]); c.fillStyle = q; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 110; i++) { c.globalAlpha = 0.15 + Math.random() * 0.5; c.fillStyle = WHITE; const s = Math.random() < 0.1 ? 2 : 1.1; c.fillRect(Math.random() * W, Math.random() * 420, s, s); }
    c.globalAlpha = 1;
    const m = c.createRadialGradient(650, 90, 10, 650, 90, 130); m.addColorStop(0, 'rgba(255,240,210,.28)'); m.addColorStop(1, 'rgba(255,240,210,0)');
    c.fillStyle = m; c.fillRect(500, 0, 300, 240); c.fillStyle = '#5a5470'; c.beginPath(); c.arc(650, 90, 26, 0, TAU); c.fill(); c.fillStyle = '#4a4560'; c.beginPath(); c.arc(658, 96, 6, 0, TAU); c.arc(642, 82, 4, 0, TAU); c.fill();
    // three rows of buildings; they sink as the boards climb
    [[0.55, 300, '#120e2a'], [0.75, 390, '#0e0a22'], [1, 470, '#0a0718']].forEach((row, n) => {
      for (let x = -20; x < W;) {
        const w = 40 + Math.random() * 60, y = row[1] + rise * row[0] + Math.random() * 90;
        c.fillStyle = row[2]; c.fillRect(x, y, w, H - y);
        if (Math.random() < 0.4) c.fillRect(x + w / 2 - 1, y - 18, 2, 18);
        for (let wy = y + 8; wy < H; wy += 11) for (let wx = x + 5; wx < x + w - 6; wx += 9) if (Math.random() < 0.2) { c.globalAlpha = 0.1 + n * 0.05 + Math.random() * 0.1; c.fillStyle = Math.random() < 0.75 ? '#ffcf7a' : '#7ad8ff'; c.fillRect(wx, wy, 4, 5); }
        c.globalAlpha = 1; x += w + Math.random() * 8;
      }
    });
    c.fillStyle = 'rgba(6,4,16,.12)'; c.fillRect(0, 0, W, H);
  }
  /** Backdrop, girders and ladders never change during a board, so they are painted once. */
  function scenery(g, S) {
    return g.draw.layer('barrel-' + S.id + (S.mirror ? '-m' : ''), W * 2, H * 2, (c) => {
      const L = LOOKS[S.B.look];
      c.scale(2, 2);
      backdrop(c, L, [0, 40, 80, 120, 60, 100, 130][S.B.look]);
      S.shafts.forEach((q) => { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(q.x - 34, q.a, 68, q.b - q.a); c.fillStyle = '#39406a'; c.fillRect(q.x - 24, q.a, 2, q.b - q.a); c.fillRect(q.x + 22, q.a, 2, q.b - q.a); c.fillStyle = L[2]; c.fillRect(q.x - 38, q.a - 14, 76, 12); c.fillStyle = L[0]; c.fillRect(q.x - 38, q.a - 14, 76, 3); });
      if (S.B.boss) { c.fillStyle = '#1a1024'; c.fillRect(0, 556, W, 50); for (let x = 0; x < W; x += 32) for (let y = 572; y < H; y += 12) { c.fillStyle = (x / 32 + y / 12) % 2 ? '#2c1a36' : '#25152e'; c.fillRect(x + (y / 12 % 2 ? 0 : 16), y, 30, 10); } }
      if (S.B.throws) { // his stack of spares
        const x = S.ape.x - S.ape.dir * 66, y = S.ape.y;
        for (let i = 0; i < 6; i++) { const bx = x + (i % 2) * 24 - 12, by = y - Math.floor(i / 2) * 28 - 14; c.fillStyle = '#9a5524'; c.fillRect(bx - 11, by - 14, 22, 27); c.fillStyle = '#c47a3c'; c.fillRect(bx - 7, by - 14, 5, 27); c.fillStyle = '#8b93a8'; c.fillRect(bx - 11, by - 9, 22, 3); c.fillRect(bx - 11, by + 6, 22, 3); }
      }
      S.ladders.forEach((l) => { if (l.slide || S.floors[l.up].prop) return; if (l.cut) { rungs(c, l.x, l.top, l.cut[0], L[3]); rungs(c, l.x, l.cut[1], l.bot, L[3]); } else rungs(c, l.x, l.top, l.bot, L[3]); });
      if (S.B.rivets) { const top = S.floors[S.ape.f], y = S.floors[S.lady.f].y0; c.fillStyle = L[2]; [S.lady.x - 60, S.lady.x + 52].forEach((x) => c.fillRect(x, y, 8, top.y0 - y)); }
      S.floors.forEach((f) => { if (!f.lift && !f.prop && !f.crane && !(S.B.boss && f.y0 === 556)) steel(c, f.x0, f.x1, f.y0, f.y1, f.belt ? ['#6a7088', '#aab4cc', '#2c3040'] : L); });
      if (S.B.boss) steel(c, 0, W, 556, 556, L);
    });
  }

  function drawHero(g, ctx, S) {
    const h = S.hero, sp = g.sprites, L = h.face < 0 ? 'L' : '', x = h.x + h.slip, y = h.y - 16;
    if (S.dead > 0) {
      const t = 2.1 - S.dead;
      if (t < 1.1) sp.draw(ctx, 'jump' + L, x, y, { rot: Math.floor(t * 9) * Math.PI / 2 }); else sp.draw(ctx, 'out' + L, x, y);
      return;
    }
    if (S.safe > 0 && Math.floor(S.safe * 14) % 2) return;
    g.draw.halo(ctx, x, y - 2, 30, S.hat ? ORANGE : CYAN, 0.26);
    if (h.st === 'climb') { sp.draw(ctx, Math.floor(h.pace / 14) % 2 ? 'climb' : 'climbL', x, y); return; }
    if (h.hammer > 0) {
      const down = Math.floor(h.hammer * 6.5) % 2 === 0, late = h.hammer < 2.5 && Math.floor(h.hammer * 10) % 2;
      sp.draw(ctx, 'swing' + L, x, y, { frame: down ? 1 : 0 });
      g.draw.halo(ctx, x + (down ? h.face * 26 : 0), y - (down ? -4 : 28), 26, late ? RED : GOLD, 0.5);
      sp.draw(ctx, 'hammer', x + (down ? h.face * 26 : 0), y - (down ? -4 : 26), { rot: down ? h.face * Math.PI / 2 : 0, hot: !!late });
      return;
    }
    if (h.st === 'zip') { ctx.strokeStyle = CYAN; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x, h.from - 4); ctx.stroke(); sp.draw(ctx, 'hook', x, h.from - 2); }
    if (h.st === 'air' || h.st === 'zip') sp.draw(ctx, 'jump' + L, x, y); else sp.draw(ctx, 'hero' + L, x, y, { frame: S.lean ? [1, 2, 0, 2][Math.floor(h.pace / 13) % 4] : 0 });
  }

  function drawHazard(g, ctx, S, o) {
    const sp = g.sprites, t = S.t;
    if (barrelish(o)) {
      if (o.kind === 'powder') { const hot = o.fuse < 1.3 && Math.floor(o.fuse * 12) % 2; g.draw.halo(ctx, o.x, o.y - 12, o.fuse < 1.3 ? 34 : 22, RED, 0.6); g.draw.halo(ctx, o.x + Math.cos(o.rot) * 11, o.y - 12 + Math.sin(o.rot) * 11, 9 + Math.random() * 5, GOLD, 1); sp.draw(ctx, o.mode === 'climb' ? 'powderUp' : 'powder', o.x, o.y - 12, { rot: o.mode === 'climb' ? 0 : o.rot, frame: Math.floor(o.rot), hot: !!hot }); return; }
      g.draw.halo(ctx, o.x, o.y - 12, 20, o.kind === 'blue' ? '#4a90f0' : ORANGE, 0.3);
      if (o.mode === 'climb' || o.mode === 'plunge') sp.draw(ctx, o.kind + 'Up', o.x, o.y - 9, { frame: Math.floor(o.y / 9) }); else sp.draw(ctx, o.kind, o.x, o.y - 12, { rot: Math.round(o.rot / (Math.PI / 4)) * Math.PI / 4 });
    } else if (o.kind === 'fire') {
      const cold = S.hero.hammer > 0;
      g.draw.halo(ctx, o.x, o.y - 12, 27 + Math.sin(o.age * 17) * 4, cold ? '#3fb0ff' : ORANGE, 0.65);
      sp.draw(ctx, cold ? 'scared' : 'fire', o.x, o.y - 12 - Math.abs(Math.sin(o.age * 6)) * 4, { frame: Math.floor(o.age * 8) });
    } else if (o.kind === 'pie') sp.draw(ctx, 'pie', o.x, o.y - 7);
    else if (o.kind === 'spring') { g.draw.halo(ctx, o.x, o.y - 8, 18, WHITE, 0.3); sp.draw(ctx, 'spring', o.x, o.y - 8, { frame: S.floors[o.f].y0 - o.y < 7 && !o.off ? 1 : 0 }); } else if (o.kind === 'drone') {
      const v = droneOn(o, t);
      if (v > -0.8) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        if (v < 0) { ctx.globalAlpha = 0.25 + 0.4 * (Math.floor(v * 14) & 1); ctx.fillStyle = RED; ctx.fillRect(o.x - 1, o.y, 2, 52); } else { ctx.fillStyle = RED; ctx.globalAlpha = 0.4; ctx.fillRect(o.x - 9, o.y, 18, 52); ctx.globalAlpha = 1; ctx.fillRect(o.x - 4, o.y, 8, 52); ctx.fillStyle = WHITE; ctx.fillRect(o.x - 1.5, o.y, 3, 52); }
        ctx.restore();
      }
      g.draw.halo(ctx, o.x, o.y - 5, 24, v > -0.8 ? RED : CYAN, 0.5); sp.draw(ctx, 'drone', o.x, o.y - 7, { frame: Math.floor(t * 20) });
    } else if (o.kind === 'vent') {
      const v = ventOn(o, t);
      ctx.fillStyle = '#5a6078'; ctx.fillRect(o.x - 13, o.y - 4, 26, 5); ctx.fillStyle = v > -0.8 ? RED : '#c9d2e6'; ctx.fillRect(o.x - 13, o.y - 4, 26, 1.5);
      if (v > -0.8) for (let i = 0; i < (v > 0 ? 9 : 3); i++) { const k = mod(t * (v > 0 ? 3.2 : 1.4) + i * 0.137, 1); g.draw.halo(ctx, o.x + Math.sin(i * 7 + t * 9) * (3 + k * 7), o.y - 4 - k * (v > 0 ? 58 : 16), v > 0 ? 9 + k * 12 : 6, WHITE, (1 - k) * (v > 0 ? 0.8 : 0.4)); }
    } else if (o.kind === 'shock') {
      g.draw.halo(ctx, o.x, o.y - 6, 26, GOLD, 0.8); ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath();
      for (let i = 0; i < 3; i++) { ctx.moveTo(o.x - o.dir * i * 9, o.y); ctx.lineTo(o.x - o.dir * (i * 9 - 5), o.y - 17 + i * 5); } ctx.stroke();
    } else if (o.kind === 'mark') {
      const k = clamp(o.age / 1.1, 0, 1); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + 0.5 * (Math.floor(o.age * 10) % 2);
      ctx.beginPath(); ctx.ellipse(o.x, 552, 30 - 14 * k, 6, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(o.x - 9, 14); ctx.lineTo(o.x + 9, 14); ctx.lineTo(o.x, 30); ctx.closePath(); ctx.stroke(); ctx.globalAlpha = 1;
    }
  }

  function drawApe(g, ctx, S) {
    const a = S.ape, sp = g.sprites, b = S.boss, w = S.win, skin = b && b.phase ? 'rage' : 'ape';
    let x = a.x, y = a.y - 33, rot = 0, frame = 0;
    if (a.act === 'grab') { x -= a.dir * 9; rot = -a.dir * 0.09; } else if (a.act === 'hold') { x += a.jug === 'spring' ? 0 : a.dir * 4; frame = b || a.jug === 'spring' ? 1 : 0; } else if (a.act === 'beat') { frame = Math.floor(S.t * 7) % 2 ? 2 : 0; } else if (a.act === 'up') frame = 1; else if (a.act === 'ko') { frame = 3; rot = b && b.down > 0 && a.y < 550 ? S.t * 5 : Math.PI; } else y += Math.sin(S.t * 3) * 1;
    if (w && w.kind === 'lady') { y -= Math.max(0, w.t - 0.9) * 130; frame = Math.floor(w.t * 6) % 2; }
    if (w && w.kind === 'rivets') { y = Math.min(538, a.y - 33 + Math.max(0, w.t - 0.4) * Math.max(0, w.t - 0.4) * 620); frame = 3; rot = Math.min(Math.PI, Math.max(0, w.t - 0.4) * 3.4); }
    if (w && w.kind === 'boss') { y += w.t * w.t * 260; x += w.t * 120; rot = w.t * 4; frame = 3; }
    g.draw.halo(ctx, x, y, 62, skin === 'rage' ? RED : ORANGE, 0.28);
    sp.draw(ctx, skin, x, y, { frame: frame, rot: rot, hot: b && b.hot > 0 });
    if (a.jug && !w && a.act !== 'grab' && a.act !== 'ko') {
      const up = b || a.jug === 'spring', bx = up ? x : x + a.dir * 32, by = up ? y - 46 : y + 16;
      if (a.jug === 'spring') sp.draw(ctx, 'spring', bx, by); else sp.draw(ctx, a.jug === 'fire' ? 'fire' : a.jug === 'plunge' ? 'blue' : a.jug === 'wild' ? 'barrel' : a.jug, bx, by);
    }
    if (a.act === 'ko' && !w) for (let i = 0; i < 4; i++) { const q = S.t * 4 + i * TAU / 4; g.draw.text(ctx, '*', x + Math.cos(q) * 34, y - 34 + Math.sin(q) * 8, { size: 14, color: GOLD, align: 'center' }); }
  }

  // ---- boot --------------------------------------------------------------------------------------------------
  let drawn = false;
  GZ.boot({
    slug: 'barrel-jump',
    hud: ['lives', 'level'], levelName: 'BOARD',
    controlsHelp: [[['left', 'right'], 'Walk'], [['up', 'down'], 'Climb'], ['a', 'Jump'], ['a', 'Again in the air: grapple', 'remix']],
    sounds: {
      jump: [['square', 260, 620, 0, 0.12, 0.07], ['sine', 260, 640, 0, 0.2, 0.16]],
      land: [['triangle', 150, 90, 0, 0.05, 0.12]],
      step: [['square', 190, 150, 0, 0.025, 0.035]],
      rung: [['triangle', 420, 380, 0, 0.03, 0.08]],
      thud: [['triangle', 120, 60, 0, 0.09, 0.14]],
      throw: [['sine', 180, 80, 0, 0.16, 0.18], ['noise', 500, 'lowpass', 0, 0.08, 0.1]],
      smash: [['noise', 2600, 'lowpass', 0, 0.16, 0.32], ['square', 330, 70, 0, 0.14, 0.18], ['triangle', 900, 300, 0.02, 0.08, 0.12]],
      spring: [['sine', 330, 760, 0, 0.13, 0.09]],
      drop: [['sine', 1300, 160, 0, 0.7, 0.06]],
      rivet: [['square', 1240, 1240, 0, 0.04, 0.1], ['triangle', 520, 1560, 0.04, 0.14, 0.16]],
      ignite: [['noise', 900, 'bandpass', 0, 0.4, 0.25], ['sawtooth', 90, 210, 0, 0.3, 0.07]],
      roar: [['sawtooth', 130, 62, 0, 0.5, 0.16], ['noise', 420, 'lowpass', 0, 0.45, 0.2]],
      slam: [['sine', 110, 28, 0, 0.5, 0.4], ['noise', 400, 'lowpass', 0, 0.35, 0.32]],
      steam: [['noise', 4200, 'highpass', 0, 0.7, 0.07]],
      zip: [['sawtooth', 300, 1500, 0, 0.2, 0.06], ['sine', 500, 1800, 0, 0.2, 0.12]],
      heart: [['triangle', 523, 523, 0, 0.14, 0.2], ['triangle', 659, 659, 0.14, 0.14, 0.2], ['triangle', 784, 784, 0.28, 0.14, 0.2], ['triangle', 1046, 1046, 0.42, 0.4, 0.2], ['pulse', 330, 330, 0.42, 0.4, 0.06]]
    },
    music: {
      stage: { bpm: 112, layers: [
        { wave: 'triangle', vol: 0.21, notes: 'Bb2 . . Bb2 D3 . F3 . G3 . F3 . D3 . F2 . Eb3 . . Eb3 G3 . Bb3 . F3 . Eb3 . D3 . C3 .' },
        { drums: 'k..hs..hk.khs..h', vol: 0.6 },
        { wave: 'pulse', vol: 0.03, echo: true, notes: 'Bb4 . D5 . F5 - . D5 . . G5 . F5 - . . Eb5 . G5 . Bb5 - . G5 F5 . D5 . C5 - . . . . . . D5 . F5 . Bb5 - - . A5 . G5 . F5 . D5 . Eb5 . C5 . Bb4 - - - . . . .' },
        { wave: 'square', vol: 0.014, min: 0.35, notes: 'D5 F5 Bb5 F5 D5 F5 Bb5 F5 Eb5 G5 Bb5 G5 Eb5 F5 A5 F5' },
        { drums: '.h.h.h.h.h.h.hhh', vol: 0.7, min: 0.55 }] },
      belts: { bpm: 124, layers: [
        { wave: 'triangle', vol: 0.2, notes: 'D3 . D3 . A2 . D3 . F3 . F3 . C3 . F3 . G3 . G3 . D3 . G3 . A3 . A2 . C#3 . E3 .' },
        { drums: 'k.h.k.h.k.h.k.hh', vol: 0.6 },
        { wave: 'square', vol: 0.02, echo: true, notes: 'A4 . . D5 . . F5 . E5 . . C5 . . A4 . Bb4 . . D5 . . G5 . F5 . E5 . C#5 - - .' },
        { wave: 'pulse', vol: 0.02, min: 0.35, notes: 'D5 A4 F4 A4 D5 A4 F4 A4' }, { drums: '....s.......s..s', vol: 0.8, min: 0.2 }] },
      high: { bpm: 132, layers: [
        { wave: 'triangle', vol: 0.19, notes: 'E3 . B2 E3 . . G3 . A3 . E3 A3 . . B3 . C3 . G2 C3 . . E3 . B2 . F#3 . B2 . D#3 .' },
        { drums: 'k..k..h.k..ks.h.', vol: 0.65 },
        { wave: 'pulse', vol: 0.028, echo: true, notes: 'E5 - . B4 . . G5 - F#5 . E5 . . . . . C5 - . E5 . . A5 - G5 . F#5 . D#5 - - .' },
        { wave: 'sine', vol: 0.05, min: 0.3, notes: 'E5 . G5 . B5 . G5 . A5 . E5 . C5 . B4 .' }] },
      hammer: { bpm: 176, layers: [
        { wave: 'triangle', vol: 0.2, notes: 'F3 C3 F3 C3 F3 C3 F3 C3 G3 D3 G3 D3 C3 G2 C3 G2' },
        { drums: 'k.s.k.s.k.s.kss.', vol: 0.8 },
        { wave: 'pulse', vol: 0.045, notes: 'C5 . F5 F5 A5 . F5 . D5 . G5 G5 Bb5 . G5 . C6 . A5 . F5 . A5 . G5 . E5 . C5 . . .' }] },
      boss: { bpm: 144, layers: [
        { wave: 'sawtooth', vol: 0.07, notes: 'C2 C2 . C2 . . Eb2 . C2 C2 . C2 . . F#2 F2 C2 C2 . C2 . . Eb2 . Ab2 . G2 . F2 . Eb2 .' },
        { drums: 'k.k.s..kk.k.s.ss', vol: 0.9 },
        { wave: 'pulse', vol: 0.034, echo: true, notes: 'C5 - . . Eb5 . . F#5 - - . . G5 . F5 . Eb5 - - . C5 . . . Ab5 - - . G5 - - .' },
        { wave: 'square', vol: 0.016, min: 0.4, notes: 'C5 G4 Eb5 G4 F#5 G4 Eb5 G4' }] }
    },

    init(g) {
      if (!drawn) { defineSprites(g.sprites); drawn = true; }
      const S = g.state;
      Object.assign(S, { clock: 0, chain: 0, chainT: 0, tricks: 0, hat: false, nextLife: g.rules === 'classic' ? 7000 : 20000, boss: null, hero: null, rivets: null, fresh: [], over: [] });
      g.setLives(3); g.setLevel(1);
      build(g, S, false);
      if (g.demo) S.banner.t = 0.6;
    },

    update(g, dt) {
      const S = g.state;
      S.clock += dt; S.banner.t = Math.max(0, S.banner.t - dt);
      if (S.dead > 0) {
        S.dead -= dt;
        if (S.why === 'fall') S.hero.y = Math.min(S.hero.y, H - 20);
        if (S.dead <= 0) { if (g.lives <= 0) { S.dead = 0.001; g.gameOver(); } else build(g, S, true); }
        return;
      }
      S.t += dt;
      if (S.win) {
        const w = S.win;
        w.t += dt;
        if (w.t > (w.kind === 'lady' ? 2.4 : 3.2)) { g.setLevel(g.level + 1); build(g, S, false); }
        return;
      }
      if (S.chain && (S.chainT -= dt) <= 0) S.chain = 0;
      S.diff = Math.min(6, S.loop - (g.rules === 'remix' ? 0.4 : 0) + S.t / 45); // boards get meaner if you hang around
      if (S.boss) updateBoss(g, S, dt); else updateApe(g, S, dt);
      if (S.win) return;
      updateHero(g, S, dt);
      if (S.win || S.dead > 0) return;
      updateHazards(g, S, dt);
      if (S.dead > 0) return;
      S.tick += dt;
      if (S.tick > 1.75) {
        S.tick -= 1.75; S.bonus = Math.max(0, S.bonus - 100);
        if (S.bonus < 1000 && S.bonus > 0) g.audio.play('alarm', { vol: 0.4 });
        if (S.bonus === 0) { g.fx.text(S.hero.x, S.hero.y - 50, 'OUT OF TIME', { color: RED, size: 12, life: 1.5 }); die(g, S, 'time'); return; }
      }
      if (g.score >= S.nextLife) {
        S.nextLife = g.rules === 'classic' ? Infinity : S.nextLife + 40000; // the 1981 machine gave exactly one
        g.setLives(g.lives + 1); g.audio.play('levelup'); g.fx.text(S.hero.x, S.hero.y - 56, 'EXTRA LIFE', { color: LIME, size: 12, life: 1.5 });
      }
      let near = 0;
      for (const o of S.haz) if (Math.abs(o.x - S.hero.x) < 130 && Math.abs(o.y - S.hero.y) < 60) near++;
      g.music.danger(near * 0.13 + (S.bonus < 1500 ? 0.4 : 0) + (S.boss ? S.boss.phase * 0.25 : 0) + (S.diff - 1) * 0.08);
    },

    render(g, ctx) {
      const S = g.state, sp = g.sprites, L = LOOKS[S.B.look], w = S.win;
      ctx.save(); ctx.imageSmoothingEnabled = true;
      ctx.drawImage(scenery(g, S), 0, 0, W, H);
      ctx.restore();
      if (w && w.kind === 'rivets') { // the tower folds up
        const d = Math.min(1, w.t * 1.6) * 260;
        ctx.fillStyle = L[4]; ctx.globalAlpha = 0.9; ctx.fillRect(60, 196, 680, 360); ctx.globalAlpha = 1;
        S.floors.forEach((f, i) => { if (i && i < S.fixed - 1) steel(ctx, f.x0 + 90, f.x1 - 90, Math.min(550 - i * 9, f.y0 + d), Math.min(556 - i * 9, f.y1 + d), L); });
      }
      for (const f of S.floors) {
        if (f.belt) { const v = beltV(f, S.t); ctx.fillStyle = '#e8f0ff'; for (let x = mod(S.t * v, 20); x < f.x1 - f.x0; x += 20) ctx.fillRect(f.x0 + x, f.y0 + 0.5, 8, 3); ctx.fillStyle = '#ffd24a'; const n = mod(S.t * v / 24, 1) * TAU; for (let x = f.x0 + 12; x < f.x1; x += 44) { ctx.fillRect(x + Math.cos(n) * 3 - 1.5, f.y0 + 7.5 + Math.sin(n) * 3 - 1.5, 3, 3); } }
        if (f.lift) { const y = fy(f, 0, S.t), k = Math.min(1, (y - f.lift.a) / 16, (f.lift.b - y) / 16); ctx.globalAlpha = clamp(k, 0, 1); steel(ctx, f.x0, f.x1, y, y, ['#ffd24a', '#fff2b0', '#7a5a10'], 11); ctx.fillStyle = GOLD; ctx.fillRect((f.x0 + f.x1) / 2 - 4, y + 11, 8, 3); ctx.globalAlpha = 1; }
        if (f.prop || f.crane) steel(ctx, f.x0, f.x1, f.y0, f.y1, f.crane ? ['#8b93a8', '#c9d2e6', '#3c4256'] : L);
        if (f.crane) { ctx.strokeStyle = '#8b93a8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(f.x0 + 8, f.y0); ctx.lineTo(400, 60); ctx.lineTo(f.x1 - 8, f.y0); ctx.moveTo(400, 60); ctx.lineTo(400, 0); ctx.stroke(); }
      }
      for (const l of S.ladders) if ((l.slide || S.floors[l.up].prop) && !S.floors[l.up].gone) rungs(ctx, l.x, ladTop(l, S.t), l.bot, l.slide ? PINK : L[3]);
      for (const v of S.rivets) {
        if (w) break;
        const y = S.floors[v.f].y0;
        if (S.floors[v.f].gone) continue;
        if (v.got) { ctx.fillStyle = '#05030c'; ctx.fillRect(v.x - 9, y - 1, 18, 17); ctx.fillStyle = RED; ctx.fillRect(v.x - 11, y, 2, 14); ctx.fillRect(v.x + 9, y, 2, 14); } else { g.draw.halo(ctx, v.x, y + 2, 24 + Math.sin(S.clock * 5) * 4, GOLD, 0.7); ctx.fillStyle = GOLD; ctx.fillRect(v.x - 8, y - 4, 16, 5); ctx.fillStyle = '#ff8a00'; ctx.fillRect(v.x - 5, y + 1, 10, 12); ctx.fillStyle = '#fff'; ctx.fillRect(v.x - 6, y - 4, 7, 2); }
      }
      if (S.drum) {
        const d = S.drum;
        sp.draw(ctx, 'drum', d.x, d.y - 11);
        if (d.lit) { const k = 1 + d.flare * 1.6; g.draw.halo(ctx, d.x, d.y - 32, 40 * k + Math.sin(S.clock * 19) * 4, ORANGE, 0.6); sp.draw(ctx, 'fire', d.x, d.y - 32 - d.flare * 8, { frame: Math.floor(S.clock * 9), scale: 0.8 * k }); }
      }
      for (const q of S.items) if (!q.got) { const bob = Math.sin(S.clock * 3 + q.x) * 2; g.draw.halo(ctx, q.x, q.y - 12, 20, q.kind === 'gear' ? GOLD : PINK, 0.45); sp.draw(ctx, q.kind, q.x, q.y - 11 + bob, { frame: Math.floor(S.clock * 5) }); }
      for (const q of S.hammers) if (!q.got) { g.draw.halo(ctx, q.x, q.y - 48, 30, GOLD, 0.4 + Math.sin(S.clock * 5) * 0.15); sp.draw(ctx, 'hammer', q.x, q.y - 48); }

      // the lady, who has opinions about all this
      const la = S.lady;
      if (!(w && w.kind === 'lady' && w.t > 0.9)) {
        const ly = w && w.kind === 'rivets' ? 572 : la.y, lx = w && w.kind === 'rivets' ? 440 : la.x;
        g.draw.halo(ctx, lx, ly - 20, 36, PINK, 0.35);
        sp.draw(ctx, S.hero.x < lx ? 'ladyL' : 'lady', lx, ly - 20, { frame: Math.floor(S.clock * 4) % 5 < 2 ? 1 : 0 });
        if (!w && S.t % 6 < 1.6) g.draw.text(ctx, 'HELP!', lx + 34, ly - 34, { size: 8, color: CYAN });
      }
      drawApe(g, ctx, S);
      if (w && w.kind === 'lady' && w.t > 0.9) sp.draw(ctx, 'lady', S.ape.x + 30, S.ape.y - 40 - (w.t - 0.9) * 130, { frame: Math.floor(w.t * 8) });
      for (const o of S.haz) if (o.x > -40) drawHazard(g, ctx, S, o);
      if (w && w.kind === 'rivets') { S.hero.x = 400; S.hero.y = 572; S.hero.st = 'walk'; S.lean = 0; }
      if (S.dead < 0.6 || S.why !== 'fall' || S.hero.y < H - 30) drawHero(g, ctx, S);
      if (w) sp.draw(ctx, 'heart', w.kind === 'rivets' ? 420 : (S.hero.x + la.x) / 2, (w.kind === 'rivets' ? 515 : la.y - 56) + Math.sin(w.t * 5) * 2, { frame: w.kind === 'lady' && w.t > 1.1 ? 1 : 0, scale: 1.4 });

      // chrome: bonus clock, grapples, chain
      const low = S.bonus < 1000 && Math.floor(S.clock * 5) % 2;
      ctx.fillStyle = 'rgba(8,5,20,.75)'; ctx.fillRect(664, 14, 116, 34); ctx.strokeStyle = low ? RED : L[0]; ctx.lineWidth = 2; ctx.strokeRect(664, 14, 116, 34);
      g.draw.text(ctx, 'BONUS', 722, 27, { size: 7, color: L[1], align: 'center' });
      g.draw.text(ctx, S.bonus, 722, 43, { size: 12, color: low ? RED : WHITE, align: 'center' });
      if (g.rules === 'remix') {
        for (let i = 0; i < 4; i++) sp.draw(ctx, 'hook', 30 + i * 26, 28, { alpha: i < S.hero.hooks ? 1 : 0.18 });
        if (S.hat) sp.draw(ctx, 'hat', 142, 28);
        if (S.chain) { g.draw.text(ctx, 'x' + mult(S), 22, 68, { size: 18, color: CYAN }); ctx.fillStyle = CYAN; ctx.fillRect(22, 74, 50 * clamp(S.chainT / 6, 0, 1), 3); }
      }
      if (S.boss && !w) for (let i = 0; i < 3; i++) { ctx.fillStyle = i < 3 - S.boss.phase ? RED : 'rgba(234,246,255,.15)'; ctx.fillRect(312 + i * 60, 18, 54, 8); }
      if (S.banner.t > 0) {
        ctx.globalAlpha = Math.min(1, S.banner.t * 3);
        ctx.fillStyle = 'rgba(8,5,20,.72)'; ctx.fillRect(0, 316, W, S.banner.b ? 74 : 50);
        g.draw.text(ctx, S.banner.a, 400, 352, { size: 22, color: S.boss ? RED : L[1], align: 'center', glow: true });
        g.draw.text(ctx, S.banner.b, 400, 376, { size: 9, color: WHITE, align: 'center' });
        ctx.globalAlpha = 1;
      }
    },

    autopilot: autopilot
  });
})();
