/**
 * lesson1.js — all content for Lesson 1.
 *
 * `accepts` lists every answer Learn Challenge 2 grades as correct. Matching is
 * done after normalization (see lib/match.js), so casing, spacing, punctuation
 * and leading articles do not need to be represented here.
 *
 * `note` is shown on the study card when the example sentence uses a compound
 * word rather than the bare headword character.
 */

export const vocab = [
  {
    id: 'baoan',
    hanzi: '保安',
    pinyin: "bǎo'ān",
    meaning: 'Security guard',
    pos: 'N',
    example: '保安在门口检查进出人员的证件。',
    exampleMeaning: 'The security guard checks the IDs of people coming and going at the gate.',
    accepts: ['security guard', 'guard', 'security', 'securityguard'],
  },
  {
    id: 'baozhiqi',
    hanzi: '保质期',
    pinyin: 'bǎozhìqī',
    meaning: 'Expiration date',
    pos: 'N',
    example: '买牛奶以前，一定要先看一下保质期。',
    exampleMeaning: 'Before buying milk, always check the expiration date first.',
    accepts: [
      'expiration date', 'expiry date', 'expiration', 'expiry',
      'shelf life', 'best before date', 'best before',
    ],
  },
  {
    id: 'bing',
    hanzi: '饼',
    pinyin: 'bǐng',
    meaning: 'Round flat cake',
    pos: 'N',
    example: '盘子里只剩下一个饼了，你拿去吃吧。',
    exampleMeaning: "There's only one cake left on the plate — go ahead and eat it.",
    accepts: [
      'round flat cake', 'flat cake', 'cake', 'pancake',
      'round cake', 'biscuit', 'flatbread',
    ],
  },
  {
    id: 'chengben',
    hanzi: '成本',
    pinyin: 'chéngběn',
    meaning: 'Production cost',
    pos: 'N',
    example: '如果原材料太贵，产品的成本就会变高。',
    exampleMeaning: 'If raw materials are too expensive, the product’s cost goes up.',
    accepts: ['production cost', 'cost', 'costs', 'manufacturing cost', 'production costs'],
  },
  {
    id: 'cunkuan',
    hanzi: '存款',
    pinyin: 'cúnkuǎn',
    meaning: 'Bank deposit',
    pos: 'N',
    // Source data contained a stray English word ("把 these存款"); corrected to 这些.
    example: '我打算把这些存款用来买一台新电脑。',
    exampleMeaning: 'I plan to use these savings to buy a new computer.',
    accepts: ['bank deposit', 'deposit', 'savings', 'bank savings', 'deposits'],
  },
  {
    id: 'dianshang',
    hanzi: '电商',
    pinyin: 'diànshāng',
    meaning: 'E-commerce',
    pos: 'N',
    example: '现在的电商很方便，你在家里就能买到大部分东西。',
    exampleMeaning: 'E-commerce is very convenient now — you can buy most things from home.',
    accepts: ['e-commerce', 'ecommerce', 'e commerce', 'online business', 'online commerce'],
  },
  {
    id: 'huo',
    hanzi: '伙',
    pinyin: 'huǒ',
    meaning: 'Group / band formed by partners',
    pos: 'N',
    example: '他们俩合伙做小生意。',
    exampleMeaning: 'The two of them went into business together as partners.',
    note: 'The example uses the compound 合伙 (hé huǒ) — "to form a partnership".',
    accepts: [
      'group', 'band', 'partner', 'partners', 'partnership', 'company',
      'group formed by partners', 'band formed by partners or companions',
      'group band formed by partners or companions', 'companions',
    ],
  },
  {
    id: 'jie',
    hanzi: '结',
    pinyin: 'jié',
    meaning: 'To form (a relationship / connection)',
    pos: 'V',
    example: '我们结伴去旅行。',
    exampleMeaning: 'We travelled together as companions.',
    note: 'The example uses the compound 结伴 (jié bàn) — "to go along with a companion".',
    accepts: [
      'to form', 'form', 'to form a relationship', 'form a relationship',
      'to form a connection', 'form a connection', 'to tie', 'tie',
      'to knot', 'knot', 'to bond', 'bond',
    ],
  },
  {
    id: 'anquandai',
    hanzi: '安全带',
    pinyin: 'ānquándài',
    meaning: 'Seat belt',
    pos: 'N',
    example: '坐出租车的时候，坐后排也要系好安全带。',
    exampleMeaning: 'When riding in a taxi, fasten your seat belt even in the back seat.',
    accepts: ['seat belt', 'seatbelt', 'safety belt', 'belt'],
  },
  {
    id: 'bao',
    hanzi: '宝',
    pinyin: 'bǎo',
    meaning: 'Treasure',
    pos: 'N',
    example: '时间是非常宝贵的。',
    exampleMeaning: 'Time is extremely precious.',
    note: 'The example uses the compound 宝贵 (bǎo guì) — "precious, valuable".',
    accepts: ['treasure', 'precious', 'treasured', 'valuable', 'gem', 'jewel'],
  },
];

/**
 * Learn Challenge 3 — 10 multiple-choice questions.
 *
 * `kind` drives how the prompt renders:
 *   'hanzi-to-meaning' — big Chinese prompt, English options
 *   'meaning-to-hanzi' — English prompt, Chinese options
 *
 * Items 9 and 10 were grouped under the "meaning → character" heading in the
 * source, but their content is character → meaning; they are typed accordingly.
 */
export const mcQuestions = [
  {
    kind: 'hanzi-to-meaning',
    prompt: '保安',
    pinyin: "bǎo'ān",
    answer: 'Security guard',
    options: ['Security guard', 'Insurance', 'Conservation', 'Community police'],
  },
  {
    kind: 'hanzi-to-meaning',
    prompt: '保质期',
    pinyin: 'bǎozhìqī',
    answer: 'Expiration date',
    options: ['Expiration date', 'Warranty period', 'Production date', 'Registration deadline'],
  },
  {
    kind: 'hanzi-to-meaning',
    prompt: '成本',
    pinyin: 'chéngběn',
    answer: 'Production cost',
    options: ['Production cost', 'Selling price', 'Profit', 'Revenue'],
  },
  {
    kind: 'hanzi-to-meaning',
    prompt: '存款',
    pinyin: 'cúnkuǎn',
    answer: 'Bank deposit',
    options: ['Bank deposit', 'Loan', 'Cash', 'Income'],
  },
  {
    kind: 'hanzi-to-meaning',
    prompt: '电商',
    pinyin: 'diànshāng',
    answer: 'E-commerce',
    options: ['E-commerce', 'Electronics store', 'Telecom company', 'Online advertising'],
  },
  {
    kind: 'hanzi-to-meaning',
    prompt: '安全带',
    pinyin: 'ānquándài',
    answer: 'Seat belt',
    options: ['Seat belt', 'Airbag', 'Seat', 'Protective net'],
  },
  {
    kind: 'meaning-to-hanzi',
    prompt: 'Going travelling together with a companion is called…?',
    answer: '结伴',
    options: ['结伴', '结婚', '结束', '结果'],
    optionPinyin: { 结伴: 'jiébàn', 结婚: 'jiéhūn', 结束: 'jiéshù', 结果: 'jiéguǒ' },
  },
  {
    kind: 'meaning-to-hanzi',
    prompt: 'Starting a small business together with a partner is called…?',
    answer: '合伙',
    options: ['合伙', '伙食', '伙伴', '同伙'],
    optionPinyin: { 合伙: 'héhuǒ', 伙食: 'huǒshí', 伙伴: 'huǒbàn', 同伙: 'tónghuǒ' },
  },
  {
    kind: 'hanzi-to-meaning',
    prompt: '宝贵',
    pinyin: 'bǎoguì',
    promptLabel: 'What does this word mean?',
    answer: 'Precious, valuable',
    options: ['Precious, valuable', 'Expensive', 'Rare', 'Wealthy'],
  },
  {
    kind: 'hanzi-to-meaning',
    prompt: '月饼',
    pinyin: 'yuèbǐng',
    promptLabel: 'What kind of cake is this?',
    answer: 'Mooncake',
    options: ['Mooncake', 'Cookie', 'Bread', 'Rice cake'],
  },
];

/**
 * Practice Challenge 1 — cloze sentences.
 * Every option carries a `why`; all four are revealed after any selection.
 */
export const clozeQuestions = [
  {
    sentence: '超市里的面包和牛奶都有____，过期以后就不能食用了。',
    translation:
      'The bread and milk in the supermarket both have ____; once past it they cannot be eaten.',
    answer: '保质期',
    options: [
      {
        hanzi: '保质期', pinyin: 'bǎozhìqī', correct: true,
        why: 'Correct — 保质期 is the period during which food stays safe to eat.',
      },
      {
        hanzi: '成本', pinyin: 'chéngběn',
        why: '成本 means production cost; it describes business expenses, not how long food remains safe.',
      },
      {
        hanzi: '存款', pinyin: 'cúnkuǎn',
        why: '存款 means bank deposit; it refers to saved money, not a feature of food.',
      },
      {
        hanzi: '保安', pinyin: "bǎo'ān",
        why: '保安 means security guard; it is a person, not a property of goods.',
      },
    ],
  },
  {
    sentence: '今天的会议已经____，大家可以下班离开了。',
    translation: "Today's meeting has already ____; everyone may finish work and leave.",
    answer: '结束',
    options: [
      {
        hanzi: '结束', pinyin: 'jiéshù', correct: true,
        why: 'Correct — 结束 means to end or finish, which is what a meeting does.',
      },
      {
        hanzi: '结账', pinyin: 'jiézhàng',
        why: '结账 means to pay a bill; it is only used for shops or restaurants, not for meetings.',
      },
      {
        hanzi: '结果', pinyin: 'jiéguǒ',
        why: '结果 is a noun meaning "result"; it cannot be used as a verb in this grammar position.',
      },
      {
        hanzi: '结婚', pinyin: 'jiéhūn',
        why: '结婚 means to get married; it has no relation to finishing a meeting.',
      },
    ],
  },
  {
    sentence: '他们两个人____开了一家小小的店铺。',
    translation: 'The two of them ____ and opened a small shop.',
    answer: '合伙',
    options: [
      {
        hanzi: '合伙', pinyin: 'héhuǒ', correct: true,
        why: 'Correct — 合伙 means to team up as partners in a business.',
      },
      {
        hanzi: '伙食', pinyin: 'huǒshí',
        why: '伙食 means provided meals; it refers to food, not working together in business.',
      },
      {
        hanzi: '伙伴', pinyin: 'huǒbàn',
        why: '伙伴 is a noun for a partner; it cannot be used as a verb here.',
      },
      {
        hanzi: '散伙', pinyin: 'sànhuǒ',
        why: '散伙 means to break up a partnership; it is the opposite meaning of the sentence.',
      },
    ],
  },
  {
    sentence: '坐车的时候一定要系好____，否则会很危险。',
    translation: 'When riding in a car you must fasten your ____, otherwise it is dangerous.',
    answer: '安全带',
    options: [
      {
        hanzi: '安全带', pinyin: 'ānquándài', correct: true,
        why: 'Correct — 安全带 is the seat belt, the thing you fasten (系) in a car.',
      },
      {
        hanzi: '伙伴', pinyin: 'huǒbàn',
        why: '伙伴 means companion or partner; it refers to a person and cannot be fastened.',
      },
      {
        hanzi: '宝贝', pinyin: 'bǎobèi',
        why: '宝贝 means treasure or darling; it is not an item used in cars.',
      },
      {
        hanzi: '结果', pinyin: 'jiéguǒ',
        why: '结果 means result or outcome; it is an abstract concept, not a physical object.',
      },
    ],
  },
  {
    sentence: '时间是非常____的，我们不应该随便浪费。',
    translation: 'Time is extremely ____; we should not waste it carelessly.',
    answer: '宝贵',
    options: [
      {
        hanzi: '宝贵', pinyin: 'bǎoguì', correct: true,
        why: 'Correct — 宝贵 means precious or valuable and naturally modifies 时间 (time).',
      },
      {
        hanzi: '合伙', pinyin: 'héhuǒ',
        why: '合伙 means to run a business together; it describes cooperation and cannot modify 时间.',
      },
      {
        hanzi: '散伙', pinyin: 'sànhuǒ',
        why: '散伙 means to end a partnership; it is an action of breaking up a group.',
      },
      {
        hanzi: '结账', pinyin: 'jiézhàng',
        why: '结账 means to pay bills; it is an action for shopping or dining.',
      },
    ],
  },
];

/**
 * Practice Challenge 2 — a ~100-character story using all ten target words.
 * Six of them are blanked; the rest stay visible so the passage still reads.
 *
 * `segments` is the story in order: strings are fixed text, objects are blanks.
 */
export const story = {
  title: '小王的网店',
  titleEn: "Xiao Wang's Online Shop",
  charCount: 101,
  segments: [
    '小王打算做',
    { answer: '电商', pinyin: 'diànshāng', gloss: 'e-commerce' },
    '，和朋友',
    { answer: '合伙', pinyin: 'héhuǒ', gloss: 'go into partnership' },
    '开网店。他们拿出自己的存款，努力降低',
    { answer: '成本', pinyin: 'chéngběn', gloss: 'production cost' },
    '。第一次送货，小王开车去仓库，上车先系好',
    { answer: '安全带', pinyin: 'ānquándài', gloss: 'seat belt' },
    '。门口的保安提醒他：货物的',
    { answer: '保质期', pinyin: 'bǎozhìqī', gloss: 'expiration date' },
    '很短，要快一点。那天他们卖出了三百个饼。晚上两个人',
    { answer: '结伴', pinyin: 'jiébàn', gloss: 'travel together' },
    '回家，都觉得这段日子非常宝贵。',
  ],
  // Two extra tiles in the word bank that never belong in a blank.
  distractors: [
    { answer: '散伙', pinyin: 'sànhuǒ', gloss: 'break up a partnership' },
    { answer: '结账', pinyin: 'jiézhàng', gloss: 'settle the bill' },
  ],
  translation:
    'Xiao Wang planned to go into e-commerce and opened an online shop in partnership with a '
    + 'friend. They put in their own savings and worked hard to lower costs. On the first '
    + 'delivery Xiao Wang drove to the warehouse, fastening his seat belt before setting off. '
    + 'The security guard at the gate reminded him that the goods had a short expiration date, '
    + 'so he should hurry. That day they sold three hundred cakes. In the evening the two of '
    + 'them travelled home together, both feeling that these days were truly precious.',
};

export default {
  id: 1,
  title: 'Business & Daily Life',
  subtitle: 'Shops, savings and safety — ten everyday words.',
  vocab,
  mcQuestions,
  clozeQuestions,
  story,
};
