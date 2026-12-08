export const planetSource = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/';
// Equatorial diameters and reference gravity are from NASA's metric fact sheet.
// Signed sidereal periods mark retrograde spin. Giant-planet gravity uses a reference level.
const records = [
 ['Sun','Star',1392700,1988500,274,0,0,609,5500,'Hydrogen and helium','No moons','fff0a1',3.1,0,7.25,'sun'],
 ['Mercury','Rocky planet',4879,0.330,3.7,57.9,87.97,1407.6,167,'Very thin layer of mostly oxygen, sodium and other atoms','None','b1a69d',0.6,6,0.03,'mercury'],
 ['Venus','Rocky planet',12104,4.87,8.9,108.2,224.7,-5832.5,464,'Carbon dioxide, nitrogen','None','d8b889',0.97,10,177.4,'venus_surface'],
 ['Earth','Rocky planet',12756,5.97,9.8,149.6,365.256,23.934,15,'Dry air is about 78% nitrogen, 21% oxygen and 0.93% argon','The Moon','679bc0',1,14,23.44,'earth_daymap'],
 ['Mars','Rocky planet',6792,0.642,3.7,228.0,686.98,24.623,-65,'Carbon dioxide, nitrogen, argon','Phobos and Deimos','c07b60',0.76,18,25.19,'mars'],
 ['Jupiter','Gas giant',142984,1898,23.1,778.5,4332.6,9.925,-110,'Hydrogen and helium','Includes Io, Europa, Ganymede and Callisto','c1a58a',2.15,25,3.13,'jupiter'],
 ['Saturn','Gas giant',120536,568,9.0,1432,10759,10.7,-140,'Hydrogen and helium','Includes Titan and Enceladus','d2b98a',1.83,33,26.73,'saturn'],
 ['Uranus','Ice giant',51118,86.8,8.7,2867,30688,-17.24,-195,'Hydrogen, helium and methane','Includes Titania, Oberon and Miranda','9dcac9',1.23,41,97.77,'uranus'],
 ['Neptune','Ice giant',49528,102,11,4515,60182,16.11,-200,'Hydrogen, helium and methane','Includes Triton and Nereid','638abd',1.2,48,28.32,'neptune']
];
const stories = [
  ["sun/facts/", "Sunlight takes about eight minutes to reach Earth.", "The Sun holds more than 99% of the solar system’s mass."],
  ["mercury/facts/", "From one sunrise to the next, about 176 Earth days pass. That’s roughly two Mercury years.", "Mercury is closest to the Sun, but Venus gets hotter."],
  ["venus/venus-facts/", "Venus takes longer to spin once than it takes to go around the Sun.", "The Sun would rise in the west and set in the east."],
  ["earth/facts/", "Oceans cover about 71% of Earth’s surface.", "Earth is the only world where we’ve found life so far."],
  ["mars/facts/", "Mars is home to Olympus Mons, the largest volcano in the solar system.", "Mars has two small moons. One of them, Phobos, races around Mars three times a day."],
  ["jupiter/jupiter-facts/", "Jupiter spins once in less than ten hours.", "Its moon Ganymede is bigger than the planet Mercury."],
  ["saturn/facts/", "Saturn’s rings are made mostly of water ice, in pieces ranging from tiny grains to chunks as big as mountains.", "Saturn spins once in about 10.7 hours."],
  ["uranus/facts/", "Uranus rolls around the Sun tipped almost onto its side.", "Uranus has rings too. Most are so dark and narrow that they’re hard to spot."],
  ["neptune/neptune-facts/", "Winds on Neptune can whip past 1,200 miles per hour (about 1,900 km/h).", "One trip around the Sun takes about 165 Earth years."],
];

export const planets = records.map(([name,type,diameter,mass,gravity,distance,period,rotation,temp,air,moons,color,radius,orbit,tilt,texture], index) => ({
  name,type,diameter,mass,gravity,distance,period,rotation,temp,air,moons,color:'#'+color,radius,orbit,tilt,texture,
  factsUrl:'https://science.nasa.gov/'+stories[index][0],
  facts:stories[index].slice(1)
}));


export const EARTH_INDEX = planets.findIndex(planet => planet.name === 'Earth');
export const SATURN_INDEX = planets.findIndex(planet => planet.name === 'Saturn');
