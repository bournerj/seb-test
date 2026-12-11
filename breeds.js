// Cat breeds by country of origin.
// map: the country name as it appears in the world map data (highlighted on the map).
// pin: [longitude, latitude] where the cat marker sits.
// fur / eye: colours used to draw the little cat portrait in the breed card.
const COUNTRIES = [
  { id: 'us', name: 'United States', map: 'United States of America', pin: [-98, 39] },
  { id: 'ca', name: 'Canada', map: 'Canada', pin: [-79.4, 46] },
  { id: 'br', name: 'Brazil', map: 'Brazil', pin: [-50, -11] },
  { id: 'gb', name: 'United Kingdom', map: 'United Kingdom', pin: [-2, 53.5] },
  { id: 'fr', name: 'France', map: 'France', pin: [2.4, 46.6] },
  { id: 'de', name: 'Germany', map: 'Germany', pin: [10.4, 51.2] },
  { id: 'no', name: 'Norway', map: 'Norway', pin: [9, 61.5] },
  { id: 'gr', name: 'Greece', map: 'Greece', pin: [24.9, 37.1] },
  { id: 'ua', name: 'Ukraine', map: 'Ukraine', pin: [31.2, 49] },
  { id: 'ru', name: 'Russia', map: 'Russia', pin: [40.5, 60] },
  { id: 'tr', name: 'Turkey', map: 'Turkey', pin: [35, 39] },
  { id: 'eg', name: 'Egypt', map: 'Egypt', pin: [30.5, 26.5] },
  { id: 'et', name: 'Ethiopia', map: 'Ethiopia', pin: [39.5, 9] },
  { id: 'ke', name: 'Kenya', map: 'Kenya', pin: [39.8, -3.3] },
  { id: 'ir', name: 'Iran', map: 'Iran', pin: [53.7, 32.5] },
  { id: 'ae', name: 'United Arab Emirates', map: 'United Arab Emirates', pin: [54.4, 24] },
  { id: 'mm', name: 'Myanmar', map: 'Myanmar', pin: [96, 21.5] },
  { id: 'th', name: 'Thailand', map: 'Thailand', pin: [101, 15.5] },
  { id: 'cn', name: 'China', map: 'China', pin: [104, 34] },
  { id: 'jp', name: 'Japan', map: 'Japan', pin: [138.5, 36.5] },
  { id: 'sg', name: 'Singapore', map: null, pin: [103.8, 1.35] },
  { id: 'au', name: 'Australia', map: 'Australia', pin: [146, -33] },
];

const BREEDS = [
  // United States
  { name: 'Maine Coon', c: 'us', where: 'Maine', coat: 'Long, shaggy, water-resistant', weight: '4.5–8+ kg', life: '12–15 years',
    temper: ['Gentle', 'Sociable', 'Playful'], fur: '#8a5a33', eye: '#c9a227',
    about: 'One of the largest domestic breeds, built for harsh New England winters with tufted ears, snowshoe paws and a huge bushy tail. It is the official state cat of Maine.' },
  { name: 'Ragdoll', c: 'us', where: 'Riverside, California', coat: 'Semi-long, colourpoint', weight: '4.5–9 kg', life: '12–17 years',
    temper: ['Docile', 'Affectionate', 'Relaxed'], fur: '#e9dfd0', eye: '#3a7bd5', points: '#6b5a4e',
    about: 'Developed in the 1960s by breeder Ann Baker. Named for its habit of going limp and floppy when picked up. Always has blue eyes.' },
  { name: 'American Shorthair', c: 'us', where: 'United States', coat: 'Short, dense', weight: '3.5–7 kg', life: '15–20 years',
    temper: ['Easygoing', 'Adaptable', 'Friendly'], fur: '#a7a29a', eye: '#c9a227', stripes: true,
    about: 'Descended from working cats that sailed with European settlers to keep ships and farms free of rodents. The classic silver tabby is its best-known look.' },
  { name: 'Bengal', c: 'us', where: 'United States', coat: 'Short, spotted or marbled, pelt-like', weight: '3.5–7 kg', life: '12–16 years',
    temper: ['Energetic', 'Curious', 'Vocal'], fur: '#d49a4a', eye: '#7aa53a', spots: true,
    about: 'A hybrid of domestic cats and the wild Asian leopard cat, bred for a miniature-leopard look. Very active, and many enjoy playing with water.' },
  { name: 'Bombay', c: 'us', where: 'Louisville, Kentucky', coat: 'Short, glossy black', weight: '3–5 kg', life: '12–16 years',
    temper: ['Affectionate', 'Social', 'Playful'], fur: '#1c1c1e', eye: '#d98b1a',
    about: 'Created in the 1950s by crossing Burmese with black American Shorthairs to make a "mini panther". Jet-black coat with copper eyes.' },
  { name: 'American Curl', c: 'us', where: 'Lakewood, California', coat: 'Short or long', weight: '2.5–4.5 kg', life: '12–16 years',
    temper: ['Curious', 'People-oriented', 'Playful'], fur: '#cfc6b8', eye: '#c9a227', curl: true,
    about: 'Every American Curl traces back to Shulamith, a stray with backward-curling ears found in 1981. Kittens are born with straight ears that curl within days.' },
  { name: 'Exotic Shorthair', c: 'us', where: 'United States', coat: 'Short, thick, plush', weight: '3–6 kg', life: '12–15 years',
    temper: ['Calm', 'Affectionate', 'Quiet'], fur: '#d7a15e', eye: '#d98b1a', flat: true,
    about: 'Essentially a Persian with a short coat, made by crossing Persians with American Shorthairs. Nicknamed "the lazy man\'s Persian" for its easy grooming.' },

  // Canada
  { name: 'Sphynx', c: 'ca', where: 'Toronto', coat: 'Hairless (fine peach-fuzz down)', weight: '3–5 kg', life: '8–14 years',
    temper: ['Energetic', 'Attention-loving', 'Clownish'], fur: '#e8b9a5', eye: '#7aa53a', bald: true,
    about: 'Began with a natural hairless mutation in a kitten born in Toronto in 1966. Feels warm and suede-like, and needs regular baths because skin oils are not absorbed by fur.' },

  // Brazil
  { name: 'Brazilian Shorthair', c: 'br', where: 'Brazil', coat: 'Short, sleek, close-lying', weight: '3–5 kg', life: '14–20 years',
    temper: ['Friendly', 'Active', 'Curious'], fur: '#7d756b', eye: '#7aa53a', stripes: true,
    about: 'Developed from the native street cats of Brazil, and the first Brazilian breed to receive international recognition. Medium-sized and athletic.' },

  // United Kingdom
  { name: 'British Shorthair', c: 'gb', where: 'England', coat: 'Short, very dense, plush', weight: '4–8 kg', life: '12–20 years',
    temper: ['Calm', 'Easygoing', 'Independent'], fur: '#7f8b99', eye: '#d98b1a',
    about: 'One of the oldest English breeds, famous for the "British Blue" with copper eyes and round chubby cheeks. Often said to have inspired the Cheshire Cat.' },
  { name: 'Scottish Fold', c: 'gb', where: 'Perthshire, Scotland', coat: 'Short or long', weight: '3–6 kg', life: '11–15 years',
    temper: ['Sweet', 'Adaptable', 'Quiet'], fur: '#9aa3ad', eye: '#d98b1a', fold: true,
    about: 'Descends from Susie, a barn cat with folded ears found in 1961. The same gene affects cartilage throughout the body, so some registries, including Britain\'s GCCF, do not recognise the breed.' },
  { name: 'Devon Rex', c: 'gb', where: 'Buckfastleigh, Devon', coat: 'Short, soft, wavy', weight: '2.5–4 kg', life: '9–15 years',
    temper: ['Mischievous', 'Playful', 'Clingy'], fur: '#b99a7b', eye: '#c9a227', bigEars: true,
    about: 'Discovered in 1960 in Devon. Known for its pixie face, huge low-set ears and a coat of loose curls. Often described as part cat, part monkey.' },
  { name: 'Cornish Rex', c: 'gb', where: 'Cornwall', coat: 'Short, tight curly waves, no guard hairs', weight: '2.5–4.5 kg', life: '11–15 years',
    temper: ['Active', 'Playful', 'Affectionate'], fur: '#e3e0da', eye: '#c9a227', bigEars: true,
    about: 'Traces to a curly-coated kitten named Kallibunker born on a Cornish farm in 1950. Its slim, arched body makes it look like a greyhound among cats.' },
  { name: 'Manx', c: 'gb', where: 'Isle of Man', coat: 'Short and dense (long-haired version is the Cymric)', weight: '3.5–5.5 kg', life: '8–14 years',
    temper: ['Loyal', 'Intelligent', 'Playful'], fur: '#c27a3a', eye: '#c9a227', stripes: true,
    about: 'From the Isle of Man, a self-governing island in the Irish Sea. A natural mutation makes many Manx tailless or short-tailed. They have strong back legs and a hopping gait.' },

  // France
  { name: 'Chartreux', c: 'fr', where: 'France', coat: 'Short, woolly, blue-grey', weight: '3–7 kg', life: '12–15 years',
    temper: ['Quiet', 'Gentle', 'Observant'], fur: '#7c8794', eye: '#e08a1e',
    about: 'An old French breed with a famous "smile" and copper-to-orange eyes. Legend links it to the Carthusian monks, but its real history is uncertain. Rarely meows.' },

  // Germany
  { name: 'German Rex', c: 'de', where: 'Berlin', coat: 'Short, soft, curly', weight: '3–4.5 kg', life: '12–16 years',
    temper: ['Lively', 'Affectionate', 'Social'], fur: '#5a4e48', eye: '#c9a227',
    about: 'Founded by Lämmchen ("little lamb"), a curly-coated stray adopted in Berlin around 1951. Its curly coat comes from the same gene as the Cornish Rex.' },

  // Norway
  { name: 'Norwegian Forest Cat', c: 'no', where: 'Norway', coat: 'Long, double, water-resistant', weight: '3.5–9 kg', life: '14–16 years',
    temper: ['Friendly', 'Independent', 'Climber'], fur: '#9c8a73', eye: '#7aa53a', stripes: true,
    about: 'The "skogkatt" of Norse folklore, adapted to Scandinavian winters. A skilled climber that can descend trees head-first. It is Norway\'s national cat.' },

  // Greece
  { name: 'Aegean', c: 'gr', where: 'Cyclades islands', coat: 'Semi-long, usually bicolour with white', weight: '3–4.5 kg', life: '12–15 years',
    temper: ['Intelligent', 'Social', 'Lively'], fur: '#f2efe9', eye: '#7aa53a', patch: '#6b6460',
    about: 'A natural breed from the Greek Cycladic islands, where these cats have lived around fishing ports for centuries. Known for liking water and fish.' },

  // Ukraine
  { name: 'Ukrainian Levkoy', c: 'ua', where: 'Ukraine', coat: 'Hairless or near-hairless', weight: '3–5 kg', life: '12–15 years',
    temper: ['Affectionate', 'Intelligent', 'Gentle'], fur: '#b7a9a0', eye: '#7aa53a', bald: true, fold: true,
    about: 'Developed in Ukraine in the early 2000s from Donskoy and Scottish Fold cats. Its hairless body and inward-folded ears give it a dog-like face. Still a rare breed.' },

  // Russia
  { name: 'Russian Blue', c: 'ru', where: 'Arkhangelsk', coat: 'Short, dense, silver-tipped blue', weight: '3–5.5 kg', life: '15–20 years',
    temper: ['Reserved', 'Gentle', 'Loyal'], fur: '#8795a3', eye: '#4caf50',
    about: 'Said to have come from the Russian port of Arkhangelsk and travelled to Britain by ship in the 1800s. Its shimmering silver-blue coat contrasts with vivid green eyes.' },
  { name: 'Siberian', c: 'ru', where: 'Siberia', coat: 'Long, triple-layered', weight: '4–8 kg', life: '11–18 years',
    temper: ['Affectionate', 'Fearless', 'Playful'], fur: '#9b8466', eye: '#7aa53a', stripes: true,
    about: 'A natural forest cat from Russia\'s subarctic taiga, with a thick coat for brutal winters. Agile and a powerful jumper.' },
  { name: 'Kurilian Bobtail', c: 'ru', where: 'Kuril Islands', coat: 'Short or semi-long', weight: '3–7 kg', life: '15–20 years',
    temper: ['Intelligent', 'Gentle', 'Hunter'], fur: '#a2826a', eye: '#c9a227', stripes: true,
    about: 'A natural breed from the volcanic Kuril Islands between Russia and Japan. Its short, pom-pom tail is unique to each cat. Has a reputation as a fishing cat.' },

  // Turkey
  { name: 'Turkish Angora', c: 'tr', where: 'Ankara', coat: 'Semi-long, silky, single coat', weight: '2.5–5 kg', life: '12–18 years',
    temper: ['Lively', 'Intelligent', 'Affectionate'], fur: '#f5f5f2', eye: '#3a7bd5', eye2: '#d9a826',
    about: 'An ancient breed from the Ankara region, kept alive by a breeding programme at Ankara Zoo. White cats with odd-coloured eyes are especially prized.' },
  { name: 'Turkish Van', c: 'tr', where: 'Lake Van region', coat: 'Semi-long, cashmere-like', weight: '3–8 kg', life: '12–17 years',
    temper: ['Energetic', 'Water-loving', 'Bold'], fur: '#f5f2ea', eye: '#d9a826', cap: '#b5652b',
    about: 'From the region around Lake Van in eastern Turkey. Its white body with colour only on the head and tail gave its name to the "van pattern". Famous as a swimming cat.' },

  // Egypt
  { name: 'Egyptian Mau', c: 'eg', where: 'Egypt', coat: 'Short, naturally spotted', weight: '2.5–5 kg', life: '12–15 years',
    temper: ['Loyal', 'Active', 'Sensitive'], fur: '#b8b2a6', eye: '#8bc34a', spots: true,
    about: 'One of the few naturally spotted domestic breeds, resembling cats in ancient Egyptian art. Among the fastest domestic cats, with gooseberry-green eyes.' },

  // Ethiopia
  { name: 'Abyssinian', c: 'et', where: 'Named after Abyssinia (Ethiopia)', coat: 'Short, ticked (agouti)', weight: '3–5 kg', life: '12–15 years',
    temper: ['Active', 'Curious', 'Outgoing'], fur: '#b8693a', eye: '#c9a227',
    about: 'Named after a cat said to have been brought from Abyssinia to Britain in the 1860s, where the breed was developed. Genetic studies suggest its roots may lie around the Indian Ocean coast.' },

  // Kenya
  { name: 'Sokoke', c: 'ke', where: 'Arabuko-Sokoke Forest', coat: 'Short, "wood-grain" tabby', weight: '2.5–5 kg', life: '13–15 years',
    temper: ['Active', 'Talkative', 'Bonded'], fur: '#8a6a47', eye: '#c9a227', stripes: true,
    about: 'A natural breed from the coastal Arabuko-Sokoke forest in Kenya, brought to wider attention in the 1970s. Lean and long-legged, with a distinctive blotched tabby coat.' },

  // Iran
  { name: 'Persian', c: 'ir', where: 'Persia (Iran)', coat: 'Long, thick, flowing', weight: '3–5.5 kg', life: '12–17 years',
    temper: ['Calm', 'Gentle', 'Quiet'], fur: '#f0ebe3', eye: '#d98b1a', flat: true,
    about: 'Long-haired cats from Persia reached Europe in the 1600s. Today it is one of the most popular breeds. Modern Persians have a flat face, which can cause breathing problems.' },

  // UAE
  { name: 'Arabian Mau', c: 'ae', where: 'Arabian Peninsula', coat: 'Short, single coat', weight: '3–7 kg', life: '12–14 years',
    temper: ['Loyal', 'Active', 'Intelligent'], fur: '#d0c0a5', eye: '#7aa53a', bigEars: true,
    about: 'A natural breed from the desert regions of the Arabian Peninsula. Its large ears and lean body suit the heat.' },

  // Myanmar
  { name: 'Burmese', c: 'mm', where: 'Burma (Myanmar)', coat: 'Short, satin-like', weight: '3–6 kg', life: '15–18 years',
    temper: ['People-oriented', 'Playful', 'Vocal'], fur: '#5b3a24', eye: '#d9a826',
    about: 'The modern breed began with Wong Mau, a cat brought from Burma to the United States in the 1930s. Glossy coat, golden eyes and a dog-like devotion to its people.' },
  { name: 'Birman', c: 'mm', where: 'Burma; developed in France', coat: 'Semi-long, colourpoint with white "gloves"', weight: '3–6 kg', life: '12–16 years',
    temper: ['Gentle', 'Quiet', 'Affectionate'], fur: '#ece2d1', eye: '#3a7bd5', points: '#5e4a3c',
    about: 'The "Sacred Cat of Burma" of legend, though the breed was established in France in the 1920s. Blue eyes, colourpoints and pure white paws.' },

  // Thailand
  { name: 'Siamese', c: 'th', where: 'Siam (Thailand)', coat: 'Short, colourpoint', weight: '2.5–5.5 kg', life: '12–20 years',
    temper: ['Vocal', 'Social', 'Intelligent'], fur: '#efe6d6', eye: '#3a7bd5', points: '#4b3a30', bigEars: true,
    about: 'One of the oldest recognised breeds, described in the Thai manuscript poems Tamra Maew. Famous for its loud, chatty voice and sapphire eyes.' },
  { name: 'Korat', c: 'th', where: 'Nakhon Ratchasima (Korat)', coat: 'Short, silver-tipped blue', weight: '2.5–4.5 kg', life: '10–15 years',
    temper: ['Devoted', 'Intelligent', 'Gentle'], fur: '#7f8a96', eye: '#4caf50',
    about: 'A Thai good-luck cat, traditionally given in pairs to brides. Heart-shaped face, silver-blue coat and luminous green eyes.' },
  { name: 'Khao Manee', c: 'th', where: 'Thailand', coat: 'Short, pure white', weight: '2.5–5 kg', life: '10–12 years',
    temper: ['Outgoing', 'Curious', 'Affectionate'], fur: '#fbfbf8', eye: '#3a7bd5', eye2: '#d9a826',
    about: 'Its name means "white gem". An ancient Thai breed, often odd-eyed with one blue eye and one gold, and once kept by royalty.' },

  // China
  { name: 'Dragon Li', c: 'cn', where: 'China', coat: 'Short, brown mackerel tabby', weight: '3.5–5.5 kg', life: '12–15 years',
    temper: ['Intelligent', 'Independent', 'Active'], fur: '#8c7253', eye: '#7aa53a', stripes: true,
    about: 'Also called the Li Hua, a natural Chinese breed long kept as a mouser. It was the first Chinese breed recognised by the Cat Fanciers\' Association, in 2010.' },

  // Japan
  { name: 'Japanese Bobtail', c: 'jp', where: 'Japan', coat: 'Short or long', weight: '2.5–4.5 kg', life: '15–18 years',
    temper: ['Active', 'Chatty', 'Friendly'], fur: '#f6f2ea', eye: '#c9a227', patch: '#c4652f', patch2: '#2b2522',
    about: 'Present in Japan for centuries and the cat behind the beckoning "maneki-neko" figurines. The pom-pom tail is unique to each cat. Tricolour "mi-ke" cats are thought lucky.' },

  // Singapore
  { name: 'Singapura', c: 'sg', where: 'Singapore', coat: 'Short, fine, ticked sepia', weight: '2–3.5 kg', life: '12–15 years',
    temper: ['Curious', 'Lively', 'People-loving'], fur: '#b38b62', eye: '#a8a23a', bigEars: true,
    about: 'One of the smallest cat breeds, with very large eyes and ears. Its foundation cats were imported from Singapore to the United States in the 1970s.' },

  // Australia
  { name: 'Australian Mist', c: 'au', where: 'Sydney', coat: 'Short, spotted or marbled with a misty sheen', weight: '3–6 kg', life: '15–18 years',
    temper: ['Placid', 'Gentle', 'Sociable'], fur: '#b08a5a', eye: '#7aa53a', spots: true,
    about: 'The first breed developed in Australia, created by Dr Truda Straede from 1976 by crossing Burmese, Abyssinian and domestic shorthairs. Bred to be content as an indoor cat.' },
];
