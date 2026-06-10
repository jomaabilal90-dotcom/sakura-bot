# Changelog

All notable changes to Sakura Bot will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2025-06-10

### Added
- AI Chat powered by Groq AI (Llama 3.3 70B) with sub-second responses
- 14+ language support with auto-detection and language purity
- Anime search via Jikan API (MyAnimeList) with rich Discord embeds
- Anime GIF reactions via GIPHY API
- Memory system — remembers user names, languages, and interaction counts
- NSFW protection with 80+ patterns across 10+ languages
- DM support for private conversations
- Spontaneous message feature — Sakura starts conversations on her own
- Smart RAM management with auto-cleanup every 10 minutes (under 100MB)
- Cloudflare D1 optional persistent storage for user data
- User profiles with personalized greetings and familiarity levels
- Discloud free hosting support
- Emoji reactions on random messages
- Welcome messages for new server members
- Rotating status messages
- Custom avatar support
- SEO-optimized bot bio

### Technical
- Built with discord.js v14
- Groq SDK integration (Llama 3.3 70B Versatile)
- Jikan API v4 integration for anime data
- GIPHY API integration for anime GIFs
- Cloudflare D1 integration for optional persistence
- Single-file architecture (index.js)
- RAM stays under 100MB with periodic garbage collection
- Conversation history capped at 16 messages per channel
- User profile cap at 500 users in RAM
- 3-second cooldown between responses
