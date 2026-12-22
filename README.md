# GathaLok Desktop

The GathaLok website as a Windows, macOS and Linux app, built with Electron.

The app does not keep its own copy of the screens. Every build takes the
website's code (the `frontend/` folder of
[PrahladWebDev/gathalok](https://github.com/PrahladWebDev/gathalok)) and shows
it in a desktop window. So everything on the website is in the app: Hindi and
English, the tale language switch, rich tales with pictures, the world map,
narration, the daily tale, streaks, shared reading lists, contributing and the
admin pages. When the website gets a new feature, rebuild the app and it has it.

## How it works

- `scripts/build-web.js` builds the website and copies it into `web-dist/`.
- `electron/main.js` shows `web-dist/` from a private `app://gathalok` address.
  The website's calls to `/api/...` are passed on to the real server,
  `https://api.gathalok.prahladsingh.in` (change it with the `GATHALOK_API`
  environment variable). Accounts, tales and bookmarks are the same as on the
  website.
- "Copy link" and other shared links point at `https://gathalok.prahladsingh.in`,
  so people without the app can open them. A link to the website clicked inside
  the app opens inside the app. Other links open in your browser.

## Where the website code comes from

`npm run build:web` uses the first of these that exists:

1. the folder in `GATHALOK_WEB_DIR` (for example `C:\code\gathalok\frontend`),
2. `../gathalok/frontend`, if both repos are cloned side by side,
3. otherwise it downloads the website's `main` branch into `.web-src/`.

## Run it

```bash
npm install
npm start            # builds the website, then opens the app
```

While working on the website itself: run `npm start` in `gathalok/frontend`
(port 3000), then `npm run dev` here.

## Build the installers

```bash
npm run build:win    # release/GathaLok Setup <version>.exe and the .appx for the Microsoft Store
npm run dist         # the installer for the system you are on (macOS: .dmg, Linux: AppImage)
```

No Windows PC? Open the **Actions** tab on GitHub, pick **Desktop (Windows)**,
press **Run workflow**, and download the files from the run's Artifacts.

If `build:win` fails with "Cannot create symbolic link", see
[Build windows fix.md](Build%20windows%20fix.md).

## Microsoft Store

The Store identity is already in `package.json` under `build.appx`. Raise
`version` in `package.json` before every new submission; the Store needs a
higher number each time.
