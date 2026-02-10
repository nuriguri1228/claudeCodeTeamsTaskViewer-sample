class GameRenderer {
  constructor(boardElement, scoreElement) {
    this.board = boardElement;
    this.tileContainer = boardElement.querySelector('.tile-container');
    this.score = scoreElement;
    this.previousScore = 0;
    this.gridSize = 4;
    this.gap = 12;
    this.padding = 12;
    this._tileElements = [];
  }

  _getCellSize() {
    const containerWidth = this.tileContainer.clientWidth;
    return (containerWidth - this.padding * 2 - this.gap * (this.gridSize - 1)) / this.gridSize;
  }

  _getPosition(row, col) {
    const cellSize = this._getCellSize();
    return {
      top: this.padding + row * (cellSize + this.gap),
      left: this.padding + col * (cellSize + this.gap),
      size: cellSize
    };
  }

  render(grid, score, options = {}) {
    const oldScore = this.previousScore;
    this.previousScore = score;
    this.updateScore(score);

    const scoreDelta = score - oldScore;
    if (scoreDelta > 0) {
      this.showScorePopup(scoreDelta);
    }

    const newTile = options.newTile || null;
    const merges = options.merges || [];
    const movements = options.movements || [];

    if (movements.length > 0) {
      this._renderWithMovements(grid, movements, merges, newTile);
    } else {
      this._renderImmediate(grid, newTile, merges);
    }
  }

  _renderImmediate(grid, newTile, merges) {
    this.clearTiles();

    for (let row = 0; row < grid.length; row++) {
      for (let col = 0; col < grid[row].length; col++) {
        const value = grid[row][col];
        if (value === 0) continue;

        const tile = this._createPositionedTile(value, row, col);

        if (newTile && newTile.row === row && newTile.col === col) {
          tile.classList.add('tile-new');
        }

        if (merges.some(t => t.row === row && t.col === col)) {
          tile.classList.add('tile-merged');
        }

        this.tileContainer.appendChild(tile);
        this._tileElements.push(tile);
      }
    }
  }

  _renderWithMovements(grid, movements, merges, newTile) {
    const oldTiles = this._tileElements.slice();
    this._tileElements = [];

    // Build a lookup for old tiles by their grid position (row-col)
    const oldTileMap = {};
    for (const tile of oldTiles) {
      const r = parseInt(tile.dataset.row, 10);
      const c = parseInt(tile.dataset.col, 10);
      const key = r + '-' + c;
      if (!oldTileMap[key]) oldTileMap[key] = [];
      oldTileMap[key].push(tile);
    }

    // Build merge destination lookup
    const mergeMap = {};
    for (const m of merges) {
      mergeMap[m.row + '-' + m.col] = m;
    }

    // Build movement lookup: from -> to
    const usedOldTiles = new Set();
    const movingTiles = [];

    for (const mv of movements) {
      const fromKey = mv.fromRow + '-' + mv.fromCol;
      const candidates = oldTileMap[fromKey];
      let tile = null;
      if (candidates && candidates.length > 0) {
        tile = candidates.shift();
        usedOldTiles.add(tile);
      }

      if (tile) {
        // Move existing tile to new position
        const pos = this._getPosition(mv.toRow, mv.toCol);
        tile.style.top = pos.top + 'px';
        tile.style.left = pos.left + 'px';
        tile.dataset.row = mv.toRow;
        tile.dataset.col = mv.toCol;
        movingTiles.push({ tile, mv });
      }
    }

    // Remove old tiles that were not part of any movement (they were in cells
    // that are now empty or got replaced by a merge)
    for (const tile of oldTiles) {
      if (!usedOldTiles.has(tile)) {
        tile.remove();
      }
    }

    // Keep all moving tiles in tracking array initially
    for (const { tile } of movingTiles) {
      this._tileElements.push(tile);
    }

    // After transition, handle merges and new tile
    const transitionDuration = 150;

    setTimeout(() => {
      // Remove merge source tiles and create merged tiles
      for (const m of merges) {
        const destKey = m.row + '-' + m.col;
        // Find and remove tiles that moved to the merge destination
        const toRemove = [];
        for (let i = this._tileElements.length - 1; i >= 0; i--) {
          const t = this._tileElements[i];
          if (parseInt(t.dataset.row, 10) === m.row &&
              parseInt(t.dataset.col, 10) === m.col) {
            toRemove.push(i);
          }
        }
        for (const idx of toRemove) {
          this._tileElements[idx].remove();
          this._tileElements.splice(idx, 1);
        }

        // Create merged tile
        const mergedTile = this._createPositionedTile(m.value, m.row, m.col);
        mergedTile.classList.add('tile-merged');
        this.tileContainer.appendChild(mergedTile);
        this._tileElements.push(mergedTile);
      }

      // Update value classes for tiles that moved but didn't merge
      // (their value didn't change, so this is just ensuring consistency)

      // Add new tile with animation
      if (newTile) {
        const nt = this._createPositionedTile(newTile.value, newTile.row, newTile.col);
        nt.classList.add('tile-new');
        this.tileContainer.appendChild(nt);
        this._tileElements.push(nt);
      }

      // Also add any stationary tiles from the grid that aren't tracked
      this._syncWithGrid(grid);
    }, transitionDuration);
  }

  _syncWithGrid(grid) {
    // Build a set of currently tracked positions
    const tracked = new Set();
    for (const tile of this._tileElements) {
      const key = tile.dataset.row + '-' + tile.dataset.col;
      tracked.add(key);
    }

    // Add any grid tiles that aren't currently rendered
    for (let row = 0; row < grid.length; row++) {
      for (let col = 0; col < grid[row].length; col++) {
        const value = grid[row][col];
        if (value === 0) continue;
        const key = row + '-' + col;
        if (!tracked.has(key)) {
          const tile = this._createPositionedTile(value, row, col);
          this.tileContainer.appendChild(tile);
          this._tileElements.push(tile);
        }
      }
    }
  }

  _createPositionedTile(value, row, col) {
    const tile = document.createElement('div');
    tile.classList.add('tile', 'tile-' + value);
    const pos = this._getPosition(row, col);
    tile.style.top = pos.top + 'px';
    tile.style.left = pos.left + 'px';
    tile.style.width = pos.size + 'px';
    tile.style.height = pos.size + 'px';
    tile.textContent = value;
    tile.dataset.row = row;
    tile.dataset.col = col;
    return tile;
  }

  createTileElement(value, row, col) {
    return this._createPositionedTile(value, row, col);
  }

  clearTiles() {
    this.tileContainer.innerHTML = '';
    this._tileElements = [];
  }

  updateScore(score) {
    this.score.textContent = score;
  }

  showScorePopup(delta) {
    const scoreBox = this.score.closest('.score-box');
    if (!scoreBox) return;

    const popup = document.createElement('span');
    popup.classList.add('score-popup');
    popup.textContent = '+' + delta;
    scoreBox.appendChild(popup);

    popup.addEventListener('animationend', () => {
      popup.remove();
    });
  }

  updateBestScore(score) {
    const bestEl = document.querySelector('.best-value');
    if (bestEl) {
      bestEl.textContent = score;
    }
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
    this._spawnConfetti();

    const overlay = document.createElement('div');
    overlay.classList.add('game-overlay', 'game-overlay-win');

    const message = document.createElement('p');
    message.textContent = 'You Win!';

    const btnContainer = document.createElement('div');
    btnContainer.style.display = 'flex';
    btnContainer.style.gap = '12px';

    const continueBtn = document.createElement('button');
    continueBtn.textContent = 'Continue';
    continueBtn.addEventListener('click', () => {
      this.board.dispatchEvent(new CustomEvent('continue-game', { bubbles: true }));
    });

    const newGameBtn = document.createElement('button');
    newGameBtn.textContent = 'New Game';
    newGameBtn.classList.add('btn-secondary');
    newGameBtn.addEventListener('click', () => {
      this.board.dispatchEvent(new CustomEvent('restart-game', { bubbles: true }));
    });

    btnContainer.appendChild(continueBtn);
    btnContainer.appendChild(newGameBtn);
    overlay.appendChild(message);
    overlay.appendChild(btnContainer);
    this.board.appendChild(overlay);
  }

  _spawnConfetti() {
    const colors = ['#e94560', '#edc22e', '#f2b179', '#edcf72', '#f59563', '#f67c5f'];
    const boardRect = this.board.getBoundingClientRect();
    const count = 30;

    for (let i = 0; i < count; i++) {
      const confetti = document.createElement('div');
      confetti.classList.add('confetti');
      confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
      confetti.style.left = Math.random() * boardRect.width + 'px';
      confetti.style.top = -10 + 'px';
      confetti.style.animationDuration = (1.5 + Math.random() * 1.5) + 's';
      confetti.style.animationDelay = (Math.random() * 0.5) + 's';
      this.board.appendChild(confetti);

      confetti.addEventListener('animationend', () => {
        confetti.remove();
      });
    }
  }

  hideOverlay() {
    const overlay = this.board.querySelector('.game-overlay');
    if (overlay) {
      overlay.remove();
    }
    // Also clean up any remaining confetti
    const confetti = this.board.querySelectorAll('.confetti');
    confetti.forEach(c => c.remove());
  }
}

window.GameRenderer = GameRenderer;
