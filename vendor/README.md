# Third-party components

- [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) · [MIT license](./three-license.txt). The browser bundle is in `three.js`.
- [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.22-rc.20250304) · Copyright Google LLC and the MediaPipe Authors · [Apache 2.0](./mediapipe-license.txt).
- [Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker) · [float16 model, version 1](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task).

The four .bin files are gzip-compressed copies of the vision JS module, its WebAssembly loader, the SIMD runtime and the hand model. The browser fetches these files from the same site only when hand tracking is enabled. The package versions are fixed and no third-party script host is needed.
