export const CELESTIAL_BODIES = {
  earth: {
    id: 'earth',
    name: 'Earth',
    subtitle: 'Living Ocean World',
    tagline: 'From vacuum space & swirling clouds down to mountains, oceans, magma & a 5,500°C crystal core.',
    accent: '#38bdf8',
    ambientColor: '#0c2340',
    hasRings: false,
    layers: [
      {
        id: 'exosphere',
        name: 'Exosphere & Space Vacuum',
        shortName: 'Space Vacuum',
        altitude: '600 – 10,000 km',
        temp: '-270°C to 1,200°C',
        radius: 2.55,
        innerRadius: 2.38,
        color: '#38bdf8',
        emissive: '#0ea5e9',
        opacity: 0.16,
        explodeOffset: [1.35, 0.95, 0.85],
        textureType: 'exosphere',
        particleColor: '#7dd3fc',
        summary: 'The razor-thin frontier where Earth fades into the vacuum of space. Satellites orbit here and solar wind sparks auroras.',
        kidSummary: 'This is the doorway to outer space! There is almost no air here, so astronauts float and satellites zoom around Earth like tiny glowing fireflies.',
        facts: [
          'Air molecules are so far apart they can travel hundreds of kilometers without bumping.',
          'The International Space Station orbits just below this zone at ~400 km.',
          'Earth’s magnetic field deflects harmful solar radiation here.'
        ],
        quiz: {
          q: 'Why can satellites orbit in the exosphere without burning up?',
          options: ['There is almost no air friction', 'Gravity disappears completely', 'The exosphere is made of ice'],
          answer: 0
        }
      },
      {
        id: 'atmosphere',
        name: 'Atmosphere & Cloud Deck',
        shortName: 'Atmosphere',
        altitude: '0 – 120 km',
        temp: '-55°C to 20°C',
        radius: 2.26,
        innerRadius: 2.12,
        color: '#e0f2fe',
        emissive: '#38bdf8',
        opacity: 0.42,
        explodeOffset: [0.95, 0.62, 0.58],
        textureType: 'clouds',
        particleColor: '#ffffff',
        summary: 'A protective blanket of nitrogen, oxygen, and swirling water-vapor clouds that shields life from UV rays and drives weather.',
        kidSummary: 'Earth’s giant cozy blanket of air and fluffy clouds! It gives us air to breathe, makes rain and snow, and blocks harsh sunbeams.',
        facts: [
          '78% nitrogen and 21% oxygen—perfect for breathing.',
          'The ozone layer absorbs over 97% of the Sun’s harsh UV light.',
          'Most meteors burn up as shooting stars in the mesosphere.'
        ],
        quiz: {
          q: 'Which gas makes up the largest share (78%) of Earth’s atmosphere?',
          options: ['Oxygen', 'Nitrogen', 'Carbon Dioxide'],
          answer: 1
        }
      },
      {
        id: 'crust',
        name: 'Oceans, Mountains & Crust',
        shortName: 'Surface & Crust',
        altitude: '0 to -70 km',
        temp: '-40°C to 400°C',
        radius: 2.02,
        innerRadius: 1.84,
        color: '#2563eb',
        emissive: '#064e3b',
        opacity: 1.0,
        explodeOffset: [0.55, 0.34, 0.34],
        textureType: 'earth-surface',
        particleColor: '#34d399',
        summary: 'Earth’s thin rocky skin—71% deep sapphire oceans and towering mountain chains carved by shifting tectonic plates.',
        kidSummary: 'This is where we live! It has deep blue oceans, tall snowy mountains, green forests, and giant puzzle-piece plates that slowly drift.',
        facts: [
          'Oceanic crust is only 5–10 km thick, while mountain roots reach 70 km deep.',
          'Mount Everest rises 8.85 km above sea level; the Mariana Trench plunges 11 km below.',
          'Tectonic plates move about as fast as your fingernails grow.'
        ],
        quiz: {
          q: 'How much of Earth’s surface is covered by liquid oceans?',
          options: ['About 30%', 'About 71%', 'About 95%'],
          answer: 1
        }
      },
      {
        id: 'mantle',
        name: 'Silicate Mantle',
        shortName: 'Mantle',
        altitude: '-70 to -2,900 km',
        temp: '1,000°C to 3,700°C',
        radius: 1.72,
        innerRadius: 1.15,
        color: '#ea580c',
        emissive: '#9a3412',
        opacity: 1.0,
        explodeOffset: [0.16, 0.08, 0.1],
        textureType: 'magma',
        particleColor: '#fb923c',
        summary: 'A colossal 2,900 km layer of super-hot, slowly churning silicate rock that drives volcanoes and continental drift.',
        kidSummary: 'A super-thick layer of glowing hot rock that flows very slowly like warm taffy—it pushes the continents around and feeds volcanoes!',
        facts: [
          'Makes up 84% of Earth’s total volume.',
          'Slow convection currents take millions of years to complete one loop.',
          'Extreme pressure turns ordinary minerals into ultra-dense bridgmanite.'
        ],
        quiz: {
          q: 'What percentage of Earth’s volume is made up by the mantle?',
          options: ['About 15%', 'About 50%', 'About 84%'],
          answer: 2
        }
      },
      {
        id: 'outer-core',
        name: 'Liquid Iron Outer Core',
        shortName: 'Outer Core',
        altitude: '-2,900 to -5,150 km',
        temp: '4,000°C to 5,000°C',
        radius: 1.04,
        innerRadius: 0.62,
        color: '#f59e0b',
        emissive: '#d97706',
        opacity: 1.0,
        explodeOffset: [-0.18, -0.1, -0.08],
        textureType: 'liquid-metal',
        particleColor: '#fcd34d',
        summary: 'A swirling ocean of molten iron and nickel. Its electric currents act like a giant dynamo generating Earth’s magnetic shield.',
        kidSummary: 'A spinning sea of melted glowing metal! As it swirls, it creates an invisible force field around Earth that protects us from space storms.',
        facts: [
          'Flows as easily as liquid water despite immense pressure.',
          'Generates the geomagnetic field that makes compasses point north.',
          'Without this layer, solar wind would strip away our atmosphere.'
        ],
        quiz: {
          q: 'What invisible shield does the swirling liquid outer core create?',
          options: ['Earth’s magnetic field', 'The ozone layer', 'Ocean tides'],
          answer: 0
        }
      },
      {
        id: 'inner-core',
        name: 'Solid Crystal Inner Core',
        shortName: 'Inner Core',
        altitude: '-5,150 to -6,371 km',
        temp: '5,400°C – 5,700°C',
        radius: 0.54,
        innerRadius: 0.0,
        color: '#fef08a',
        emissive: '#fde047',
        opacity: 1.0,
        explodeOffset: [-0.45, -0.22, -0.2],
        textureType: 'core',
        particleColor: '#fef9c3',
        summary: 'As hot as the surface of the Sun, yet crushed into a solid iron-nickel crystal sphere by 3.6 million atmospheres of pressure.',
        kidSummary: 'A blazing golden metal ball at the very heart of Earth! Even though it is as hot as the Sun’s surface, the weight above squeezes it solid.',
        facts: [
          'About 70% the size of the Moon.',
          'Grows by roughly 1 millimeter per year as the outer core slowly crystallizes.',
          'Pressure is 3.6 million times atmospheric pressure at sea level.'
        ],
        quiz: {
          q: 'Why is Earth’s inner core solid even though it is hotter than 5,400°C?',
          options: ['It is made of diamond', 'Crushing pressure keeps the iron atoms locked solid', 'Cold water cools it down'],
          answer: 1
        }
      }
    ]
  },

  saturn: {
    id: 'saturn',
    name: 'Saturn',
    subtitle: 'Jewel of the Solar System',
    tagline: 'Slice open the iconic icy rings, hexagonal polar storm, liquid hydrogen ocean & metallic plasma core.',
    accent: '#f59e0b',
    ambientColor: '#261a08',
    hasRings: true,
    layers: [
      {
        id: 'rings',
        name: 'Icy Ring System (A, B, C & Cassini)',
        shortName: 'Ice Rings',
        altitude: '7,000 – 80,000 km above equator',
        temp: '-180°C',
        radius: 3.9,
        innerRadius: 2.55,
        isRingLayer: true,
        color: '#fde68a',
        emissive: '#b45309',
        opacity: 0.92,
        explodeOffset: [0, 0.72, 0.45],
        textureType: 'saturn-rings',
        particleColor: '#fef3c7',
        summary: 'Billions of sparkling water-ice chunks—from dust grains to house-sized boulders—orbiting in razor-thin concentric bands.',
        kidSummary: 'A giant sparkling racetrack made of billions of floating snowballs and ice boulders! Even though it stretches wider than Earth to the Moon, it is super thin.',
        facts: [
          'Spans 282,000 km across, yet averages only 10 to 30 meters thick!',
          '99.9% pure water ice, making the rings brilliantly reflective.',
          'The dark Cassini Division is carved out by the gravity of Saturn’s moon Mimas.'
        ],
        quiz: {
          q: 'What are Saturn’s famous rings mostly made of?',
          options: ['Glowing lava rocks', 'Pure water ice chunks', 'Solid gold dust'],
          answer: 1
        }
      },
      {
        id: 'atmosphere',
        name: 'Golden Ammonia Clouds & Jet Streams',
        shortName: 'Cloud Bands',
        altitude: 'Outer 1,000 km',
        temp: '-178°C to -130°C',
        radius: 2.18,
        innerRadius: 1.98,
        color: '#e6c280',
        emissive: '#92400e',
        opacity: 0.96,
        explodeOffset: [0.9, 0.52, 0.5],
        textureType: 'saturn-surface',
        particleColor: '#fde68a',
        summary: 'Silky golden bands of ammonia ice crystals whipped by 1,800 km/h supersonic winds and crowned by a giant six-sided polar vortex.',
        kidSummary: 'Golden striped clouds racing faster than any jet plane on Earth! At the North Pole, the wind forms a giant six-sided hexagon storm.',
        facts: [
          'Equatorial winds reach 1,800 km/h—5× faster than Earth’s strongest hurricanes.',
          'Saturn’s North Pole hosts a permanent hexagon-shaped jet stream wider than two Earths.',
          'Saturn has no solid ground to stand on.'
        ],
        quiz: {
          q: 'What unusual geometric shape is the giant storm at Saturn’s North Pole?',
          options: ['A triangle', 'A six-sided hexagon', 'A perfect square'],
          answer: 1
        }
      },
      {
        id: 'molecular-hydrogen',
        name: 'Liquid Molecular Hydrogen Ocean',
        shortName: 'Liquid Hydrogen',
        altitude: '-1,000 to -30,000 km',
        temp: '100°C to 5,000°C',
        radius: 1.86,
        innerRadius: 1.32,
        color: '#d97706',
        emissive: '#78350f',
        opacity: 1.0,
        explodeOffset: [0.42, 0.22, 0.24],
        textureType: 'gas-ocean',
        particleColor: '#fbbf24',
        summary: 'Immense pressure squeezes hydrogen gas seamlessly into a vast, super-dense, hot liquid ocean with no distinct surface.',
        kidSummary: 'Deeper inside Saturn, the air gets squished so hard it turns into a giant warm ocean made of liquid hydrogen!',
        facts: [
          'There is no sharp boundary between gas clouds and liquid hydrogen.',
          'Saturn’s average density is lower than liquid water—it would float in a giant bathtub!',
          'Helium raindrops may actually fall through deeper parts of this layer.'
        ],
        quiz: {
          q: 'Which planet is less dense than water and could theoretically float in a giant ocean?',
          options: ['Earth', 'Saturn', 'The Moon'],
          answer: 1
        }
      },
      {
        id: 'metallic-hydrogen',
        name: 'Liquid Metallic Hydrogen',
        shortName: 'Metallic Plasma',
        altitude: '-30,000 to -48,000 km',
        temp: '6,000°C to 9,000°C',
        radius: 1.22,
        innerRadius: 0.68,
        color: '#38bdf8',
        emissive: '#0284c7',
        opacity: 1.0,
        explodeOffset: [-0.08, -0.05, -0.05],
        textureType: 'metallic-plasma',
        particleColor: '#7dd3fc',
        summary: 'Under millions of atmospheres, hydrogen atoms lose their electrons and behave like liquid electric metal, powering Saturn’s magnetosphere.',
        kidSummary: 'Pressure here is so extreme that gas turns into shiny, electric liquid metal! It crackles with energy and powers Saturn’s giant magnetic field.',
        facts: [
          'Conducts electricity like liquid mercury.',
          'Creates Saturn’s remarkably symmetrical magnetic field.',
          'Scientists can only recreate this state for nanoseconds in laser labs on Earth.'
        ],
        quiz: {
          q: 'How does hydrogen behave under Saturn’s crushing deep-interior pressure?',
          options: ['It freezes into snow', 'It becomes an electrically conductive liquid metal', 'It turns into wood'],
          answer: 1
        }
      },
      {
        id: 'core',
        name: 'Diffuse Rocky-Ice Core',
        shortName: 'Rocky-Ice Core',
        altitude: 'Center (radius ~12,000 km)',
        temp: '11,700°C',
        radius: 0.58,
        innerRadius: 0.0,
        color: '#c084fc',
        emissive: '#9333ea',
        opacity: 1.0,
        explodeOffset: [-0.46, -0.24, -0.22],
        textureType: 'core-violet',
        particleColor: '#e9d5ff',
        summary: 'A super-compressed, fuzzy blend of silicate rock, iron, and exotic high-pressure ice weighing 15–20 times the mass of Earth.',
        kidSummary: 'Hidden deep in the middle is a super-heavy glowing ball of rock, metal, and weird hot ice—weighing nearly 20 Earths!',
        facts: [
          'Cassini ring seismology revealed the core is "fuzzy" and partially mixed with hydrogen.',
          'Radiates more than twice as much heat into space as Saturn receives from the Sun.',
          'Temperatures reach ~11,700°C—twice as hot as the Sun’s surface.'
        ],
        quiz: {
          q: 'Roughly how many Earth masses does Saturn’s deep core contain?',
          options: ['Less than 1 Earth', 'About 15–20 Earths', '1,000 Earths'],
          answer: 1
        }
      }
    ]
  },

  moon: {
    id: 'moon',
    name: 'The Moon',
    subtitle: 'Ancient Cratered World',
    tagline: 'Peel back the lunar vacuum, ancient impact craters & dark basalt seas down to its glowing iron heart.',
    accent: '#94a3b8',
    ambientColor: '#111827',
    hasRings: false,
    layers: [
      {
        id: 'exosphere',
        name: 'Lunar Exosphere & Vacuum',
        shortName: 'Lunar Vacuum',
        altitude: '0 – 100 km',
        temp: '-173°C to 127°C',
        radius: 2.38,
        innerRadius: 2.22,
        color: '#94a3b8',
        emissive: '#475569',
        opacity: 0.14,
        explodeOffset: [1.15, 0.8, 0.72],
        textureType: 'exosphere',
        particleColor: '#cbd5e1',
        summary: 'A near-perfect vacuum containing trace helium, neon, and electrostatically levitated moon dust—with zero wind or sound.',
        kidSummary: 'The Moon has almost no air at all! That’s why the sky is pitch black even at noon, sound can’t travel, and astronaut footprints stay forever.',
        facts: [
          'Apollo footprints from 1969 will remain undisturbed for millions of years.',
          'Without air to trap heat, temperatures swing 300°C between day and night.',
          'Sunlit moon dust can become electrically charged and float above the ground.'
        ],
        quiz: {
          q: 'Why will Apollo astronaut footprints stay on the Moon for millions of years?',
          options: ['The Moon has no wind or rain to erase them', 'They were glued down', 'The Moon is made of wet cement'],
          answer: 0
        }
      },
      {
        id: 'crust',
        name: 'Craters, Highlands & Lunar Maria',
        shortName: 'Cratered Crust',
        altitude: '0 to -50 km',
        temp: '-173°C to 127°C',
        radius: 2.04,
        innerRadius: 1.86,
        color: '#cbd5e1',
        emissive: '#334155',
        opacity: 1.0,
        explodeOffset: [0.68, 0.42, 0.4],
        textureType: 'moon-surface',
        particleColor: '#e2e8f0',
        summary: 'Ancient bright anorthosite highlands scarred by billions of years of asteroid impacts, beside dark basaltic plains called Maria ("seas").',
        kidSummary: 'Covered in powdery grey dust, giant bowl-shaped craters from space rocks, and huge dark flat plains that ancient lava filled long ago!',
        facts: [
          'The far-side crust is significantly thicker than the Earth-facing near side.',
          'The South Pole–Aitken Basin is one of the largest impact craters in the Solar System (2,500 km wide).',
          'Water ice hides in permanently shadowed craters at the lunar poles.'
        ],
        quiz: {
          q: 'What formed the dark flat plains ("Maria") visible on the Moon from Earth?',
          options: ['Ancient liquid water oceans', 'Ancient volcanic lava floods', 'Giant forest shadows'],
          answer: 1
        }
      },
      {
        id: 'mantle',
        name: 'Rigid Lunar Mantle',
        shortName: 'Lunar Mantle',
        altitude: '-50 to -1,250 km',
        temp: '500°C to 1,200°C',
        radius: 1.74,
        innerRadius: 1.08,
        color: '#78716c',
        emissive: '#44403c',
        opacity: 1.0,
        explodeOffset: [0.22, 0.12, 0.12],
        textureType: 'lunar-mantle',
        particleColor: '#a8a29e',
        summary: 'Dense olivine and pyroxene rock crystallized from a global magma ocean 4.5 billion years ago. Deep moonquakes rumble here.',
        kidSummary: 'A thick shell of dense ancient rock. Earth’s gravity tugs on it, causing gentle "moonquakes" deep underground!',
        facts: [
          'Mostly cooled and rigid, unlike Earth’s actively churning mantle.',
          'Deep moonquakes occur ~700 km below the surface every 27 days due to Earth’s tidal pull.',
          'Rich in magnesium and iron silicates.'
        ],
        quiz: {
          q: 'What triggers deep moonquakes inside the Moon’s mantle?',
          options: ['Earth’s gravitational tidal pull', 'Ocean waves', 'Heavy rainfall'],
          answer: 0
        }
      },
      {
        id: 'partial-melt',
        name: 'Partially Molten Transition Zone',
        shortName: 'Molten Zone',
        altitude: '-1,250 to -1,400 km',
        temp: '1,300°C to 1,450°C',
        radius: 0.96,
        innerRadius: 0.64,
        color: '#ea580c',
        emissive: '#c2410c',
        opacity: 1.0,
        explodeOffset: [-0.14, -0.08, -0.08],
        textureType: 'magma',
        particleColor: '#fb923c',
        summary: 'A glowing semi-molten boundary discovered by Apollo seismic stations, cushioning the transition to the metallic lunar core.',
        kidSummary: 'A warm, glowing ring of slushy melted rock deep near the Moon’s center—discovered by listening to moonquake echoes!',
        facts: [
          'Absorbs certain seismic waves, proving it is partly liquid.',
          'Contains 10–30% molten silicate magma.',
          'Helps explain how the Moon’s interior slowly loses heat.'
        ],
        quiz: {
          q: 'How did scientists discover the Moon’s deep partially molten layer?',
          options: ['By digging a 1,200 km hole', 'By measuring Apollo moonquake seismic waves', 'By using a submarine'],
          answer: 1
        }
      },
      {
        id: 'core',
        name: 'Metallic Iron Core',
        shortName: 'Iron Core',
        altitude: '-1,400 to -1,737 km',
        temp: '1,500°C',
        radius: 0.52,
        innerRadius: 0.0,
        color: '#f59e0b',
        emissive: '#f97316',
        opacity: 1.0,
        explodeOffset: [-0.44, -0.22, -0.2],
        textureType: 'core',
        particleColor: '#fde047',
        summary: 'A surprisingly compact iron-nickel core (just ~20% of the Moon’s radius) with a thin liquid outer shell and solid inner heart.',
        kidSummary: 'A small, glowing iron heart at the very center of the Moon! Billions of years ago it even powered a magnetic field.',
        facts: [
          'Only ~330 km in radius—proportionally much smaller than Earth’s core.',
          'Supports the Giant Impact theory: the Moon formed mostly from Earth’s rocky mantle debris.',
          'Solid inner core is ~240 km wide surrounded by a ~90 km fluid iron layer.'
        ],
        quiz: {
          q: 'Why is the Moon’s iron core proportionally much smaller than Earth’s?',
          options: ['It formed mostly from rocky outer debris after a giant collision', 'Iron floats away in space', 'Asteroids stole the iron'],
          answer: 0
        }
      }
    ]
  }
};
