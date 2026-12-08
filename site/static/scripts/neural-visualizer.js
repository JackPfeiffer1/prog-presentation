'use strict';

const canvas = document.querySelector('canvas');
const context = canvas.getContext('2d');
const buttons = Array.from(document.querySelectorAll('.network-buttons button'));
const nodeCounts = [1, 1, 1];
const maxNodes = 8;
const radius = 16;
const theme = window.getComputedStyle(canvas);
const lineColor = theme.getPropertyValue('--navy');
// get the CSS colors to match the rest of the color scheme
const nodeColors = [
  theme.getPropertyValue('--border'),
  theme.getPropertyValue('--border-top'),
  '#1b263b',
];

// listen for clicks and key presses to add nodes
// button of buttons is like a for item in list loop in python.
// Ref: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for...of
for (const button of buttons) {
  button.addEventListener('click', handleAddClick);
}

document.addEventListener('keydown', handleKeydown);
canvas.addEventListener('click', handleNodeClick);

// calc the heights for the added nodes
function nodeY(row, count, height) {
  const spacing = 36;
  const top = (height - (count - 1) * spacing) / 2;
  return top + row * spacing;
}

// needed to re-find the column widths based on the canvas width if resized.
function columnPositions(width) {
  return [width / 6, width / 2, width * 5 / 6];
}

function drawNetwork() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  // devicePixelRatio returns the ratio of real displayed pixels vs CSS pixels,
  // needed to scale the content of the canvas to different scales.
  // ref: https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio
  const scale = window.devicePixelRatio;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.scale(scale, scale);

  const columnX = columnPositions(width);

  context.strokeStyle = lineColor;
  context.beginPath();

  // Draw all the needed lines between nodes
  for (let column = 0; column < nodeCounts.length - 1; column++) {
    const nextColumn = column + 1;
    // for each node in the current column
    for (let row = 0; row < nodeCounts[column]; row++) {
      // y position of the current node we're drawing from
      const y = nodeY(row, nodeCounts[column], height);
      // to each node in the next column
      for (let nextRow = 0; nextRow < nodeCounts[nextColumn]; nextRow++) {
        context.moveTo(columnX[column], y);
        context.lineTo(columnX[nextColumn], nodeY(nextRow, nodeCounts[nextColumn], height));
      }
    }
  }
  context.stroke();

  // Draw the nodes
  for (let column = 0; column < nodeCounts.length; column++) { 
    context.fillStyle = nodeColors[column];
    for (let row = 0; row < nodeCounts[column]; row++) {
      const y = nodeY(row, nodeCounts[column], height);
      context.beginPath();
      // draws the circle for node
      context.arc(columnX[column], y, radius, 0, 2 * Math.PI);
      context.fill();
      context.stroke();
    }
  }
}

function addNode(column) {
  if (nodeCounts[column] >= maxNodes) {
    // dont do anything if more than max node amount
    return;
  }
  // add node
  nodeCounts[column]++;
  // disable if reached max, to gray out button
  buttons[column].disabled = nodeCounts[column] === maxNodes;
  // redraw
  drawNetwork();
}

function handleAddClick(event) {
  addNode(buttons.indexOf(event.currentTarget));

}

function handleNodeClick(event) {
  const columnX = columnPositions(canvas.clientWidth);
  for (let column = 0; column < nodeCounts.length; column++) {
    // maybe a little inefficient to go over everything, but will work for now.
    for (let row = 0; row < nodeCounts[column]; row++) {
      const y = nodeY(row, nodeCounts[column], canvas.clientHeight);
      // if distance from click to center node less than radius
      if (Math.hypot(event.offsetX - columnX[column], event.offsetY - y) <= radius) {
        nodeCounts[column]--;
        buttons[column].disabled = false;
        drawNetwork();
        // fast return, because only will be clicking once so no need to keep checking
        return;
      }
    }
  }
}

function handleKeydown(event) {
  // returns -1 when not in the array
  const column = ['1', '2', '3'].indexOf(event.key);
  if (column !== -1) {
    addNode(column);
  }
}

// redraw the network when the window is resized
window.addEventListener('resize', drawNetwork);
drawNetwork();
