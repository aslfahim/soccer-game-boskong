# Dead-Ball Duel — Penalty Shootout

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/aslfahim/soccer-game-boskong/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/aslfahim/soccer-game-boskong/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

A penalty shootout duel for the [make.fun best soccer game bounty](https://make.fun/c/best-soccer-game-20261207-1600).

## The game

**Crimson Comets** vs **Azure Arrows** — best of five kicks each, then sudden
death. You shoot for the Comets and keep goal against the Arrows.

- **Shoot:** aim with the mouse or arrow keys, click to lock the power bar,
  click again to bend the curve. Corners beat the keeper; tired legs miss.
- **Keep:** when the Arrows shoot, you are the keeper — move across the goal
  mouth and click to dive. The keeper AI reads your shots the same way.
- **Stamina:** hard shots and full-stretch dives cost stamina, and tired
  players shoot worse and read shots worse. It recovers a little each round.
- **The match ends:** the scoreboard carries the score, the clock and the
  round; after five rounds (or sudden death) the full-time screen names the
  winner with the kick-by-kick log.
- **Feel:** the ball rises and bends with a motion trail and a shadow, the
  crowd jumps and roars on a goal, confetti falls over the goal, and every
  sound — whistle, kick, save, crowd — is synthesised live with WebAudio.

Everything is original: the teams, the kits, the art and the sounds. No
external files, no network requests, no libraries — plain static files under
`game/`.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Mouse + keyboard. `Space` / click advances each step, `R` restarts, `M`
mutes. Screenshots are staged with `?shot=cover`, `?shot=goal`,
`?shot=end` and `?shot=start`; `?demo=1` lets the game play itself.

## Files

- `game/index.html` — the page
- `game/src/config.js` — tuning, teams, pitch geometry
- `game/src/world.js` — shootout rules, ball physics, keeper AI, stamina
- `game/src/input.js` — mouse and keyboard, aim / power / curve locks
- `game/src/render.js` — stadium, pitch, goals, teams, ball, scoreboard
- `game/src/audio.js` — synthesised WebAudio sound effects
- `game/src/shots.js` — staged screenshot scenes
- `game/src/main.js` — the loop and the phase machine
- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
- `serve.ts` — local static server for development

## License

MIT — see [LICENSE](LICENSE).
