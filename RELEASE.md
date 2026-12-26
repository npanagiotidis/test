## AD&D 2nd Edition Native 1.28.1

Foundry VTT 14. The system updates the dragons in the monster compendium when the GM first opens the world. Coming from a version before 1.19.0, the system adds the rest of the Encyclopedia Magica when the GM first opens the world. Your other compendiums stay as they are. Back up the world first.

### After live tests, 1.28.1

- **Secret rolls stay secret.** Rolls meant for the GM alone were shown to everyone in Foundry 14: the saves of unseen monsters after a blind cast, the omens of Augury and Divination, the hidden results of Vision, Spell Turning and Time Stop, and hidden checks of kits.
- **Cloudkill** no longer harms a creature once more in the round in which the cloud drifts past it.

### Lasting spell areas in 1.28.0

- **The area stays on the map as long as the spell lasts**, with its own moving look: Web, Entangle, Grease, Stinking Cloud, Cloudkill, Insect Plague, Death Fog, Incendiary Cloud and Mind Fog. Players see it only where the map shows it to them. The GM and the caster's player also see the rounds left. Cast with "Use my targets instead" there is no area, as before.
- **Whoever enters is caught**, by walking in or through, by being placed there, or when the cloud reaches them. Monsters save at once, players get their button in the chat. Creatures the caster left out are caught only if they step out and come back.
- **Web:** no save for late arrivals. They stop at the first strands. Strength 13 or more tears through a little each round. One that jumped free but is still there a round later gets stuck in weaker webs. Fire burns the web away, with 2d4 damage to those inside.
- **Entangle:** save on entering or be held at the edge. Players cannot move a held token, the GM can, and moving it out frees it.
- **Grease and Stinking Cloud:** save on entering and again each round inside. Nausea lasts 1d4+1 rounds after leaving.
- **Cloudkill** drifts 10 ft per round away from the caster. Its poison, like Insect Plague, Death Fog and Incendiary Cloud, works only while a creature is inside. Fire burns Death Fog away.
- **Ending it early:** the caster ends the spell on the Magic page, Dispel Magic on a creature inside also works on the area, and the GM has the button "Lasting spell areas" among the token controls. Undo takes the area away or brings it back.
- Death Fog now has a template: two 10-foot cubes per level, 10 ft high.

### Area spells cast blind in 1.27.2

- **A player can cast an area spell where they see nobody**, for example into darkness. The panel says only that they see nobody there. It never shows that someone unseen is in the area.
- **The spell still strikes whoever is there**, also beside creatures the player does see. Wands and staves do the same. In combat, unseen creatures are those in the area when the spell goes off.
- The saves and damage of unseen monsters go to the GM alone. Creatures behind a wall and tokens the GM has hidden are not struck. Spells with a limit take in unseen creatures only as far as the limit allows.
- Cast on an empty area, the spell is spent and its animation plays.

### After live tests, 1.27.1

- **Wands and staves:** monsters roll their saving throws at once and take the damage. Before, the GM had to press a button for each. Players still press their own button in the chat.
- **Placing an area in combat:** the Battle Tracker folds to its title bar, and the icon bar and hotbar hide, so that they do not cover the creatures. They come back after Cast or Cancel.

### Area templates and spell animations in 1.27.0

- **See who is caught before you cast.** Press Cast on an area spell such as Fireball. The area follows the mouse over the map in its true size, with the number of creatures it catches. Those it catches get a ring, orange for foes and blue for friends. Click to put it down, click again elsewhere to move it, then press **Cast** in the panel. Escape or Cancel keeps the spell.
- **All shapes:** circles, squares, cones, lines, rays and auras, for 58 spells. Cones and lines start at the caster and turn toward the mouse. Large creatures are caught as soon as the area reaches one of their squares.
- **The panel lists every creature caught.** Click a name to leave it out or take it back. Creatures behind a wall start left out. The panel also shows the range of the spell and turns red beyond it, and the GM decides.
- With one creature targeted the area starts there. "Use my targets instead" casts at the creatures you targeted, as before. The separate Area button is gone, because Cast does both. Area shortcuts on the hotbar still work.
- **Animations.** When the spell goes off, everyone on the scene sees it: the runes under the caster, the fireball that flies and bursts, the cone of frost, lightning, hail, webs, vines, swarms, clouds, magic missiles, healing light and more. Each spell of the library has one, in the colors of its element or school. The dice are rolled when the spell strikes.
- **In combat** you place the area when you declare the spell, and the creatures are fixed then. The animation plays on your turn and follows them if they have moved.
- Breath weapons, area powers of monsters, wands and scrolls have animations too. Wands and scrolls use the new template.
- Players do not see animations on creatures hidden from them. Each player can switch the animations off under Game Settings, **Spell animations**.

### Dragons by age in 1.26.0

- **Twelve ages for 39 kinds of dragon**, from hatchling to great wyrm: chromatic, metallic, gem and neutral dragons, the dragons of the Realms, seven linnorms and the dracohydra. Open a dragon, go to the Monster page, choose the age and press **Set age**.
- **What changes:** Hit Dice, average hit points, AC, THAC0, saves, magic resistance, size and token size, damage of every attack, breath weapon, treasure and XP. The sheet lists the spells per level, the caster level and the powers the dragon has by then.
- **Adults were too weak.** Dragons in the compendium are adults, but they had the base Hit Dice and no damage bonus. An adult red dragon now has 17 Hit Dice instead of 15 and +6 damage on every hit, as in the Monstrous Manual.
- **Breath weapons** for all linnorms, the dracohydra, Gaumahavi, Eormennoth and the shadow, electrum, steel and neutral dragons. Gold, bronze, copper and dread or flame linnorms have their second breath. Effects that come along with a breath, such as the blinding sand of the yellow dragon, are buttons under special attacks.
- **Dragon fear** from young adult on. Target the creatures near the dragon and press the button. Those that fail the save have -2 to attack and damage, creatures below 1 Hit Die flee, and those with as many Hit Dice as the dragon do not care.
- **Tail slap and wing buffet** are extra choices for true dragons that are old enough. They are not part of the full attack.
- **Old dragons ignore normal arrows and bolts.** Dragons also take no damage from their own element.
- **Your own changes stay.** The compendium updates by itself, except for dragons whose numbers you changed. Dragons already in your world stay as they are until you press Set age. Attacks and special attacks you added are kept.
- **For the GM:** the Strength loss from the topaz dragon's breath, the levels lost in the shadow dragon's cloud and the aging breath of the ghost dragon are still applied by hand. Track the three rounds between breaths yourself.

### Calling for help in 1.25.1

The powers of all 42 priesthoods were played through in a live Foundry 14, in and out of combat. They work. These points were corrected:

- **The right creature first.** Conjure Elemental, Aerial Servant, Summon Spectator and Minor Death open with the fitting creature already chosen. It comes straight from the monster compendium, so you no longer have to import it first. The greater and elder elementals come with their 12 and 16 Hit Dice, hit points and THAC0. When nothing fits, the list starts empty, so that nobody is summoned by accident.
- **How long it stays** is filled in for the aerial servant (one day per level) and the minor death (10 rounds). You can change it.
- **Dispel Good** no longer spends its use when the target is not good.
- **Blacklight** no longer leaves an old marker on the target each round.

### Powers of every priesthood in 1.25.0

- **Buttons.** The special powers of the 42 priesthoods of Faiths & Avatars have their own buttons on the Abilities page and in the ability bar: Helm's mace, Lathander's sunrise, Loviatar's touch of pain, the Hand of Myrkul and about a hundred more. Two powers that share their uses in the book share them here. Uses come back after a rest, three days, a tenday or a month.
- **Weapons of magic**, such as the moonblade of Selûne or the chilling scythe of Kelemvor, appear in the empty hand. Attack with them as usual.
- **Touch powers** roll to hit in combat. After a miss the power stays in the hand, and "Touch" tries again once a round.
- **Powers that go on each round**, such as the kiss of torment, act at the start of every combat round. Saves are automatic.
- **Counts by itself.** Bonuses to saves, immunities, damage of the god's element, infravision, water breathing, crafts, the stealth of Shaundakul and the thief skills of Mask, the warrior hit points of Tempus and Torm, and the turning rules of Kelemvor, Myrkul and Lathander. Priests of Shar and Ibrandul choose the light around them.
- **Casting.** Priests of Azuth, and of Mystra from level 7, cast short priest spells 3 faster. Priests of Leira cast nothing in armor. Priests of Mystra may put any wizard spell of levels 1 to 5 in a 4th-level prayer slot.
- **Corrected.** Several priesthoods had powers missing, or too few uses a day. They now follow the book.
- **For the GM.** Elementals, servants and other helpers are picked by the GM. What only changes the story, such as a path of moonlight, posts a card and the GM decides. The chance of a Gondsman to open locks follows an average thief of half the level.

### No XP for wounding allies in 1.24.3

- Warriors no longer earn XP for damage to their own side: other player characters, companions owned by a player and creatures with a friendly token. Everyone else counts as before.

### Unidentified magic items fixed in 1.24.2

- Giving or finding an **unidentified magic item** did nothing in a real game. The GM only saw "Keep the magic journal private to GMs". The same fault stopped hiding an item's identity and the Identify spell. All of them work now, also with the "Magic items - GM records" journal your world already has.
- The journal must still be closed to players. If a player may read it, the system refuses to write secrets in it.

### Fixes from testing in a live game in 1.24.1

Versions 1.17.0 to 1.24.0 were played through in Foundry 14 with a GM and a player logged in. Two faults came up:

- **The GM's world open in two windows** or on two computers made everything happen twice: attack and damage rolls, cures, XP, repair notices. Now only the window you used last does the system's work. The others just show it. If you close it, another takes over.
- **Attacking yourself.** A character who was still targeted, for example after a cure, could declare an attack against themselves. The attack is now refused and asks for an opponent.

### Priests who cast wizard spells in 1.24.0

- Six priesthoods of Faiths & Avatars pray for wizard spells as their book says: Akadi (elemental air), Grumbar (earth), Istishia (water), Kossuth (fire), Azuth (one chosen school) and Leira (illusions).
- The permitted wizard spells are listed with the prayers on the Magic page. They take priest spell slots and need no spellbook. Cast them like any other spell.
- Priests of the four elements cast as a mage of the same level. At most three quarters of their slots may hold wizard spells. Spells of level 8 and 9 need a Wisdom of 18 and an Intelligence of 16 or 18, and take slots of level 6 or 7.
- Priests of Azuth and Leira begin at level 2 and cast as a mage of half their level. A priest of Azuth chooses the school once on the Magic page. Only the GM can change it.
- These priests also read the wizard scrolls their book allows.
- A Cleric/Mage keeps the spellbook apart from the prayers. Wild magic stays with wild mages.

### Bladesinger's defense fixed in 1.23.1

- **Armor Class.** A Bladesinger with the chosen weapon in hand and no shield now has an AC better by 1 and by 1 more for every two levels, against melee attacks from the front. It counts by itself and shows in the AC on the sheet. Before, it needed the "Sing the blade" button every round, so the button is gone.
- **The book's stricter rule.** The Complete Book of Elves gives this bonus only while the Bladesinger casts a spell. To play it that way, turn on "Bladesinger - Defend only while casting" in the system settings. The bonus then counts in rounds when a spell is declared.
- **Casting with the blade in hand** makes wizard spells take 2 longer, by itself.
- **With the bladesong style** the two defenses do not add up. The better one counts. The style's own defense also helps against missiles.
- The Abilities page says whether the blade defends you now, and by how much. If only one suitable weapon is trained, it counts as the chosen one.

### Kit choices in the Character Builder and the elven way of fighting in 1.23.0

- **Kit choices in the Character Builder.** The Training step now asks for whatever a kit lets you choose at level 1: a Bladesinger's weapon, a Wyrmslayer's dragon, a Totemic Druid's animal, an Infiltrator's thief skills and so on. Train the weapon first, then choose it. The step does not continue while a choice is open. Existing characters choose on the Abilities page as before.
- **Bladesong fighting style.** Elves who are warriors, priests, rogues or warrior/mages can learn it with a small or medium one-handed melee weapon they are trained in, in the Character Builder or on the Proficiencies page. It costs 2 weapon slots and gives three stances, one at a time: AC +1, +1 to hit, or attack and parry in the same round. One more slot makes the AC bonus +2, another makes the bonus to hit +2.
- **Stances in play.** The "Bladesong" button on the icon bar and the Abilities page changes the stance with the declarations of a round. The weapon must be in hand and no shield. A parry turns aside one melee blow or thrown weapon each round, if a roll to hit the attacker succeeds.
- **Bladesingers** may learn the style too, with the same or another weapon. The defense and the parry help them. Their kit already gives the highest bonus to hit, so the attack stance adds nothing.
- **Trick shots.** Elves with a bow find seven shots among the combat maneuvers: double-arrow, foot, hanging-tree, quick-draw, stapling, trick and broken-charge. Their penalties, extra arrows, pinned foes and falling riders are worked out for you. Quick-draw arrows are all shot on your turn.
- **Bow as a club.** Any archer can strike with the bow in melee. The bow must save or break.
- **Gather missiles.** After a fight, a button rolls which of a character's arrows and bolts can be used again.

Parrying with a bow, level limits and extra proficiencies for old elves stay with the GM. Other characters work as before.

### Kits of dwarves, elves, gnomes and halflings in 1.22.0

63 kits from the race handbooks join the 115 kits of the class handbooks: 24 for dwarves, 11 for elves, 10 for gnomes and 18 for halflings. Their benefits and hindrances work in play like those of the others.

- **Choose** them in the Character Builder or on the Character page, in the same list as the other kits. Each shows its race, such as "Highborn · Dwarf", and only characters of that race, subraces included, see it. Half-elves do not take elven kits.
- **Requirements.** Scores that must be high enough, scores that may not be too high, "one of" several scores and class combinations are checked. As before, the GM may overrule the scores on the sheet.
- **Multiclass kits.** Some kits need a combination: Champion, Temple Guard and Vindicator for Fighter/Cleric, Bladesinger and War Wizard for Fighter/Mage, Spellfilcher, Buffoon, Collector, Infiltrator and others. A multiclass character may also take a race kit made for one of the classes, except the Battlerager. Only the Champion may specialize in a weapon while multiclass.
- **Buttons.** Among others: the killing rage of a Battlerager or Vindicator, a War Wizard's battle plan, a Bladesinger's song, a Buffoon's jibes at a spellcaster, a Tumbler's evasion, a halfling Archer's careful aim, a Bilker's rigged games, a Traveler's inspiring story and a Herbalist's help for fresh wounds.
- **By themselves.** Bonuses to hit, damage, AC, saves and initiative, rates of fire, thief skills, reactions, infravision of a Tunnelrat, longer and stronger illusions of an Imagemaker or Vanisher, a War Wizard's spells of choice, better cures of a Healer and immunity to woodland charms count without a button.
- **Choices and places** are on the Abilities page: the chosen weapon, foe, land or spell, and where you are. A Rocktender casts only while touching unhewn rock, so set that first.
- Duties, equipment limits, gifts of land and handbook-only skills such as Intimidation or Alertness stay with the GM as short notes.

Other characters work as before.

### Kits with working benefits in 1.21.0

The special benefits and hindrances of the kits now work in play. Before, many of them were only notes.

- **Buttons.** The powers of a kit have their own buttons on the Abilities page and icons on the icon bar, with their uses per round, encounter, day, week or month: a berserker's rage, a samurai's surge of strength, a Skald's war chant, a Blade's spins, a Jester's taunt, a Witch's weekly gifts and many more. Target the creatures first where the hint says so. The GM's client rolls the saves and applies the result, and Undo takes it back.
- **By themselves.** Bonuses against giants, dragons or a hated faith, called shots and two weapons of a Blade, Fool's luck, fearless Cavaliers, an Inquisitor's resistance to illusions and possession, fire against a Greenwood Ranger, spell and save bonuses, surprise, initiative, thief skills, first blows and last stands count without a button. The chat names each bonus to an attack.
- **Choices.** Some kits ask for one choice on the Abilities page, such as the tribal power of a Savage, the chosen dragon of a Wyrmslayer or the weekly gift of a Mystic. After that only the GM can change it.
- **Where you are.** Kits that depend on the place have a list, such as Wilderness or City for a Scout. The first line counts until you change it: a Buccaneer has no ropes, a Sea Ranger tracks on land, a Gypsy-Bard climbs cliffs.
- **Weeks and months** pass with the game time. The GM also has "New week" and "New encounter" buttons for the kit.
- **Reactions.** The NPC reaction roll asks who is met when the kit cares.
- **Corrected against the handbooks.** Bard kits other than the True Bard trade away inspiration, countersong and bard lore for their own talents, so those buttons are gone for them. Gladiators and Myrmidons specialize for free only in the weapons their kit names: one with another weapon now pays the usual slots, and the GM can correct it on the Proficiencies page. Ghosthunters, Inquisitors, Explorers, Guardians, Gypsy-Bards, Riddlemasters, Fighting-Monks and Militant Wizards received the powers, weapons or limits that were missing.
- Duties, gifts of land or followers and other matters of the story stay with the GM as short notes. Unarmed fighting styles are not included.

Characters without a kit work as before.

### Faster repairs in 1.20.1

- **Merchants repair 1 damage point in 30 minutes** of game time: 10 points on chain mail take 5 hours instead of 2 days. The GM can change the minutes per point in each merchant's shop window; 0 repairs at once.
- Shops already set up in 1.20.0 use 30 minutes, unless they repaired at once. An item left for repair before this update keeps its old time: the GM can press "Finish repair now" on its sheet.

### Damage points for armor and shields in 1.20.0

- **Armor wears down.** Every suit of armor has the damage points of the Complete Fighter's Handbook, from 10 for leather to 45 for full plate. Each attack that hits and hurts the wearer costs 1 point, however much damage it does. Magical armor has as many as the ordinary kind.
- **Shields** (body 35, medium 25, small 10, buckler 10) lose 1 point when they stop a blow that would have hit without them.
- **At 0 the item is ruined.** It no longer protects and cannot be repaired. The chat warns at half and at the last 3 points. Undo gives the point back.
- **Where to see them:** in the inventory and on the item's sheet, where the GM can change both numbers.
- **Repairs at merchants.** In an NPC's shop window the GM ticks "Repairs armor and shields" and sets the price and the repair time. The usual price is 1.5% of the ordinary item's price for each point: 10 points on chain mail cost 11.25 gp.
- **Players** choose "Repair armor" while shopping, or "Repair at a merchant" next to the item, and see the price and the time before they ask. The GM approves. The merchant keeps the item until the game time has passed, then it comes back repaired. The GM can also finish a repair at once from the item's sheet.
- **Existing worlds:** all armor starts undamaged, and open shops do not repair armor until the GM turns it on. To play without damage points, turn off "Armor & Shield Damage Points" in Game Settings. The older durability setting is now for weapons only.
- Spells and other damage without an attack roll do not wear armor. Helmets have no damage points yet.

### The rest of Encyclopedia Magica volume III in 1.19.0

- **869 more magic items**, 6,436 in all. They come from pages 972 to 1247, which were missing in 1.18.0: the rest of the rings, robes, rods, rope, scarabs, scepters, scrolls, shields, slippers, spears and spellbooks. All four volumes are now in.
- **Shields, spears, slings and sickles** work as equipment, with their bonus where the book gives one.
- **Existing worlds** receive only the new items when the GM opens the world. Your own changes stay, and items you deleted do not come back. Ten names that ended in "I" instead of "II" are corrected, unless you renamed them.
- **Random treasure** from the Encyclopedia Magica now covers rods too. Scrolls stay with the DMG tables, because those name their spells.

### Encyclopedia Magica in 1.18.0

- **5,567 more magic items** from the four volumes of the Encyclopedia Magica: names, categories, page, XP and GP value, the book or magazine each item first appeared in, and the spells, damage, saves and durations its entry mentions.
- **Weapons and armor work as equipment.** The base weapon or armor, the magic bonus, extra bonuses against a kind of creature, curses and charges are filled in where the book gives them. Items named like a DMG item with an automatic effect, such as a Potion of Healing, act the same way.
- **Where:** the Magic Item Compendium window now searches both books, with a choice of source. A new compendium, "AD&D 2E - Encyclopedia Magica", is made when the GM first opens the world. It can take a few minutes: keep Foundry open. If it stops, it goes on at the next login. Players cannot see it.
- **Random treasure** can come from the Encyclopedia Magica too: Game Settings, "Random treasure from the Encyclopedia Magica". It is off at first. Artifacts are never rolled.
- **The GM still decides** what most powers do. The items were read from scanned pages, so check an unusual number against the book. About 500 weapons and armors have no bonus because none was found in their entry, and their sheet says so.
- The book's descriptions are not part of this download. Each item points to its volume and page.

### Party token for travel maps in 1.17.0

- **One token for the whole party.** Players see only the part of a travel map that the token has passed. What they have seen stays open, also after a reload and for players who join later.
- **How to start:** open the map, choose the Token controls on the left and press **Party travel** (the road icon). The map is covered and a Party token appears that only the GM sees. Drag it to the start, press **Party travel** again and choose **Start here**.
- **While traveling:** drag the token along the road. Select it to see what the players see. Hide it with the eye button to move it without opening the map.
- **The same window** sets how far the party sees, takes the last move back, forgets the journey, or shows the whole map again as it was. The journey is kept if you use that map again.
- It works on any map, from an adventure or your own. Only the GM moves the token, unless you make a player the owner of the Party actor. To change its picture, edit the prototype token of the Party actor.

### Characters that can see in 1.16.0

- **New characters have vision.** Foundry creates every actor blind and hostile, so only races with infravision could see on a map that uses token vision. Now every new character sees what is lit, as far as the walls allow. Races with infravision see in the dark as before.
- **New characters are friendly.** Opportunity attacks and other prompts between characters and monsters depend on it.
- **Characters you already have** are corrected once, when the GM opens the world, together with their tokens on the maps. Only tokens that still have both of Foundry's own settings change. If you made an enemy as a character instead of a monster, check that its token is still hostile.
- Vision and disposition remain normal token settings: change them on the character's prototype token at any time.

### Clear saving throw results in 1.15.1

- **Every saving throw** now shows a green band when it succeeds and a red one when it fails, on the card of the roll itself. Until now a roll from a chat button, such as Death Odor or a spell, showed only the die.
- **The number needed** stands under the band, with the roll and its modifier: "Needed 12 or more, rolled 16 + 1 = 17".
- The same card is used for saves against spells, monsters, conditions and psionics, for rerolls, for the sheet, for items and for Ravenloft checks.

### Zombie lord and Ravenloft buttons in 1.15.0

The Fear, Horror, Madness and Death Odor buttons were missing from Ravenloft creatures until the GM turned on the Ravenloft rules, and nothing said so.

- **Zombie lord:** Death Odor and Animate Dead are always on the sheet, on the Monster page, and need no setting.
- **Death Odor** asks each target for a save vs. poison, rolls the odor table on a failure and applies the result: weakness, disease, 1 point of Constitution, contagion, nausea or death.
- **Animate Dead** kills one living target with fewer Hit Dice on a failed save. Without a living target it raises corpses as zombies beside the lord.
- **Fear, Horror and Madness** always show on Ravenloft creatures. With the rules off, the first press offers to turn them on. With the rules on, every creature has them.
- **New effects for special attacks:** slowed, confused, fumble, irresistible dance, knocked down, -2 to attack, and -2 to attack and damage. They work for monsters you make or edit yourself.
- Weakness follows Ray of Enfeeblement, because the zombie lord's entry gives no numbers.

### Inspiration rerolls in 1.14.0

- **A failed saving throw can be rolled again.** When the GM presses **Undo action** after it, the result is taken back and a new card in the chat asks the player for the same saving throw, with the same number and modifiers.
- **Setting:** Configure Settings, AD&D 2e Native, **Inspiration: reroll a failed saving throw**. It is on by default. When it is off, Undo only takes back the result, as before.
- **Psionic saves** of player characters still roll at once. With the setting on, each has an Undo of its own, so a reroll does not take back the power or its PSP.
- To cancel a whole spell or power, undo its saving throws first, then the spell or power.
- The system does not count uses. The GM decides who has inspiration left.

### Adventures in Game Settings in 1.13.0

- **Adventures** is a new group in the Game Settings tab, for the GM. It lists every installed adventure for this system, even before you enable it.
- Click an adventure that is not enabled: Foundry asks once, enables it, reloads the world and opens the import window.
- Click an enabled one to open its import and encounter window.
- The same list is in Configure Settings, under Adventures.
- If Foundry keeps an adventure off, for example because it needs a newer system, a message says so.

### Attack button for monsters in 1.12.3

Roll Attack on a monster's Combat page answered "Equip a weapon or enter damage dice" even when the monster had claws, bites or other attacks of its own. It only looked at equipped weapons.

- **Attack with:** the Combat page of a monster now lists its own attacks: the full attack, or a single one. Roll Attack uses the one you choose. An equipped weapon is in the same list and stays the first choice.
- **In combat** the same button declares the attack, and rolls it when the monster's turn comes.
- The attack modifier, approach, ground, shield and DEX settings of the page also count for these attacks.
- The Attack icon in the icon bar uses natural attacks for warrior NPCs without a weapon.
- A creature without hit points, or without any attack, now gets a message that says so.

### Correct XP in the bestiary in 1.12.2

About 100 monsters gave the wrong XP because the book lists their award by Hit Dice, by kind or as a range. The mimic gave 7 XP instead of 975 and the shambling mound 8 instead of 6,000. All 1,390 entries were checked for this mistake.

- **Compendium:** the Monsters compendium corrects itself when the GM opens the world. XP that you changed yourself stays as you set it.
- **Monsters already in your world** are not changed. Open the monster's sheet as GM and press **Correct XP** where it appears, or import the monster again.
- **Which value:** the one for the monster's Hit Dice. Where the book lists kinds, the ordinary or first one. If you raise a monster's Hit Dice, set its XP to match.
- **Snakes** now have the book's XP for adults.
- Entries that the book prints only as "Varies" or "See below", such as some dragons, still use the general XP table for Hit Dice.

### Stopping a psionic power in 1.12.1

The player can stop any running power alone, without the DM pressing anything. Until now the only button was an End button on the Psionics page, easy to miss.

- **Icon bar:** every running power has a green icon in a row of its own. Click it to stop the power.
- **Chat:** the card of a successful power check has a Stop button.
- **Sheet:** the Psionics page has red Stop buttons at the top and on the power itself. The Effects page has one too.

It works for every power with an upkeep. Stopping Contact also stops the powers that need that contact.

### Chat messages in 1.12.0

- **One style for the whole chat:** attacks, damage, saving throws, spells, ability and skill checks, psionics, items and GM notices now appear as parchment cards with a thin gold edge and rounded corners.
- **The result stands out:** a green band shows a success, a hit or healing. A dark red band shows a failure, a miss or lost hit points.
- **Attacks** name the weapon and the target, then the die, the total and the number needed.
- **Saving throws against a spell** show one band for each target. The Saving Throw and Undo buttons work as before.
- **Private messages** to the GM have a dashed edge.
- What players type in the chat keeps Foundry's own look, and so do messages from before this version.

### Psionic results in the chat in 1.11.1

- **Every power check** posts a card that says whether it succeeded, with the die, the number needed and the PSP spent. Psionic attacks show each of their attack rolls and how the defense held.
- **Natural 1** always works. Some powers then have a drawback, such as a flaw in a created object, and the card names it.
- **Natural 20** always fails. The card says what else happens for that power and whether the system applied it or the GM has to. With the world setting for special results off, a 20 only fails.
- **Saving throws against psionic powers** are rolled at once for players and monsters, and a card says whether they succeeded. Spells keep the button that the player presses.

### The psionicist in 1.11.0

The psionicist is now a complete class. Before, the sheet only counted psionic strength points (PSP) and rolled a general check.

- **153 powers** in six disciplines, each with its own score, cost, upkeep, range, preparation time and a short description. They have their own **Psionics** page on the sheet and their own row in the icon bar.
- **Using a power:** select a target and press Use. The system rolls the power check, takes the PSP (half on a failure), pays the upkeep as time passes and ends the power when the points run out. In combat it allows one power each round, waits out the preparation time and stops the preparation when you are hurt.
- **Powers with rules of their own** apply damage, healing, Armor Class, ability scores and conditions themselves. Saving throws are rolled at once (since 1.11.1).
- **Contact and psionic combat:** telepathic powers need contact. A closed psionic mind has to be opened first with the five attack modes against the five defense modes. Three hits give full contact. Choose your defense mode on the Psionics page and it answers each attack.
- **Learning:** disciplines, sciences, devotions and defense modes follow the level table, with prerequisites and the primary discipline. Choose them in the Character Builder at level 1 and on the Psionics page later. A pick may also raise a known power by 1.
- **Multiclass and dual class** psionicists use their psionicist level.
- **Wild talents:** anyone else may test once on the Abilities page. The chance, the tables and the mishaps are the handbook's.
- **Skills and weapons:** Harness Subconscious, Hypnosis, Meditative Focus and Rejuvenation are new, and the class has its own slots and weapon list.
- **Psionic monsters:** the mind flayer, aboleth, couatl, yuan-ti, intellect devourer and others in the Monsters compendium know their powers.

**Existing characters** keep their PSP and spent points. A psionicist made before this version opens the Psionics page and chooses the powers for their level.

**Monsters already in your world** are not changed. On their sheet the GM opens Abilities, presses Give psionic powers and then loads the handbook's psionics, or imports the monster again.

**World setting:** the special results on an exact score and on a natural 20 are on. The GM may turn them off.

**Left to the GM:** illusions, information, travel, summoning and other results that need judgment. The system still handles their check, cost and duration and says what to decide. A monster's PSP is the average of its range, and its scores follow the middle of its Intelligence range where the handbook gives none.

### Kits for multiclass and dual class in 1.10.0

Multiclass and dual-class characters can now take a kit or a priesthood too. Choose it in the Character Builder or on the Character page of the sheet, as for a single class.

- **It belongs to one class.** Spells, granted powers, turning, thief skills, experience and bonus hit points follow the level of that class. The other classes keep their own books and rules. A character has one kit or one priesthood in all, never both.
- **Multiclass:** any kit for clerics, druids, rangers and wizards, and any of the 42 priesthoods. The handbooks keep fighter and thief kits for single and dual-class characters, so those are listed with that reason. The GM may pick them anyway on the sheet, and they then work, except weapon specialization, which stays with single-class fighters.
- **Dual class:** any kit. The kit of the first class stays when the character changes class. While the earlier class rests, the training, slots and reactions of its kit remain and its other abilities return together with the class. Without a kit, the character may choose one for the new class.
- **Witches** never take a second class.
- **Weapons:** the limits of a cleric also bind the other classes of a multiclass character. A priesthood or kit that allows more weapons opens them, such as the long sword for a Fighter/Cleric of Tyr.
- **Experience:** a specialty priest advances on the specialty priest table, the other classes on their own.
- **Nonhuman clergy:** the notes of a priesthood name the races its book mentions. For the other gods the GM decides.
- **Paladin with Cleric or Druid:** this dual-class character now uses the spells, slots and caster level of the Cleric or Druid. Before, only the few paladin spells were open. The better of the two classes turns undead.

Characters without a kit and single-class kits work as before.

### Supplement monsters and THAC0 in 1.9.0

62 more creatures from the supplements can now fight, among them the living web, water weird, smoke elemental, slithermorph, marl, aquatic hydra, ermordenung and Yochlol. Another 49 that had plain attacks in 1.8.0 now follow their own text: named weapons, venoms, level drain, gazes, screeches and sleep poison.

- **THAC0 corrected** for 65 monsters whose book line gives a value per Hit Dice. The system had read the Hit Dice as THAC0, so a giant spider hit with THAC0 3 instead of 17. Others were off by one. Yuan-ti, kenku, elementals, sirines, shambling mounds and killer whales are among them.
- **Monsters already in your world** keep their values. Where THAC0 was misread, the GM sheet offers **Correct THAC0**. With an empty attack list it offers **Add attacks**. To get the more exact attacks of 1.9.0, import the monster again.
- **Guesses to check:** the ruby golem and the metagolem have fists but no printed damage, so their damage is ours and the row says so. The first row of the topiary golem is a dog. Choose the row that fits its shape.
- **Depends on the individual:** podling, undead dragon (zombie and skeleton), duhlarkin, pseudo-familiar, ghost pack, phouka, shadeling, shattered brethren and vagabond take the attacks of their animal, host or victim. Copy them from that creature.
- **No attack to roll:** 25 more creatures have none in their text or only spells, psionics or an illness, such as Balhiir, Hakeashar, Nishruu, Wizshade, Spell Weaver, Elder Brain, Hound of Ill-Omen and the viruses.

### Monster attacks in 1.8.0

147 more monsters come from the compendium ready to fight. In the Monstrous Manual, 68 creatures that had nothing to use now have attacks, special attacks or both: drow, yuan-ti, cyclopskin, ghosts, nymphs, rust monsters, trappers, molds, dangerous plants and all human types.

- **Monsters already in your world** are not changed. If one has no attacks, open its sheet and press **Add attacks**, or import it again. Monsters you made or edited, in the DM Workshop or by hand, stay as they are.
- Creatures that fight with weapons get rows for the arms the book gives them. The first row is the normal attack and the others are alternatives. Where no weapon is named, the row is called Weapon and deals 1d8 or a similar amount. Change it to fit.
- New effects for attacks and special attacks: **Damage only** with a damage type and half damage on a save, **Charmed** and **Held fast**. Damage can also follow the target's Armor Class, such as 4+AC for a trapper.
- Swarms, smothering and digestion are buttons to press once per round. They do not use the round's attack.
- Aging, rust, slowing mud, lost memory and Intelligence set to 2 are named on the row and left to the GM.
- **No attack in the book:** Orbus, Brain Mole, Killmoulis, Sylph, Shrieker, Snyad, Leprechaun, Olive Slime, Obliviax, Thought Eater and Bookworm. They use spells, psionics or tricks, or do nothing.
- **Depends on the individual:** the Dracolich needs the attacks of its dragon, the Living Wall those of its victims and the Olive Slime Creature those of its host.

### Tome of Magic in 1.7.0

All 227 spells of the Tome of Magic with a spell level are in the library: 86 for wizards and 141 for priests. Descriptions are short and in our own words, so keep the book at hand.

- **Existing worlds** receive the new spells in the Spells compendium when the GM first logs in after the update. Spells you edited, deleted or made yourself stay as they are. If the pack is locked, unlock it and reload.
- **Eight new spheres** now have spells: Chaos, Law, Numbers, Thought, Time, Travelers, War and Wards. Specialty priests pray to them as their faith allows. For ordinary Clerics they are closed until the GM turns on **Tome of Magic spheres for all clerics** in the system settings. New spells of the older spheres are open to every class that already uses those spheres.
- **Automatic effect**: about 65 spells apply their rules. Examples are Lower Resistance, the Malisons, Unluck and Choose Future (dice rolled twice), Spirit Armor, Minor Spell Turning, Wildshield, Alacrity, Augmentation, Fortify, Elemental Aura, Acid Storm, Suffocate, Thunder Staff, Emotion Control, Defensive Harmony, Chaotic Commands, Unearthly Choir, The Great Circle and Sol's Searing Orb.
- **Saving throws**: a player rolls with the **Saving Throw** button in the chat. Creatures without a player roll automatically.
- **Cooperative spells** ask for the number of priests. The GM confirms that they are present.
- **Wild magic**: the system rolls the d100 where a spell calls for a surge, and the GM reads the surge table in the book.
- Left to the GM as notes or timers: walls and wards of places, information, illusions, travel and the War spells for whole armies. Quest spells are not included, because they have no level and the GM grants them.

### Saving throws in 1.6.1

- **Heat Metal** now asks for its saving throw. In round 5, the last searing round, the target's player gets a **Saving Throw** button in the chat. A failed save disables the body for 1d4 days if the target wears metal armor, otherwise a hand or foot for 2d4 days. The burn appears as an effect on the target and Heal removes it. The GM applies its limits and decides about helmets. As in the Player's Handbook, there is no save when the spell is cast and none against the damage of rounds 2 to 6.
- **Leomund's Lamentable Belaborment** asks for its later saves with the same button. The spell waits until the player has rolled.
- Creatures without a player still roll their saves automatically in the chat.

### Kits and specialty priests in 1.6.0

Characters can now take a kit from the Complete Handbooks, and clerics can serve one of 42 deities of the Forgotten Realms as specialty priests. Both are optional. Characters without one work exactly as before.

- **Choose** in the Character Builder, right after the class, or on the Character page of an existing sheet. Options whose scores, alignment or race do not fit are shown with the reason. The GM may pick them anyway on the sheet. After level 1 only the GM can replace a kit or priesthood.
- **Kits**: 115 for fighters, paladins, rangers, thieves, bards, clerics, druids and wizards. The system applies bonus proficiencies, extra or fewer slots, allowed weapons, free specialization, thief skill points, changed spell progressions, hit points, AC, saves, reactions and the class abilities a kit gives up.
- **Specialty priests** have their own spheres, weapons, proficiencies and experience table. They turn or command undead as their faith allows, and some gain a warrior's extra attacks.
- **Granted powers** that work like a spell appear as buttons on the Abilities page and the icon bar. They do not use a prepared spell. A Long Rest restores the daily uses.
- Notes on the Abilities page list the rest: weekly powers, role-playing duties and special cases stay with the GM. So do armor limits and the races a faith accepts.
- Since 1.10.0 multiclass and dual-class characters can take one too. Druids and rangers of nature deities use the normal Druid and Ranger.
- The spheres Chaos, Law, Numbers, Thought, Time, Travelers, War and Wards come from the Tome of Magic. Their spells arrived in 1.7.0.
- Skills that exist only in a handbook are not included.

### Higher level spells in 1.5.0

Eighteen more spells, of levels 5 to 8, apply their rules instead of only showing a timer. They are labelled **Automatic effect** in the spell lists.

- **Spell weapons**: Mordenkainen's Sword, the Rainbow bow and the acorns of Fire Seeds are used through the normal Attack. Tenser's Transformation fights with a fighter's THAC0, and better with a dagger or quarterstaff.
- **Bigby's hands**: Interposing, Forceful and Grasping Hand now need one target. Choose the foe's weight when casting. The hand slows, pushes away or holds that foe, and the first two give the caster cover (-4 to the foe's attacks). The GM tracks the hand's hit points.
- **Keeping foes away**: Anti-Animal Shell, Anti-Plant Shell and Repulsion stop melee attacks on the caster. Controlled undead cannot attack their controller. Otiluke's Telekinetic Sphere stops attacks, spells and damage in both directions.
- **Spell Turning** sends single-target spells back at their caster until its hidden capacity is spent. The GM divides a partly turned spell and judges touch and area spells.
- **Other effects**: Sink roots the target. Demand and Charm Plants charm. Statue rolls the risk of the first change and can kill, so check the target before casting. Leomund's Lamentable Belaborment holds listeners in conversation, then rolls the later saves for confusion, rage or lament.
- Only magical weapons now hit a creature under Wind Walk.
- Your own spell rules, items, monsters and compendium changes are kept. A spell you configured yourself keeps your settings.
- The GM still handles walls, terrain, illusions, information, travel and summoned guardians.

### Spells that do more in 1.4.0

Twenty-nine spells of levels 1 to 4 that only showed a timer, or a note for the GM, now apply their rules. They are labelled **Automatic effect** in the spell lists.

- **Spell weapons**: Flame Blade, Produce Flame, Spiritual Hammer and Melf's Minute Meteors become your weapon. Cast the spell, then use the normal Attack. The weapon you held is put away. Equip it again to stop using the spell weapon, and unequip it to resume.
- **Flame Arrow** asks for fiery bolts at your targets or flaming missiles for the archers you target. **Enchanted Weapon** gives the target's equipped weapon +1.
- **Protection from attack**: Sanctuary, Invisibility to Undead, Invisibility to Animals, Wraithform and Otiluke's Resilient Sphere stop the attacks they should. The attacker's save is rolled when needed, once per attacker.
- **Wards**: Negative Plane Protection, Feign Death, Endure Heat/Endure Cold and Gaze Reflection work when the energy drain, damage or gaze happens.
- **Detection**: Detect Evil, Detect Undead, Detect Invisibility and Detect Charm send the GM a private list of the creatures in range. The GM decides what the player learns. Non-Detection makes the caster save first.
- **Other effects**: Blink rolls each round. Levitate makes missile attacks unsteady. Fumble makes targets fall and drop their weapon. Enthrall and Rainbow Pattern hold their targets while you concentrate. Enervation lowers levels. Phantasmal Killer attacks each round and can kill, so check the target before casting.
- Your own spell rules, items, monsters and compendium changes are kept. A spell you configured yourself keeps your settings.
- The GM still handles walls, fog, illusions, terrain and information spells.

### DM Workshop in 1.3.0

The GM can now make new items and monsters and change existing ones. Open the DM Workshop from the button at the top of the Items or Actors sidebar, or from Shift+P > GM Screen.

- **New item**: pick a kind, such as weapon, ammunition, armor, shield, potion, wand or container, and give it a name. The item opens so you can set the rest.
- **New monster**: enter Hit Dice, AC, movement, size and attacks. THAC0, saving throws and average hit points follow from the Hit Dice. Tick ready-made abilities such as a poisonous bite, a petrifying gaze or fire breath.
- **Copy** makes your own version of any item or monster and leaves the original alone. **Edit** opens the original, including entries in an unlocked compendium. Drag a row onto a sheet or the map to use it.
- System updates never replace what you make. It lives in your world, in the folders DM Workshop items and DM Workshop monsters. Editing a compendium monster does not change copies already in the world.
- The item sheet has new GM fields: picture, size, ammunition, ammunition damage, shield type, a bonus against one creature type and an effect on hit, such as poison or paralysis. An effect can be permanent or last a number of hits.
- **Built-in power** lets an item with any name work like a listed potion, wand, ring, cloak, girdle or special weapon. Copies keep the power of the original.
- The monster sheet can add a ready-made ability and set THAC0, saves and HP from the Hit Dice.
- A copy does not take over an intelligent item's mind or an artifact profile. Set those again on the copy.

### Ability bar in 1.2.0

Select your character's token and a bar of icons appears above the macro hotbar. Point at an icon to see its name and your chance. Click it to use it.

- The top row holds class abilities: thief, bard and ranger skills, Backstab, Turn undead, Lay on hands, Tracking, Shapechange, bard songs, psionics, attack moves for warriors, and a shortcut to the spell page for casters. A character with several classes sees them all.
- The bottom row holds characteristics: a check for each of the six scores, plus Open doors, Bend bars / lift gates, Surprise, System shock, Resurrection survival and NPC reaction.
- A dimmed icon can't be used now. Point at it to see why.
- Shift+click a skill or Tracking to add a modifier first.
- Drag the bar by the dots on its left. Double-click the dots to put it back. Each user can turn it off under Configure Settings > Ability bar.
- The bar shows for one selected character that you own. It is hidden for monsters and for several selected tokens.

### Rounded boxes in 1.1.1

Input boxes, dropdowns, buttons and panels on the character sheet have clearly rounded corners. Labels no longer touch their boxes. Rules and data are unchanged.

### Monster abilities in 1.1.0

Monsters now arrive from the compendium with more of their special attacks ready: poison, paralysis, petrification, death effects, level drain, disease, breath weapons and gazes. Thirty-one Monstrous Manual creatures that had no attacks now have them, including the Carrion Crawler, Hydra and Mind Flayer.

- **Monsters already in your world keep their old setup.** Import them again from the Monsters compendium to get the new one.
- Poison can kill, paralyze, weaken or damage. It can also act after a delay. Delayed poison on characters runs on the party calendar. For NPCs the GM gets a private reminder.
- For a gaze or another targeted effect, target every creature exposed to it, then press its button under Combat > Gaze and special attacks or in the Battle Tracker. Leave out anyone who averts their eyes. Players roll their own saves. A gaze does not use the round's attack.
- Cones, lines, circles and bursts, such as the Mind Flayer's mind blast, are declared like a breath weapon and use the round's attack. Track daily uses yourself.
- The GM can edit each effect: save type, modifier, chance, duration, onset and damage on a successful save. Add special attacks to any monster with + Add special attack.
- A row marked Alternative attack is not rolled in the full attack. Giants, for example, now strike once per round instead of using every listed option.
- Monsters that fight with weapons still need a weapon or an attack row. Slowing and repulsion breath, the Umber Hulk's confusion and the Gas Spore's explosion remain with the GM.

### Character sheet and containers in 1.0.10

- The character record has a new leather and vellum design. The portrait, AC, THAC0 and movement sit in the banner. Page tabs run across the full width. Hit points, saving throws, encumbrance and experience stay in the sidebar.
- Inventory groups items by place: worn, containers, carried and on the ground. Each container shows its contents and how full it is.
- Add a Backpack (50 lb) or a Large belt pouch (8 lb) with one click if the character has none. Adding is free of charge, like Add to inventory. Use Shopping to pay for one.
- Drag an item onto a container, Carried, Worn or the ground, or use the location list. Drop a compendium item on a container to pack it at once. A stack moves as a whole, and a container refuses more than it can hold.
- Click a container's title to fold it. The equipment search looks inside folded containers.
- Play lists worn equipment and container contents.

### Updates in 1.0.9

The system now finds its updates in the test repository. Game rules and world data are unchanged.

### Spell preparation in 1.0.8

After a GM Long Rest, open Magic. Choose one spell per numbered slot. Select the same spell in several slots for additional copies. Replace a choice directly or select Clear slot. Info opens the spell reference. The specialty restriction follows your choices. The existing spell search also fills open slots.

Drag a selected spell's icon onto a hotbar position or click the icon to save a shortcut. Finish preparation before casting. The shortcut follows the character and spell, so changing a slot never changes an existing macro. Spending the last copy disables casting until you prepare that spell again. Area and Counterspell buttons still support their own shortcuts.

### Death and recovery in 1.0.7

In System Settings, choose Death and recovery for characters. Existing wounds retain their rule until resolved. NPCs die at zero. Use the Unconscious condition for a nonlethal knockout.

- Normal healing (default) retains the previous rules. At 0 through -9 HP, First Aid stabilizes without restoring HP. Further damage resumes bleeding. Death occurs at -10 HP.
- Immediate death marks characters dead at 0 HP or below.
- Death's Door uses the -10 threshold and clears prepared spells on collapse. Ordinary magical healing brings a fallen character to 1 HP. Further cures and combat require a day of rest or Heal. Heal restores normal vitality without restoring prepared spells. A separate Raise Dead rest requirement remains in force.

The GM can complete a day under Combat > Life & recovery or track complete bed rest for 24 hours on the party calendar. Long Rest by itself does not advance this timer. Use a new Long Rest after recovery to prepare lost spells. Sheet and token HP entries are direct corrections. Use the spell buttons to calculate healing. Use an active GM for token updates and Undo.

### Warrior attack order in 1.0.6

Use the Battle Tracker (Shift+B), Advance in order on the sidebar, or player End Turn. After the first pass, Warriors with regular attacks left act again in initiative order. For A with two attacks, B with one and C with two, play A, B, C, A, C. Select a target for each follow-up. Ending a follow-up without rolling forfeits further passes for that actor. Off-hand attacks stay with the first strike. Monster routines, transformed forms, charges and explicitly granted extras use their existing timing.

Warrior attacks in initiative order is enabled by default for new declaration rounds. Disable it in world settings to keep attacks together. Foundry core turn and round controls bypass the system order.

### Individual XP in 1.0.5

With an active GM, Warriors earn 10 base XP per 6 HP actually removed from other targets. Unused damage carries forward. A prepared spell earns 100 base XP per spell level once when the system detects an effect, including delayed saving throws. Review narrative outcomes manually. For treasure the GM enters XP on the Thief record and clicks Treasure XP.

Class awards go to the earning path. General awards split before the 10% prime bonus. The GM can preview manual awards, skip included bonuses or lift the one-level cap. Level Up remains manual. Undo later changes first.

### Rules corrections in 1.0.4

- Two-weapon fighting requires an active warrior or rogue class. The attack checks the current class and equipment again when resolving a declaration.
- Low Dexterity now worsens both attack penalties. Positive reaction adjustments can reduce each penalty to zero. The ranger exception is unchanged.
- The second weapon must be smaller and lighter than the main weapon. A dagger (including the catalog dagger or dirk) is exempt. A knife still needs to pass both checks.
- Shout uses the catalog casting time of 1 for both ordinary and area declarations.
- Fire Storm takes one round. The tracker prompts for a GM-agreed numeric modifier instead of offering +7. The GM must arrange its place at the end of the round. The system does not schedule full-round spells automatically.

### Combat feedback in 1.0.3

- Visible combatants show red HP losses and green gains, including manual changes. Only the change appears above the token.
- Critical Hit and Miss appear over the target. Fumble appears over the attacker when fumbles are enabled. Private rolls respect message visibility.
- A turquoise ring marks the active turn after declarations. Hover still uses gold. Neither moves the camera.
- Joining a fight with targets already down keeps warnings in the tracker without repeating them on the next update.

### Battle Tracker changes in 1.0.2

- Hover over a tracker row to highlight its visible token locally. The camera stays in place.
- Players see broad wound descriptions for visible NPCs they do not own. Exact HP remain in the owner and GM views.
- A pending attack shows Target down if its visible target falls. Next Available Target cycles through living opponents in label order and replaces the current selection. Use Change target to redirect an eligible declaration.
- Opposing token dispositions determine enemies. Neutral, unspecified or uniformly hostile dispositions use character versus NPC. Use the dropdown to select an ally.

### Also available from 1.0.1

- Duplicate NPC names appear as Goblin #1, Goblin #2 and so on. Numbers follow scene token IDs and stay the same when initiative changes or a creature falls. Adding, removing or hiding tokens can change the numbering. Saved names stay intact.
- Use Choose target to select one available combatant, including in compact mode. Shift-click crosshairs to target several creatures. Changing selection leaves pending declarations intact.
- Quick Cast now uses numeric catalog times for more spells, including Aid (+5). Edit time remains available. Use manual timing for spells measured in rounds or turns.

### At the table

- Build single-class and multiclass characters, spend proficiency slots and choose when to level up.
- Declare attacks and spells in the Battle Tracker. Weapon speed and casting time affect initiative. The tracker shows attacks remaining this round.
- Use Long Rest on a character's Magic tab as GM, or use the moon tool for a group. With no tokens selected, tick the characters you want to rest. Uncast spells remain prepared.
- The private Undo card separates targets from actors whose state changed. If later changes conflict, undo the newer actions first.
- Review monster routines and spell descriptions before play. The GM resolves effects marked for manual handling.

### Install or update

[Install manifest](https://github.com/npanagiotidis/test/releases/latest/download/system.json) · [Setup and recovery](https://github.com/npanagiotidis/test/blob/v1.28.1/SETUP.md)

Back up your world before updating and keep the previous system package. After opening the world as GM, wait for the initial imports to finish. Press Shift+P and check Compendium Health and Release Checks. Retain the backup until you have verified your characters and packs.
