# Contributing to Sakura Bot

First off, thanks for taking the time to contribute! 🌸

The following is a set of guidelines for contributing to Sakura Bot. These are not strict rules — use your best judgment.

## How Can I Contribute?

### Report Bugs

Bug reports help us make Sakura better. When reporting a bug, please use the [Bug Report template](https://github.com/jomaabilal90-dotcom/sakura-bot/issues/new?template=bug_report.yml) and include:

- A clear description of the bug
- Steps to reproduce it
- Expected vs actual behavior
- The language you were using
- Your hosting environment (Discloud, self-hosted, etc.)

### Suggest Features

Feature requests are welcome! Use the [Feature Request template](https://github.com/jomaabilal90-dotcom/sakura-bot/issues/new?template=feature_request.yml) and describe:

- The problem or motivation
- Your proposed solution
- Example usage
- Any alternatives you've considered

### Ask Questions

If you have a question, check the [FAQ](https://github.com/jomaabilal90-dotcom/sakura-bot#faq) first. If your question isn't answered there, use the [Question template](https://github.com/jomaabilal90-dotcom/sakura-bot/issues/new?template=question.yml).

### Submit Pull Requests

1. **Fork** the repository
2. Create a **feature branch** from `main`:
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. Make your changes
4. Test your changes thoroughly
5. Commit with a clear message:
   ```bash
   git commit -m "Add: description of your change"
   ```
6. Push to your fork:
   ```bash
   git push origin feature/your-feature-name
   ```
7. Open a **Pull Request** against `main`

## Development Setup

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/sakura-bot.git
cd sakura-bot

# Install dependencies
npm install

# Create .env from template
cp .env.example .env
# Fill in your test tokens

# Run locally
node index.js
```

## Code Style

- Single file architecture (`index.js`) — keep all logic in one file
- Use clear section comments (`// ─── Section Name ───`)
- Keep functions small and focused
- No hardcoded secrets — use environment variables
- Use `const` by default, `let` when needed, never `var`

## Adding a New Language

To add support for a new language:

1. Add detection logic to the `detectLang()` function
2. Add the language name to `LANG_NAMES`
3. Add a language instruction to `langInstruction` in `buildSystemPrompt()`
4. Add NSFW patterns for the language in `NSFW_PATTERNS`
5. Add a NSFW warning message in the message handler
6. Add spontaneous messages in `SPONTANEOUS`
7. Test thoroughly

## Commit Messages

Use clear, descriptive commit messages:

- `Add: new feature`
- `Fix: bug description`
- `Update: changed behavior`
- `Remove: deprecated feature`
- `Docs: documentation changes`

## Questions?

Feel free to open an issue with the "question" label, or reach out to [@bilal36i](https://github.com/bilal36i).
