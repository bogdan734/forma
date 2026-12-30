<img src="client/site/img/og.png" width="100%" alt="Forma: the plan knows how you slept">

# Forma

A strength coach that lives in Telegram. It builds each workout around how you slept and feel, counts reps with the phone camera, remembers your working weights and logs food from text or a photo. You run it on your own free Cloudflare account.

<p align="center">
<img src="client/site/img/day.webp" width="24%" alt="Today: readiness, sleep and the plan">
<img src="client/site/img/gym.webp" width="24%" alt="Workout: weight, reps and reserve">
<img src="client/site/img/food.webp" width="24%" alt="Food: calories left and macros">
<img src="client/site/img/body.webp" width="24%" alt="Progress: weight chart">
</p>

**The interface is in Russian only.** The full [README](README.md), [rules](docs/rules.md) and [install guide](docs/install.md) are in Russian too.

> For adults. Forma does not replace a doctor. The load rules come from published research, but no coach, doctor or lawyer has reviewed them yet.

## How it works

- Code calculates load, calories and pain limits by fixed rules. The AI explains and suggests; it cannot change those numbers.
- The camera runs on the phone (MediaPipe). Video never leaves it.
- Records work offline and sync to a Cloudflare Worker with a D1 database, encrypted with a key stored outside the database.
- Food photos and chat use Gemma 4 26B on Workers AI. OpenRouter is optional.
- Plain JavaScript, no framework.

## Measured accuracy

- Food photos: 50 weighed plates from Nutrition5k, mean error per plate 30% by weight and 40% by calories. Large portions tend to be underestimated.
- Rep counting: correct for 48 of 48 exercises on rendered figures. Not tested on real people.

## Try it locally

You need Node.js 22.13 or newer. Telegram and the AI are faked, so no accounts or keys are required.

```bash
npm run build
npm run local
```

Open the printed address and add `/app/`.

## License

Copyright © 2026 Bohdan Havryliuk. [AGPL-3.0](LICENSE). Third-party parts are listed in the [README](README.md#лицензия).
