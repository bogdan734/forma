Модель позы и её движок для камеры в приложении. Работают в телефоне, кадры никуда не уходят.

- `vision_bundle.mjs`, `wasm/`: MediaPipe Tasks Vision 0.10.17, Google, лицензия Apache 2.0, https://www.npmjs.com/package/@mediapipe/tasks-vision
- `pose_landmarker_lite.task`: Pose Landmarker Lite (float16), Google, лицензия Apache 2.0, https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker, sha256 `59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a`

Меняешь любой из этих файлов: смени имя склада `KEEP` в `client/sw.js` (иначе у людей останется старый) и прогони `python3 tests/vision/check.py`.
