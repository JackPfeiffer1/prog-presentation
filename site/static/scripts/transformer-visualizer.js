'use strict';

const stages = document.querySelectorAll('main nav button');
const panels = document.querySelectorAll('main > div > section');
const canvases = document.querySelectorAll('main canvas');
const controls = document.querySelectorAll('main nav + p > button');
const previous = controls[0];
const next = controls[1];

let currentStep = 0;
const words = ['The', 'cat', 'sat'];

// changes the current step of the visualization
function showStep(number) {
  // makes sure that the step exists
  if (number < 0 || number >= stages.length) {
    return;
  }

  currentStep = number;

  // hides the other sections and displays the selected section
  // https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/hidden
  for (let i = 0; i < panels.length; i++) {
    const active = i === currentStep;
    panels[i].hidden = !active;

    // uses aria-current for accessibility to specify the selected stage
    // and also allows CSS to highlight the corresponding button
    // https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current
    stages[i].setAttribute('aria-current', active ? 'step' : 'false');
  }

  // disables the previous and next buttons at the first and last stages
  // https://developer.mozilla.org/en-US/docs/Web/API/HTMLButtonElement/disabled
  previous.disabled = currentStep === 0;
  next.disabled = currentStep === panels.length - 1;
}

function showPrevious() {
  showStep(currentStep - 1);
}

function showNext() {
  showStep(currentStep + 1);
}

function selectStage(event) {
  for (let i = 0; i < stages.length; i++) {
    if (stages[i] === event.currentTarget) {
      showStep(i);
    }
  }
}

function handleKey(event) {
  if (event.key === 'ArrowRight') {
    showNext();
  } else if (event.key === 'ArrowLeft') {
    showPrevious();
  }
}

previous.addEventListener('click', showPrevious);
next.addEventListener('click', showNext);

for (const stage of stages) {
  stage.addEventListener('click', selectStage);
}

document.addEventListener('keydown', handleKey);

function drawLine(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawInput(ctx) {
  const margin = 10;
  const boxWidth = 50;
  const boxHeight = 30;
  const gap = 15;
  const y = (ctx.canvas.height - boxHeight) / 2;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < words.length; i++) {
    const x = margin + i * (boxWidth + gap);

    ctx.fillStyle = 'lightblue';
    ctx.fillRect(x, y, boxWidth, boxHeight);

    ctx.fillStyle = 'black';
    ctx.fillText(words[i], x + boxWidth / 2, y + boxHeight / 2);
  }
}

function drawEmbedding(ctx) {
  const vectors = ['0.1, 0.2', '0.9, 0.1', '0.3, 0.8'];
  const margin = 10;
  const wordWidth = 30;
  const lineWidth = 25;
  const gap = 5;
  const boxWidth = 115;
  const boxHeight = 23;
  const rowGap = 7;
  const lineStart = margin + wordWidth;
  const boxX = lineStart + lineWidth + gap;

  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'gray';

  for (let i = 0; i < words.length; i++) {
    const y = margin + i * (boxHeight + rowGap);
    const centerY = y + boxHeight / 2;

    ctx.fillStyle = 'lightblue';
    ctx.fillRect(boxX, y, boxWidth, boxHeight);

    ctx.fillStyle = 'black';
    ctx.textAlign = 'left';
    ctx.fillText(words[i], margin, centerY);

    ctx.textAlign = 'center';
    ctx.fillText(vectors[i], boxX + boxWidth / 2, centerY);

    drawLine(ctx, lineStart, centerY, lineStart + lineWidth, centerY);
  }
}

function drawAttention(ctx) {
  // gray cells represent future tokens that cannot be seen yet
  const colors = [
    ['steelblue', 'lightgray', 'lightgray'],
    ['lightblue', 'steelblue', 'lightgray'],
    ['#e3eff7', '#528bb5', '#c6e1f2'],
  ];

  const matrixX = 55;
  const matrixY = 20;
  const cellWidth = 35;
  const cellHeight = 22;
  const columnGap = 5;
  const rowGap = 3;
  const labelGap = 10;

  ctx.textBaseline = 'middle';

  for (let i = 0; i < words.length; i++) {
    const x = matrixX + i * (cellWidth + columnGap);
    const y = matrixY + i * (cellHeight + rowGap);

    ctx.fillStyle = 'black';
    ctx.textAlign = 'center';
    ctx.fillText(words[i], x + cellWidth / 2, matrixY - labelGap);

    ctx.textAlign = 'right';
    ctx.fillText(words[i], matrixX - labelGap, y + cellHeight / 2);

    for (let j = 0; j < words.length; j++) {
      const cellX = matrixX + j * (cellWidth + columnGap);

      ctx.fillStyle = colors[i][j];
      ctx.fillRect(cellX, y, cellWidth, cellHeight);
    }
  }
}

function drawNeuron(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fill();
}

function drawFeedForward(ctx) {
  const centerX = ctx.canvas.width / 2;
  const centerY = ctx.canvas.height / 2;
  const layerSpacing = 70;
  const outerSpacing = 40;
  const innerSpacing = 30;
  const radius = 7;
  const inputX = centerX - layerSpacing;
  const outputX = centerX + layerSpacing;
  const outer = [
    centerY - outerSpacing / 2,
    centerY + outerSpacing / 2,
  ];
  const inner = [
    centerY - innerSpacing,
    centerY,
    centerY + innerSpacing,
  ];

  ctx.strokeStyle = 'gray';

  for (const y of outer) {
    for (const middle of inner) {
      drawLine(ctx, inputX, y, centerX, middle);
      drawLine(ctx, centerX, middle, outputX, y);
    }
  }

  ctx.fillStyle = 'steelblue';

  for (const y of outer) {
    drawNeuron(ctx, inputX, y, radius);
    drawNeuron(ctx, outputX, y, radius);
  }

  for (const y of inner) {
    drawNeuron(ctx, centerX, y, radius);
  }
}

function drawPrediction(ctx) {
  const candidates = ['down', 'quietly', 'there'];
  const probabilities = [62, 23, 15];
  const margin = 10;
  const labelX = 5;
  const barX = 55;
  const barWidth = 100;
  const barHeight = 20;
  const rowGap = 10;
  const labelGap = 5;

  ctx.textBaseline = 'middle';

  for (let i = 0; i < candidates.length; i++) {
    const y = margin + i * (barHeight + rowGap);
    const centerY = y + barHeight / 2;
    const filledWidth = probabilities[i] / 100 * barWidth;

    ctx.fillStyle = 'lightgray';
    ctx.fillRect(barX, y, barWidth, barHeight);

    ctx.fillStyle = 'steelblue';
    ctx.fillRect(barX, y, filledWidth, barHeight);

    ctx.fillStyle = 'black';
    ctx.fillText(candidates[i], labelX, centerY);
    ctx.fillText(probabilities[i] + '%', barX + barWidth + labelGap, centerY);
  }
}

// the functions are listed in the same order as the stages in the HTML
const drawings = [
  drawInput,
  drawEmbedding,
  drawAttention,
  drawFeedForward,
  drawPrediction,
];

const canvasWidth = 200;
const canvasHeight = 100;

// the font declaration sets a readable font for the canvas text
// https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/font
const canvasFont = '12px Arial';

for (let i = 0; i < canvases.length; i++) {
  canvases[i].width = canvasWidth;
  canvases[i].height = canvasHeight;

  // getContext gives us the methods needed to draw in 2D
  const ctx = canvases[i].getContext('2d');
  ctx.font = canvasFont;
  drawings[i](ctx);
}

// starts the visualization at the first step
showStep(0);