// ============================================================
//  ENGLISH DAY · World Cup 2026 · TVET MARA Kemaman (DEO)
//  Vocabulary taken from "Promise Yourself" — Ralph Marston
// ============================================================

// The reading passage (warm-up before the game)
const PASSAGE = {
  title: "Promise Yourself",
  author: "Ralph Marston — The Daily Motivator",
  date: "Tuesday, 14 July 2026",
  paragraphs: [
    "What promise can you make to yourself today? What promise will you make to yourself, and keep?",
    "You have made, and will continue to make, all sorts of commitments to others. For those commitments to have value, you must also be committed to yourself.",
    "Being committed to yourself is not selfish. It is by making the most of yourself that you're able to be of service to others.",
    "There are things you can do, priorities you can set, that strengthen and improve your value to yourself and to all of life. Today, focus on your options for doing so, and do the work to follow through.",
    "However far you've already come, there is always some new and fulfilling ground to cover. Choose a meaningful, challenging path to personal improvement, and commit to making your way along it.",
    "Make yourself a promise. Offer to yourself and your whole world the gift of your own unique achievements."
  ]
};

// The vocabulary "squad" — 12 star players from the passage.
// meaning = Bahasa Melayu, so 120 DEO students can self-check.
const WORDS = [
  { word: "promise",     pos: "noun / verb", phonetic: "/ˈprɒm.ɪs/",   meaning: "janji; berjanji",                     example: "Make yourself a promise and keep it." },
  { word: "commitment",  pos: "noun",        phonetic: "/kəˈmɪt.mənt/", meaning: "komitmen; iltizam / tanggungjawab",   example: "You make all sorts of commitments to others." },
  { word: "committed",   pos: "adjective",   phonetic: "/kəˈmɪt.ɪd/",   meaning: "beriltizam; setia pada sesuatu",      example: "You must be committed to yourself." },
  { word: "selfish",     pos: "adjective",   phonetic: "/ˈsel.fɪʃ/",    meaning: "pentingkan diri sendiri",             example: "Being committed to yourself is not selfish." },
  { word: "priorities",  pos: "noun",        phonetic: "/praɪˈɒr.ə.tiz/", meaning: "keutamaan; perkara paling penting", example: "Set priorities that improve your value." },
  { word: "strengthen",  pos: "verb",        phonetic: "/ˈstreŋ.θən/",  meaning: "mengukuhkan; menguatkan",             example: "Do things that strengthen your value." },
  { word: "improve",     pos: "verb",        phonetic: "/ɪmˈpruːv/",    meaning: "memperbaiki; meningkatkan",           example: "Improve your value to yourself and to life." },
  { word: "fulfilling",  pos: "adjective",   phonetic: "/fʊlˈfɪl.ɪŋ/",  meaning: "memuaskan; memberi kepuasan",         example: "There is always new and fulfilling ground to cover." },
  { word: "meaningful",  pos: "adjective",   phonetic: "/ˈmiː.nɪŋ.fəl/", meaning: "bermakna; penuh erti",               example: "Choose a meaningful, challenging path." },
  { word: "challenging", pos: "adjective",   phonetic: "/ˈtʃæl.ɪn.dʒɪŋ/", meaning: "mencabar; sukar tetapi bernilai",   example: "Choose a challenging path to improvement." },
  { word: "achievement", pos: "noun",        phonetic: "/əˈtʃiːv.mənt/", meaning: "pencapaian; kejayaan",              example: "Offer the world your own unique achievements." },
  { word: "unique",      pos: "adjective",   phonetic: "/juːˈniːk/",    meaning: "unik; tersendiri; satu-satunya",      example: "Every achievement of yours is unique." }
];

// Host nations of World Cup 2026
const HOSTS = ["🇨🇦", "🇺🇸", "🇲🇽"];

// The 4 semi-finalists this year — the student picks one team to play for
const SEMIS = [
  { key: "france",    name: "France",    flag: "🇫🇷", img: "img/flags/france.svg" },
  { key: "england",   name: "England",   flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", img: "img/flags/england.svg" },
  { key: "spain",     name: "Spain",     flag: "🇪🇸", img: "img/flags/spain.svg" },
  { key: "argentina", name: "Argentina", flag: "🇦🇷", img: "img/flags/argentina.svg" }
];

// Motivational full-time whistle messages by score band
const FULLTIME = [
  { min: 0.0, emoji: "🧤", title: "Keep training!",   msg: "Every champion started here. Play again and score more!" },
  { min: 0.5, emoji: "⚽", title: "Good match!",       msg: "You're finding the net. One more round to the top!" },
  { min: 0.8, emoji: "🏆", title: "Golden Boot!",      msg: "Outstanding spelling! You are a Word Cup champion!" }
];
