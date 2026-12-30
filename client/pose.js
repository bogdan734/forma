// Точки тела находит MediaPipe Pose в самом телефоне: кадры и снимки никуда не уходят. Файлы модели лежат в client/pose, без них камеры в приложении нет
window.POSE = (() => {
  const AT = { sh: [11, 12], el: [13, 14], wr: [15, 16], hip: [23, 24], kn: [25, 26], an: [27, 28] }, MORE = { ...AT, mo: [9, 10], fi: [19, 20] };
  // Как ждёт Form: метры от таза, y вверх, z к камере, потом видимость и место на картинке в долях её высоты
  const read = ({ landmarks: [flat], worldLandmarks: [body] }, wide) => body ? Object.fromEntries(Object.entries(AT).map(([k, ids]) => [k, ids.map(i => [body[i].x, -body[i].y, -body[i].z, body[i].visibility, flat[i].x * wide, 1 - flat[i].y])])) : null;
  const start = async o => {
    const { FilesetResolver, PoseLandmarker } = await import('./pose/vision_bundle.mjs'), files = await FilesetResolver.forVisionTasks('./pose/wasm'), run = delegate => PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: './pose/pose_landmarker_lite.task', delegate }, numPoses: 1, ...o });
    // Силуэт библиотека отдаёт только с видеокарты, на процессоре она падает
    return o.outputSegmentationMasks ? run('GPU') : run('GPU').catch(() => run('CPU'));
  };
  return {
    async open() {
      const model = await start({ runningMode: 'VIDEO' }); let last = 0;
      // Время кадра модель принимает только по возрастанию
      return { look: (video, ms) => read(model.detectForVideo(video, last = Math.max(last + 1, ms)), video.videoWidth / video.videoHeight) };
    },
    /** Силуэт человека на снимке и его суставы для Outline. null: никого не нашли. */
    async body(blob) {
      const pic = await createImageBitmap(blob), model = await start({ runningMode: 'IMAGE', outputSegmentationMasks: true });
      try { const { landmarks: [p], segmentationMasks: [m] } = model.detect(pic); return p && m ? { mask: { w: m.width, h: m.height, d: m.getAsFloat32Array() }, joints: Object.fromEntries(Object.entries(MORE).map(([k, ids]) => [k, ids.map(i => [p[i].x, p[i].y])])) } : null } finally { model.close() }
    },
  };
})();
