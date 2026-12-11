// What the Bestiary says about each unit: a few words on how it fights, and its damage in plain words.
// (Health, speed and range come from the unit's own numbers in config.js; `range` here only replaces that for a unit that
// fights up close without a ranged number of its own.)
export const BESTIARY = {
  soldier: { text: 'A plain rifleman. Fires one accurate shot at a time, and steps back to keep his distance when enemies get close.', damage: '34 a shot' },
  flamethrower: { text: 'Sprays a short cone of fire that sets enemies alight and keeps burning them. Deadly up close, helpless from far away.', damage: '30 a second, plus burning' },
  sniper: { text: 'Drops to the ground to line up a long, slow shot that pierces through two enemies. Up close he fires from the hip instead.', damage: '50 a shot, pierces 2' },
  grenadier: { text: 'Lobs grenades that explode in a wide blast, hurting everything bunched together. Cannot hit anyone right in front of him.', damage: '52 in a blast' },
  archer: { text: 'Draws his bow slowly and shoots from a long way off, staying well back from the fight.', damage: '45 an arrow' },
  cowboy: { text: 'Slow on his feet and tougher than a Soldier, and his rifle hits a lot harder.', damage: '58 a shot' },
  ninja: { text: 'Dashes in with a katana and slashes again and again, circling from side to side. The fastest of all the units.', damage: '12 a slash, very quick', range: 'Melee' },
  trooper: { text: 'A walking suit of armour that fires its rifle in bursts of three. Slower but far tougher than a Soldier, and it explodes when it falls.', damage: '16 a bullet, three at a time' },
  shieldtrooper: { text: 'Marches at the front behind an energy shield that blocks bullets, arrows and rockets for everyone behind him. He charges and shoves enemies back. Once the shield shatters he backs away until it comes up again. Blasts, fire and magic go straight through.', damage: '16 a bash', range: 'Melee' },
  volttrooper: { text: 'Two coils on his back send lightning leaping from one enemy to the next, and he strings a live line to a friendly robot that shocks anything crossing it.', damage: 'Chain lightning' },
  jettrooper: { text: 'Fires one big rocket at a time with a long reload, and every so often takes off on his jetpack to fight from the air.', damage: '75 a rocket, in a blast' },
  malftrooper: { text: 'A Robo Trooper half blown to bits, with no gun. He limps into the biggest crowd he can find and blows up. If he is shot down on the way he explodes where he falls.', damage: '220 in a blast', range: 'Melee' },
  gatlingtrooper: { text: 'A heavy robot whose rotary cannon pours out a long stream of rounds, then winds down for a moment. He never backs away from anyone.', damage: '9 a bullet, 22 at a time' },
  mechazord: { text: 'The biggest robot: a dragon-headed mech with fire breath, a salvo of homing missiles, a tail swipe that knocks people over and, rarely, a great beam. Now and then it lifts off on jets and breathes fire from the air.', damage: '82 a second, plus burning' },
  mage: { text: 'Hurls magic orbs that burst on impact, and calls lightning that leaps from enemy to enemy, setting each one alight. He can climb into a Wizard Tower to fight from on high.', damage: '45 a burst, 28 a lightning jump' },
  gibbondore: { text: 'A gibbon wizard in heavy armour. He charges straight in, crosses the gap in one great leap, throws stars from his staff on the way, and slams the ground to send everyone flying. Seems to remind me of someone... hmm...', damage: 'Slam and stars', range: 'Melee' },
  bubblewitch: { text: 'Shuts enemies in bubbles, floats them up and lets them drop, which hits hard. Now and then she sends a huge bubble over a whole crowd.', damage: '80 from a big bubble' },
  magician: { text: 'Pulls rabbits out of his hat that stampede into the biggest crowd of enemies, and his vanishing act makes three of him to draw the enemy’s fire, with nothing to show which is real.', damage: '26 a rabbit burst' },
  genie: { text: 'Put down, he is only his lamp until something damages it. Then he is out, and fights with sand: tornadoes that fling people about, quicksand that holds them, and a ring of sand that guards him.', damage: 'Sand magic' },
  vampire: { text: 'Bursts into bats to dodge harm and to drop in right behind an enemy, then bites to draw out their life and heal himself.', damage: 'Bite that heals him', range: 'Melee' },
  saltbeard: { text: 'A ghost pirate captain, much bigger and stronger. His cutlass sweeps everyone in front of him, he drags the strongest enemy in with his anchor, fires a broadside at crowds, and calls up deckhands. Quicker and healthier standing in water. Just a little stronger than MechaZaur.', damage: 'Cutlass, anchor and broadside', range: 'Melee' },
  kingdracula: { text: 'A crowned Vampire, much bigger and stronger. Every Vampire on the field serves him and fights for him, and now and then he sends a swarm of bats down on a crowd. Just a little stronger than MechaZaur.', damage: 'Bite, bat carry and bat storm', range: 'Melee' },
  druid: { text: 'A moss wizard who never casts. Vines burst from the ground and hold up to five enemies, a root whip sweeps round him, spore mushrooms puff out gas, and a leaf wall blocks the way. He also flings seed pods that grow a thorny bramble patch, slowing and pricking everyone in it.', damage: 'Thorns, whip and gas' },
};
