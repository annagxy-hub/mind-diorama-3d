/**
 * Visual-First English Space Science Quiz Bank (for #BuildHybridAI 2026 International Edition).
 * Every option includes a crisp visual icon + short scannable label so kids play visually with minimal reading!
 */

const RAW_BANK = {
  earth: [
    ['How much of Earth is covered by oceans?', [
      { icon: '🏜️', label: 'About 30%' },
      { icon: '🌊', label: 'About 71%' },
      { icon: '🧊', label: 'About 95%' },
    ], 1, 'Over 71% of Earth is liquid ocean—our Blue Marble!'],
    ['Which gas makes up 78% of Earth’s air?', [
      { icon: '💨', label: 'Nitrogen' },
      { icon: '🫧', label: 'Oxygen' },
      { icon: '☁️', label: 'Helium' },
    ], 0, 'Earth’s air is 78% nitrogen and 21% oxygen.'],
    ['What creates Earth’s magnetic shield?', [
      { icon: '🧲', label: 'Swirling Liquid Iron Core' },
      { icon: '🌧️', label: 'Rain Clouds' },
      { icon: '🏔️', label: 'Tall Mountains' },
    ], 0, 'Molten iron spinning in the outer core acts like a giant dynamo!'],
    ['Why is Earth’s inner core solid at 5,500°C?', [
      { icon: '💎', label: 'Crushing Pressure' },
      { icon: '❄️', label: 'Ice Cooling' },
      { icon: '🌬️', label: 'Space Wind' },
    ], 0, '3.6 million atmospheres of pressure lock iron atoms solid!'],
    ['Where do most shooting stars burn up?', [
      { icon: '🌠', label: 'Upper Atmosphere' },
      { icon: '🌊', label: 'Deep Ocean' },
      { icon: '🌋', label: 'Magma Mantle' },
    ], 0, 'Friction in the mesosphere lights up meteors as shooting stars!'],
    ['What pulls Earth’s ocean tides?', [
      { icon: '🌕', label: 'The Moon' },
      { icon: '🪐', label: 'Saturn' },
      { icon: '☄️', label: 'Comets' },
    ], 0, 'The Moon’s gravity gently pulls our oceans into high and low tides.'],
    ['How fast do Earth’s continents drift?', [
      { icon: '💅', label: 'Like Fingernails Growing' },
      { icon: '🏎️', label: 'Like Race Cars' },
      { icon: '🛑', label: 'Never Move' },
    ], 0, 'Tectonic plates creep a few centimeters every year!'],
    ['What causes Earth’s four seasons?', [
      { icon: '🌍', label: '23.5° Axial Tilt' },
      { icon: '☁️', label: 'Cloud Thickness' },
      { icon: '🌕', label: 'Moon Phases' },
    ], 0, 'Earth’s tilt changes sunlight angles across the year.'],
    ['How long does sunlight take to reach Earth?', [
      { icon: '☀️', label: '~8 Minutes' },
      { icon: '⏳', label: '~8 Hours' },
      { icon: '📅', label: '~8 Days' },
    ], 0, 'At 300,000 km/s, sunlight takes ~8 minutes 20 seconds!'],
    ['Which layer makes up 84% of Earth’s volume?', [
      { icon: '🌋', label: 'Silicate Mantle' },
      { icon: '☁️', label: 'Atmosphere' },
      { icon: '🏔️', label: 'Thin Crust' },
    ], 0, 'The 2,900 km-thick mantle is Earth’s largest layer!'],
    ['How do scientists map Earth’s hidden core?', [
      { icon: '📡', label: 'Seismic Waves' },
      { icon: '⛏️', label: 'Giant Drills' },
      { icon: '🔭', label: 'Telescopes' },
    ], 0, 'Earthquake waves act like an ultrasound scan of Earth’s interior!'],
    ['What lights up glowing polar auroras?', [
      { icon: '✨', label: 'Solar Wind + Magnetism' },
      { icon: '🌋', label: 'Volcano Smoke' },
      { icon: '🌊', label: 'Ocean Waves' },
    ], 0, 'Charged solar particles dance along Earth’s magnetic field lines!'],
  ],

  saturn: [
    ['What are Saturn’s bright rings made of?', [
      { icon: '🧊', label: 'Pure Water Ice' },
      { icon: '🔥', label: 'Glowing Lava' },
      { icon: '🪙', label: 'Gold Dust' },
    ], 0, '99.9% sparkling water ice chunks—from pebbles to boulders!'],
    ['What shape is Saturn’s North Pole storm?', [
      { icon: '⬡', label: 'Giant Hexagon' },
      { icon: '🔺', label: 'Triangle' },
      { icon: '🟦', label: 'Square' },
    ], 0, 'A six-sided jet stream wider than two Earths!'],
    ['What happens if you put Saturn in a giant ocean?', [
      { icon: '🛁', label: 'It Would Float!' },
      { icon: '⚓', label: 'Sinks Like Iron' },
      { icon: '🧊', label: 'Freezes Solid' },
    ], 0, 'Saturn’s average density is lower than liquid water!'],
    ['How thick are Saturn’s 282,000 km-wide rings?', [
      { icon: '📄', label: 'Only 10–30 Meters' },
      { icon: '🏔️', label: '1,000 Kilometers' },
      { icon: '🌍', label: 'Wide as Earth' },
    ], 0, 'Proportionally thinner than a sheet of paper!'],
    ['What does deep pressure turn hydrogen into?', [
      { icon: '⚡', label: 'Liquid Electric Metal' },
      { icon: '☁️', label: 'Cotton Candy' },
      { icon: '🪨', label: 'Sandstone' },
    ], 0, 'Liquid metallic hydrogen powers Saturn’s huge magnetic field!'],
    ['What is Saturn’s largest moon called?', [
      { icon: '🟠', label: 'Titan' },
      { icon: '🌕', label: 'The Moon' },
      { icon: '🔴', label: 'Mars' },
    ], 0, 'Titan has thick orange skies and liquid methane lakes!'],
    ['Which icy Saturn moon sprays space geysers?', [
      { icon: '💦', label: 'Enceladus' },
      { icon: '☄️', label: 'Halley' },
      { icon: '🪨', label: 'Phobos' },
    ], 0, 'Enceladus shoots water plumes from a warm ocean beneath its ice!'],
    ['How long is one day (spin) on Saturn?', [
      { icon: '⏱️', label: '~10.7 Hours' },
      { icon: '🗓️', label: '30 Days' },
      { icon: '🕒', label: '24 Hours' },
    ], 0, 'Saturn spins so fast its equator bulges outward!'],
    ['Which spacecraft orbited Saturn for 13 years?', [
      { icon: '🛰️', label: 'Cassini' },
      { icon: '🚀', label: 'Apollo 11' },
      { icon: '🤖', label: 'Curiosity' },
    ], 0, 'Cassini revealed the secrets of Saturn’s rings and moons (2004–2017)!'],
    ['Can astronauts stand on Saturn’s surface?', [
      { icon: '💨', label: 'No Solid Ground' },
      { icon: '🏖️', label: 'Sandy Beaches' },
      { icon: '🌲', label: 'Pine Forests' },
    ], 0, 'Saturn is a gas giant whose clouds blend into liquid hydrogen.'],
  ],

  moon: [
    ['Why do Apollo footprints stay for millions of years?', [
      { icon: '🌬️', label: 'No Wind or Rain' },
      { icon: '🧴', label: 'Super Glue' },
      { icon: '🧱', label: 'Wet Cement' },
    ], 0, 'The Moon has no atmosphere or weather to erase footprints!'],
    ['What formed the dark flat "Maria" plains?', [
      { icon: '🌋', label: 'Ancient Lava Floods' },
      { icon: '🌊', label: 'Blue Oceans' },
      { icon: '🌲', label: 'Forest Shadows' },
    ], 0, 'Ancient volcanic basalt lava filled giant impact basins!'],
    ['Can someone hear you shout on the Moon?', [
      { icon: '🔇', label: 'No—Total Silence' },
      { icon: '🔊', label: 'Super Loud' },
      { icon: '🎵', label: 'Musical Echo' },
    ], 0, 'Sound needs air to travel, and the Moon is in vacuum!'],
    ['How strong is gravity on the Moon?', [
      { icon: '🦘', label: '1/6th of Earth' },
      { icon: '🏋️', label: '3× Stronger' },
      { icon: '⚖️', label: 'Exact Same' },
    ], 0, 'You could jump 6 times higher like a space superhero!'],
    ['What hides in dark lunar polar craters?', [
      { icon: '🧊', label: 'Frozen Water Ice' },
      { icon: '🌴', label: 'Palm Trees' },
      { icon: '🐟', label: 'Ocean Fish' },
    ], 0, 'Polar water ice could give future lunar bases water and rocket fuel!'],
    ['What triggers deep "moonquakes"?', [
      { icon: '🌍', label: 'Earth’s Gravity Pull' },
      { icon: '⛈️', label: 'Thunderstorms' },
      { icon: '🌊', label: 'Ocean Waves' },
    ], 0, 'Earth’s tidal pull gently flexes the Moon’s rocky mantle every 27 days.'],
    ['What color is the daytime sky on the Moon?', [
      { icon: '🌌', label: 'Pitch Black' },
      { icon: '🌤️', label: 'Sky Blue' },
      { icon: '🌸', label: 'Bright Pink' },
    ], 0, 'Without air to scatter sunlight, the lunar sky is always black!'],
    ['When did humans first walk on the Moon?', [
      { icon: '👨‍🚀', label: '1969 (Apollo 11)' },
      { icon: '🎩', label: '1910' },
      { icon: '📱', label: '2015' },
    ], 0, 'Neil Armstrong & Buzz Aldrin landed on July 20, 1969!'],
    ['How fast is the Moon drifting away from Earth?', [
      { icon: '📏', label: '~3.8 cm / Year' },
      { icon: '🚀', label: '100 km / Year' },
      { icon: '🧲', label: 'Moving Closer' },
    ], 0, 'Laser mirrors left by Apollo measure a ~3.8 cm yearly drift!'],
    ['Why does the Moon shine at night?', [
      { icon: '☀️', label: 'Reflects Sunlight' },
      { icon: '💡', label: 'Giant Lightbulb' },
      { icon: '🔥', label: 'Burning Surface' },
    ], 0, 'Moonlight is sunlight bouncing off bright lunar highlands!'],
  ],
};

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getShuffledQuizDeck(bodyId) {
  const rows = RAW_BANK[bodyId] || RAW_BANK.earth;
  return shuffleArray(
    rows.map(([q, options, answer, explain]) => ({
      q,
      options, // [{ icon, label }]
      answer,
      explain,
    }))
  );
}
