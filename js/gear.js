// Armor, weapons, equipment, loadouts and skills: names and numbers from the Player's Survival Guide v1.2.

// [name, armor points, cost]
export const ARMOR = [['Standard Crew Attire', 1, '100cr'], ['Vaccsuit', 3, '10kcr'], ['Hazard Suit', 5, '4kcr'],
  ['Standard Battle Dress', 7, '2kcr'], ['Advanced Battle Dress', 10, '12kcr']];

const w = (name, cost, range, count, sides, extra = {}) => ({ name, cost, range, count, sides, ...extra });
export const WEAPONS = [
  w('Boarding Axe', '150cr', 'Adjacent', 2, 10),
  w('Combat Shotgun', '1,400cr', 'Close', 4, 10, { note: '1d10 at Long Range or greater' }),
  w('Crowbar', '25cr', 'Adjacent', 1, 5),
  w('Flamethrower', '4kcr', 'Close', 2, 10),
  w('Flare Gun', '25cr', 'Long', 1, 5),
  w('Foam Gun', '500cr', 'Close', 0, 0, { flat: 1 }),
  w('Frag Grenade', '400cr', 'Close', 3, 10),
  w('General-Purpose Machine Gun', '4.5kcr', 'Long', 4, 10),
  w('Hand Welder', '250cr', 'Adjacent', 1, 10),
  w('Laser Cutter', '1,200cr', 'Long', 1, 100),
  w('Nail Gun', '150cr', 'Close', 1, 5),
  w('Pulse Rifle', '2.4kcr', 'Long', 3, 10),
  w('Revolver', '750cr', 'Close', 1, 10, { flat: 1 }),
  w('Rigging Gun', '350cr', 'Close', 1, 10, { note: '+2d10 when removed' }),
  w('Scalpel', '50cr', 'Adjacent', 1, 5),
  w('Smart Rifle', '5kcr', 'Extreme', 4, 10, { note: 'Anti-armor' }),
  w('SMG', '1kcr', 'Long', 2, 10),
  w('Stun Baton', '150cr', 'Adjacent', 1, 5),
  w('Tranq Pistol', '250cr', 'Close', 1, 5),
  w('Vibechete', '1kcr', 'Adjacent', 3, 10, { note: 'Anti-armor' }),
];
// Loadout items the book treats as one of the weapons above.
export const WEAPON_ALIASES = [
  w('Combat Knife', '', 'Adjacent', 1, 5, { best: true }), w('Utility Knife', '', 'Adjacent', 1, 5),
  w('Assorted Tools', '20cr', 'Adjacent', 1, 5), w('Toolbelt with Assorted Tools', '', 'Adjacent', 1, 5),
  w('Screwdriver', '', 'Adjacent', 1, 5), w('Drill', '', 'Adjacent', 1, 5),
];

// [name, cost]
export const EQUIPMENT = [['Ammo', '50cr'], ['Assorted Tools', '20cr'], ['Automed (x5)', '1.5kcr'], ['Battery (High Power)', '500cr'], ['Binoculars', '150cr'],
  ['Bioscanner', '3kcr'], ['Body Cam', '50cr'], ['Chemlight (x5)', '5cr'], ['Cybernetic Diagnostic Scanner', '2kcr'], ['Electronic Tool Set', '100cr'],
  ['Emergency Beacon', '2kcr'], ['Exoloader', '100kcr'], ['Explosives & Detonator', '500cr'], ['First Aid Kit', '75cr'], ['Flashlight', '30cr'],
  ['Foldable Stretcher', '150cr'], ['Geiger Counter', '20cr'], ['Heads-Up Display (HUD)', '100cr'], ['Infrared Goggles', '1.5kcr'], ['Jetpack', '75kcr'],
  ['Lockpick Set', '40cr'], ['Long-range Comms', '1kcr'], ['Mag-boots', '350cr'], ['Medscanner', '8kcr'], ['MoHab Unit', '1kcr'], ['MRE (x7)', '70cr'],
  ['Mylar Blanket', '10cr'], ['Oxygen Tank', '50cr'], ['Paracord (50m)', '10cr'], ['Patch Kit (x3)', '200cr'], ['Personal Locator', '200cr'],
  ['Pet (Organic)', '200kcr'], ['Pet (Synthetic)', '15kcr'], ['Portable Computer Terminal', '1.5kcr'], ['Radiation Pills (x5)', '200cr'],
  ['Radio Jammer', '4kcr'], ['Rebreather', '500cr'], ['Rucksack', '50cr'], ['Salvage Drone', '10kcr'], ['Sample Collection Kit', '50cr'],
  ['Short-range Comms', '100cr'], ['Smart-link Add-On', '10kcr'], ['Stimpak', '1kcr'], ['Water Filtration Device', '50cr']];

// Ten loadouts per class, rolled 00 to 09.
const table = (rows) => rows.map((r) => r.split('|'));
export const LOADOUTS = {
  teamster: table(['Vaccsuit (AP 3)|Laser Cutter (1 extra battery)|Patch Kit (x3)|Toolbelt with Assorted Tools', 'Vaccsuit (AP 3)|Revolver (6 rounds)|Crowbar|Flashlight',
    'Vaccsuit (AP 3)|Rigging Gun (1 shot)|Shovel|Salvage Drone', 'Hazard Suit (AP 5)|Vibechete|Spanner|Camping Gear|Water Filtration Device',
    'Heavy Duty Work Clothes (AP 2)|Explosives & Detonator|Cigarettes', 'Heavy Duty Work Clothes (AP 2)|Drill (as Assorted Tools)|Paracord (100m)|Salvage Drone',
    'Standard Crew Attire (AP 1)|Combat Shotgun (4 rounds)|Extension Cord (20m)|Cat (pet)',
    'Standard Crew Attire (AP 1)|Nail Gun (32 rounds)|Head Lamp|Toolbelt with Assorted Tools|Lunch Box',
    'Standard Crew Attire (AP 1)|Flare Gun (2 rounds)|Water Filtration Device|Personal Locator|Subsurface Scanner', 'Lounge Wear (AP 1)|Crowbar|Stimpak|Six Pack of Beer']),
  scientist: table(['Hazard Suit (AP 5)|Tranq Pistol (3 shots)|Bioscanner|Sample Collection Kit', 'Hazard Suit (AP 5)|Flamethrower (1 charge)|Stimpak|Electronic Tool Set',
    'Vaccsuit (AP 3)|Rigging Gun|Sample Collection Kit|Flashlight|Lab Rat (pet)', 'Vaccsuit (AP 3)|Foam Gun (2 charges)|Foldable Stretcher|First Aid Kit|Radiation Pills (x5)',
    'Lab Coat (AP 1)|Screwdriver (as Assorted Tools)|Medscanner|Vaccine (1 dose)', 'Lab Coat (AP 1)|Cybernetic Diagnostic Scanner|Portable Computer Terminal',
    'Scrubs (AP 1)|Scalpel|Automed (x5)|Oxygen Tank with Filter Mask', 'Scrubs (AP 1)|Vial of Acid|Mylar Blanket|First Aid Kit',
    'Standard Crew Attire (AP 1)|Utility Knife (as Scalpel)|Cybernetic Diagnostic Scanner|Duct Tape',
    'Civilian Clothes (AP 1)|Briefcase|Prescription Pad|Fountain Pen (Poison Injector)']),
  android: table(['Vaccsuit (AP 3)|Smart Rifle (2 mags)|Infrared Goggles|Mylar Blanket', 'Vaccsuit (AP 3)|Revolver (12 rounds)|Long-range Comms|Satchel',
    'Hazard Suit (AP 5)|Revolver (6 rounds)|Defibrillator|First Aid Kit|Flashlight', 'Hazard Suit (AP 5)|Foam Gun (2 charges)|Sample Collection Kit|Screwdriver (as Assorted Tools)',
    'Standard Battle Dress (AP 7)|Tranq Pistol (3 shots)|Paracord (100m)', 'Standard Crew Attire (AP 1)|Stun Baton|Small Pet (organic)',
    'Standard Crew Attire (AP 1)|Scalpel|Bioscanner', 'Standard Crew Attire (AP 1)|Frag Grenade|Pen Knife',
    'Manufacturer Supplied Attire (AP 1)|Jump-9 Ticket (destination blank)', 'Corporate Attire (AP 1)|VIP Corporate Key Card']),
  marine: table(['Tank Top and Camo Pants (AP 1)|Combat Knife|Stimpak (x5)', 'Advanced Battle Dress (AP 10)|Flamethrower (4 shots)|Boarding Axe',
    'Standard Battle Dress (AP 7)|Combat Shotgun (4 rounds)|Rucksack|Camping Gear', 'Standard Battle Dress (AP 7)|Pulse Rifle (3 mags)|Infrared Goggles',
    'Standard Battle Dress (AP 7)|Smart Rifle (3 mags)|Binoculars|Personal Locator', 'Standard Battle Dress (AP 7)|SMG (3 mags)|MRE (x7)',
    'Fatigues (AP 2)|Combat Shotgun (2 rounds)|Dog (pet)|Leash|Tennis Ball', 'Fatigues (AP 2)|Revolver (12 rounds)|Frag Grenade',
    'Dress Uniform (AP 1)|Revolver (1 round)|Challenge Coin', 'Advanced Battle Dress (AP 10)|General-Purpose Machine Gun (1 Can of ammo)|HUD']),
};

export const SKILLS_BY_TIER = {
  10: ['Archaeology', 'Art', 'Athletics', 'Botany', 'Chemistry', 'Computers', 'Geology', 'Industrial Equipment', 'Jury-Rigging', 'Linguistics',
    'Mathematics', 'Military Training', 'Rimwise', 'Theology', 'Zero-G', 'Zoology'],
  15: ['Asteroid Mining', 'Ecology', 'Explosives', 'Field Medicine', 'Firearms', 'Hacking', 'Hand-to-Hand Combat', 'Mechanical Repair', 'Mysticism',
    'Pathology', 'Pharmacology', 'Physics', 'Piloting', 'Psychology', 'Wilderness Survival'],
  20: ['Artificial Intelligence', 'Command', 'Cybernetics', 'Engineering', 'Exobiology', 'Hyperspace', 'Planetology', 'Robotics', 'Sophontology',
    'Surgery', 'Xenoesotericism'],
};
