class GameRenderer {
  constructor(boardElement, scoreElement) {
    this.board = boardElement;
    this.score = scoreElement;
  }

  render(grid, score, options = {}) {
    this.updateScore(score);
    this.clearTiles();

    const newTile = options.newTile || null;
    const mergedTiles = options.mergedTiles || [];

    for (let row = 0; row < grid.length; row++) {
      for (let col = 0; col < grid[row].length; col++) {
        const value = grid[row][col];
        if (value === 0) continue;

        const tile = this.createTileElement(value, row, col);

        if (newTile && newTile.row === row && newTile.col === col) {
          tile.classList.add('tile-new');
        }

        if (mergedTiles.some(t => t.row === row && t.col === col)) {
          tile.classList.add('tile-merged');
        }

        this.board.appendChild(tile);
      }
    }
  }

  createTileElement(value, row, col) {
    const tile = document.createElement('div');
    tile.classList.add('tile', 'tile-' + value);
    tile.style.gridRow = row + 1;
    tile.style.gridColumn = col + 1;
    tile.textContent = value;
    return tile;
  }

  clearTiles() {
    const tiles = this.board.querySelectorAll('.tile');
    tiles.forEach(tile => tile.remove());
  }

  updateScore(score) {
    this.score.textContent = score;
  }

  showGameOver() {
    this.hideOverlay();
    const overlay = document.createElement('div');
    overlay.classList.add('game-overlay');

    const message = document.createElement('p');
    message.textContent = 'Game Over!';

    const button = document.createElement('button');
    button.textContent = 'Try Again';
    button.addEventListener('click', () => {
      this.board.dispatchEvent(new CustomEvent('restart-game', { bubbles: true }));
    });

    overlay.appendChild(message);
    overlay.appendChild(button);
    this.board.appendChild(overlay);
  }

  showWin() {
    this.hideOverlay();
    const overlay = document.createElement('div');
    overlay.classList.add('game-overlay', 'game-overlay-win');

    const message = document.createElement('p');
    message.textContent = 'You Win!';

    const continueBtn = document.createElement('button');
    continueBtn.textContent = 'Continue';
    continueBtn.addEventListener('click', () => {
      this.board.dispatchEvent(new CustomEvent('continue-game', { bubbles: true }));
    });

    const newGameBtn = document.createElement('button');
    newGameBtn.textContent = 'New Game';
    newGameBtn.addEventListener('click', () => {
      this.board.dispatchEvent(new CustomEvent('restart-game', { bubbles: true }));
    });

    overlay.appendChild(message);
    overlay.appendChild(continueBtn);
    overlay.appendChild(newGameBtn);
    this.board.appendChild(overlay);
  }

  hideOverlay() {
    const overlay = this.board.querySelector('.game-overlay');
    if (overlay) {
      overlay.remove();
    }
  }
}

window.GameRenderer = GameRenderer;
