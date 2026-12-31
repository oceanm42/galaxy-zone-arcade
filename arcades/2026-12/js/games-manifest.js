/*!
 * js/games-manifest.js
 * Location No. 4: the machines on the floor. Pure data, loaded first on every
 * page. `secret` keeps a machine in its crate until somebody opens it.
 *
 * medals: `score` medals are awarded by the engine; the rest by g.medal(id).
 * touchLayout: a string, or {classic, remix} when the modes need different buttons.
 */
(function () {
  'use strict';
  window.GZ_MANIFEST = [
    {
      slug: 'pac-chase', title: 'Pac-Chase', inspiredBy: 'Pac-Man', year: 1980, accent: '#ffe600',
      touchLayout: { classic: 'dpad', remix: 'dpad-a' },
      blurb: "Gobble the dots. Outsmart four ghosts with four personalities.",
      modes: {
        classic: "One maze, four ghosts, and the old scatter and chase.",
        remix: "New mazes, a dash, odd fruit, and one very big ghost."
      },
      medals: [
        { id: 'bronze', icon: '🥉', name: "Nibbler", desc: 'Score 10,000', score: 10000 },
        { id: 'silver', icon: '🥈', name: "Glutton", desc: 'Score 40,000', score: 40000 },
        { id: 'gold', icon: '🥇', name: "Bottomless", desc: 'Score 120,000', score: 120000 },
        { id: 'four', icon: '👻', name: "Clean Plate", desc: "Eat all four ghosts on one power dot" },
        { id: 'fruit', icon: '🍒', name: "Five a Day", desc: "Eat five fruit in one run" },
        { id: 'dash', icon: '💨', name: "Right Through", desc: "Dash through a ghost in Remix" },
        { id: 'boss', icon: '👑', name: "Too Big to Haunt", desc: "Beat the big ghost" }
      ]
    },
    {
      slug: 'space-defenders', title: 'Space Defenders', inspiredBy: 'Space Invaders', year: 1978, accent: '#39ff6a',
      touchLayout: { classic: 'lr-a', remix: 'lr-ab' },
      blurb: "The march comes down. Hold the line behind your bunkers.",
      modes: {
        classic: "One shot at a time. They speed up as they thin out.",
        remix: "Special weapons, armoured rows, and a walking fortress."
      },
      medals: [
        { id: 'bronze', icon: '🥉', name: "Sentry", desc: 'Score 2,000', score: 2000 },
        { id: 'silver', icon: '🥈', name: "Bulwark", desc: 'Score 10,000', score: 10000 },
        { id: 'gold', icon: '🥇', name: "Last Line", desc: 'Score 50,000', score: 50000 },
        { id: 'saucer', icon: '🛸', name: "Three Hundred", desc: "Hit the saucer for full value" },
        { id: 'bunkers', icon: '🧱', name: "Not a Scratch", desc: "Clear a wave with all four bunkers mostly intact" },
        { id: 'last', icon: '⏱️', name: "The Fast One", desc: "Hit the last invader with your first shot at it" },
        { id: 'boss', icon: '🦀', name: "Walk It Off", desc: "Destroy the walking fortress" }
      ]
    },
    {
      slug: 'asteroid-blaster', title: 'Asteroid Blaster', inspiredBy: 'Asteroids', year: 1979, accent: '#eaf6ff',
      touchLayout: 'lr-ud-ab',
      blurb: "Thrust, drift, blast. The rocks split until they don't.",
      modes: {
        classic: "Vector lines, real drift, two kinds of saucer.",
        remix: "Ore, upgrades, gravity wells, and a rock that fights back."
      },
      medals: [
        { id: 'bronze', icon: '🥉', name: "Prospector", desc: 'Score 10,000', score: 10000 },
        { id: 'silver', icon: '🥈', name: "Rockhound", desc: 'Score 40,000', score: 40000 },
        { id: 'gold', icon: '🥇', name: "Belt Boss", desc: 'Score 100,000', score: 100000 },
        { id: 'small', icon: '🎯', name: "Sharp Eye", desc: "Shoot down a small saucer" },
        { id: 'drift', icon: '🧊', name: "Hands Off", desc: "Clear a wave without thrusting" },
        { id: 'jump', icon: '🌀', name: "Leap of Faith", desc: "Survive five hyperspace jumps in one run" },
        { id: 'boss', icon: '☄️', name: "Core Sample", desc: "Crack the living asteroid" }
      ]
    },
    {
      slug: 'barrel-jump', title: 'Barrel Jump', inspiredBy: 'Donkey Kong', year: 1981, accent: '#ff8a00',
      touchLayout: 'dpad-a',
      blurb: "Climb the girders. Time the jumps. Save the day.",
      modes: {
        classic: "The girders, the lifts, the rivets, and one angry ape.",
        remix: "New towers, a grapple, trick jumps, and a rooftop showdown."
      },
      medals: [
        { id: 'bronze', icon: '🥉', name: "Apprentice", desc: 'Score 8,000', score: 8000 },
        { id: 'silver', icon: '🥈', name: "Foreman", desc: 'Score 30,000', score: 30000 },
        { id: 'gold', icon: '🥇', name: "Top Floor", desc: 'Score 80,000', score: 80000 },
        { id: 'hammer', icon: '🔨', name: "Tool Time", desc: "Smash five barrels with one hammer" },
        { id: 'triple', icon: '🛢️', name: "Three in One", desc: "Jump three barrels at once" },
        { id: 'rivets', icon: '🔩', name: "Unscrewed", desc: "Pull every rivet" },
        { id: 'boss', icon: '🦍', name: "Rooftop Rights", desc: "Win the rooftop showdown" }
      ]
    },
    {
      slug: 'road-hopper', title: 'Road Hopper', inspiredBy: 'Frogger', year: 1981, accent: '#39ff6a',
      touchLayout: 'dpad-a',
      blurb: "Five lanes of traffic, one hungry river. Hop for your life.",
      modes: {
        classic: "Five lanes, one river, five homes, one clock.",
        remix: "Night roads, trains, storms, and something in the river."
      },
      medals: [
        { id: 'bronze', icon: '🥉', name: "Tadpole", desc: 'Score 5,000', score: 5000 },
        { id: 'silver', icon: '🥈', name: "Commuter", desc: 'Score 20,000', score: 20000 },
        { id: 'gold', icon: '🥇', name: "Road Scholar", desc: 'Score 60,000', score: 60000 },
        { id: 'fly', icon: '🪰', name: "Snack Break", desc: "Eat a fly on the way home" },
        { id: 'friend', icon: '💚', name: "Ride Along", desc: "Bring a friend home" },
        { id: 'quick', icon: '⚡', name: "Beat the Clock", desc: "Fill a home with most of the time left" },
        { id: 'boss', icon: '🐊', name: "See You Later", desc: "Get past the river king" }
      ]
    },
    {
      slug: 'galaxy-raiders', title: 'Galaxy Raiders', inspiredBy: 'Galaga', year: 1981, accent: '#00f0ff',
      touchLayout: { classic: 'lr-a', remix: 'lr-ab' },
      blurb: 'They dive in formation. Win your ship back and fight double.',
      modes: {
        classic: 'The 1981 rules. Two shots, tractor beams, challenge stages.',
        remix: 'Power-ups, chains, new bugs, and something very large.'
      },
      medals: [
        { id: 'cadet', icon: '🥉', name: 'Cadet', desc: 'Score 20,000', score: 20000 },
        { id: 'ace', icon: '🥈', name: 'Ace', desc: 'Score 75,000', score: 75000 },
        { id: 'legend', icon: '🥇', name: 'Legend', desc: 'Score 200,000', score: 200000 },
        { id: 'double', icon: '👯', name: 'Better Together', desc: 'Win back a captured ship' },
        { id: 'perfect', icon: '🎯', name: 'Forty for Forty', desc: 'Perfect challenge stage' },
        { id: 'chain', icon: '🔗', name: 'Chain Reaction', desc: 'Reach the x8 multiplier in Remix' },
        { id: 'mothership', icon: '🛸', name: 'Eviction Notice', desc: 'Destroy the mothership' }
      ]
    },
    {
      slug: 'brick-breaker', title: 'Brick Breaker', inspiredBy: 'Breakout', year: 1976, accent: '#ff2ec4',
      touchLayout: 'lr-a',
      blurb: "Every brick has a price. Don't let the ball past you.",
      modes: {
        classic: "Eight rows, one ball, and it gets faster.",
        remix: "Designed walls, power-ups, multiball, and a brick with a face."
      },
      medals: [
        { id: 'bronze', icon: '🥉', name: "Handyman", desc: 'Score 4,000', score: 4000 },
        { id: 'silver', icon: '🥈', name: "Demolition", desc: 'Score 25,000', score: 25000 },
        { id: 'gold', icon: '🥇', name: "Wrecking Ball", desc: 'Score 80,000', score: 80000 },
        { id: 'through', icon: '🕳️', name: "Up Top", desc: "Get the ball behind the wall" },
        { id: 'multi', icon: '🎱', name: "Juggler", desc: "Keep five balls going in Remix" },
        { id: 'clear', icon: '🧹', name: "Swept Clean", desc: "Clear a wall without losing a ball" },
        { id: 'boss', icon: '🧱', name: "Load Bearing", desc: "Bring down the brick with a face" }
      ]
    },
    {
      slug: 'retro-tennis', title: 'Retro Tennis', inspiredBy: 'Pong', year: 1972, accent: '#eaf6ff',
      touchLayout: 'ud-a',
      blurb: "The one that started it all. First to 11 takes the match.",
      modes: {
        classic: "Two paddles, one ball, first to 11. Then a better opponent.",
        remix: "Curve shots, odd courts, a rival, or a friend beside you."
      },
      medals: [
        { id: 'bronze', icon: '🥉', name: "Club Player", desc: 'Score 3,000', score: 3000 },
        { id: 'silver', icon: '🥈', name: "Seeded", desc: 'Score 12,000', score: 12000 },
        { id: 'gold', icon: '🥇', name: "Center Court", desc: 'Score 35,000', score: 35000 },
        { id: 'rally', icon: '🏓', name: "Neither of You", desc: "Keep a rally going for 25 hits" },
        { id: 'shutout', icon: '🥯', name: "Bagel", desc: "Win a match 11 to 0" },
        { id: 'curve', icon: '🌙', name: "Bend It", desc: "Win a point with a curve shot" },
        { id: 'boss', icon: '🤖', name: "Beat the House", desc: "Beat the champion" }
      ]
    },
    {
      slug: 'bug-shooter', title: 'Bug Shooter', inspiredBy: 'Centipede', year: 1980, accent: '#39ff6a',
      touchLayout: 'lr-ud-a',
      blurb: "It splits when you shoot it. The mushrooms remember.",
      modes: {
        classic: "Mushrooms, spiders, fleas, scorpions, and the long one.",
        remix: "Garden tools, new pests, and the queen of the whole mess."
      },
      medals: [
        { id: 'bronze', icon: '🥉', name: "Gardener", desc: 'Score 10,000', score: 10000 },
        { id: 'silver', icon: '🥈', name: "Exterminator", desc: 'Score 40,000', score: 40000 },
        { id: 'gold', icon: '🥇', name: "Green Thumb", desc: 'Score 120,000', score: 120000 },
        { id: 'head', icon: '🐛', name: "Heads Up", desc: "Shoot a head for full points ten times in one run" },
        { id: 'spider', icon: '🕷️', name: "Close Call", desc: "Shoot a spider at point blank" },
        { id: 'train', icon: '✂️', name: "Pruned", desc: "Take out a whole centipede before it reaches the bottom" },
        { id: 'boss', icon: '👸', name: "Queen for a Day", desc: "Evict the queen" }
      ]
    },
    {
      slug: 'city-defense', title: 'City Defense', inspiredBy: 'Missile Command', year: 1980, accent: '#ff3355',
      touchLayout: 'aim-tap',
      blurb: "Six cities. Three batteries. The sky is falling.",
      modes: {
        classic: "Six cities, three batteries, and never enough missiles.",
        remix: "Upgrades between waves, new threats, and the big one."
      },
      medals: [
        { id: 'bronze', icon: '🥉', name: "Warden", desc: 'Score 10,000', score: 10000 },
        { id: 'silver', icon: '🥈', name: "Commander", desc: 'Score 50,000', score: 50000 },
        { id: 'gold', icon: '🥇', name: "Umbrella", desc: 'Score 150,000', score: 150000 },
        { id: 'six', icon: '🏙️', name: "All Six", desc: "Finish wave five or later with every city standing" },
        { id: 'chain', icon: '💥', name: "Two Birds", desc: "Catch five in one chain of blasts" },
        { id: 'smart', icon: '🧠', name: "Outsmarted", desc: "Shoot down a smart bomb" },
        { id: 'boss', icon: '🌋', name: "Not Today", desc: "Stop the big one" }
      ]
    },
    {
      slug: 'tunnel-hero', title: 'Tunnel Hero', inspiredBy: 'Dig Dug', year: 1982, accent: '#ff8a00',
      touchLayout: { classic: 'dpad-a', remix: 'dpad-ab' },
      blurb: "Dig your own maze. Pump them up until they pop.",
      modes: {
        classic: "Dig, pump, drop rocks. They get faster when cornered.",
        remix: "Gems, dynamite, lava, and an old thing that lives down there."
      },
      medals: [
        { id: 'bronze', icon: '🥉', name: "Digger", desc: 'Score 10,000', score: 10000 },
        { id: 'silver', icon: '🥈', name: "Miner", desc: 'Score 40,000', score: 40000 },
        { id: 'gold', icon: '🥇', name: "Deep Down", desc: 'Score 100,000', score: 100000 },
        { id: 'rock', icon: '🪨', name: "Two Under One", desc: "Crush two with one rock" },
        { id: 'veg', icon: '🥕', name: "Eat Your Greens", desc: "Collect three vegetables in one run" },
        { id: 'pop', icon: '🎈', name: "Pop Pop", desc: "Pop two within one second" },
        { id: 'boss', icon: '🪱', name: "Early Bird", desc: "Beat the old thing" }
      ]
    },
    {
      slug: 'cube-hopper', title: 'Cube Hopper', inspiredBy: 'Q*bert', year: 1982, accent: '#a94dff',
      touchLayout: { classic: 'dpad', remix: 'dpad-a' },
      blurb: "Hop the pyramid. Change every cube. Mind the snake.",
      modes: {
        classic: "One pyramid, two discs, and a snake that holds a grudge.",
        remix: "New shapes, falling cubes, pickups, and the serpent itself."
      },
      medals: [
        { id: 'bronze', icon: '🥉', name: "Hopper", desc: 'Score 10,000', score: 10000 },
        { id: 'silver', icon: '🥈', name: "Bounder", desc: 'Score 50,000', score: 50000 },
        { id: 'gold', icon: '🥇', name: "Summit", desc: 'Score 150,000', score: 150000 },
        { id: 'disc', icon: '💿', name: "Watch Your Step", desc: "Lure the snake off the edge with a disc" },
        { id: 'green', icon: '🟢', name: "Caught One", desc: "Catch five green ones in one run" },
        { id: 'clean', icon: '✨', name: "No Swearing", desc: "Finish a round without losing a life" },
        { id: 'boss', icon: '🐍', name: "Shed It", desc: "Beat the serpent" }
      ]
    },
    {
      slug: 'knight-flyer', title: 'Knight Flyer', inspiredBy: 'Joust', year: 1982, accent: '#ffe600',
      touchLayout: { classic: 'lr-a', remix: 'lr-ab' },
      blurb: "Flap to fly. Land on their heads, not under them.",
      modes: {
        classic: "Flap, bump, grab the egg. Mind the lava.",
        remix: "Lances, weather, crumbling ledges, and a dragon."
      },
      medals: [
        { id: 'bronze', icon: '🥉', name: "Squire", desc: 'Score 15,000', score: 15000 },
        { id: 'silver', icon: '🥈', name: "Knight", desc: 'Score 60,000', score: 60000 },
        { id: 'gold', icon: '🥇', name: "Champion", desc: 'Score 200,000', score: 200000 },
        { id: 'egg', icon: '🥚', name: "Before It Lands", desc: "Catch an egg in the air" },
        { id: 'ptero', icon: '🦖', name: "Right in the Mouth", desc: "Beat the pterodactyl" },
        { id: 'wave', icon: '🛡️', name: "Untouched", desc: "Finish a wave without falling" },
        { id: 'boss', icon: '🐉', name: "Slayer", desc: "Beat the dragon" }
      ]
    },
    {
      slug: 'star-guardian', title: 'Star Guardian', inspiredBy: 'Defender', year: 1981, accent: '#00f0ff',
      touchLayout: 'lr-ud-ab',
      blurb: "Scroll both ways. The colonists are counting on you.",
      modes: {
        classic: "Landers, mutants, smart bombs, and ten people to look after.",
        remix: "Wingmen, weapons, storms, and a hive that has to go."
      },
      medals: [
        { id: 'bronze', icon: '🥉', name: "Lookout", desc: 'Score 15,000', score: 15000 },
        { id: 'silver', icon: '🥈', name: "Guardian", desc: 'Score 60,000', score: 60000 },
        { id: 'gold', icon: '🥇', name: "Shepherd", desc: 'Score 150,000', score: 150000 },
        { id: 'catch', icon: '🪂', name: "Gotcha", desc: "Catch a falling colonist" },
        { id: 'all', icon: '👨‍👩‍👧', name: "Everyone Home", desc: "Finish a wave with all ten safe" },
        { id: 'bomb', icon: '💣', name: "Spring Cleaning", desc: "Get six with one smart bomb" },
        { id: 'boss', icon: '🐝', name: "Beekeeper", desc: "Destroy the hive" }
      ]
    },
    {
      slug: 'neon-cycles', title: 'Neon Cycles', inspiredBy: 'Tron', year: 1982, accent: '#00f0ff',
      touchLayout: 'swipe',
      blurb: "Leave a wall of light. Make them hit it first.",
      modes: {
        classic: "One arena, solid walls, and more riders every round.",
        remix: "Boost, jumps, new arenas, and a rider made of nothing but wall."
      },
      medals: [
        { id: 'bronze', icon: '🥉', name: "Rider", desc: 'Score 5,000', score: 5000 },
        { id: 'silver', icon: '🥈', name: "Racer", desc: 'Score 25,000', score: 25000 },
        { id: 'gold', icon: '🥇', name: "Grid Legend", desc: 'Score 80,000', score: 80000 },
        { id: 'close', icon: '😬', name: "Paint Job", desc: "Ride beside a wall for three seconds" },
        { id: 'trap', icon: '📦', name: "Boxed In", desc: "Make a rider run out of room" },
        { id: 'streak', icon: '🔥', name: "Five Straight", desc: "Win five rounds without a crash" },
        { id: 'boss', icon: '🏁', name: "Off the Grid", desc: "Beat the last rider" }
      ]
    },
    {
      slug: 'vortex', title: 'Vortex', inspiredBy: 'Tempest', year: 1981, accent: '#a94dff', secret: true,
      touchLayout: { classic: 'lr-ab', remix: 'lr-ud-ab' },
      blurb: "Ride the rim of the well. Nothing crawls out on your watch.",
      modes: {
        classic: "Sixteen wells, spikes, and one Superzapper a level.",
        remix: "Power-ups, a jump, a droid, and whatever is at the bottom."
      },
      medals: [
        { id: 'bronze', icon: '🥉', name: "Rim Runner", desc: 'Score 20,000', score: 20000 },
        { id: 'silver', icon: '🥈', name: "Well Keeper", desc: 'Score 80,000', score: 80000 },
        { id: 'gold', icon: '🥇', name: "Bottomless Pit", desc: 'Score 200,000', score: 200000 },
        { id: 'zap', icon: '⚡', name: "Crowd Control", desc: "Catch six with one zap" },
        { id: 'spikes', icon: '📌', name: "Clean Descent", desc: "Warp out down a lane you cleared" },
        { id: 'lap', icon: '🔄', name: "Full Circle", desc: "Clear all sixteen wells" },
        { id: 'boss', icon: '🕳️', name: "What Was Down There", desc: "Beat what lives at the bottom" }
      ]
    }
  ];
})();
