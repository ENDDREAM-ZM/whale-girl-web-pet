# Whale Girl Web Pet

A Live2D desktop pet for websites. Drop one `<script>` into a page, and a chibi whale girl moves in:
she blinks, breathes, follows the cursor, can be dragged around, and answers clicks with a speech bubble.

Code is MIT. The Live2D model is non-commercial (CC BY-NC-SA 4.0) — see [NOTICE.md](NOTICE.md).

## Features

- Drag to move, position / size / hidden state persisted per site (`localStorage`)
- Right-click menu: expressions, props, motions, size, sleep, hide, credits
- Idle motions, blinking, eye tracking, auto sleep after a while
- No framework, no build step, no external CDN — `pet.js` + local assets only
- Self-contained: refuses to run on hosts other than the one you enable

## Install

Copy `pet.js`, `vendor/` and `model/` to the same directory on any static host, then add before `</body>`:

```html
<script src="/whale/pet.js" defer></script>
```

All paths resolve relative to `pet.js`, so the folder can live anywhere.

`model/` is about 4.5 MB (moc3 + textures + motions). Serve it with long cache headers;
`vendor/pixi.min.js` and `vendor/cubism4.min.js` are MIT, `vendor/live2dcubismcore.min.js` is
Live2D Cubism Core and must stay under the folder it is loaded from.

### Restrict to your own domain

`pet.js` ships with one host filter near the top:

```js
var HOST = /(^|\.)enddream\.cv$/i;
if (!HOST.test(location.hostname)) return;
```

Change it to your domain (or remove those two lines) before deploying.

### Cross-origin hosting

If the script is served from a different hostname than the page, the host must send
`Access-Control-Allow-Origin: *` for `model/` and `vendor/` (the model JSON and textures are
fetched with XHR). Cloudflare Workers example:

```
/*
  Access-Control-Allow-Origin: *
  Cross-Origin-Resource-Policy: cross-origin
```

## Usage

| Action | Result |
| --- | --- |
| Click | Random reaction: expression, motion, a line of dialogue |
| Drag | Move the pet, snapped to the viewport |
| Right click | Menu: expressions / props / motions / size / sleep / hide / credits |
| Hidden | A small whale button stays behind to bring her back |

Settings live under the `edp-whale-v*` key in `localStorage`.

## Credits

Character and model (non-commercial, CC BY-NC-SA 4.0):

- 上善无形 — original character 「溟月」
- ZipZipPipe — DeepSeek maid whale girl redesign
- 氵六青 (Bilibili UID 11272072) — Live2D model, rigging, motions, expressions

Runtime and reference:

- Live2D Cubism Core © Live2D Inc.
- PIXI.js 6.5.10 (MIT)
- pixi-live2d-display 0.4.0 (MIT)
- Reference project: [Andersen216/dsh-whale-girl-live2d](https://github.com/Andersen216/dsh-whale-girl-live2d) (MIT)

## License

Code in this repository: MIT, see [LICENSE](LICENSE).
Artwork under `model/`: CC BY-NC-SA 4.0, non-commercial, see [NOTICE.md](NOTICE.md).
