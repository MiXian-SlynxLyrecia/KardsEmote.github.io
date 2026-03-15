// 等待 Cordova 设备就绪
document.addEventListener('deviceready', init, false);

// DOM 元素
const templateListDiv = document.getElementById('template-list');
const previewCanvas = document.getElementById('previewCanvas');
const ctx = previewCanvas.getContext('2d', { willReadFrequently: true });
const playBtn = document.getElementById('playBtn');
const stopBtn = document.getElementById('stopBtn');
const exportBtn = document.getElementById('exportBtn');
const textInput = document.getElementById('textInput');
const fontSelect = document.getElementById('fontSelect');
const fontSizeInput = document.getElementById('fontSize');
const fontSizeSpan = document.getElementById('fontSizeValue');
const colorPicker = document.getElementById('colorPicker');
const alignSelect = document.getElementById('alignSelect');
const frameDelayInput = document.getElementById('frameDelay');
const frameDelaySpan = document.getElementById('frameDelayValue');

// 偏移量控件
const moveLeft = document.getElementById('moveLeft');
const moveRight = document.getElementById('moveRight');
const moveUp = document.getElementById('moveUp');
const moveDown = document.getElementById('moveDown');
const offsetXSpan = document.getElementById('offsetXValue');
const offsetYSpan = document.getElementById('offsetYValue');

// 分段速度控件
const enableSegmented = document.getElementById('enableSegmented');
const segmentedSpeedGroup = document.getElementById('segmentedSpeedGroup');
const speedFirst = document.getElementById('speedFirst');
const speedSecond = document.getElementById('speedSecond');
const speedFirstSpan = document.getElementById('speedFirstValue');
const speedSecondSpan = document.getElementById('speedSecondValue');

// 全局变量
let templates = [];
let selectedTemplate = null;
let frames = [];
let frameDelaysList = [];
let currentFrame = 0;
let animationTimer = null;
let frameDelay = 200;
let textOffsetX = 0;
let textOffsetY = 0;
let firstSpeed = 300;
let secondSpeed = 100;

// 显示/隐藏分段速度控件
enableSegmented.addEventListener('change', () => {
  segmentedSpeedGroup.style.display = enableSegmented.checked ? 'block' : 'none';
  redrawAndClearFrames();
});

// 分段速度滑块事件
speedFirst.addEventListener('input', () => {
  firstSpeed = parseInt(speedFirst.value);
  speedFirstSpan.textContent = firstSpeed;
  redrawAndClearFrames();
});
speedSecond.addEventListener('input', () => {
  secondSpeed = parseInt(speedSecond.value);
  speedSecondSpan.textContent = secondSpeed;
  redrawAndClearFrames();
});

// 全局速度
frameDelayInput.addEventListener('input', () => {
  frameDelay = parseInt(frameDelayInput.value);
  frameDelaySpan.textContent = frameDelay;
  if (animationTimer) {
    stopAnimation();
    playAnimation();
  }
  redrawAndClearFrames();
});

// 偏移量事件
moveLeft.addEventListener('click', () => {
  textOffsetX -= 1;
  updateOffsetDisplay();
  redrawAndClearFrames();
});
moveRight.addEventListener('click', () => {
  textOffsetX += 1;
  updateOffsetDisplay();
  redrawAndClearFrames();
});
moveUp.addEventListener('click', () => {
  textOffsetY -= 1;
  updateOffsetDisplay();
  redrawAndClearFrames();
});
moveDown.addEventListener('click', () => {
  textOffsetY += 1;
  updateOffsetDisplay();
  redrawAndClearFrames();
});

function updateOffsetDisplay() {
  offsetXSpan.textContent = textOffsetX;
  offsetYSpan.textContent = textOffsetY;
}

function redrawAndClearFrames() {
  if (selectedTemplate && selectedTemplate.image) drawFullText();
  frames = [];
  frameDelaysList = [];
}

// 初始化：加载模板
async function init() {
  try {
    const response = await fetch('resources/templates.json');
    templates = await response.json();
    renderTemplateList();
    if (templates.length > 0) selectTemplate(templates[0]);
  } catch (err) {
    console.error('加载模板失败:', err);
  }
}

function renderTemplateList() {
  templateListDiv.innerHTML = '';
  templates.forEach((t) => {
    const item = document.createElement('div');
    item.className = 'template-item';

    const img = document.createElement('img');
    img.src = 'resources/' + t.ImagePath;
    img.alt = t.Name;

    const nameSpan = document.createElement('div');
    nameSpan.className = 'template-name';
    nameSpan.textContent = t.Name;

    item.appendChild(img);
    item.appendChild(nameSpan);
    item.addEventListener('click', () => selectTemplate(t));
    templateListDiv.appendChild(item);
  });
}

function selectTemplate(template) {
  document.querySelectorAll('.template-item').forEach(el => el.classList.remove('selected'));
  const items = document.querySelectorAll('.template-item');
  for (let item of items) {
    if (item.querySelector('.template-name').textContent === template.Name) {
      item.classList.add('selected');
      break;
    }
  }

  selectedTemplate = template;
  const img = new Image();
  img.onload = () => {
    previewCanvas.width = img.width;
    previewCanvas.height = img.height;
    selectedTemplate.image = img;
    drawFullText();
  };
  img.src = 'resources/' + template.ImagePath;
}

function getTextOptions() {
  return {
    font: fontSelect.value,
    fontSize: parseInt(fontSizeInput.value),
    color: colorPicker.value,
    align: alignSelect.value
  };
}

function drawFullText() {
  if (!selectedTemplate || !selectedTemplate.image) return;
  const text = textInput.value;
  const options = getTextOptions();
  drawTextOnCanvas(ctx, text, options, selectedTemplate.image);
}

function drawTextOnCanvas(context, text, options, bgImage) {
  const canvasWidth = context.canvas.width;
  const canvasHeight = context.canvas.height;
  const maxWidth = Math.floor(canvasWidth * 0.8);
  const { font, fontSize, color, align } = options;

  context.clearRect(0, 0, canvasWidth, canvasHeight);
  context.drawImage(bgImage, 0, 0, canvasWidth, canvasHeight);

  const safeFont = font;
  context.font = `${fontSize}px "${safeFont}", "Microsoft YaHei", "SimHei", sans-serif`;
  context.fillStyle = color;
  context.textBaseline = 'top';

  const lines = [];
  let currentLine = '';
  for (let char of text) {
    let testLine = currentLine + char;
    let metrics = context.measureText(testLine);
    if (metrics.width > maxWidth && currentLine.length > 0) {
      lines.push(currentLine);
      currentLine = char;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);

  if (lines.length === 0) return;

  const lineHeight = fontSize * 1.2;
  const totalHeight = lines.length * lineHeight;
  let startY = Math.max(0, (canvasHeight - totalHeight) / 2);
  startY += textOffsetY;

  for (let line of lines) {
    let lineWidth = context.measureText(line).width;
    let startX;
    if (align === 'left') {
      startX = (canvasWidth - maxWidth) / 2;
    } else if (align === 'right') {
      startX = (canvasWidth + maxWidth) / 2 - lineWidth;
    } else {
      startX = (canvasWidth - lineWidth) / 2;
    }
    startX += textOffsetX;
    context.fillText(line, startX, startY);
    startY += lineHeight;
  }
}

// 生成帧并计算每帧延迟
function generateFramesWithDelays() {
  if (!selectedTemplate || !selectedTemplate.image) return { frames: [], delays: [] };
  const fullText = textInput.value;
  const options = getTextOptions();
  const framesList = [];
  const delaysList = [];

  let useSegmented = enableSegmented.checked && fullText.includes('|');
  let beforeText = fullText;
  let afterText = '';
  if (useSegmented) {
    const parts = fullText.split('|');
    beforeText = parts[0] || '';
    afterText = parts.slice(1).join('|') || '';
  }

  const displayChars = useSegmented ? beforeText + afterText : fullText;

  for (let i = 0; i < displayChars.length; i++) {
    let delay;
    if (!useSegmented) {
      delay = frameDelay;
    } else {
      if (i < beforeText.length) {
        delay = firstSpeed;
      } else {
        delay = secondSpeed;
      }
    }
    delaysList.push(delay);
  }

  for (let i = 1; i <= displayChars.length; i++) {
    const partialText = displayChars.substring(0, i);
    const canvas = document.createElement('canvas');
    canvas.width = previewCanvas.width;
    canvas.height = previewCanvas.height;
    const offCtx = canvas.getContext('2d', { willReadFrequently: true });

    offCtx.drawImage(selectedTemplate.image, 0, 0, canvas.width, canvas.height);
    drawTextOnCanvas(offCtx, partialText, options, selectedTemplate.image);
    framesList.push(canvas);
  }

  return { frames: framesList, delays: delaysList };
}

// 播放动画
function playAnimation() {
  if (animationTimer) return;
  if (frames.length === 0) {
    const result = generateFramesWithDelays();
    frames = result.frames;
    frameDelaysList = result.delays;
  }
  if (frames.length === 0) return;

  currentFrame = 0;
  playNextFrame();
}

function playNextFrame() {
  if (currentFrame >= frames.length) {
    stopAnimation();
    return;
  }

  ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
  ctx.drawImage(frames[currentFrame], 0, 0);

  if (currentFrame < frames.length - 1) {
    const delay = frameDelaysList[currentFrame];
    animationTimer = setTimeout(() => {
      currentFrame++;
      playNextFrame();
    }, delay);
  } else {
    animationTimer = setTimeout(() => {
      stopAnimation();
    }, frameDelaysList[currentFrame - 1]);
  }
}

function stopAnimation() {
  if (animationTimer) {
    clearTimeout(animationTimer);
    animationTimer = null;
  }
  if (selectedTemplate && selectedTemplate.image) {
    drawFullText();
  }
}

// ==================== 导出 GIF（仅保存到文件夹，使用 File 插件） ====================
async function exportGIF() {
  if (!selectedTemplate) {
    alert('请先选择一个模板');
    return;
  }

  if (frames.length === 0) {
    const result = generateFramesWithDelays();
    frames = result.frames;
    frameDelaysList = result.delays;
  }

  if (frames.length === 0) {
    alert('没有可导出的帧，请检查文本内容');
    return;
  }

  const workerUrl = 'js/gif.worker.js';

  const gif = new GIF({
    workers: 2,
    quality: 10,
    width: previewCanvas.width,
    height: previewCanvas.height,
    workerScript: workerUrl,
    transparent: 0xFF00FF
  });

  // 处理帧的透明像素
  const processedFrames = frames.map(frameCanvas => {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = frameCanvas.width;
    tempCanvas.height = frameCanvas.height;
    const tempCtx = tempCanvas.getContext('2d', { willReadFrequently: true });

    tempCtx.drawImage(frameCanvas, 0, 0);

    const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a === 0) {
        data[i] = 0xFF;
        data[i + 1] = 0x00;
        data[i + 2] = 0xFF;
        data[i + 3] = 0xFF;
      } else {
        data[i + 3] = 0xFF;
      }
    }

    tempCtx.putImageData(imageData, 0, 0);
    return tempCanvas;
  });

  for (let i = 0; i < processedFrames.length; i++) {
    gif.addFrame(processedFrames[i], { delay: frameDelaysList[i], copy: true });
  }
  if (processedFrames.length > 0) {
    gif.addFrame(processedFrames[processedFrames.length - 1], { delay: 1000, copy: true });
  }

  gif.on('finished', (blob) => {
    // 直接调用备选保存方案，将文件保存到应用的外部存储目录
    fallbackSave(blob);
  });

  gif.render();
}

// 保存到文件夹：使用 File 插件保存到外部存储（externalDataDirectory）
function fallbackSave(blob) {
  window.resolveLocalFileSystemURL(cordova.file.externalDataDirectory, function (dir) {
    const fileName = 'kards_emote_' + Date.now() + '.gif';
    dir.getFile(fileName, { create: true }, function (fileEntry) {
      fileEntry.createWriter(function (fileWriter) {
        fileWriter.onwriteend = function () {
          alert('GIF 已保存至：' + fileEntry.nativeURL);
        };
        fileWriter.onerror = function (e) {
          alert('写入失败：' + e.toString());
        };
        fileWriter.write(blob);
      }, function (err) {
        alert('获取 FileWriter 失败：' + err.message);
      });
    }, function (err) {
      alert('创建文件失败：' + err.message);
    });
  }, function (err) {
    alert('访问存储目录失败：' + err.message);
  });
}

// 事件监听
textInput.addEventListener('input', () => {
  if (selectedTemplate && selectedTemplate.image) drawFullText();
  frames = [];
  frameDelaysList = [];
});
fontSelect.addEventListener('change', () => {
  if (selectedTemplate && selectedTemplate.image) drawFullText();
  frames = [];
  frameDelaysList = [];
});
fontSizeInput.addEventListener('input', () => {
  fontSizeSpan.textContent = fontSizeInput.value;
  if (selectedTemplate && selectedTemplate.image) drawFullText();
  frames = [];
  frameDelaysList = [];
});
colorPicker.addEventListener('input', () => {
  if (selectedTemplate && selectedTemplate.image) drawFullText();
  frames = [];
  frameDelaysList = [];
});
alignSelect.addEventListener('change', () => {
  if (selectedTemplate && selectedTemplate.image) drawFullText();
  frames = [];
  frameDelaysList = [];
});
playBtn.addEventListener('click', playAnimation);
stopBtn.addEventListener('click', stopAnimation);
exportBtn.addEventListener('click', exportGIF);

// 初始化显示
updateOffsetDisplay();

// init 会在 deviceready 时调用