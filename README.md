# Lucian's Journal

[lucian.me.uk](https://lucian.me.uk/) · Notes on technology and life.

## Stack

React 19, TypeScript, Vinext / Vite, Cloudflare Workers, and Tailwind CSS (Node.js 24 for builds).
Markdown and YAML for content and Giscus Discussions for comments.

## Architecture

The build validates every Markdown file, including drafts. The [journal compiler](scripts/compile-journal.mjs) then generates two artifacts from the same list of published articles.

- `lib/generated/content.json` supplies page metadata, normalized tags, excerpts and reading times to the Worker. The journal, archives, RSS feed and sitemap share this list.
- `lib/generated/bodies.json` supplies Markdown to article routes. On the journal page the browser loads this file as a separate chunk on the first nonempty search. Title and tag matching works while it loads.

Run `npm run dev` to regenerate content and start the development server. After editing Markdown, run `node scripts/generate-content.mjs` to refresh both files. The [invariant tests](docs/invariants.md) run with `npm test`. Run `npm run build` followed by `node scripts/smoke.mjs` to check the production routes.

## Source layout

- `app/`: home, journal, archives, tags, explore, friends, and about pages.
- `components/`: UI and interactions; `app/glass/`: styles and design tokens.
- `content/posts/`: articles, including the unpublished [template](content/posts/template.md); `content/about.*.md`: about pages; `content/profile.json`: author information.
- `content/friends.json`: friend links; `public/`: static assets.
- `lib/`: content loading, localization, and shared logic.

The glass controls and search use the [Liquid Glass UI registry](https://liquidglass.onemorethink.dev/) under its MIT license.
Action Button, Sweep, Card, Lens, and their shared renderer use the [upstream 3.4 source](https://github.com/bilalgursen/liquid-glass/tree/03e26e0836357ade7931f55cb4a11cfe9c92076c/src/components/liquid-glass).
The header uses the Tabs styling with Lens support for native navigation links.
The opening title and DIVE IN button set the current in motion. The river curls into a two-armed spiral that turns and expands. The same particles then drift toward highlights sampled from the visible ocean wallpaper. Escape and Skip intro go straight to the home page.
The theme switch uses the Action Button's centered wave. Both the home and About scenes render a moving curtain on a WebGL mesh.
The home page adds [WebGL2 surface reflections, light shafts and rising bubbles](lib/ocean-shaders.ts) to the underwater scene. It runs at up to 24 fps and pauses in hidden tabs. Reading pages, reduced motion and devices without WebGL2 use the static image. Open `/?intro=1` to replay the entrance in a returning session with motion enabled.

The daylight and moonlight backgrounds are AI-generated WebP assets. The [landscape module](lib/landscape.ts) pairs each theme with its image. [SiteCard](components/site-card.tsx) adjusts tint and blur to suit the amount of text.

## Local soundtrack

The preview reads the supplied SeaBed main menu track from `.local/seabed-bgm30.ogg`. Vite serves the packed track on loopback during development and preview. The audio stays out of Git and the Worker build.

Open `/?intro=1` and press **DIVE IN**. The title screen preloads *Just a Little* and playback starts on entry unless Sound is off. The speaker control also starts playback directly on any page. Volume and the entry preference are saved locally.


## Friend Links

Append an entry to [`content/friends.json`](content/friends.json) and open a pull request.

## License

Code: MIT. Original writing: CC BY-NC-SA 4.0. See [LICENSE](LICENSE).

Articles have one source in `content/posts/`, written in Chinese, English, or both. The interface is in English and the About page is in Chinese.
