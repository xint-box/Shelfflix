// Seed library. Format: [title, author, series, number, genre, note, altTitle]
// altTitle (optional): the title a library catalog uses, when it differs from the cover (e.g. UK vs US names).
// Edit freely, then push to GitHub. New books can also be added from the website itself.

export const idOf = (b) =>
  (b.title + "-" + (b.author || "")).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const F = "Fantasy", R = "Romance", D = "Dark Romance", M = "Mythology & Legends",
  Y = "Young Adult", C = "Classics", K = "Kids", H = "History & Reference",
  T = "Mystery & Thriller", X = "Fiction";

const rows = [
  // Harry Potter
  ["Harry Potter and the Sorcerer's Stone", "J.K. Rowling", "Harry Potter", 1, F, "", "Harry Potter and the Philosopher's Stone"],
  ["Harry Potter and the Chamber of Secrets", "J.K. Rowling", "Harry Potter", 2, F],
  ["Harry Potter and the Prisoner of Azkaban", "J.K. Rowling", "Harry Potter", 3, F],
  ["Harry Potter and the Goblet of Fire", "J.K. Rowling", "Harry Potter", 4, F],
  ["Harry Potter and the Order of the Phoenix", "J.K. Rowling", "Harry Potter", 5, F],
  ["Harry Potter and the Half-Blood Prince", "J.K. Rowling", "Harry Potter", 6, F],
  ["Harry Potter and the Deathly Hallows", "J.K. Rowling", "Harry Potter", 7, F],
  ["Harry Potter and the Cursed Child", "J.K. Rowling", "Harry Potter", 8, F, "Play by Jack Thorne (Sphere ed.)"],
  ["Harry Potter y la piedra filosofal", "J.K. Rowling", "Harry Potter", 1, F, "Spanish edition (Salamandra)"],
  ["Fantastic Beasts and Where to Find Them: The Original Screenplay", "J.K. Rowling", "Fantastic Beasts", 1, F],
  ["Fantastic Beasts: The Crimes of Grindelwald: The Original Screenplay", "J.K. Rowling", "Fantastic Beasts", 2, F, "", "Crimes of Grindelwald"],

  // Tolkien
  ["The Hobbit", "J.R.R. Tolkien", "Middle-earth", 1, F, "Del Rey"],
  ["The Fellowship of the Ring", "J.R.R. Tolkien", "The Lord of the Rings", 1, F, "Del Rey"],
  ["The Two Towers", "J.R.R. Tolkien", "The Lord of the Rings", 2, F, "Del Rey"],
  ["The Return of the King", "J.R.R. Tolkien", "The Lord of the Rings", 3, F, "Del Rey"],

  // Rick Riordan
  ["The Lightning Thief", "Rick Riordan", "Percy Jackson and the Olympians", 1, M],
  ["The Sea of Monsters", "Rick Riordan", "Percy Jackson and the Olympians", 2, M],
  ["The Titan's Curse", "Rick Riordan", "Percy Jackson and the Olympians", 3, M],
  ["The Battle of the Labyrinth", "Rick Riordan", "Percy Jackson and the Olympians", 4, M],
  ["The Last Olympian", "Rick Riordan", "Percy Jackson and the Olympians", 5, M],
  ["The Chalice of the Gods", "Rick Riordan", "Percy Jackson and the Olympians", 6, M, "Hardcover"],
  ["Wrath of the Triple Goddess", "Rick Riordan", "Percy Jackson and the Olympians", 7, M, "Hardcover"],
  ["The Lost Hero", "Rick Riordan", "The Heroes of Olympus", 1, M],
  ["The Son of Neptune", "Rick Riordan", "The Heroes of Olympus", 2, M],
  ["The Mark of Athena", "Rick Riordan", "The Heroes of Olympus", 3, M],
  ["The House of Hades", "Rick Riordan", "The Heroes of Olympus", 4, M],
  ["The Blood of Olympus", "Rick Riordan", "The Heroes of Olympus", 5, M],
  ["The Hidden Oracle", "Rick Riordan", "The Trials of Apollo", 1, M],
  ["The Dark Prophecy", "Rick Riordan", "The Trials of Apollo", 2, M],
  ["The Burning Maze", "Rick Riordan", "The Trials of Apollo", 3, M],
  ["The Tyrant's Tomb", "Rick Riordan", "The Trials of Apollo", 4, M],
  ["The Tower of Nero", "Rick Riordan", "The Trials of Apollo", 5, M],
  ["The Sun and the Star", "Rick Riordan", "Nico di Angelo Adventures", 1, M, "With Mark Oshiro"],
  ["The Court of the Dead", "Rick Riordan", "Nico di Angelo Adventures", 2, M, "With Mark Oshiro, hardcover"],
  ["The Red Pyramid", "Rick Riordan", "The Kane Chronicles", 1, M],
  ["The Throne of Fire", "Rick Riordan", "The Kane Chronicles", 2, M],
  ["The Serpent's Shadow", "Rick Riordan", "The Kane Chronicles", 3, M],
  ["The Red Pyramid: The Graphic Novel", "Rick Riordan", "The Kane Chronicles", 1, M, "Graphic novel", "The Red Pyramid Graphic Novel"],
  ["The Sword of Summer", "Rick Riordan", "Magnus Chase and the Gods of Asgard", 1, M, "Puffin UK"],
  ["The Hammer of Thor", "Rick Riordan", "Magnus Chase and the Gods of Asgard", 2, M, "Puffin UK"],
  ["The Ship of the Dead", "Rick Riordan", "Magnus Chase and the Gods of Asgard", 3, M, "Puffin UK"],
  ["The Demigod Diaries", "Rick Riordan", "Riordan Companions", null, M, "Heroes of Olympus companion"],
  ["The Demigod Files", "Rick Riordan", "Riordan Companions", null, M, "Percy Jackson companion"],
  ["Demigods & Magicians", "Rick Riordan", "Riordan Companions", null, M, "Percy Jackson / Kane crossover"],

  // Mythology
  ["Circe", "Madeline Miller", null, null, M],
  ["The Song of Achilles", "Madeline Miller", null, null, M, "Orange Prize winner"],
  ["Mythology: Timeless Tales of Gods and Heroes", "Edith Hamilton", null, null, M, "Illustrated anniversary edition", "Mythology"],
  ["The Greek Myths: 1", "Robert Graves", "The Greek Myths", 1, M],
  ["Greek Mythology", "", null, null, M, "Author not visible on spine; edit me"],
  ["Finding Faeries", "", null, null, M, "Author not clear on spine; edit me"],

  // Ana Huang
  ["Twisted Love", "Ana Huang", "Twisted", 1, R],
  ["Twisted Games", "Ana Huang", "Twisted", 2, R],
  ["Twisted Hate", "Ana Huang", "Twisted", 3, R],
  ["Twisted Lies", "Ana Huang", "Twisted", 4, R],
  ["The Striker", "Ana Huang", "Gods of the Game", 1, R],
  ["The Defender", "Ana Huang", "Gods of the Game", 2, R],
  ["King of Wrath", "Ana Huang", "Kings of Sin", 1, R],
  ["King of Pride", "Ana Huang", "Kings of Sin", 2, R],
  ["King of Greed", "Ana Huang", "Kings of Sin", 3, R],
  ["King of Sloth", "Ana Huang", "Kings of Sin", 4, R],
  ["King of Envy", "Ana Huang", "Kings of Sin", 5, R],
  ["King of Gluttony", "Ana Huang", "Kings of Sin", 6, R],

  // Elsie Silver
  ["Flawless", "Elsie Silver", "Chestnut Springs", 1, R],
  ["Heartless", "Elsie Silver", "Chestnut Springs", 2, R, "Piatkus edition"],
  ["Powerless", "Elsie Silver", "Chestnut Springs", 3, R],
  ["Reckless", "Elsie Silver", "Chestnut Springs", 4, R],
  ["Hopeless", "Elsie Silver", "Chestnut Springs", 5, R],

  // Jennifer Lynn Barnes
  ["The Naturals", "Jennifer Lynn Barnes", "The Naturals", 1, T],
  ["Killer Instinct", "Jennifer Lynn Barnes", "The Naturals", 2, T],
  ["All In", "Jennifer Lynn Barnes", "The Naturals", 3, T],
  ["Bad Blood", "Jennifer Lynn Barnes", "The Naturals", 4, T],
  ["The Inheritance Games", "Jennifer Lynn Barnes", "The Inheritance Games", 1, T],
  ["The Hawthorne Legacy", "Jennifer Lynn Barnes", "The Inheritance Games", 2, T],
  ["The Final Gambit", "Jennifer Lynn Barnes", "The Inheritance Games", 3, T],
  ["The Brothers Hawthorne", "Jennifer Lynn Barnes", "The Inheritance Games", 4, T],
  ["Games Untold", "Jennifer Lynn Barnes", "The Inheritance Games", 5, T],

  // Bardugo
  ["Shadow and Bone", "Leigh Bardugo", "Shadow and Bone Trilogy", 1, F],
  ["Siege and Storm", "Leigh Bardugo", "Shadow and Bone Trilogy", 2, F],
  ["Ruin and Rising", "Leigh Bardugo", "Shadow and Bone Trilogy", 3, F],
  ["Six of Crows", "Leigh Bardugo", "Six of Crows Duology", 1, F],
  ["Crooked Kingdom", "Leigh Bardugo", "Six of Crows Duology", 2, F, "Netflix edition"],

  // Lauren Roberts
  ["Powerless", "Lauren Roberts", "The Powerless Trilogy", 1, F],
  ["Reckless", "Lauren Roberts", "The Powerless Trilogy", 2, F],
  ["Powerful", "Lauren Roberts", "The Powerless Trilogy", 3, F],
  ["Fearless", "Lauren Roberts", "The Powerless Trilogy", null, F, "A Powerless Story"],
  ["Fearful", "Lauren Roberts", "The Powerless Trilogy", null, F, "A Powerless Story"],

  // Yarros
  ["Fourth Wing", "Rebecca Yarros", "The Empyrean", 1, F, "Hardcover"],
  ["Iron Flame", "Rebecca Yarros", "The Empyrean", 2, F, "Hardcover"],
  ["Onyx Storm", "Rebecca Yarros", "The Empyrean", 3, F, "Hardcover"],
  ["Threshing Day", "Rebecca Yarros", "The Empyrean", null, F, "Silver hardcover"],

  // Maas
  ["A Court of Thorns and Roses", "Sarah J. Maas", "A Court of Thorns and Roses", 1, F],
  ["A Court of Mist and Fury", "Sarah J. Maas", "A Court of Thorns and Roses", 2, F],
  ["A Court of Wings and Ruin", "Sarah J. Maas", "A Court of Thorns and Roses", 3, F],
  ["A Court of Frost and Starlight", "Sarah J. Maas", "A Court of Thorns and Roses", 4, F, "Novella"],
  ["A Court of Silver Flames", "Sarah J. Maas", "A Court of Thorns and Roses", 5, F],
  ["A Court of Splintered Harmony", "Sarah J. Maas", "The Valkyrie Cycle", 1, F, "Movement I"],

  // Dark romance
  ["Lights Out", "Navessa Allen", "Into Darkness", 1, D],
  ["Caught Up", "Navessa Allen", "Into Darkness", 2, D],
  ["Game On", "Navessa Allen", "Into Darkness", 3, D],
  ["Haunting Adeline", "H.D. Carlton", "Cat and Mouse Duet", 1, D],
  ["Hunting Adeline", "H.D. Carlton", "Cat and Mouse Duet", 2, D],

  // Garber
  ["Caraval", "Stephanie Garber", "Caraval", 1, F],
  ["Legendary", "Stephanie Garber", "Caraval", 2, F],
  ["Finale", "Stephanie Garber", "Caraval", 3, F],
  ["Once Upon a Broken Heart", "Stephanie Garber", "Once Upon a Broken Heart", 1, F],
  ["The Ballad of Never After", "Stephanie Garber", "Once Upon a Broken Heart", 2, F],
  ["A Curse for True Love", "Stephanie Garber", "Once Upon a Broken Heart", 3, F],

  // Holly Black
  ["The Cruel Prince", "Holly Black", "The Folk of the Air", 1, F],
  ["The Wicked King", "Holly Black", "The Folk of the Air", 2, F],
  ["The Queen of Nothing", "Holly Black", "The Folk of the Air", 3, F],
  ["How the King of Elfhame Learned to Hate Stories", "Holly Black", "The Folk of the Air", null, F],

  // Lauren Asher
  ["The Fine Print", "Lauren Asher", "Dreamland Billionaires", 1, R],
  ["Terms and Conditions", "Lauren Asher", "Dreamland Billionaires", 2, R],
  ["Final Offer", "Lauren Asher", "Dreamland Billionaires", 3, R],

  // Standalones / starters
  ["Icebreaker", "Hannah Grace", "Maple Hills", 1, R],
  ["The Seven Year Slip", "Ashley Poston", null, null, R],
  ["Just for the Summer", "Abby Jimenez", null, null, R],
  ["The Duke and I", "Julia Quinn", "Bridgerton", 1, R, "Collector's hardcover"],
  ["Wings of Starlight", "Allison Saft", null, null, F],
  ["The Seven Husbands of Evelyn Hugo", "Taylor Jenkins Reid", null, null, X],
  ["Cinder", "Marissa Meyer", "The Lunar Chronicles", 1, Y],
  ["Three Dark Crowns", "Kendare Blake", "Three Dark Crowns", 1, F],
  ["Credence", "Penelope Douglas", null, null, D],
  ["Bloodguard", "Cecy Robson", null, null, F],
  ["Ugly Love", "Colleen Hoover", null, null, R],
  ["The Fault in Our Stars", "John Green", null, null, Y],
  ["Forest of the Pygmies", "Isabel Allende", "Eagle and Jaguar", 3, Y, "", "El bosque de los pigmeos"],

  // Classics, history, kids
  ["Lord of the Flies", "William Golding", null, null, C, "Penguin Classics Deluxe"],
  ["Charlotte's Web", "E.B. White", null, null, K],
  ["El Principito", "Antoine de Saint-Exupéry", null, null, C, "Spanish edition"],
  ["The Life of Elizabeth I", "Alison Weir", null, null, H],
  ["Gray's Anatomy", "Henry Gray", null, null, H, "Sirius edition"],
  ["Espanto Marino", "R.L. Stine", "Escalofríos: HorrorLandia", 2, K, "Spanish edition"],
];

export const SEED = rows.map(([title, author, series, n, genre, note, alt]) => {
  const b = { title, author, series, n, genre, note: note || "", alt: alt || null };
  b.id = idOf(b);
  return b;
});

// Order used for the "Top 10" row. Change to taste.
export const TOP10 = [
  "fourth-wing-rebecca-yarros", "a-court-of-thorns-and-roses-sarah-j-maas",
  "six-of-crows-leigh-bardugo", "twisted-love-ana-huang", "the-lightning-thief-rick-riordan",
  "circe-madeline-miller", "the-song-of-achilles-madeline-miller",
  "harry-potter-and-the-sorcerer-s-stone-j-k-rowling", "the-cruel-prince-holly-black",
  "the-inheritance-games-jennifer-lynn-barnes",
];
