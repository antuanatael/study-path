// ---------- Lyla's lessons: content (1st grade, Nevada Academic Content Standards) ----------
export type LTheme = "princess" | "unicorn" | "fairy" | "rainbow" | "butterfly";
export type Pic =
  | { t: "emoji"; e: string; n?: number; text?: string }
  | { t: "word"; w: string; digits?: boolean }
  | { t: "shape"; s: ShapeKind; color?: string }
  | { t: "clock"; h: number; m: 0 | 30 }
  | { t: "ten"; tens: number; ones: number }
  | { t: "grid"; kind: "dots" | "icons" | "items" | "parts" | "length" | "light" | "lines" | "job" | "scene"; a: string[]; off?: boolean };
export type ShapeKind = "circle" | "square" | "triangle" | "rectangle" | "trapezoid" | "cube" | "cone" | "cylinder" | "sphere" | "squarepyramid" | "triangularprism";
export type Opt = { id: string; pic?: Pic; label?: string };
export type Activity =
  | { t: "pick"; prompt: string; options: Opt[]; answer: string; say?: string }
  | { t: "match"; prompt: string; pairs: [Opt, Opt][] }
  | { t: "order"; prompt: string; items: Opt[] }
  | { t: "count"; prompt: string; item: Pic; count: number };
export type CheckQ = { q: string; pic?: Pic; options: string[]; answer: number };
export type LLesson = {
  id: string; title: string; subject: string; std: string; mins: string; emoji: string;
  goal: string; script: string[]; mistakes: string[];
  acts: Activity[]; offline: { title: string; steps: string[] }; check: CheckQ[];
};
export type LUnit = { id: string; week?: number; title: string; sub: string; theme: LTheme; lessons: LLesson[]; outline?: string[] };

const E = (e: string, n = 1, text?: string): Pic => ({ t: "emoji", e, n, text });
const W = (w: string): Pic => ({ t: "word", w });
const D = (w: string): Pic => ({ t: "word", w, digits: true });
const SH = (s: ShapeKind, color = "#F472B6"): Pic => ({ t: "shape", s, color });
const CL = (h: number, m: 0 | 30): Pic => ({ t: "clock", h, m });
const TEN = (tens: number, ones: number): Pic => ({ t: "ten", tens, ones });
const G = (kind: "dots" | "icons" | "items" | "parts" | "length" | "light" | "lines" | "job" | "scene", a: string[], off = false): Pic => ({ t: "grid", kind, a, off });
const o = (id: string, pic?: Pic, label?: string): Opt => ({ id, pic, label });

// vowel helpers
const shortVowels = (pick: string, wrong: string[], word: string, say: string): Activity => ({
  t: "pick", prompt: `What vowel sound is in ${word}?`, say,
  options: [o("a", W("a")), o("e", W("e")), o("i", W("i")), o("o", W("o")), o("u", W("u"))].filter((x) => x.id === pick || wrong.includes(x.id)),
  answer: pick,
});

export const THEMES: Record<LTheme, { name: string; emoji: string; g: [string, string]; c: string }> = {
  princess: { name: "Princess Palace", emoji: "👑", g: ["#F472B6", "#C084FC"], c: "#DB2777" },
  unicorn: { name: "Unicorn Meadow", emoji: "🦄", g: ["#C084FC", "#818CF8"], c: "#7C3AED" },
  fairy: { name: "Fairy Garden", emoji: "🧚‍♀️", g: ["#6EE7B7", "#5EEAD4"], c: "#0D9488" },
  rainbow: { name: "Rainbow Kingdom", emoji: "🌈", g: ["#F9A8D4", "#93C5FD"], c: "#DB2777" },
  butterfly: { name: "Butterfly Garden", emoji: "🦋", g: ["#93C5FD", "#C4B5FD"], c: "#6366F1" },
};

export const LYLA_UNITS: LUnit[] = [
  // ======================= WEEK 1 · Princess Palace =======================
  {
    id: "ly-w1", week: 1, title: "Week 1 · Princess Palace", sub: "Short vowels, sight words, counting on, rules and helpers", theme: "princess",
    lessons: [
      {
        id: "lyla-w1d1", title: "Short a: The Princess's Cat", subject: "Reading · Phonics", std: "RF.1.2.b · RF.1.3.b", mins: "15–20 min", emoji: "🐱",
        goal: "I can hear the short a sound in words like cat.",
        script: [
          "Say: “A princess has a pet cat. The short a says /ă/, like in apple! Stretch it: c-aaa-t.”",
          "Do: Stretch each word slowly with her, touching one finger for each sound: c-a-t (3 sounds).",
          "Say: “Let’s tap the sounds!” Tap the table for each sound. Ask: “What sound is in the middle?”",
          "Do: Practice cat, hat, map, bag, fan. Let her say the middle sound by herself.",
        ],
        mistakes: ["Saying the letter name “ay” instead of the short sound /ă/.", "Skipping the middle sound when stretching a word."],
        acts: [
          shortVowels("a", ["o", "e", "u"], "🐱 cat", "C-aaa-t. Short a!"),
          { t: "match", prompt: "Match each picture to its word.", pairs: [[o("pc", E("🐱")), o("wc", W("cat"))], [o("ph", E("👒")), o("wh", W("hat"))], [o("pb", E("🦇")), o("wb", W("bat"))]] },
        ],
        offline: { title: "Treasure hunt for short a", steps: ["Hide 5 small toys or buttons around the room (the princess’s treasure).", "Lyla finds one and names it.", "If it has short a (a hat? a bag?), she drops it in the “short a treasure box” (a bowl)."] },
        check: [
          { q: "Which word has short a?", options: ["cat", "dog", "pig"], answer: 0 },
          { q: "How many sounds are in “hat”?", options: ["2", "3", "4"], answer: 1 },
        ],
      },
      {
        id: "lyla-w1d2", title: "Short e: The Unicorn's Egg", subject: "Reading · Phonics", std: "RF.1.2.b · RF.1.3.b", mins: "15–20 min", emoji: "🥚",
        goal: "I can hear the short e sound in words like egg and hen.",
        script: [
          "Say: “The unicorn found an egg! Short e says /ĕ/. Smile a little: ĕ.”",
          "Do: Compare short a and short e: “cat… bed.” Ask: “Same middle sound or different?”",
          "Do: Stretch hen, pen, red, bed, ten. Tap each sound.",
        ],
        mistakes: ["Mixing up /ă/ and /ĕ/ because both are quick, smiling sounds.", "Guessing from the first letter instead of listening to the vowel."],
        acts: [
          shortVowels("e", ["a", "i", "o"], "🥚 egg", "Ĕ… ĕ… egg!"),
          { t: "pick", prompt: "Which picture has short e?", options: [o("hen", E("🐔"), "hen"), o("cat", E("🐱"), "cat"), o("dog", E("🐶"), "dog"), o("bug", E("🐛"), "bug")], answer: "hen", say: "Hen! Short e." },
        ],
        offline: { title: "Vowel hop", steps: ["Put two pieces of paper on the floor: one says “a”, one says “e”.", "Say a word (hat, bed, map, red, bag, pen).", "Lyla hops onto the vowel she hears."] },
        check: [
          { q: "Which word has short e?", options: ["bed", "bag", "bug"], answer: 0 },
          { q: "Finish the word: p _ n (a princess writes with it)", options: ["a", "e", "u"], answer: 1 },
        ],
      },
      {
        id: "lyla-w1d3", title: "Counting On: Unicorn Gems", subject: "Math", std: "1.OA.5 · 1.OA.6", mins: "15–20 min", emoji: "💎",
        goal: "I can count on to add, like 8 + 3.",
        script: [
          "Say: “The unicorn has 8 gems. She finds 3 more. We don’t start at 1. We start at 8 and count on!”",
          "Do: Hold up 8 fingers. Say “8” and then count on: “9, 10, 11.”",
          "Do: Try 6 + 2, 9 + 4, 7 + 5. Start with the bigger number.",
        ],
        mistakes: ["Counting all from 1 each time. That’s fine at first, but counting on is faster.", "Counting the starting number twice (“8, 9” for the first count-on step)."],
        acts: [
          { t: "count", prompt: "Tap each gem to count them.", item: E("💎"), count: 8 },
          { t: "pick", prompt: "8 + 3 = ?", options: [o("10", D("10")), o("11", D("11")), o("12", D("12"))], answer: "11", say: "Start at 8: 9, 10, 11." },
        ],
        offline: { title: "Snack counting on", steps: ["Put 7 crackers on a plate.", "Add 4 more one at a time while Lyla counts on: “8, 9, 10, 11.”", "Eat the snacks when you’re done!"] },
        check: [
          { q: "6 + 2 = ?", options: ["7", "8", "9"], answer: 1 },
          { q: "9 + 4 = ?", options: ["12", "13", "14"], answer: 1 },
          { q: "When we count on 5 + 3, we start at…", options: ["1", "3", "5"], answer: 2 },
        ],
      },
      {
        id: "lyla-w1d4", title: "Sight Words: the, a, I, see", subject: "Reading · Sight Words", std: "RF.1.3.g", mins: "15 min", emoji: "👀",
        goal: "I can read sight words fast: the, a, I, see.",
        script: [
          "Say: “Some words don’t follow the sounds. We just remember them. These are sight words!”",
          "Do: Show each word and have her read it quickly. Then have her use it in a sentence: “I see the cat.”",
          "Do: Write “I see the ___.” and let her finish it with a picture or word.",
        ],
        mistakes: ["Trying to sound out “the” as /t/-/h/-/e/.", "Reading “I” as a lowercase l or confusing it with the number 1."],
        acts: [
          { t: "pick", prompt: "Tap the word “the”.", options: [o("the", W("the")), o("see", W("see")), o("a", W("a")), o("I", W("I"))], answer: "the", say: "The!" },
          { t: "match", prompt: "Match the big and little letters.", pairs: [[o("bI", W("I")), o("sI", W("i"))], [o("bT", W("The")), o("sT", W("the"))], [o("bS", W("See")), o("sS", W("see"))]] },
        ],
        offline: { title: "Sight word bracelet", steps: ["Write the, a, I, see on small strips of paper.", "Say a word; Lyla finds it and lays it on her arm like a charm.", "Read all 4 charms together at the end."] },
        check: [
          { q: "Read: “I see the ___.” Which word fits? 👑", options: ["crown", "run", "dog"], answer: 0 },
          { q: "Which is a sight word we learned?", options: ["see", "xyz", "quack"], answer: 0 },
        ],
      },
      {
        id: "lyla-w1d5", title: "Rules and Helpers in Our Town", subject: "Social Studies", std: "NV Soc. Studies K–2 · Civics", mins: "15–20 min", emoji: "🚒",
        goal: "I can tell why we have rules and who helps us.",
        script: [
          "Say: “In a princess’s kingdom, and in our town, rules keep everyone safe.”",
          "Do: Name rules at home and at school. Ask: “What would happen without this rule?”",
          "Do: Talk about helpers: firefighters, police, doctors, teachers, mail carriers. Ask: “How do they help us?”",
        ],
        mistakes: ["Thinking rules are only for kids; grown-ups follow rules too.", "Mixing up who does which job."],
        acts: [
          { t: "match", prompt: "Match each helper to their tool.", pairs: [[o("ff", G("job", ["🧑‍🚒"]), "firefighter"), o("hose", E("🧯"))], [o("dr", G("job", ["🧑‍⚕️"]), "doctor"), o("st", E("🩺"))], [o("te", G("job", ["🧑‍🏫"]), "teacher"), o("bk", E("📚"))]] },
          { t: "pick", prompt: "Which one is a good rule?", options: [o("seat", E("🚗"), "Buckle your seat belt"), o("run", E("🏃"), "Run in the street"), o("push", E("😠"), "Push in line")], answer: "seat", say: "Buckling up keeps us safe." },
        ],
        offline: { title: "Family rules poster", steps: ["Draw a big castle on paper.", "Lyla picks 3 rules for the castle (kind words, clean up, listen).", "She draws a picture for each rule and hangs the poster up."] },
        check: [
          { q: "Why do we have rules?", options: ["To keep us safe and fair", "To make us sad", "For no reason"], answer: 0 },
          { q: "Who puts out fires?", options: ["Firefighter", "Baker", "Pilot"], answer: 0 },
        ],
      },
    ],
  },
  // ======================= WEEK 2 · Unicorn Meadow =======================
  {
    id: "ly-w2", week: 2, title: "Week 2 · Unicorn Meadow", sub: "Short i, o, u, sentence writing, taking away, light and shadows", theme: "unicorn",
    lessons: [
      {
        id: "lyla-w2d1", title: "Short i: The Unicorn's Gift", subject: "Reading · Phonics", std: "RF.1.2.b · RF.1.3.b", mins: "15–20 min", emoji: "🎁",
        goal: "I can hear the short i sound in words like pig and gift.",
        script: [
          "Say: “The unicorn got a gift! Short i says /ĭ/. It’s a quick, small sound.”",
          "Do: Stretch pig, gift, sit, big, lip. Ask for the middle sound.",
          "Do: Mix in old short a and e words to review: cat, bed, sit.",
        ],
        mistakes: ["Saying /ē/ (long e) instead of /ĭ/.", "Forgetting to blend all the sounds back into the word."],
        acts: [
          shortVowels("i", ["a", "e", "u"], "🐷 pig", "P-ĭ-g. Short i!"),
          { t: "order", prompt: "Put the sounds in order to make “pig”.", items: [o("p", W("p")), o("i", W("i")), o("g", W("g"))] },
        ],
        offline: { title: "Sound boxes with unicorns", steps: ["Draw 3 boxes in a row on paper (the unicorn’s stalls).", "Say “pig”. Lyla puts a small toy or button in each box for each sound.", "She writes or says the letter for each box."] },
        check: [
          { q: "Which word has short i?", options: ["sit", "sat", "set"], answer: 0 },
          { q: "Middle sound in “big”?", options: ["/ă/", "/ĭ/", "/ŏ/"], answer: 1 },
        ],
      },
      {
        id: "lyla-w2d2", title: "Short o: The Princess's Dog", subject: "Reading · Phonics", std: "RF.1.2.b · RF.1.3.b", mins: "15–20 min", emoji: "🐶",
        goal: "I can hear the short o sound in words like dog and hot.",
        script: [
          "Say: “The princess has a dog! Short o says /ŏ/. Make your mouth a round O.”",
          "Do: Stretch dog, hot, mop, box, top.",
          "Do: Play “change the vowel”: c-a-t, c-o-t. Ask what changed.",
        ],
        mistakes: ["Saying the letter name “oh” for short o.", "Confusing /ŏ/ and /ŭ/ (cot vs cut)."],
        acts: [
          shortVowels("o", ["a", "i", "u"], "🐶 dog", "D-ŏ-g. Short o!"),
          { t: "pick", prompt: "Which picture has short o?", options: [o("box", E("📦"), "box"), o("pig", E("🐷"), "pig"), o("sun", E("☀️"), "sun"), o("bed", E("🛏️"), "bed")], answer: "box", say: "Box! Short o." },
        ],
        offline: { title: "Vowel sort", steps: ["Put out three bowls labeled a, i, o.", "Write short words on slips (cat, pig, dog, map, sit, hot).", "Lyla reads each slip and puts it in the right bowl."] },
        check: [
          { q: "Which word has short o?", options: ["hot", "hit", "hat"], answer: 0 },
          { q: "Change the a in “cat” to o. New word?", options: ["cot", "cut", "kit"], answer: 0 },
        ],
      },
      {
        id: "lyla-w2d3", title: "Taking Away: Butterfly Garden", subject: "Math", std: "1.OA.1 · 1.OA.6", mins: "15–20 min", emoji: "🦋",
        goal: "I can subtract by counting back, like 12 − 3.",
        script: [
          "Say: “12 butterflies are in the garden. 3 fly away. How many stay?”",
          "Do: Count back from 12: “11, 10, 9.” Use fingers for the 3 steps.",
          "Do: Show how adding and subtracting are opposites: 9 + 3 = 12, so 12 − 3 = 9.",
        ],
        mistakes: ["Counting the starting number as the first step back (saying 12, 11, 10 instead of 11, 10, 9).", "Subtracting the bigger number from the smaller one."],
        acts: [
          { t: "count", prompt: "Tap the butterflies that fly away. 12 − 3", item: E("🦋"), count: 3 },
          { t: "pick", prompt: "12 − 3 = ?", options: [o("8", D("8")), o("9", D("9")), o("10", D("10"))], answer: "9", say: "Count back: 11, 10, 9." },
        ],
        offline: { title: "Butterfly snack take-away", steps: ["Put 10 raisins or cereal pieces on a plate (the butterflies).", "Say a take-away story: “4 butterflies fly away!” Lyla removes 4.", "Count what’s left and say the sentence: 10 − 4 = 6."] },
        check: [
          { q: "10 − 4 = ?", options: ["5", "6", "7"], answer: 1 },
          { q: "15 − 5 = ?", options: ["10", "11", "20"], answer: 0 },
          { q: "9 + 3 = 12. So 12 − 3 = ?", options: ["3", "9", "12"], answer: 1 },
        ],
      },
      {
        id: "lyla-w2d4", title: "Writing a Sentence: My Unicorn", subject: "Writing", std: "L.1.2.b · W.1.2", mins: "15–20 min", emoji: "✏️",
        goal: "I can write a sentence with a capital letter and a period.",
        script: [
          "Say: “A sentence is a complete thought. It starts with a capital letter and ends with a period.”",
          "Do: Say a sentence about a unicorn: “My unicorn is pink.” Stretch it, count the words.",
          "Do: Write it together. Point to the capital M and the period. Have her copy it and add her own.",
        ],
        mistakes: ["Forgetting the capital letter or the end mark.", "Running words together with no spaces.", "Writing backward letters (b/d); praise the try and model the direction."],
        acts: [
          { t: "order", prompt: "Put the words in order to make a sentence.", items: [o("My", W("My")), o("unicorn", W("unicorn")), o("is", W("is")), o("pink", W("pink."))] },
          { t: "pick", prompt: "Which sentence is written correctly?", options: [o("ok", W("I see a cat.")), o("low", W("i see a cat")), o("none", W("i see a cat."))], answer: "ok", say: "Capital I, and a period at the end." },
        ],
        offline: { title: "Unicorn story page", steps: ["Lyla draws her unicorn.", "She writes one sentence under it: “My unicorn ___.”", "Check together: capital letter? Spaces? Period?"] },
        check: [
          { q: "A sentence starts with a…", options: ["capital letter", "period", "comma"], answer: 0 },
          { q: "A telling sentence ends with a…", options: ["question mark", "period", "capital letter"], answer: 1 },
        ],
      },
      {
        id: "lyla-w2d5", title: "Light and Shadows", subject: "Science", std: "1-PS4-2 · 1-PS4-3", mins: "15–20 min", emoji: "🔦",
        goal: "I can find out what makes a shadow.",
        script: [
          "Say: “A fairy shines a light. When something blocks the light, a shadow appears!”",
          "Do: Shine a flashlight on a toy. Move the light closer: what happens to the shadow? (It gets bigger.)",
          "Do: Ask: “Can you see through glass? Through a book?” Talk about clear, see-through, and not see-through.",
        ],
        mistakes: ["Thinking a shadow is part of the object, not blocked light.", "Looking straight into the flashlight."],
        acts: [
          { t: "pick", prompt: "What makes a shadow?", options: [o("block", G("light", ["🔦", "🧸", "⬛"]), "Something blocks the light"), o("dark", E("🌑"), "The moon"), o("wind", E("💨"), "The wind")], answer: "block", say: "A shadow happens when something blocks the light." },
          { t: "pick", prompt: "Which one can light shine through?", options: [o("glass", E("🪟"), "clear glass"), o("book", E("📕"), "a book"), o("wall", E("🧱"), "a brick wall")], answer: "glass", say: "Clear glass lets light through." },
        ],
        offline: { title: "Shadow puppets", steps: ["In a dim room, shine a flashlight on a wall.", "Lyla makes shapes with her hands: a bunny, a bird.", "Move the flashlight closer and farther. Ask what happens to the shadow."] },
        check: [
          { q: "A shadow happens when…", options: ["something blocks light", "it rains", "we close our eyes"], answer: 0 },
          { q: "Move the light closer to the toy. The shadow gets…", options: ["bigger", "smaller", "it disappears"], answer: 0 },
        ],
      },
    ],
  },
  // ======================= WEEK 3 · Fairy Garden =======================
  {
    id: "ly-w3", week: 3, title: "Week 3 · Fairy Garden", sub: "Digraphs, story parts, tens and ones, shapes, plants", theme: "fairy",
    lessons: [
      {
        id: "lyla-w3d1", title: "Digraphs sh and ch: The Fairy's Shell", subject: "Reading · Phonics", std: "RF.1.3.a", mins: "15–20 min", emoji: "🐚",
        goal: "I can read sh and ch, two letters that make one sound.",
        script: [
          "Say: “Sometimes two letters team up to make one sound. S and h say /sh/, like a fairy saying ‘shh, quiet!’”",
          "Do: Read ship, shop, fish, shell. Then ch: chip, chin, lunch.",
          "Do: Count sounds, not letters: sh-i-p has 3 sounds, 4 letters.",
        ],
        mistakes: ["Saying /s/ + /h/ separately instead of /sh/.", "Counting letters instead of sounds."],
        acts: [
          { t: "pick", prompt: "Which letters make the /sh/ sound?", options: [o("sh", W("sh")), o("ch", W("ch")), o("th", W("th"))], answer: "sh", say: "Shhh!" },
          { t: "match", prompt: "Match the picture to its word.", pairs: [[o("ps", E("🐚")), o("ws", W("shell"))], [o("pf", E("🐟")), o("wf", W("fish"))], [o("pc", E("🍟")), o("wc", W("chips"))]] },
        ],
        offline: { title: "Digraph hopscotch", steps: ["Write sh and ch on two sheets of paper on the floor.", "Say a word: ship, chip, shop, lunch, fish, chop.", "Lyla jumps to the digraph she hears."] },
        check: [
          { q: "Which word starts with /ch/?", options: ["chip", "ship", "sip"], answer: 0 },
          { q: "How many sounds in “ship”?", options: ["2", "3", "4"], answer: 1 },
        ],
      },
      {
        id: "lyla-w3d2", title: "Digraphs th and wh: Thank You, Fairy!", subject: "Reading · Phonics", std: "RF.1.3.a", mins: "15–20 min", emoji: "🧚‍♀️",
        goal: "I can read th and wh.",
        script: [
          "Say: “T and h say /th/. Put your tongue between your teeth: thhh.”",
          "Do: Read this, that, bath, math. Then wh: when, whip, whale.",
          "Do: Make a silly sentence: “The whale is in the bath!”",
        ],
        mistakes: ["Saying /t/ or /d/ instead of /th/.", "Confusing wh with w."],
        acts: [
          { t: "pick", prompt: "Which word starts with th?", options: [o("this", W("this")), o("ship", W("ship")), o("when", W("when"))], answer: "this", say: "This!" },
          { t: "pick", prompt: "Which picture starts with wh?", options: [o("whale", E("🐋"), "whale"), o("thumb", E("👍"), "thumb"), o("fish", E("🐟"), "fish")], answer: "whale", say: "Whale! wh." },
        ],
        offline: { title: "Fairy word wands", steps: ["Write th and wh on two craft sticks or spoons (the wands).", "Read a sentence together with words like “that” and “when” underlined.", "Lyla waves the wand that matches each underlined digraph."] },
        check: [
          { q: "Which word has th?", options: ["bath", "bag", "bat"], answer: 0 },
          { q: "Fill in: ___en (asks about time)", options: ["wh", "ch", "sh"], answer: 0 },
        ],
      },
      {
        id: "lyla-w3d3", title: "Story Parts: The Fairy's Garden", subject: "Reading · Comprehension", std: "RL.1.2 · RL.1.3", mins: "15–20 min", emoji: "📖",
        goal: "I can tell who, where, and what happens in a story.",
        script: [
          "Read: “Lily the fairy lived in a tiny garden. One day her flowers would not bloom. Lily gave them water and sunshine. The flowers bloomed pink and purple! Lily smiled.”",
          "Ask: “Who is the story about? Where does she live? What was the problem? How was it fixed?”",
          "Do: Have her retell the story in order: beginning, middle, end.",
        ],
        mistakes: ["Retelling events out of order.", "Mixing up the character (who) and the setting (where)."],
        acts: [
          { t: "order", prompt: "Put the story in order.", items: [o("b", E("🥀"), "The flowers won't bloom"), o("m", E("💧"), "Lily gives water and sun"), o("e", E("🌸"), "The flowers bloom!")] },
          { t: "pick", prompt: "Where does Lily live?", options: [o("g", E("🌷"), "a tiny garden"), o("o", E("🌊"), "the ocean"), o("m", E("🏔️"), "a mountain")], answer: "g" },
        ],
        offline: { title: "Story stones", steps: ["Pick 3 smooth stones or LEGO pieces.", "On paper, draw the beginning, middle, and end of a favorite book.", "Lyla puts a stone on each and retells the story."] },
        check: [
          { q: "Who is the story about?", options: ["Lily the fairy", "A dog", "A king"], answer: 0 },
          { q: "What was the problem?", options: ["The flowers would not bloom", "It was too hot", "Lily lost her wand"], answer: 0 },
          { q: "How did it end?", options: ["The flowers bloomed", "The fairy left", "It rained mud"], answer: 0 },
        ],
      },
      {
        id: "lyla-w3d4", title: "Tens and Ones: Fairy Beads", subject: "Math", std: "1.NBT.2.a · 1.NBT.2.b", mins: "15–20 min", emoji: "📿",
        goal: "I can show numbers with tens and ones.",
        script: [
          "Say: “Fairies love beads! 10 beads make one bracelet. One bracelet = one ten.”",
          "Do: Make 3 bracelets of 10 and add 4 loose beads. Say: “3 tens and 4 ones is 34.”",
          "Do: Practice 10, 20 … 100 (ten tens). Then numbers like 25 and 47.",
        ],
        mistakes: ["Counting each bead one by one instead of by tens.", "Mixing up tens and ones places (writing 43 for 34)."],
        acts: [
          { t: "pick", prompt: "What number do you see?", options: [o("34", D("34")), o("43", D("43")), o("7", D("7"))], answer: "34", say: "3 tens and 4 ones is 34." },
          { t: "count", prompt: "Tap each ten-stick to count by tens.", item: TEN(1, 0), count: 5 },
        ],
        offline: { title: "Straw bracelets", steps: ["Cut straws into small beads, or use cereal loops on a string.", "Make bundles of 10 (bracelets).", "Say a number like 26; Lyla makes 2 bracelets and 6 loose beads."] },
        check: [
          { q: "4 tens and 2 ones = ?", options: ["42", "24", "6"], answer: 0 },
          { q: "10 tens = ?", options: ["10", "100", "110"], answer: 1 },
          { q: "In 57, how many tens?", options: ["5", "7", "12"], answer: 0 },
        ],
      },
      {
        id: "lyla-w3d5", title: "What Plants Need", subject: "Science", std: "1-LS1-1 · 2-LS2-1 (preview)", mins: "15–20 min", emoji: "🌱",
        goal: "I can tell what plants need to grow.",
        script: [
          "Say: “A fairy garden grows with water, sunlight, air, and soil.”",
          "Do: Look at a plant at home. Find roots, stem, leaves, flower.",
          "Ask: “What happens if a plant gets no water? No light?”",
        ],
        mistakes: ["Thinking plants eat soil like food; soil holds roots and gives some nutrients, but plants make food using sunlight.", "Forgetting air."],
        acts: [
          { t: "match", prompt: "Match the plant part to its job.", pairs: [[o("root", E("🥕"), "roots"), o("hold", W("hold & drink water"))], [o("leaf", E("🍃"), "leaves"), o("food", W("make food from sun"))], [o("flower", E("🌸"), "flower"), o("seeds", W("make seeds"))]] },
          { t: "pick", prompt: "Which does a plant need?", options: [o("water", E("💧"), "water"), o("candy", E("🍬"), "candy"), o("toys", E("🧸"), "toys")], answer: "water" },
        ],
        offline: { title: "Grow a bean", steps: ["Put a wet paper towel in a clear cup; tuck 2–3 dry beans against the glass.", "Put it by a sunny window.", "Check it each day and draw what changed."] },
        check: [
          { q: "Plants need…", options: ["water and sunlight", "candy", "TV"], answer: 0 },
          { q: "Which part holds the plant and drinks water?", options: ["roots", "flower", "fruit"], answer: 0 },
        ],
      },
    ],
  },
  // ======================= WEEK 4 · Rainbow Kingdom =======================
  {
    id: "ly-w4", week: 4, title: "Week 4 · Rainbow Kingdom", sub: "Long vowels (magic e), time to the half hour, 2-D shapes, animals, maps", theme: "rainbow",
    lessons: [
      {
        id: "lyla-w4d1", title: "Long a: Magic e and the Rainbow Cake", subject: "Reading · Phonics", std: "RF.1.3.c", mins: "15–20 min", emoji: "🎂",
        goal: "I can read long a words with magic e, like cake.",
        script: [
          "Say: “Magic e is silent, but it makes the vowel say its name! cap → cape.”",
          "Do: Read pairs: cap/cape, mad/made, tap/tape, can/cane.",
          "Do: Point to the silent e and whisper: “Magic e, do your job!”",
        ],
        mistakes: ["Saying the e out loud in magic-e words.", "Forgetting the vowel change (reading “cape” as “cap”)."],
        acts: [
          { t: "match", prompt: "Match the picture to its word.", pairs: [[o("cake", E("🎂")), o("wcake", W("cake"))], [o("cape", E("🦸‍♀️")), o("wcape", W("cape"))], [o("tape", E("📼")), o("wtape", W("tape"))]] },
          { t: "pick", prompt: "Add magic e to “cap”. New word?", options: [o("cape", W("cape")), o("cap", W("cap")), o("cup", W("cup"))], answer: "cape", say: "Cape! Long a." },
        ],
        offline: { title: "Magic e wand", steps: ["Write short words on cards: cap, mad, tap, kit, hop.", "Lyla waves a “magic wand” (a spoon or pencil) with an e at the end and adds e.", "Read the new word: cape, made, tape, kite, hope."] },
        check: [
          { q: "Which word has long a?", options: ["cake", "cat", "cap"], answer: 0 },
          { q: "Magic e is…", options: ["silent", "loud", "a number"], answer: 0 },
        ],
      },
      {
        id: "lyla-w4d2", title: "Long i and Long o: Kites and Roses", subject: "Reading · Phonics", std: "RF.1.3.c", mins: "15–20 min", emoji: "🪁",
        goal: "I can read long i and long o words like kite and rose.",
        script: [
          "Say: “Long vowels say their names: ī like ‘ice’, ō like ‘oh!’”",
          "Do: kit/kite, pin/pine, hop/hope, rob/robe.",
          "Do: Play “short or long?” Say a word and Lyla gives a thumbs up for long.",
        ],
        mistakes: ["Mixing up long i and long e letter names.", "Skipping the silent e check at the end."],
        acts: [
          { t: "pick", prompt: "Which picture has long i?", options: [o("kite", E("🪁"), "kite"), o("pig", E("🐷"), "pig"), o("pot", E("🍯"), "pot")], answer: "kite", say: "Kite! Long i." },
          { t: "pick", prompt: "Which word has long o?", options: [o("rose", W("rose")), o("hop", W("hop")), o("hot", W("hot"))], answer: "rose", say: "Rose! Long o." },
        ],
        offline: { title: "Rainbow word hunt", steps: ["Write long-vowel words on sticky notes: kite, rose, cake, pine, home.", "Hide them around the room like rainbow gold.", "Lyla finds one, reads it, and says the long vowel."] },
        check: [
          { q: "Which word has long i?", options: ["pine", "pin", "pan"], answer: 0 },
          { q: "Which word has long o?", options: ["hope", "hop", "hip"], answer: 0 },
        ],
      },
      {
        id: "lyla-w4d3", title: "Time to the Half Hour", subject: "Math", std: "1.MD.3", mins: "15–20 min", emoji: "🕐",
        goal: "I can tell time to the hour and half hour.",
        script: [
          "Say: “The short hand tells the hour. The long hand tells the minutes. When the long hand points to 12, it’s o’clock. When it points to 6, it’s half past.”",
          "Do: Use a toy clock or draw one. Move the hands to 3:00, then 3:30.",
          "Say: “At half past, the hour hand is halfway to the next hour.”",
        ],
        mistakes: ["Mixing up the hour hand (short) and the minute hand (long).", "Reading the hour the long hand points to."],
        acts: [
          { t: "pick", prompt: "What time is it?", options: [o("3", D("3:00")), o("330", D("3:30")), o("6", D("6:00"))], answer: "330", say: "The long hand is on 6: half past 3." },
          { t: "match", prompt: "Match each clock to its time.", pairs: [[o("c2", CL(2, 0)), o("t2", D("2:00"))], [o("c7", CL(7, 30)), o("t7", D("7:30"))], [o("c10", CL(10, 0)), o("t10", D("10:00"))]] },
        ],
        offline: { title: "Paper plate clock", steps: ["Write 1–12 around a paper plate.", "Make two hands from paper strips: short (hour) and long (minutes). Attach with a brad or tape.", "Say a time like “half past 4”; Lyla moves the hands."] },
        check: [
          { q: "The long hand points to 12. It is…", options: ["o'clock", "half past", "midnight only"], answer: 0 },
          { q: "The long hand points to 6. It is…", options: ["o'clock", "half past", "quarter to"], answer: 1 },
          { q: "Which hand is the hour hand?", options: ["the short hand", "the long hand", "both"], answer: 0 },
        ],
      },
      {
        id: "lyla-w4d4", title: "Shape Castles: 2-D Shapes", subject: "Math", std: "1.G.1 · 1.G.2", mins: "15–20 min", emoji: "🏰",
        goal: "I can name shapes and count their sides and corners.",
        script: [
          "Say: “The rainbow kingdom has shape castles! A triangle has 3 sides, a square and a rectangle have 4.”",
          "Do: Trace each shape with a finger. Count sides, then corners (vertices).",
          "Do: Build bigger shapes from smaller ones: two triangles make a square.",
        ],
        mistakes: ["Counting sides and corners as different numbers for these shapes (they’re equal).", "Calling any 4-sided shape a square."],
        acts: [
          { t: "pick", prompt: "Which shape has 3 sides?", options: [o("tri", SH("triangle")), o("sq", SH("square")), o("cir", SH("circle"))], answer: "tri", say: "A triangle has 3 sides." },
          { t: "match", prompt: "Match the shape to its name.", pairs: [[o("r", SH("rectangle")), o("wr", W("rectangle"))], [o("t", SH("trapezoid")), o("wt", W("trapezoid"))], [o("c", SH("circle")), o("wc", W("circle"))]] },
        ],
        offline: { title: "Shape castle hunt", steps: ["Walk around the house looking for shapes: clock (circle), window (rectangle), book (rectangle).", "Build a castle with blocks or folded paper shapes.", "Count the sides on each shape you used."] },
        check: [
          { q: "How many corners does a square have?", options: ["3", "4", "0"], answer: 1 },
          { q: "Which shape has no corners?", options: ["circle", "triangle", "rectangle"], answer: 0 },
        ],
      },
      {
        id: "lyla-w4d5", title: "Animal Families and Maps", subject: "Science + Social Studies", std: "1-LS3-1 · NV Soc. Studies Geography", mins: "15–20 min", emoji: "🦋",
        goal: "I can match baby animals to parents, and read a simple map.",
        script: [
          "Say: “Baby animals look like their parents, but not exactly the same. A caterpillar becomes a butterfly!”",
          "Do: Match chick/hen, kitten/cat, caterpillar/butterfly.",
          "Do: Draw a simple map of your home or yard. Add a key: a star for Lyla’s room, a tree for the yard.",
        ],
        mistakes: ["Thinking a caterpillar and butterfly are different animals.", "Forgetting the map key."],
        acts: [
          { t: "match", prompt: "Match each baby to its grown-up.", pairs: [[o("chick", E("🐣"), "chick"), o("hen", E("🐔"), "hen")], [o("kit", E("🐱"), "kitten"), o("cat", E("🐈"), "cat")], [o("cat2", E("🐛"), "caterpillar"), o("bf", E("🦋"), "butterfly")]] },
          { t: "pick", prompt: "On a map, what tells you what the pictures mean?", options: [o("key", E("🗺️"), "the map key"), o("title", E("📄"), "the page number"), o("color", E("🎨"), "the color of the paper")], answer: "key" },
        ],
        offline: { title: "Treasure map of home", steps: ["Draw a simple map of a room or the backyard.", "Hide a small “treasure” (a sticker).", "Lyla draws an X and a map key, then finds the treasure."] },
        check: [
          { q: "A caterpillar grows into a…", options: ["butterfly", "puppy", "fish"], answer: 0 },
          { q: "A map key tells us…", options: ["what the symbols mean", "the weather", "the time"], answer: 0 },
        ],
      },
    ],
  },
  // ======================= LATER MONTHS OUTLINE =======================
  { id: "ly-m2", title: "Month 2 · Butterfly Garden", sub: "Outline", theme: "butterfly", lessons: [], outline: ["Long e and long u (magic e: Pete, cube)", "Reading: retell with details; ask and answer questions (RL.1.1)", "Writing: opinion piece, “My favorite ___” (W.1.1)", "Math: add and subtract within 20 with word problems (1.OA.1)", "Science: sound vibrations (1-PS4-1)", "Social studies: families long ago and today"] },
  { id: "ly-m3", title: "Month 3 · Unicorn Winter", sub: "Outline", theme: "unicorn", lessons: [], outline: ["Blends: bl, cl, fl, st, sp", "Sight words: said, have, like, come, some", "Math: numbers to 120, compare with >, =, < (1.NBT.1, 1.NBT.3)", "Math: measure length with cubes (1.MD.2)", "Science: patterns of the sun, moon, and stars (1-ESS1-1)", "Social studies: maps of our community and Nevada"] },
  { id: "ly-m4", title: "Month 4 · Princess Winter Ball", sub: "Outline", theme: "princess", lessons: [], outline: ["Vowel teams: ai, ay, ee, ea", "Reading: main topic and key details (RI.1.2)", "Writing: how-to writing (W.1.2)", "Math: make a ten to add (1.OA.6)", "Science: young animals and parents (1-LS3-1)", "Social studies: rules, laws, and voting"] },
  { id: "ly-m5", title: "Month 5 · Fairy Valentine", sub: "Outline", theme: "fairy", lessons: [], outline: ["R-controlled vowels: ar, or, er, ir, ur", "Reading fluency: read with expression", "Writing: narrative with a beginning, middle, end (W.1.3)", "Math: tens and ones to 120; adding tens (1.NBT.4, 1.NBT.5)", "Science: light through materials (1-PS4-3)", "Social studies: needs and wants"] },
  { id: "ly-m6", title: "Month 6 · Rainbow Spring", sub: "Outline", theme: "rainbow", lessons: [], outline: ["Diphthongs: oi, oy, ou, ow", "Longer words: compound words", "Math: compare lengths; time review (1.MD.1, 1.MD.3)", "Math: equal shares: halves and fourths (1.G.3)", "Science: patterns in the sky by season (1-ESS1-2)", "Social studies: goods and services"] },
  { id: "ly-m7", title: "Month 7 · Butterfly Ball", sub: "Outline", theme: "butterfly", lessons: [], outline: ["Silent letters and word endings -ed, -ing", "Reading: compare characters (RL.1.9)", "Writing: research a topic with help (W.1.7)", "Math: 3-D shapes and building (1.G.2)", "Science: plant and animal parts that help them survive (1-LS1-1)", "Social studies: symbols of our country and Nevada", "End-of-year review and sticker celebration"] },
];

export const LYLA_LESSONS: LLesson[] = LYLA_UNITS.flatMap((u) => u.lessons);
export const LYLA_LESSON_IDS = LYLA_LESSONS.map((l) => l.id);
export function lylaUnitOf(id: string): LUnit | undefined { return LYLA_UNITS.find((u) => u.lessons.some((l) => l.id === id)); }

export type Charm = { id: string; emoji: string; name: string; rule: string; test: (p: LylaProg) => boolean };
export type LylaProg = { done: Record<string, string>; stars: number; days: string[]; checks: Record<string, [number, number]> };
const doneCount = (p: LylaProg) => Object.keys(p.done).length;
const weekDone = (w: number, p: LylaProg) => { const u = LYLA_UNITS.find((x) => x.week === w); return !!u && u.lessons.length > 0 && u.lessons.every((l) => p.done[l.id]); };
export const CHARMS: Charm[] = [
  { id: "star", emoji: "⭐", name: "First Star", rule: "Finish 1 lesson", test: (p) => doneCount(p) >= 1 },
  { id: "wand", emoji: "🪄", name: "Magic Wand", rule: "Finish 3 lessons", test: (p) => doneCount(p) >= 3 },
  { id: "crown", emoji: "👑", name: "Princess Crown", rule: "Finish Week 1", test: (p) => weekDone(1, p) },
  { id: "unicorn", emoji: "🦄", name: "Unicorn", rule: "Finish Week 2", test: (p) => weekDone(2, p) },
  { id: "fairy", emoji: "🧚‍♀️", name: "Garden Fairy", rule: "Finish Week 3", test: (p) => weekDone(3, p) },
  { id: "rainbow", emoji: "🌈", name: "Rainbow", rule: "Finish Week 4", test: (p) => weekDone(4, p) },
  { id: "butterfly", emoji: "🦋", name: "Butterfly", rule: "Finish 10 lessons", test: (p) => doneCount(p) >= 10 },
  { id: "castle", emoji: "🏰", name: "Castle", rule: "Finish all 20 lessons", test: (p) => LYLA_LESSON_IDS.every((id) => p.done[id]) },
];
