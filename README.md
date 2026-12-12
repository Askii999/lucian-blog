# Lucian's Blog

[lucian.me.uk](https://lucian.me.uk/) · Notes on technology and life.

## Stack

React 19, TypeScript, Vinext / Vite, Cloudflare Workers, and Tailwind CSS (Node.js 24 for builds).
Markdown and YAML for content and Giscus Discussions for comments.

## Architecture

Markdown / JSON → build-time validation and content snapshot → Workers page routes → React + Liquid Glass.

- `app/`: home, journal, archives, tags, explore, friends, and about pages.
- `components/`: UI and interactions; `app/glass/`: styles and design tokens.
- `content/posts/`: articles, including the unpublished [template](content/posts/template.md); `content/about.*.md`: about pages; `content/profile.json`: author information.
- `content/friends.json`: friend links; `public/`: static assets.
- `lib/`: content loading, localization, and shared logic.

The glass controls and search use the [Liquid Glass UI registry](https://liquidglass.onemorethink.dev/) under its MIT license.
Action Button, Sweep, Card, Lens, and their shared renderer use the [upstream 3.4 source](https://github.com/bilalgursen/liquid-glass/tree/03e26e0836357ade7931f55cb4a11cfe9c92076c/src/components/liquid-glass).
The header uses the Tabs styling with Lens support for native navigation links.
The appearance toggle adapts [Bencho's MIT Liquid Toggle](https://github.com/cabralorenzo/bencho/tree/2702ce8f983519794a9268bb61abd8c282b66fa7/blocks/liq-toggle).


## Friend Links

Append an entry to [`content/friends.json`](content/friends.json) and open a pull request.

## License

Code: MIT. Original writing: CC BY-NC-SA 4.0. See [LICENSE](LICENSE).

Articles have one source in `content/posts/`, written in Chinese, English, or both. The interface is in English and the About page is in Chinese.
