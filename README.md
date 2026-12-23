# Missed-session reshuffler

A one-page prototype for aitrainingplan.app. You tap the session you missed, say why, and the rest of the week rearranges with a reason for each move.

- `reshuffle.js` holds the planning rules and has no dependencies.
- `index.html` is the page.
- `node test.js` checks the rules across thousands of weeks.

## Rules
1. Hard days are never placed back to back.
2. The new week never has more training minutes than the original.
3. The long run is protected first, then intervals, then tempo.
4. A session missed through tiredness means the next day stays easy.
5. After illness or pain, nothing is made up and the remaining hard sessions become easy.

It looks at one Monday to Sunday week, so it does not check Sunday against the following Monday. The session lengths and priorities are simple defaults, not a coach's prescription.
