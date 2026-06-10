<h1 align="center">
  <img src="sakura-avatar.png" width="120" alt="Sakura Avatar"><br>
  Sakura — AI Anime Character Bot
</h1>

<p align="center">
  <strong>A cute, emotional anime girl Discord bot powered by Groq AI & Jikan API</strong><br>
  Speaks 14+ languages, remembers your name, knows everything about anime
</p>

<p align="center">
  <a href="https://discord.com/oauth2/authorize?client_id=1514160353313816698&scope=bot&permissions=274877975552">
    <img src="https://img.shields.io/badge/Add_to_Discord-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Add to Discord">
  </a>
  <a href="https://top.gg/bot/1514160353313816698">
    <img src="https://img.shields.io/badge/Top.gg-FF3366?style=for-the-badge&logo=top.gg&logoColor=white" alt="Top.gg">
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Discord.js-v14-5865F2?style=flat-square&logo=discord&logoColor=white" alt="Discord.js">
  <img src="https://img.shields.io/badge/Groq_AI-Llama_3.3_70B-6366f1?style=flat-square" alt="Groq AI">
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="License">
  <img src="https://img.shields.io/badge/Languages-14+-ff69b4?style=flat-square" alt="Languages">
</p>

---

## About

Sakura is not just another chatbot — she is an anime girl with real emotions who lives in the anime world. She gets happy, sad, angry, embarrassed, bored, excited, jealous, and playful. She remembers people's names, misses regulars when they are gone, and genuinely loves talking about anime.

Unlike generic AI bots, Sakura has a distinct personality — she is sweet but not shy, can be sassy when the mood strikes, and has encyclopedic knowledge of anime spanning every genre from shounen to slice of life, mecha to psychological horror.

### Why Sakura?

- **100% Free** — Uses free-tier APIs (Groq AI, Jikan) and free hosting (Discloud)
- **No API Key Costs** — Groq provides 14,400 free AI requests per day
- **Privacy First** — Zero tracking, zero ads, conversation data stays in RAM
- **Instant Setup** — Clone, configure `.env`, run. That's it.
- **Multi-language** — Auto-detects and responds in your language natively
- **Single File** — All logic in one `index.js` for easy understanding and modification

## Features

| Feature | Description |
|---------|-------------|
| **AI Chat** | Powered by Groq AI (Llama 3.3 70B) — fast, intelligent, contextual responses |
| **14+ Languages** | Arabic, English, Japanese, Chinese, Russian, Hindi, Thai, Korean, French, Spanish, German, Turkish, Indonesian, Portuguese — auto-detected |
| **Language Purity** | Responds entirely in the detected language — never mixes languages in the same message |
| **Anime Search** | Search any anime via Jikan API (MyAnimeList) with rich embeds — `@Sakura anime Naruto` |
| **Anime GIFs** | Random cute anime GIF reactions |
| **Memory System** | Remembers your name, interaction count, and preferred language |
| **NSFW Protection** | Automatic filtering across 10+ languages with 80+ patterns |
| **DM Support** | Chat with Sakura privately in direct messages |
| **Spontaneous Messages** | Occasionally starts conversations on her own |
| **Smart RAM Management** | Auto cleanup every 10 minutes, stays under 100MB |
| **Cloudflare D1** | Optional persistent storage for user data |
| **User Profiles** | Greet returning users, miss regulars, adapt personality per user |

## Demo

<p align="center">
  <img src="https://img.shields.io/badge/Try_it_now-Add_Sakura_to_your_server-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Try it">
</p>

```
User: @Sakura hello!
Sakura: Hey! Nice to see you here. What's on your mind?

User: @Sakura anime Attack on Titan
Sakura: [Rich embed with anime info]
Sakura: Attack on Titan is incredible! The way Isayama builds the mystery around the Titans is masterful.

User: @Sakura أوه انا اشتقت لك
Sakura: وأنا اشتقت لك أيضا! أين كنت كل هذا الوقت؟
```

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- A [Discord Bot Token](https://discord.com/developers/applications)
- A [Groq API Key](https://console.groq.com/) (free — 14,400 requests/day)

### Installation

```bash
# Clone the repository
git clone https://github.com/jomaabilal90-dotcom/sakura-bot.git
cd sakura-bot

# Install dependencies
npm install

# Create your .env file
cp .env.example .env
# Edit .env with your tokens

# Start the bot
node index.js
```

### Environment Variables

Create a `.env` file in the root directory (see `.env.example`):

| Variable | Required | Description |
|----------|----------|-------------|
| `DISCORD_TOKEN` | Yes | Your Discord bot token |
| `GROQ_API_KEY` | Yes | Your Groq API key (free at console.groq.com) |
| `CF_ACCOUNT_ID` | No | Cloudflare account ID (for D1 persistent storage) |
| `CF_API_TOKEN` | No | Cloudflare API token |
| `CF_D1_DATABASE_ID` | No | Cloudflare D1 database ID |

### Deploy to Discloud (Free Hosting)

Sakura is designed to run on [Discloud](https://discloudbot.com) — free Discord bot hosting with persistent Gateway:

1. Create a `discloud.config` file:

```ini
ID=YOUR_BOT_CLIENT_ID
NAME=Sakura
TYPE=bot
MAIN=index.js
RAM=100
VERSION=latest
```

2. Upload via Discloud CLI or dashboard
3. Set environment variables in Discloud dashboard
4. Bot starts automatically and stays online 24/7

## Usage

Just mention Sakura or say her name in any channel:

```
@Sakura hello!
@Sakura anime Attack on Titan
@Sakura what's your favorite anime?
@Sakura أوه ساكورا كيف حالك
@Sakura サクラ、おはよう！
```

You can also DM her directly — she will respond in your language automatically.

### Supported Interactions

| Action | Example |
|--------|---------|
| Chat | `@Sakura how are you?` |
| Anime search | `@Sakura anime One Piece` |
| Recommendations | `@Sakura recommend me a good isekai` |
| Multi-language | `@Sakura مرحبا` / `@Sakura こんにちは` / `@Sakura hola` |
| DM | Send a direct message to the bot |
| Name mention | Just say "Sakura" in any message |

## Architecture

```
sakura-bot/
├── index.js          # Main bot file — all logic in one file
├── package.json      # Dependencies & metadata
├── .env.example      # Environment variable template
├── discloud.config   # Discloud hosting configuration
├── sakura-avatar.png # Bot profile picture
└── README.md         # This file
```

### How It Works

1. **Language Detection** — Analyzes Unicode character ranges and keyword patterns to detect 14 languages
2. **System Prompt** — Dynamically builds a personality prompt based on user profile, language, and familiarity
3. **Groq AI** — Sends conversation history (up to 16 messages) with the system prompt to Llama 3.3 70B
4. **Memory** — Stores user profiles (name, language, interaction count) in RAM with optional D1 persistence
5. **NSFW Filter** — Pattern matching across 10+ languages before processing any message
6. **RAM Cleanup** — Periodic garbage collection, conversation history trimming, and user profile caps

### AI Model

Sakura uses **Llama 3.3 70B Versatile** via Groq API:

- **Speed**: Sub-second response times thanks to Groq's LPU inference
- **Free tier**: 14,400 requests/day, 30 requests/minute
- **Quality**: 70B parameter model provides nuanced, contextual responses
- **Temperature**: 0.9 for varied, spontaneous personality

### Language Detection

Sakura auto-detects languages using Unicode range analysis and keyword patterns:

| Language | Detection Method |
|----------|-----------------|
| Arabic | Unicode range U+0600-U+08FF |
| Japanese | Hiragana/Katakana U+3040-U+30FF |
| Chinese | CJK Unified Ideographs U+4E00-U+9FFF |
| Russian | Cyrillic U+0400-U+04FF |
| Hindi | Devanagari U+0900-U+097F |
| Thai | Thai U+0E00-U+0E7F |
| Korean | Hangul U+AC00-U+D7AF |
| French/Spanish/German | Latin Extended + keyword analysis |
| Turkish/Indonesian/Portuguese | Keyword pattern matching |
| English | Default fallback |

## Privacy

| Aspect | Policy |
|--------|--------|
| Data storage | RAM only (resets on restart) — no external databases by default |
| D1 storage | Optional, only stores user name, language, and interaction count |
| Tracking | None — no analytics, no tracking scripts |
| Ads | None — completely ad-free |
| Data selling | Never — no user data is shared or sold |
| Conversation logs | Stored in RAM, max 16 messages per channel, auto-cleaned |

## Roadmap

- [ ] Slash commands support
- [ ] Anime manga search
- [ ] User-set nicknames for Sakura to use
- [ ] Per-server language preference
- [ ] Anime recommendation quiz
- [ ] Top.gg vote rewards
- [ ] Web dashboard for server admins

## Contributing

Contributions are welcome! Please read the [contributing guidelines](CONTRIBUTING.md) first.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## FAQ

<details>
<summary>Is Sakura free to use?</summary>
Yes! Sakura uses free-tier APIs: Groq AI (14,400 requests/day) and Jikan API (unlimited). Hosting on Discloud is also free (100MB RAM). No credit card required for any service.
</details>

<details>
<summary>Does Sakura support my language?</summary>
Sakura auto-detects and responds in 14+ languages: Arabic, English, Japanese, Chinese, Russian, Hindi, Thai, Korean, French, Spanish, German, Turkish, Indonesian, and Portuguese. More languages can be added by extending the `detectLang()` function and `langInstruction` map.
</details>

<details>
<summary>Can I self-host Sakura?</summary>
Absolutely! Clone the repo, add your tokens to `.env`, run `npm install`, and start with `node index.js`. You can also deploy to Discloud for free, or any Node.js hosting service.
</details>

<details>
<summary>How does Sakura remember me?</summary>
Sakura stores user profiles (name, language, interaction count) in RAM. Regular users get special greetings and warmer responses. With Cloudflare D1 configured, this data persists across restarts.
</details>

<details>
<summary>Is the NSFW filter effective?</summary>
Sakura uses 80+ patterns across 10+ languages including Arabic, English, Japanese, French, Spanish, Portuguese, German, Russian, Turkish, and general internet terms. It also refuses inappropriate topics at the AI level via system prompts. No filter is 100% perfect, but Sakura blocks the vast majority of inappropriate content.
</details>

<details>
<summary>Can I modify Sakura's personality?</summary>
Yes! The entire personality is defined in the `buildSystemPrompt()` function in `index.js`. You can change her traits, add new rules, or completely redesign her character.
</details>

<details>
<summary>Why does Sakura not use slash commands?</summary>
Sakura is designed to feel like a real person chatting in the server, not a command-based tool. Just mention her name and talk naturally. Slash commands are on the roadmap for specific features like anime search.
</details>

## Tech Stack

- **Runtime**: [Node.js](https://nodejs.org/) v18+
- **Discord**: [discord.js](https://discord.js.org/) v14
- **AI**: [Groq SDK](https://www.npmjs.com/package/groq-sdk) — Llama 3.3 70B
- **Anime Data**: [Jikan API](https://jikan.moe/) v4 (MyAnimeList)
- **GIFs**: [GIPHY API](https://developers.giphy.com/)
- **Storage**: [Cloudflare D1](https://developers.cloudflare.com/d1/) (optional)
- **Hosting**: [Discloud](https://discloudbot.com/) (free, 100MB RAM)

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

## Author

Made with love by **[@bilal36i](https://github.com/bilal36i)**

<p align="center">
  <img src="https://img.shields.io/badge/Made_with-💗-ff69b4?style=flat-square" alt="Made with love">
  <img src="https://img.shields.io/badge/Powered_by-Groq_AI-6366f1?style=flat-square" alt="Powered by Groq">
  <img src="https://img.shields.io/badge/Hosted_on-Discloud-5865F2?style=flat-square" alt="Hosted on Discloud">
  <img src="https://img.shields.io/badge/Anime_Data-Jikan_API-ff69b4?style=flat-square" alt="Jikan API">
  <img src="https://img.shields.io/badge/Framework-Discord.js_v14-5865F2?style=flat-square" alt="Discord.js">
</p>

<!-- Keywords for GitHub search: discord bot, anime bot, ai chatbot, groq, llama, jikan, myanimelist, multi-language, anime search, discord.js, node.js, chatbot, nsfw filter, free hosting, discloud, cloudflare d1, sakura, anime girl, ai assistant, conversational ai -->
