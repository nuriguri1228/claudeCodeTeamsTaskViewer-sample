class GameController {
  constructor() {
    this.board = document.querySelector('.board');
    this.scoreElement = document.querySelector('.score-value');
    this.bestScoreElement = document.querySelector('.best-value');
    this.newGameBtn = document.querySelector('.new-game-btn');
    this.undoBtn = document.querySelector('.undo-btn');

    this.engine = new GameEngine();
    this.renderer = new GameRenderer(this.board, this.scoreElement);

    this.isGameOver = false;
    this.hasWon = false;
    this.keepPlaying = false;
    this.canUndoMove = false;

    this.bestScore = parseInt(localStorage.getItem('best-score-1024'), 10) || 0;
    this.updateBestScore();

    this.setupEventListeners();
    this.init();
  }

  init() {
    this.engine.init();
    this.isGameOver = false;
    this.hasWon = false;
    this.keepPlaying = false;
    this.canUndoMove = false;
    this.updateUndoButton();
    this.render();
  }

  setupEventListeners() {
    // Keyboard controls
    document.addEventListener('keydown', (e) => {
      // Undo: Ctrl+Z or just 'z'
      if (e.key === 'z' || e.key === 'Z') {
        if (e.ctrlKey || e.metaKey || e.key === 'z') {
          e.preventDefault();
          this.handleUndo();
          return;
        }
      }

      const keyMap = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        w: 'up',
        W: 'up',
        s: 'down',
        S: 'down',
        a: 'left',
        A: 'left',
        d: 'right',
        D: 'right',
      };

      const direction = keyMap[e.key];
      if (direction) {
        e.preventDefault();
        this.handleMove(direction);
      }
    });

    // Touch / swipe controls
    let touchStartX = 0;
    let touchStartY = 0;

    this.board.addEventListener('touchstart', (e) => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    this.board.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      if (Math.max(absDx, absDy) < 30) return;

      let direction;
      if (absDx > absDy) {
        direction = dx > 0 ? 'right' : 'left';
      } else {
        direction = dy > 0 ? 'down' : 'up';
      }

      this.handleMove(direction);
    }, { passive: true });

    // New game button
    this.newGameBtn.addEventListener('click', () => {
      this.init();
    });

    // Undo button
    this.undoBtn.addEventListener('click', () => {
      this.handleUndo();
    });

    // Custom events on the board
    this.board.addEventListener('restart-game', () => {
      this.init();
    });

    this.board.addEventListener('continue-game', () => {
      this.keepPlaying = true;
      this.renderer.hideOverlay();
      this.render();
    });
  }

  handleMove(direction) {
    if (this.isGameOver && !this.keepPlaying) return;

    const result = this.engine.move(direction);
    if (result.moved) {
      this.canUndoMove = true;
      this.updateUndoButton();

      this.updateBestScoreFromCurrent();

      this.render({
        newTile: result.newTile,
        mergedTiles: result.mergedTiles,
        movements: result.movements,
        merges: result.merges,
      });

      if (this.engine.hasWon() && !this.hasWon && !this.keepPlaying) {
        this.hasWon = true;
        this.renderer.showWin();
      }

      if (this.engine.isGameOver()) {
        this.isGameOver = true;
        this.renderer.showGameOver();
      }
    }
  }

  handleUndo() {
    if (!this.canUndoMove || !this.engine.canUndo()) return;

    const undone = this.engine.undo();
    if (undone) {
      this.canUndoMove = false;
      this.isGameOver = false;
      this.renderer.hideOverlay();
      this.updateUndoButton();
      this.render();
    }
  }

  updateUndoButton() {
    if (this.canUndoMove && this.engine.canUndo()) {
      this.undoBtn.disabled = false;
      this.undoBtn.classList.remove('disabled');
    } else {
      this.undoBtn.disabled = true;
      this.undoBtn.classList.add('disabled');
    }
  }

  updateBestScoreFromCurrent() {
    const currentScore = this.engine.getScore();
    if (currentScore > this.bestScore) {
      this.bestScore = currentScore;
      localStorage.setItem('best-score-1024', this.bestScore.toString());
      this.updateBestScore();
    }
  }

  updateBestScore() {
    this.bestScoreElement.textContent = this.bestScore;
  }

  render(options = {}) {
    this.renderer.render(this.engine.getGrid(), this.engine.getScore(), options);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new GameController();
});

window.GameController = GameController;
