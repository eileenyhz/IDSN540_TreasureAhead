# Treasure Ahead! playable prototype

A clickable prototype of **Treasure Ahead!**, a pirate game that uses positive reinforcement to help people quit sports betting. Team Foxtrot, IDSN-540.

**Play it:** open `index.html` in a browser, or visit the GitHub Pages link once it's live.

## How the game works

- **Every betting-free day** moves your ship one stop on the map and opens a chest. With the optional, read-only bank check, the day is confirmed by data and pays double. Without it, you check in yourself.
- **"I feel an urge"** starts a battle. Your moves are real coping skills: a breathing volley, signaling your crew, raising shields (blocking betting apps), and answering the gambling thought (a CBT step).
- **Daily 2-minute drills** practice those skills while calm and load cannon shot for the next urge.
- **The weekly Kraken** is damaged by your whole week. The final blow is a plan for next week's riskiest moment.
- **A slip** restarts the streak but never takes your ship, loot or betting-free day count.

| Currency | Earned by | Used for |
| --- | --- | --- |
| Dabloons | Every betting-free day (double when bank-checked), every urge beaten | Ship upgrades and colors |
| Cannon shot | Daily drills | Breathing volleys in urge battles |
| Upgrade parts | The weekly Kraken chest | One free upgrade |

Every chest shows its contents before it opens: no random loot.

## Jump to any screen

Use the **Jump to screen** menu, or add a screen name to the link, for example `index.html#UrgeBattle` or `index.html#ShipSails`.

## Publish with GitHub Pages

1. Create an empty repository on GitHub, for example `treasure-ahead-demo`.
2. In this folder, run:
   ```
   git remote add origin https://github.com/YOUR-NAME/treasure-ahead-demo.git
   git push -u origin main
   ```
3. On GitHub, open **Settings → Pages**, set **Source** to *Deploy from a branch*, pick `main` and `/ (root)`, and save.
4. After a minute the game is live at `https://YOUR-NAME.github.io/treasure-ahead-demo/`.

## Notes

- Prototype only: no real bank, app blocker or messaging is connected, and walks and crew replies are sped up.
- `vendor/morphdom.min.js` is [morphdom](https://github.com/patrick-steele-idem/morphdom) (MIT license), used to update the screen without restarting animations.
- Art assets are the team's concept art.
