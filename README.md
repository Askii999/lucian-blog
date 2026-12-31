# Lucian's Journal

[lucian.me.uk](https://lucian.me.uk/) · Notes on technology and life.

## Stack

- **Framework**: React 19, TypeScript, Vinext / Vite, Tailwind CSS
- **Runtime & Build**: Cloudflare Workers, Node.js 24
- **Content & Comments**: Markdown / YAML, Giscus Discussions

## Development

```bash
npm run dev                        # Regenerate content and start dev server
node scripts/generate-content.mjs  # Refresh content artifacts after editing Markdown
npm test                           # Run invariant tests (see docs/invariants.md)
npm run build && node scripts/smoke.mjs  # Build and verify production routes
```

Open `/?intro=1` to replay the opening animation in a returning session.

## Architecture & Layout

Every Markdown file (including drafts) is validated at build time. [`scripts/compile-journal.mjs`](scripts/compile-journal.mjs) compiles published posts into two artifacts:

- `lib/generated/content.json` — metadata, normalized tags, excerpts, and reading times (shared by the journal, archives, RSS, and sitemap).
- `lib/generated/bodies.json` — article bodies, lazy-loaded on the journal page when full-text search is triggered.

```text
app/            # Pages (home, journal, archives, tags, explore, friends, about) & glass tokens
components/     # UI components and WebGL/canvas scenes
content/        # Posts (content/posts/), About pages, profile.json, and friends.json
lib/            # Content loaders, shaders, localization, and shared utilities
public/         # Static assets and audio
```

## Friend Links

Append your entry to [`content/friends.json`](content/friends.json) and open a pull request.

## Credits & License

- **Code**: MIT License. See [LICENSE](LICENSE).
- **Writing**: CC BY-NC-SA 4.0.
- **UI**: Glass controls are adapted from [Liquid Glass UI](https://liquidglass.onemorethink.dev/) (MIT). The header uses the [v4 Tab Bar springs and lens optics](https://github.com/bilalgursen/liquid-glass/tree/64e81488d06060c6e5d3a4625a25d8fcf31afc0b/src/components/liquid-glass) with native links. The [motion module](components/vendor/liquid-glass/glass-tab-bar-motion.ts) includes the upstream MIT notices.
- **Media**: Daylight and moonlight backgrounds are AI-generated WebP assets. The background track *Just a Little* (`public/audio/just-a-little.mp3`) is from the visual novel *SeaBed* and is **not** covered by this repository's MIT license.
