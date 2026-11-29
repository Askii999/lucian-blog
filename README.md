# Lucian's Blog

[lucian.me.uk](https://lucian.me.uk/) · Notes on technology and life.

## Stack

React 19, TypeScript, Vinext / Vite, Cloudflare Workers, and Tailwind CSS (Node.js 24 for builds).
Markdown and YAML for content, Giscus Discussions for comments, and OpenCC for language conversion.

## Architecture

Markdown / JSON → build-time validation and content snapshot → Workers page routes → React + Liquid Glass.

- `app/`: home, journal, archives, tags, explore, friends, and about pages.
- `components/`: UI and interactions; `app/glass/`: styles and design tokens.
- `content/posts/`: articles, including the unpublished [template](content/posts/template.md); `content/about.*.md`: about pages; `content/profile.json`: author information.
- `content/friends.json`: friend links; `public/`: static assets.
- `lib/`: content loading, localization, and shared logic.

The glass controls and search use the [Liquid Glass UI registry](https://liquidglass.onemorethink.dev/) under its MIT license.
The appearance toggle adapts [Bencho's MIT Liquid Toggle](https://github.com/cabralorenzo/bencho/tree/2702ce8f983519794a9268bb61abd8c282b66fa7/blocks/liq-toggle).


## Friend Links

Append an entry to [`content/friends.json`](content/friends.json) and open a pull request.

## License

Code: MIT. Original writing: CC BY-NC-SA 4.0. See [LICENSE](LICENSE).

Articles have one source in `content/posts/`, written in Chinese, English, or both. The interface is in English and the About page is in Chinese.
