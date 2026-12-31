/*!
 * js/games-manifest.js
 * Sal's Galaxy Zone Arcade — game catalog.
 *
 * Pure data, no logic. Every game page and the homepage read this array to
 * know a game's title, accent color, touch layout, and blurb. Keep this file
 * loaded FIRST (before engine/gz-core.js) on every page that needs it.
 *
 * Attaches ONE global: window.GZ_MANIFEST
 */
(function () {
  'use strict';

  window.GZ_MANIFEST = [
    { slug: 'pac-chase', title: 'Pac-Chase', inspiredBy: 'Pac-Man', year: 1980, accent: '#ffe600', touchLayout: 'dpad-a', blurb: 'Gobble the dots. Outsmart four ghosts with four personalities.' },
    { slug: 'space-defenders', title: 'Space Defenders', inspiredBy: 'Space Invaders', year: 1978, accent: '#39ff6a', touchLayout: 'lr-a', blurb: 'The march comes down. Hold the line behind your bunkers.' },
    { slug: 'asteroid-blaster', title: 'Asteroid Blaster', inspiredBy: 'Asteroids', year: 1979, accent: '#eaf6ff', touchLayout: 'lr-ud-ab', blurb: "Thrust, drift, blast. The rocks split until they don't." },
    { slug: 'barrel-jump', title: 'Barrel Jump', inspiredBy: 'Donkey Kong', year: 1981, accent: '#ff8a00', touchLayout: 'dpad-a', blurb: 'Climb the girders. Time the jumps. Save the day.' },
    { slug: 'road-hopper', title: 'Road Hopper', inspiredBy: 'Frogger', year: 1981, accent: '#39ff6a', touchLayout: 'dpad-a', blurb: 'Five lanes of traffic, one hungry river. Hop for your life.' },
    { slug: 'galaxy-raiders', title: 'Galaxy Raiders', inspiredBy: 'Galaga', year: 1981, accent: '#00f0ff', touchLayout: 'lr-a', blurb: 'They dive in formation. Win your ship back and fight double.' },
    { slug: 'brick-breaker', title: 'Brick Breaker', inspiredBy: 'Breakout', year: 1976, accent: '#ff2ec4', touchLayout: 'lr-a', blurb: "Every brick has a price. Don't let the ball past you." },
    { slug: 'retro-tennis', title: 'Retro Tennis', inspiredBy: 'Pong', year: 1972, accent: '#eaf6ff', touchLayout: 'lr-ud-a', blurb: 'The one that started it all. First to 11 takes the match.' },
    { slug: 'bug-shooter', title: 'Bug Shooter', inspiredBy: 'Centipede', year: 1980, accent: '#39ff6a', touchLayout: 'lr-ud-a', blurb: 'It splits when you shoot it. The mushrooms remember.' },
    { slug: 'city-defense', title: 'City Defense', inspiredBy: 'Missile Command', year: 1980, accent: '#ff3355', touchLayout: 'aim-tap', blurb: 'Six cities. Three batteries. The sky is falling.' },
    { slug: 'tunnel-hero', title: 'Tunnel Hero', inspiredBy: 'Dig Dug', year: 1982, accent: '#ff8a00', touchLayout: 'dpad-a', blurb: 'Dig your own maze. Pump them up until they pop.' },
    { slug: 'cube-hopper', title: 'Cube Hopper', inspiredBy: 'Q*bert', year: 1982, accent: '#a94dff', touchLayout: 'dpad-a', blurb: 'Hop the pyramid. Change every cube. Mind the snake.' },
    { slug: 'knight-flyer', title: 'Knight Flyer', inspiredBy: 'Joust', year: 1982, accent: '#ffe600', touchLayout: 'lr-a', blurb: 'Flap to fly. Land on their heads, not under them.' },
    { slug: 'star-guardian', title: 'Star Guardian', inspiredBy: 'Defender', year: 1981, accent: '#00f0ff', touchLayout: 'lr-ud-ab', blurb: 'Scroll both ways. The colonists are counting on you.' },
    { slug: 'neon-cycles', title: 'Neon Cycles', inspiredBy: 'Tron', year: 1982, accent: '#00f0ff', touchLayout: 'swipe', blurb: 'Leave a wall of light. Make them hit it first.' },
    { slug: 'vortex', title: 'Vortex', inspiredBy: 'Tempest', year: 1981, accent: '#a94dff', touchLayout: 'lr-ab', blurb: "Ride the rim of the well. Nothing crawls out on your watch.", isNew: true }
  ];
})();

// Goal, target, field instructions, Sal's service log, eight rows of pixel data.
[
 ['Clear three mazes',3,'Gold bars open and shut every four seconds. Use them to cut through walls.','Lou kept drawing shortcuts on the glass with a grease pencil. I finally wired a few in.','3c7efcf8f8fc7e3c'],
 ['Destroy the mothership',6,'Hit the armored saucer six times. Your bunkers grow back slowly.','June asked why the bunkers never got the night shift off. Now they patch themselves.','18247edbff245aa5'],
 ['Deliver ten salvage cores',10,'Fly through loose cores, then return to the blue dock. Mind the gravity well.','I put a magnet under the table to show Astra what I meant. Lost two screws.','183c3c7e7effa581'],
 ['Reach the third rooftop',3,'Watch for blue moving platforms and yellow conveyor belts. Try the new express ladders.','The freight elevator next door gave me an idea. The freight bill gave me a fright.','3c7effbdff7e3c24'],
 ['Fill every bay',5,'Watch the rain. Traffic slows and the long gold ferry crosses the river.','Anybody who has waited for the bus on Foster in December knows this fellow.','66ff99ff7e3c7ec3'],
 ['Defeat the commander',10,'Break the flagship armor. Drop two escorts to unlock side guns.','Three kids came in wearing matching flight jackets. I gave them a bigger target.','81245aff7e3c5a81'],
 ['Clear three boards',3,'Hit the marked charges to blast nearby bricks. Catch M for multiball and L for lasers.','One cracked brick used to cost me a service call. Now a whole row goes and people cheer.','ff8181ff00183c18'],
 ['Beat both opponents',2,'Hold A to charge a return. Move on contact to bend the shot. First to eleven.','Ed said my paddle had no wrist. Fair enough. I spent a week learning about spin.','8181899989818181'],
 ['Defeat the queen',8,'Break the queen shell with eight shots while the swarm evolves. Avoid purple spores.','Found a beetle behind the coin box in 1982. I reckon this is her granddaughter.','42247edbff7e2442'],
 ['Keep three cities through wave five',5,'Survive with at least three cities. Each wave improves the batteries. A drone takes the lead target every few seconds.','Mrs. Lau always protected the little house on the end. I put an extra drone over it.','18183c7e5a7effff'],
 ['Find five treasures',5,'Dig to the gems. Collecting one detonates its chamber.','A quarter rolled under this cabinet in July. Looking for it turned into a whole game.','7effbd7e3c180000'],
 ['Clear three structures',3,'Use the paired gold pads. Rows rotate every 12 seconds. Leave cracking tiles before they fall.','My nephew turned the plans sideways. I liked his version better.','183c7effdb995a3c'],
 ['Survive five waves',5,'Ride the updraft. Armored riders need two winning passes.','The draft from the back door kept lifting my paperwork. Now it lifts the riders.','8183c7fe7c381428'],
 ['Evacuate ten people',10,'Fly low to collect settlers. Carry them up to orbit for ship upgrades.','We put the names of the old regulars on the passenger list. Nobody gets left behind.','0008fc7eff7c0800'],
 ['Win three rounds',3,'Hold A to boost and leave gaps. Avoid the orange barriers.','The first test ended in a tie in four seconds. I moved the barriers back a bit.','0e1b117eff426642'],
 ['Finish stage three',3,'Chain hits to recharge your emergency defense. Watch for twin volleys.','The delivery slip was blank again. This time I kept the packing material.','ff81bda5a5bd81ff']
].forEach(([goal,target,tip,note,art],i)=>{
  Object.assign(GZ_MANIFEST[i],{goal,target,tip,note,art,number:i+1,levelGoal:[0,3,6,11,12,15].includes(i)});
});
