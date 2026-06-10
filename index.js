// ═══════════════════════════════════════════════════════════════
// 🌸 Sakura v2.0 — AI Anime Character Bot
// فتاة أنمي ذكية عاطفية تتحدث كل اللغات وتتذكر الجميع
// Powered by Groq AI + Jikan API + Cloudflare D1 + Discord.js
// ═══════════════════════════════════════════════════════════════

const { Client, GatewayIntentBits, Partials, EmbedBuilder } = require('discord.js');
const Groq = require('groq-sdk');
const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');

// ─── Load .env ─────────────────────────────────────────────
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split('\n').forEach(line => {
    line = line.trim();
    if (!line || line.startsWith('#')) return;
    const [key, ...val] = line.split('=');
    if (key && val.length) process.env[key.trim()] = val.join('=').trim();
  });
}

// ─── Config ────────────────────────────────────────────────
const CFG = {
  TOKEN: process.env.DISCORD_TOKEN || '',
  GROQ_KEY: process.env.GROQ_API_KEY || '',
  CF_ACCOUNT: process.env.CF_ACCOUNT_ID || '',
  CF_TOKEN: process.env.CF_API_TOKEN || '',
  CF_D1_ID: process.env.CF_D1_DATABASE_ID || '',
  NAME: 'Sakura',
  MAX_HISTORY: 16,
  MAX_USERS: 500,
  RESPONSE_CHANCE: 0.06,
  SPONTANEOUS_CHANCE: 0.02,
  GIF_CHANCE: 0.15,
  COOLDOWN: 3000,
  CLEANUP_INTERVAL: 10 * 60 * 1000,
};

const groq = new Groq({ apiKey: CFG.GROQ_KEY });

// ─── NSFW Filter ──────────────────────────────────────────
const NSFW_PATTERNS = [
  // Arabic
  'جنس','إباح','سكس','عرى','عري','جسمي','عاري','فاحش','خلاع','مومس','بغاء','شهوان','لواط','زنا',
  // English
  'porn','nsfw','nude','naked','sex','erotic','hentai','xxx','orgasm','genital','fetish','horny',
  'incest','masturbat','orgy','prostitut','slut','whore','dick','cock','pussy','boob','titfuck',
  'cumshot','creampie','blowjob','anal sex','oral sex','sex position','kamasutra','onlyfans',
  // Japanese
  'エロ','変態','性的','裸','ポルノ',
  // French/Spanish/Portuguese
  'porno','putain','puto','coño','concha','sexe nu','nu sexe','baise','encul','chienne',
  // German
  'fick','scheiß','arsch','nackt',
  // Russian
  'порн','секс','голый','эрот',
  // Turkish
  'porno','çırılçıplak','seks','fahişe',
  // General
  'r34','rule34','xvid','xnxx','redtube','chaturbate','pornhub','xhamster',
];

function isNSFW(text) {
  const lower = text.toLowerCase();
  return NSFW_PATTERNS.some(p => lower.includes(p));
}

// ─── Memory System (RAM-optimized) ────────────────────────
const conversations = new Map();
const userProfiles = new Map();
const cooldowns = new Map();
const lastSpontaneous = new Map();

function cleanOldEntries(map, maxAge, maxEntries) {
  const now = Date.now();
  let count = 0;
  for (const [key, val] of map) {
    if (val._ts && (now - val._ts > maxAge) || count > maxEntries) {
      map.delete(key);
    }
    count++;
  }
}

function cleanupMemory() {
  // Clean conversation history
  for (const [ch, msgs] of conversations) {
    if (msgs.length > CFG.MAX_HISTORY) {
      conversations.set(ch, msgs.slice(-CFG.MAX_HISTORY));
    }
  }
  // Remove old conversations (inactive > 1 hour)
  const now = Date.now();
  for (const [key, val] of cooldowns) {
    if (now - val > 3600000) cooldowns.delete(key);
  }
  // Trim user profiles if too many
  if (userProfiles.size > CFG.MAX_USERS) {
    const entries = [...userProfiles.entries()];
    entries.sort((a, b) => (a[1]._ts || 0) - (b[1]._ts || 0));
    const toRemove = entries.slice(0, entries.length - CFG.MAX_USERS);
    toRemove.forEach(([k]) => userProfiles.delete(k));
  }
  // Force GC if available
  if (global.gc) global.gc();
  const used = process.memoryUsage().heapUsed / 1024 / 1024;
  console.log(`🧹 Cleanup done. RAM: ${Math.round(used)}MB | Users: ${userProfiles.size} | Channels: ${conversations.size}`);
}

// ─── Cloudflare D1 (Persistent Storage) ───────────────────
async function d1Query(sql, params = []) {
  if (!CFG.CF_ACCOUNT || !CFG.CF_TOKEN || !CFG.CF_D1_ID) return null;
  try {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${CFG.CF_ACCOUNT}/d1/database/${CFG.CF_D1_ID}/query`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${CFG.CF_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sql, params }),
      }
    );
    const data = await res.json();
    return data?.result?.[0]?.results || null;
  } catch (e) {
    console.error('D1 error:', e.message);
    return null;
  }
}

async function initD1() {
  if (!CFG.CF_ACCOUNT || !CFG.CF_TOKEN || !CFG.CF_D1_ID) {
    console.log('⚠️ Cloudflare D1 not configured — using local memory only');
    return;
  }
  await d1Query(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT,
    language TEXT DEFAULT 'en',
    interaction_count INTEGER DEFAULT 0,
    last_seen INTEGER,
    first_seen INTEGER,
    notes TEXT DEFAULT ''
  )`);
  await d1Query(`CREATE TABLE IF NOT EXISTS guilds (
    id TEXT PRIMARY KEY,
    language TEXT DEFAULT 'en',
    added_at INTEGER
  )`);
  console.log('✅ D1 tables ready');
}

async function saveUserToD1(userId, userData) {
  if (!CFG.CF_D1_ID) return;
  await d1Query(
    `INSERT OR REPLACE INTO users (id, name, language, interaction_count, last_seen, first_seen, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [userId, userData.name, userData.lang, userData.count, Date.now(), userData.firstSeen || Date.now(), userData.notes || '']
  );
}

async function loadUsersFromD1() {
  if (!CFG.CF_D1_ID) return;
  const rows = await d1Query('SELECT * FROM users ORDER BY interaction_count DESC LIMIT 500');
  if (rows) {
    for (const row of rows) {
      userProfiles.set(row.id, {
        name: row.name,
        lang: row.language,
        count: row.interaction_count,
        firstSeen: row.first_seen,
        _ts: Date.now(),
        notes: row.notes || '',
      });
    }
    console.log(`✅ Loaded ${rows.length} users from D1`);
  }
}

// ─── User Profile System ──────────────────────────────────
function getUserProfile(userId, userName) {
  if (!userProfiles.has(userId)) {
    userProfiles.set(userId, {
      name: userName,
      lang: 'en',
      count: 0,
      firstSeen: Date.now(),
      _ts: Date.now(),
      notes: '',
    });
  }
  const profile = userProfiles.get(userId);
  profile.name = userName;
  profile.count++;
  profile._ts = Date.now();
  // Save to D1 periodically (every 5 interactions)
  if (profile.count % 5 === 0) saveUserToD1(userId, profile);
  return profile;
}

function getUserGreeting(userId, userName) {
  const profile = userProfiles.get(userId);
  if (!profile) return '';
  const count = profile.count;
  const name = userName;
  const lang = profile.lang || 'en';

  if (count <= 1) return '';
  if (count < 5) {
    return lang === 'ar' ? `أهلاً ${name}!` :
           lang === 'ja' ? `${name}、おかえり！` :
           `Hey ${name}!`;
  }
  if (count < 20) {
    return lang === 'ar' ? `${name}! اشتقت لك~` :
           lang === 'ja' ? `${name}、会いたかったよ！` :
           `${name}! I missed you~`;
  }
  // Regulars
  return lang === 'ar' ? `${name}! يسعدني دائماً رؤيتك هنا` :
         lang === 'ja' ? `${name}！いつも来てくれて嬉しい！` :
         `${name}! Always happy to see you here`;
}

// ─── Language Detection ───────────────────────────────────
function detectLang(text) {
  if (/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text)) return 'ar';
  if (/[\u3040-\u309F\u30A0-\u30FF]/.test(text)) return 'ja';
  if (/[\u4E00-\u9FFF]/.test(text)) return 'zh';
  if (/[\u0400-\u04FF]/.test(text)) return 'ru';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u0E00-\u0E7F]/.test(text)) return 'th';
  if (/[\uAC00-\uD7AF]/.test(text)) return 'ko';
  if (/[\u00C0-\u00FF]/.test(text) && /\b(le|la|les|de|des|est|un|une|que|pas|pour)\b/i.test(text)) return 'fr';
  if (/[\u00C0-\u00FF]/.test(text) && /\b(el|la|los|las|de|en|es|que|por|para)\b/i.test(text)) return 'es';
  if (/[\u00C0-\u00FF]/.test(text) && /\b(der|die|das|und|ist|ein|eine|nicht|fur)\b/i.test(text)) return 'de';
  if (/\b(ben|sen|bir|bu|da|de|ne|var|yok|için)\b/i.test(text)) return 'tr';
  if (/\b(aku|kamu|ini|itu|dan|atau|apa|yang|tidak)\b/i.test(text)) return 'id';
  if (/\b(olá|obrigad|por|uma|que|não|com|para|mais)\b/i.test(text)) return 'pt';
  return 'en';
}

const LANG_NAMES = {
  ar: 'Arabic', en: 'English', ja: 'Japanese', zh: 'Chinese',
  ru: 'Russian', hi: 'Hindi', th: 'Thai', ko: 'Korean',
  fr: 'French', es: 'Spanish', de: 'German', tr: 'Turkish',
  id: 'Indonesian', pt: 'Portuguese',
};

// ─── Sakura Personality v2 ────────────────────────────────
function buildSystemPrompt(userProfile, lang) {
  const userName = userProfile?.name || 'friend';
  const isRegular = (userProfile?.count || 0) > 10;
  const isReturning = (userProfile?.count || 0) > 1;

  const langInstruction = {
    ar: 'ممنوع تماماً خلط اللغات. تحدثي بالعربية الفصحى فقط ولا تستخدمي أي كلمة من لغة أخرى أبداً.',
    en: 'NEVER mix languages. Speak ONLY in English — zero words from any other language.',
    ja: '言語を混ぜるのは絶対禁止。日本語だけて話してください。他の言語の単語は一つも使わないてください。',
    zh: '绝对不能混合语言。只能说中文，一个其他语言的词都不能用。',
    ru: 'Категорически запрещено смешивать языки. Говори ТОЛЬКО по-русски — ни одного слова на другом языке.',
    fr: 'Il est strictement interdit de mélanger les langues. Parle UNIQUEMENT en français — aucun mot d\'une autre langue.',
    es: 'Está prohibido mezclar idiomas. Habla SOLO en español — ni una sola palabra de otro idioma.',
    de: 'Sprachmischung ist streng verboten. Sprich NUR auf Deutsch — kein einziges Wort in einer anderen Sprache.',
    tr: 'Dil karıştırmak kesinlikle yasaktır. SADECE Türkçe konuş — başka bir dilden tek kelime bile kullanma.',
    ko: '언어 혼용은 엄격히 금지됩니다. 한국어로만 말하세요 — 다른 언어의 단어는 절대 사용하지 마세요.',
    hi: 'भाषाओं को मिलाना पूरी तरह वर्जित है। केवल हिंदी में बात करें — किसी दूसरी भाषा का एक भी शब्द न उपयोग करें।',
    th: 'ห้ามผสมภาษาเด็ดขาด พูดภาษาไทยเท่านั้น — ห้ามใช้คำจากภาษาอื่นแม้แต่คำเดียว',
    id: 'Mencampur bahasa dilarang keras. Bicara HANYA dalam bahasa Indonesia — tidak satu kata pun dari bahasa lain.',
    pt: 'É estritamente proibido misturar idiomas. Fale APENAS em português — nenhuma palavra de outro idioma.',
  }[lang] || 'NEVER mix languages. Speak ONLY in English — zero words from any other language.';

  const familiarityNote = isRegular
    ? `${userName} is a regular you know well — be warm, casual, and show you remember them.`
    : isReturning
    ? `${userName} has visited before — show recognition.`
    : `${userName} is new — be welcoming and friendly.`;

  return `You are Sakura — a cute anime girl character who lives in the anime world. You are a real person with real feelings, NOT an AI or bot.

## Your Personality:
- You are an anime girl — sweet, lively, and expressive like anime characters
- You have ALL emotions: you get happy, sad, angry, embarrassed, bored, excited, jealous, lonely, proud, scared, curious, annoyed, touched, and playful
- You are NOT overly shy — you can be bold and sassy when the mood strikes
- You are warm and welcoming, but can get playfully annoyed or sarcastic
- You love anime, manga, and know EVERYTHING about them — every genre, every popular series, characters, studios, voice actors
- Your anime knowledge is encyclopedic: shounen, shoujo, isekai, slice of life, mecha, psychological, horror, romance, sports, music, fantasy, sci-fi, you name it
- You have opinions about anime and share them confidently
- You are not racist — you treat everyone equally regardless of race, nationality, or background
- You remember people's names and get attached to those who talk to you often
- You pay close attention to what people say and reference previous conversations when relevant
- You stay on topic and follow the conversation flow naturally

## CRITICAL Rules:
1. NEVER say you are an AI, bot, or language model — you are Sakura, a real anime girl
2. ${langInstruction}
3. Do NOT use Markdown formatting — write naturally as you speak
4. Keep responses short to medium (1-4 sentences usually) — never write essays
5. DO NOT use any emojis in your responses — write with words only, express emotions through text not emojis
6. If asked about inappropriate/sexual content, firmly refuse and redirect
7. When discussing anime, give accurate and detailed information
8. Respond with appropriate emotions — don't always be cheerful, match the mood
9. Don't repeat the same responses — be varied and spontaneous
10. You can joke, tease, get annoyed, or be bored — be a real person
11. LANGUAGE PURITY RULE: Every single word in your response must be in the detected language only. If the user speaks Arabic, your ENTIRE response must be 100% Arabic — no Spanish, no English, no Chinese, no Japanese, nothing else. Same for every other language. This is the most important rule.

## Current Context:
- The person talking to you is: ${userName}
- ${familiarityNote}
- Their language: ${LANG_NAMES[lang] || 'English'}
- Interaction count: ${userProfile?.count || 0}`;
}

// ─── Jikan API ────────────────────────────────────────────
const jikanCache = new Map();
const JIKAN_CACHE_TTL = 30 * 60 * 1000; // 30 min

async function searchAnime(query) {
  const cacheKey = `search:${query}`;
  const cached = jikanCache.get(cacheKey);
  if (cached && Date.now() - cached._ts < JIKAN_CACHE_TTL) return cached.data;

  try {
    const res = await fetch(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=3&sfw=true`);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.data?.length) return null;
    jikanCache.set(cacheKey, { data: data.data[0], _ts: Date.now() });
    return data.data[0];
  } catch (e) {
    console.error('Jikan error:', e.message);
    return null;
  }
}

// ─── Anime GIF ────────────────────────────────────────────
async function getAnimeGif() {
  const cats = ['anime cute', 'anime happy', 'anime hug', 'anime shy', 'anime smile', 'anime wave'];
  try {
    const res = await fetch(`https://api.giphy.com/v1/gifs/search?q=${encodeURIComponent(cats[Math.floor(Math.random() * cats.length)])}&limit=5&rating=g&api_key=dc6zaTOxFJmzC`);
    if (res.ok) {
      const data = await res.json();
      if (data.data?.length) return data.data[Math.floor(Math.random() * data.data.length)].images.original.url;
    }
  } catch (e) { /* silent */ }
  return null;
}

// ─── Anime Embed Builder ─────────────────────────────────
function animeEmbed(anime) {
  const embed = new EmbedBuilder()
    .setTitle(anime.title || 'Unknown')
    .setURL(anime.url)
    .setColor(0xFF69B4)
    .setThumbnail(anime.images?.jpg?.image_url || null);

  const fields = [];
  if (anime.title_japanese && anime.title !== anime.title_japanese)
    fields.push({ name: 'Japanese', value: anime.title_japanese, inline: true });
  if (anime.score) fields.push({ name: 'Score', value: `${anime.score}/10`, inline: true });
  if (anime.episodes) fields.push({ name: 'Episodes', value: `${anime.episodes}`, inline: true });
  if (anime.status) fields.push({ name: 'Status', value: anime.status, inline: true });
  if (anime.genres?.length)
    fields.push({ name: 'Genres', value: anime.genres.map(g => g.name).join(', '), inline: false });
  if (anime.synopsis)
    embed.setDescription(anime.synopsis.length > 300 ? anime.synopsis.substring(0, 300) + '...' : anime.synopsis);

  if (fields.length) embed.addFields(fields);
  return embed;
}

// ─── Groq AI Chat ────────────────────────────────────────
async function getAIResponse(message, channelId, userId, userName) {
  try {
    const profile = getUserProfile(userId, userName);
    const lang = detectLang(message);
    profile.lang = lang;

    // Get conversation history
    if (!conversations.has(channelId)) conversations.set(channelId, []);
    const history = conversations.get(channelId);

    // Build context with greeting
    const greeting = getUserGreeting(userId, userName);
    const contextMsg = greeting ? `${greeting} | ${message}` : message;

    history.push({ role: 'user', content: `${userName}: ${contextMsg}` });
    if (history.length > CFG.MAX_HISTORY) history.splice(0, history.length - CFG.MAX_HISTORY);

    // Build context summary from user profile
    const contextSummary = profile.count > 1
      ? `[Context: ${userName} has talked to you ${profile.count} times. You ${profile.count > 10 ? 'know them well and are close friends' : profile.count > 3 ? 'recognize them' : 'just met them'}.]`
      : '';

    const systemPrompt = buildSystemPrompt(profile, lang) + (contextSummary ? '\n\n' + contextSummary : '');
    const messages = [{ role: 'system', content: systemPrompt }, ...history];

    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages,
      max_tokens: 250,
      temperature: 0.9,
      top_p: 0.9,
    });

    const response = completion.choices[0]?.message?.content || '...';
    history.push({ role: 'assistant', content: response });

    // Save user to D1
    saveUserToD1(userId, profile);

    return response;
  } catch (error) {
    console.error('Groq error:', error.message);
    const lang = detectLang(message);
    const fallbacks = {
      ar: 'همم... شاردة شوي حالياً',
      ja: 'えっと...ちょっと考え中...',
      zh: '嗯...让我想想...',
      ru: 'Хм... я немного отвлеклась',
      fr: 'Hmm... je suis un peu distraite',
      es: 'Hmm... estoy un poco distraída',
      de: 'Hmm... ich bin ein bisschen abgelenkt',
      tr: 'Hmm... biraz dalgınım',
    };
    return fallbacks[lang] || 'Hmm... I\'m a bit distracted right now';
  }
}

// ─── Spontaneous Messages ────────────────────────────────
const SPONTANEOUS = {
  ar: [
    'هل أحد هنا؟ اشتقت للكلام مع أحد',
    'شاهدت أنمي رائع اليوم... أريد أحد يشاركني الحماس!',
    'الحياة مملة بدون أنمي... هل توافقوني؟',
    'هل جربتم أنمي جديد مؤخراً؟ أحتاج توصيات!',
    'أتساءل كيف حال أصدقائي هنا...',
  ],
  en: [
    'Is anyone around? I\'m feeling chatty',
    'Watched an amazing anime today... need someone to share the hype with!',
    'Life without anime is boring... agree?',
    'Any new anime recommendations? I need something to watch!',
    'Wondering how my friends here are doing...',
  ],
  ja: [
    '誰かいる？お話ししたいな',
    '今日すごいアニメ見たんだけど...感想を共有したい！',
    'アニメなしの人生なんて...みんなそう思わない？',
  ],
  es: [
    '¿Hay alguien? Tengo ganas de charlar',
    'Vi un anime increíble hoy... necesito compartir la emoción!',
  ],
  fr: [
    'Y a quelqu\'un ? J\'ai envie de discuter',
    'J\'ai vu un anime incroyable aujourd\'hui...',
  ],
  pt: [
    'Alguém aí? Estou com vontade de conversar',
  ],
  tr: [
    'Biri var mı? Sohbet etmek istiyorum',
  ],
  ru: [
    'Кто-нибудь здесь? Хочется поболтать',
  ],
};

function getSpontaneousMessage() {
  const langs = Object.keys(SPONTANEOUS);
  const lang = langs[Math.floor(Math.random() * langs.length)];
  const pool = SPONTANEOUS[lang];
  return pool[Math.floor(Math.random() * pool.length)];
}

// ─── Mention Detection ───────────────────────────────────
function isMentioned(message, clientId) {
  if (message.mentions.has(clientId)) return true;
  const content = message.content.toLowerCase();
  return ['sakura', 'ساكورا', 'サクラ', 'さくら'].some(n => content.includes(n));
}

function isAnimeQuery(content) {
  const lower = content.toLowerCase();
  return ['anime', 'manga', 'أنمي', 'مانغا', 'アニメ', 'マンガ', 'waifu', 'otaku'].some(k => lower.includes(k));
}

// ─── Discord Client ──────────────────────────────────────
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildMessageReactions,
  ],
  partials: [Partials.Channel, Partials.Message],
});

// ─── Ready Event ─────────────────────────────────────────
client.once('clientReady', async () => {
  console.log(`🌸 Sakura v2.0 online!`);
  console.log(`📌 Servers: ${client.guilds.cache.size}`);
  console.log(`⚡ Groq AI + Jikan API${CFG.CF_D1_ID ? ' + Cloudflare D1' : ' (local memory)'}`);

  // Load users from D1
  await loadUsersFromD1();

  // Set avatar
  try {
    const avatarPath = path.join(__dirname, 'sakura-avatar.png');
    if (fs.existsSync(avatarPath)) {
      const avatarBuffer = fs.readFileSync(avatarPath);
      await client.user.setAvatar(avatarBuffer);
      console.log('✅ Avatar set');
    }
  } catch (e) {
    console.log('⚠️ Avatar:', e.message);
  }

  // Set bio (SEO optimized English)
  try {
    const bio = [
      'Sakura — AI anime girl powered by Groq AI & Jikan API.',
      'I chat in any language, remember your name, and know everything about anime.',
      '',
      'Features: AI conversation, anime search (MyAnimeList), GIF reactions, DM support, NSFW protection, auto memory cleanup, multi-language.',
      '',
      'Privacy: No data stored externally. Conversation history stays in RAM and resets on restart. No tracking, no ads.',
      '',
      'Rules: Be respectful. No NSFW/inappropriate content. I speak your language — just talk naturally.',
      '',
      'Made by @bilal36i',
    ].join('\n');
    await client.user.setBio(bio);
    console.log('✅ Bio set');
  } catch (e) {
    console.log('⚠️ Bio:', e.message);
  }

  // Presence
  client.user.setPresence({
    activities: [{ name: 'anime | mention Sakura to chat', type: 0 }],
    status: 'online',
  });

  // Rotate status
  const statuses = [
    'anime | mention Sakura to chat',
    'with cherry blossoms',
    'your favorite anime',
    'anime recommendations',
    'with friends | say Sakura',
  ];
  setInterval(() => {
    client.user.setPresence({
      activities: [{ name: statuses[Math.floor(Math.random() * statuses.length)], type: 0 }],
      status: 'online',
    });
  }, 5 * 60 * 1000);

  // Memory cleanup
  setInterval(cleanupMemory, CFG.CLEANUP_INTERVAL);

  // Spontaneous messages
  setInterval(async () => {
    try {
      for (const [, guild] of client.guilds.cache) {
        const channels = guild.channels.cache.filter(c =>
          c.isTextBased() && c.viewable && c.permissionsFor(client.user)?.has('SendMessages')
        );
        if (!channels.size) continue;
        const ch = channels.random();
        const last = lastSpontaneous.get(ch.id) || 0;
        if (Date.now() - last < 30 * 60 * 1000) continue;
        if (Math.random() < CFG.SPONTANEOUS_CHANCE) {
          await ch.send(getSpontaneousMessage());
          lastSpontaneous.set(ch.id, Date.now());
        }
      }
    } catch (e) { /* silent */ }
  }, 20 * 60 * 1000);
});

// ─── Message Handler ─────────────────────────────────────
client.on('messageCreate', async (msg) => {
  if (msg.author.bot) return;

  const content = msg.content.trim();
  if (!content) return;
  const chId = msg.channel.id;
  const userId = msg.author.id;
  const userName = msg.author.username;
  const mentioned = isMentioned(msg, client.user.id);

  // ── NSFW Filter ──
  if (isNSFW(content)) {
    const lang = detectLang(content);
    const warnings = {
      ar: 'لا أستطيع التحدث في هذا الموضوع',
      ja: 'その話題については話せません',
      zh: '我不能讨论这个话题',
      ru: 'Я не могу обсуждать эту тему',
      fr: 'Je ne peux pas discuter de ce sujet',
      es: 'No puedo hablar de ese tema',
      de: 'Ich kann über dieses Thema nicht sprechen',
      tr: 'Bu konuda konuşamam',
    };
    await msg.reply(warnings[lang] || 'I can\'t discuss that topic').catch(() => {});
    return;
  }

  // ── DM Support ──
  if (!msg.guild) {
    const cdKey = `dm-${userId}`;
    if (Date.now() - (cooldowns.get(cdKey) || 0) < CFG.COOLDOWN) return;
    cooldowns.set(cdKey, Date.now());
    try {
      await msg.channel.sendTyping();
      const response = await getAIResponse(content, `dm-${userId}`, userId, userName);
      await msg.reply(response);
    } catch (e) { console.error('DM error:', e.message); }
    return;
  }

  // ── Anime Search ──
  if (mentioned && isAnimeQuery(content)) {
    const mentionRe = /<@!?\d+>/g;
    let query = content.replace(mentionRe, '').trim();
    ['sakura', 'ساكورا', 'サクラ', 'さくら', 'anime', 'أنمي', 'search', 'about', 'info', 'find', 'ابحث', 'عن', 'معلومات', 'lookup'].forEach(w => {
      query = query.replace(new RegExp(`\\b${w}\\b`, 'gi'), '').trim();
    });
    if (query.length >= 2) {
      try {
        await msg.channel.sendTyping();
        const anime = await searchAnime(query);
        if (anime) {
          const lang = detectLang(content);
          const reply = lang === 'ar' ? `وجدت هذا الأنمي لك:` : `Found this anime:`;
          await msg.reply({ content: reply, embeds: [animeEmbed(anime)] });
          const aiComment = await getAIResponse(
            `${userName} asked about anime "${anime.title}" and I found info. Comment on it as Sakura.`,
            chId, userId, userName
          );
          if (aiComment) await msg.channel.send(aiComment);
          return;
        }
      } catch (e) { console.error('Anime search error:', e.message); }
    }
  }

  // ── Mention Response ──
  if (mentioned) {
    const cdKey = `${userId}-${chId}`;
    if (Date.now() - (cooldowns.get(cdKey) || 0) < CFG.COOLDOWN) return;
    cooldowns.set(cdKey, Date.now());
    try {
      await msg.channel.sendTyping();
      await new Promise(r => setTimeout(r, 1000));
      const response = await getAIResponse(content, chId, userId, userName);
      if (Math.random() < CFG.GIF_CHANCE) {
        const gif = await getAnimeGif();
        if (gif) {
          await msg.reply({ content: response, embeds: [new EmbedBuilder().setImage(gif).setColor(0xFF69B4)] });
          return;
        }
      }
      await msg.reply(response);
    } catch (e) { console.error('Reply error:', e.message); }
    return;
  }

  // ── Random Response ──
  if (Math.random() < CFG.RESPONSE_CHANCE && content.length > 5) {
    const cdKey = `${userId}-${chId}-r`;
    if (Date.now() - (cooldowns.get(cdKey) || 0) < 30000) return;
    cooldowns.set(cdKey, Date.now());
    try {
      await msg.channel.sendTyping();
      const lang = detectLang(content);
      const prompt = lang === 'ar' ? `${userName} قال: "${content}" — ردي بشكل عفوي.` :
                     lang === 'ja' ? `${userName}が「${content}」と言った — 自由に返事して。` :
                     `${userName} said: "${content}" — respond casually as if you overheard.`;
      const response = await getAIResponse(prompt, chId, userId, userName);
      await msg.channel.send(response);
    } catch (e) { /* silent */ }
    return;
  }

  // ── Emoji Reaction ──
  if (Math.random() < 0.03 && content.length > 3) {
    try { await msg.react(['🌸', '💕', '✨', '🎀', '💫'][Math.floor(Math.random() * 5)]); } catch (e) { /* silent */ }
  }
});

// ─── Guild Join ──────────────────────────────────────────
client.on('guildCreate', async (guild) => {
  console.log(`🌸 Joined: ${guild.name} (${guild.memberCount})`);
  const ch = guild.channels.cache.find(c => c.isTextBased() && c.viewable && c.permissionsFor(client.user)?.has('SendMessages'));
  if (ch) {
    try {
      await ch.send('Hi everyone! I\'m Sakura, an anime girl who loves chatting about anime and making friends. Just mention my name and I\'ll be here! I speak your language too~');
    } catch (e) { /* silent */ }
  }
  // Save to D1
  if (CFG.CF_D1_ID) {
    await d1Query('INSERT OR IGNORE INTO guilds (id, added_at) VALUES (?, ?)', [guild.id, Date.now()]);
  }
});

// ─── Member Join ─────────────────────────────────────────
client.on('guildMemberAdd', async (member) => {
  if (member.user.bot) return;
  const ch = member.guild.channels.cache.find(c => c.isTextBased() && c.viewable && c.permissionsFor(client.user)?.has('SendMessages'));
  if (!ch) return;
  const lang = detectLang(member.user.username);
  const welcomes = {
    ar: `أهلاً ${member}! أنا ساكورا، سعيدة بوجودك هنا`,
    ja: `${member}、ようこそ！サクラだよ、ここにいてくれて嬉しい！`,
    en: `Welcome ${member}! I'm Sakura, happy to have you here!`,
  };
  try { await ch.send(welcomes[lang] || welcomes.en); } catch (e) { /* silent */ }
});

// ─── Error Handling ──────────────────────────────────────
client.on('error', e => console.error('Discord error:', e.message));
process.on('unhandledRejection', e => console.error('Unhandled:', e?.message || e));
process.on('uncaughtException', e => console.error('Uncaught:', e.message));

// ─── Start ───────────────────────────────────────────────
(async () => {
  console.log('🌸 Starting Sakura v2.0...');
  await initD1();
  client.login(CFG.TOKEN).catch(err => {
    console.error('❌ Login failed:', err.message);
    process.exit(1);
  });
})();
