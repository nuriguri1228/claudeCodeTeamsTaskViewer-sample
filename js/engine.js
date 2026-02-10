(function () {
  'use strict';

  function GameEngine(size) {
    this.size = size || 4;
    this.grid = [];
    this.score = 0;
    this.gameOver = false;
    this.won = false;
    this.init();
  }

  GameEngine.prototype.init = function () {
    this.score = 0;
    this.gameOver = false;
    this.won = false;
    this.grid = [];
    for (var r = 0; r < this.size; r++) {
      this.grid[r] = [];
      for (var c = 0; c < this.size; c++) {
        this.grid[r][c] = 0;
      }
    }
    this.addRandomTile();
    this.addRandomTile();
  };

  GameEngine.prototype.getEmptyCells = function () {
    var cells = [];
    for (var r = 0; r < this.size; r++) {
      for (var c = 0; c < this.size; c++) {
        if (this.grid[r][c] === 0) {
          cells.push({ row: r, col: c });
        }
      }
    }
    return cells;
  };

  GameEngine.prototype.addRandomTile = function () {
    var empty = this.getEmptyCells();
    if (empty.length === 0) return null;
    var cell = empty[Math.floor(Math.random() * empty.length)];
    var value = Math.random() < 0.9 ? 2 : 4;
    this.grid[cell.row][cell.col] = value;
    return { row: cell.row, col: cell.col, value: value };
  };

  GameEngine.prototype.slideRow = function (row) {
    // Remove zeros to compact non-zero tiles to the left
    var filtered = [];
    var i;
    for (i = 0; i < row.length; i++) {
      if (row[i] !== 0) filtered.push(row[i]);
    }

    var score = 0;
    var merged = [];

    // Merge adjacent equal tiles (each tile merges at most once per move)
    for (i = 0; i < filtered.length - 1; i++) {
      if (filtered[i] === filtered[i + 1]) {
        filtered[i] = filtered[i] * 2;
        score += filtered[i];
        filtered.splice(i + 1, 1);
        merged.push(i);
      }
    }

    // Pad with zeros on the right
    while (filtered.length < this.size) {
      filtered.push(0);
    }

    return { result: filtered, score: score };
  };

  GameEngine.prototype.move = function (direction) {
    var moved = false;
    var mergedScore = 0;
    var mergedTiles = [];
    var r, c, row, slideResult;

    if (direction === 'left') {
      for (r = 0; r < this.size; r++) {
        row = this.grid[r].slice();
        slideResult = this.slideRow(row);
        for (c = 0; c < this.size; c++) {
          if (this.grid[r][c] !== slideResult.result[c]) {
            moved = true;
          }
          this.grid[r][c] = slideResult.result[c];
        }
        mergedScore += slideResult.score;
      }
    } else if (direction === 'right') {
      for (r = 0; r < this.size; r++) {
        row = this.grid[r].slice().reverse();
        slideResult = this.slideRow(row);
        var reversed = slideResult.result.slice().reverse();
        for (c = 0; c < this.size; c++) {
          if (this.grid[r][c] !== reversed[c]) {
            moved = true;
          }
          this.grid[r][c] = reversed[c];
        }
        mergedScore += slideResult.score;
      }
    } else if (direction === 'up') {
      for (c = 0; c < this.size; c++) {
        row = [];
        for (r = 0; r < this.size; r++) {
          row.push(this.grid[r][c]);
        }
        slideResult = this.slideRow(row);
        for (r = 0; r < this.size; r++) {
          if (this.grid[r][c] !== slideResult.result[r]) {
            moved = true;
          }
          this.grid[r][c] = slideResult.result[r];
        }
        mergedScore += slideResult.score;
      }
    } else if (direction === 'down') {
      for (c = 0; c < this.size; c++) {
        row = [];
        for (r = this.size - 1; r >= 0; r--) {
          row.push(this.grid[r][c]);
        }
        slideResult = this.slideRow(row);
        var idx = 0;
        for (r = this.size - 1; r >= 0; r--) {
          if (this.grid[r][c] !== slideResult.result[idx]) {
            moved = true;
          }
          this.grid[r][c] = slideResult.result[idx];
          idx++;
        }
        mergedScore += slideResult.score;
      }
    }

    var newTile = null;
    if (moved) {
      this.score += mergedScore;
      newTile = this.addRandomTile();

      if (this.hasWon()) {
        this.won = true;
      }
      if (this.isGameOver()) {
        this.gameOver = true;
      }
    }

    return {
      moved: moved,
      mergedScore: mergedScore,
      newTile: newTile,
      mergedTiles: mergedTiles
    };
  };

  GameEngine.prototype.hasWon = function () {
    for (var r = 0; r < this.size; r++) {
      for (var c = 0; c < this.size; c++) {
        if (this.grid[r][c] >= 1024) return true;
      }
    }
    return false;
  };

  GameEngine.prototype.isGameOver = function () {
    // If there are empty cells, the game is not over
    if (this.getEmptyCells().length > 0) return false;

    // Check for any adjacent equal tiles (horizontal and vertical)
    for (var r = 0; r < this.size; r++) {
      for (var c = 0; c < this.size; c++) {
        var val = this.grid[r][c];
        // Check right neighbor
        if (c + 1 < this.size && this.grid[r][c + 1] === val) return false;
        // Check bottom neighbor
        if (r + 1 < this.size && this.grid[r + 1][c] === val) return false;
      }
    }

    return true;
  };

  GameEngine.prototype.getGrid = function () {
    var copy = [];
    for (var r = 0; r < this.size; r++) {
      copy[r] = this.grid[r].slice();
    }
    return copy;
  };

  GameEngine.prototype.getScore = function () {
    return this.score;
  };

  window.GameEngine = GameEngine;
})();
