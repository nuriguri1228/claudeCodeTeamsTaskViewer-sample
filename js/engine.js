(function () {
  'use strict';

  function GameEngine(size) {
    this.size = size || 4;
    this.grid = [];
    this.score = 0;
    this.gameOver = false;
    this.won = false;
    this.previousState = null;
    this.init();
  }

  GameEngine.prototype.init = function () {
    this.score = 0;
    this.gameOver = false;
    this.won = false;
    this.previousState = null;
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

  GameEngine.prototype.copyGrid = function () {
    var copy = [];
    for (var r = 0; r < this.size; r++) {
      copy[r] = this.grid[r].slice();
    }
    return copy;
  };

  GameEngine.prototype.saveState = function () {
    this.previousState = {
      grid: this.copyGrid(),
      score: this.score,
      gameOver: this.gameOver,
      won: this.won
    };
  };

  GameEngine.prototype.undo = function () {
    if (!this.previousState) return false;
    this.grid = this.previousState.grid;
    this.score = this.previousState.score;
    this.gameOver = this.previousState.gameOver;
    this.won = this.previousState.won;
    this.previousState = null;
    return true;
  };

  GameEngine.prototype.canUndo = function () {
    return this.previousState !== null;
  };

  // Slide a row of tiles toward index 0, tracking positions.
  // tiles: array of {value, origIndex} for non-zero cells in slide order.
  // Returns {result, score, mergedIndices, tileMap} where tileMap maps
  // output index -> [{origIndex, value}] (array because merges combine two).
  GameEngine.prototype.slideRow = function (row) {
    var filtered = [];
    var i;
    for (i = 0; i < row.length; i++) {
      if (row[i] !== 0) filtered.push(row[i]);
    }

    var score = 0;
    var merged = [];

    for (i = 0; i < filtered.length - 1; i++) {
      if (filtered[i] === filtered[i + 1]) {
        filtered[i] = filtered[i] * 2;
        score += filtered[i];
        filtered.splice(i + 1, 1);
        merged.push(i);
      }
    }

    while (filtered.length < this.size) {
      filtered.push(0);
    }

    return { result: filtered, score: score };
  };

  // Enhanced slideRow that also tracks tile origins for movement/merge info.
  // Input: array of {value, origPos} where origPos is the original grid coordinate.
  // Returns: {result: values[], score, movements: [], merges: []}
  // origPos is {row, col} in the original grid.
  GameEngine.prototype.slideRowTracked = function (tiles, size) {
    // tiles is [{value, row, col}] in slide order (non-zero only)
    var movements = [];
    var merges = [];
    var result = [];
    var score = 0;
    var outIdx = 0;
    var i = 0;

    while (i < tiles.length) {
      if (i + 1 < tiles.length && tiles[i].value === tiles[i + 1].value) {
        // Merge these two tiles
        var mergedValue = tiles[i].value * 2;
        score += mergedValue;
        result.push(mergedValue);
        // Both tiles move to outIdx position; the merge result lives there
        movements.push({
          fromRow: tiles[i].row, fromCol: tiles[i].col,
          toRow: -1, toCol: -1, value: tiles[i].value
        });
        movements.push({
          fromRow: tiles[i + 1].row, fromCol: tiles[i + 1].col,
          toRow: -1, toCol: -1, value: tiles[i + 1].value
        });
        merges.push({
          row: -1, col: -1, value: mergedValue, outIdx: outIdx
        });
        outIdx++;
        i += 2;
      } else {
        // Just move tile to outIdx
        result.push(tiles[i].value);
        movements.push({
          fromRow: tiles[i].row, fromCol: tiles[i].col,
          toRow: -1, toCol: -1, value: tiles[i].value
        });
        outIdx++;
        i++;
      }
    }

    while (result.length < size) {
      result.push(0);
    }

    return { result: result, score: score, movements: movements, merges: merges };
  };

  GameEngine.prototype.move = function (direction) {
    // Save state for undo before making any changes
    this.saveState();

    var moved = false;
    var mergedScore = 0;
    var allMovements = [];
    var allMerges = [];
    var r, c, tiles, slideResult, j;

    if (direction === 'left') {
      for (r = 0; r < this.size; r++) {
        tiles = [];
        for (c = 0; c < this.size; c++) {
          if (this.grid[r][c] !== 0) {
            tiles.push({ value: this.grid[r][c], row: r, col: c });
          }
        }
        slideResult = this.slideRowTracked(tiles, this.size);
        // Fill in destination coordinates (toRow, toCol) - sliding left means row stays, col = outIdx
        for (j = 0; j < slideResult.movements.length; j++) {
          slideResult.movements[j].toRow = r;
        }
        // Assign destination columns based on output position
        var movIdx = 0;
        var outPos = 0;
        for (j = 0; j < slideResult.merges.length + (slideResult.movements.length - slideResult.merges.length * 2); j++) {
          outPos = j;
        }
        // Simpler approach: walk through result and assign destinations
        this.assignDestinations(slideResult, 'left', r, 0);
        for (c = 0; c < this.size; c++) {
          if (this.grid[r][c] !== slideResult.result[c]) moved = true;
          this.grid[r][c] = slideResult.result[c];
        }
        mergedScore += slideResult.score;
        allMovements = allMovements.concat(slideResult.movements);
        allMerges = allMerges.concat(slideResult.merges);
      }
    } else if (direction === 'right') {
      for (r = 0; r < this.size; r++) {
        tiles = [];
        for (c = this.size - 1; c >= 0; c--) {
          if (this.grid[r][c] !== 0) {
            tiles.push({ value: this.grid[r][c], row: r, col: c });
          }
        }
        slideResult = this.slideRowTracked(tiles, this.size);
        this.assignDestinations(slideResult, 'right', r, 0);
        // Apply result in reverse
        for (c = 0; c < this.size; c++) {
          var val = slideResult.result[this.size - 1 - c];
          if (this.grid[r][c] !== val) moved = true;
          this.grid[r][c] = val;
        }
        mergedScore += slideResult.score;
        allMovements = allMovements.concat(slideResult.movements);
        allMerges = allMerges.concat(slideResult.merges);
      }
    } else if (direction === 'up') {
      for (c = 0; c < this.size; c++) {
        tiles = [];
        for (r = 0; r < this.size; r++) {
          if (this.grid[r][c] !== 0) {
            tiles.push({ value: this.grid[r][c], row: r, col: c });
          }
        }
        slideResult = this.slideRowTracked(tiles, this.size);
        this.assignDestinations(slideResult, 'up', 0, c);
        for (r = 0; r < this.size; r++) {
          if (this.grid[r][c] !== slideResult.result[r]) moved = true;
          this.grid[r][c] = slideResult.result[r];
        }
        mergedScore += slideResult.score;
        allMovements = allMovements.concat(slideResult.movements);
        allMerges = allMerges.concat(slideResult.merges);
      }
    } else if (direction === 'down') {
      for (c = 0; c < this.size; c++) {
        tiles = [];
        for (r = this.size - 1; r >= 0; r--) {
          if (this.grid[r][c] !== 0) {
            tiles.push({ value: this.grid[r][c], row: r, col: c });
          }
        }
        slideResult = this.slideRowTracked(tiles, this.size);
        this.assignDestinations(slideResult, 'down', 0, c);
        var idx = 0;
        for (r = this.size - 1; r >= 0; r--) {
          if (this.grid[r][c] !== slideResult.result[idx]) moved = true;
          this.grid[r][c] = slideResult.result[idx];
          idx++;
        }
        mergedScore += slideResult.score;
        allMovements = allMovements.concat(slideResult.movements);
        allMerges = allMerges.concat(slideResult.merges);
      }
    }

    // If nothing moved, restore state (no undo needed for no-op)
    if (!moved) {
      this.previousState = this.previousState ? this.previousState : null;
      // Restore since nothing happened
      var saved = this.previousState;
      if (saved) {
        this.grid = saved.grid;
        this.score = saved.score;
        this.gameOver = saved.gameOver;
        this.won = saved.won;
      }
      this.previousState = null;
      return {
        moved: false,
        mergedScore: 0,
        newTile: null,
        mergedTiles: [],
        movements: [],
        merges: []
      };
    }

    this.score += mergedScore;
    var newTile = this.addRandomTile();

    if (this.hasWon()) {
      this.won = true;
    }
    if (this.isGameOver()) {
      this.gameOver = true;
    }

    // Filter out movements where tile didn't actually move
    var filteredMovements = [];
    for (var m = 0; m < allMovements.length; m++) {
      var mv = allMovements[m];
      if (mv.fromRow !== mv.toRow || mv.fromCol !== mv.toCol) {
        filteredMovements.push(mv);
      }
    }

    return {
      moved: true,
      mergedScore: mergedScore,
      newTile: newTile,
      mergedTiles: [],
      movements: filteredMovements,
      merges: allMerges
    };
  };

  // Assign destination coordinates (toRow, toCol) to movements and merges
  // based on the direction and the output index from slideRowTracked.
  GameEngine.prototype.assignDestinations = function (slideResult, direction, rowOrStart, colOrStart) {
    // slideResult.movements has entries in order corresponding to the tiles processed.
    // slideResult.merges has outIdx indicating the position in the result array.
    // We need to assign toRow/toCol based on direction.

    // First, figure out the output index for each movement.
    // Movements are in processing order. For each merge, two consecutive movements
    // go to the same output position. Non-merge movements each get their own position.
    var movements = slideResult.movements;
    var merges = slideResult.merges;

    // Build a map of which output indices are merges
    var mergeOutIndices = {};
    for (var m = 0; m < merges.length; m++) {
      mergeOutIndices[merges[m].outIdx] = true;
    }

    // Walk through movements and assign output indices
    var moveIdx = 0;
    var outIdx = 0;
    while (moveIdx < movements.length) {
      if (mergeOutIndices[outIdx]) {
        // This output position is a merge - two movements go here
        this.setDestination(movements[moveIdx], direction, outIdx, rowOrStart, colOrStart);
        moveIdx++;
        if (moveIdx < movements.length) {
          this.setDestination(movements[moveIdx], direction, outIdx, rowOrStart, colOrStart);
          moveIdx++;
        }
        outIdx++;
      } else {
        this.setDestination(movements[moveIdx], direction, outIdx, rowOrStart, colOrStart);
        moveIdx++;
        outIdx++;
      }
    }

    // Set merge coordinates
    for (m = 0; m < merges.length; m++) {
      this.setMergeDestination(merges[m], direction, merges[m].outIdx, rowOrStart, colOrStart);
    }
  };

  GameEngine.prototype.setDestination = function (movement, direction, outIdx, rowOrStart, colOrStart) {
    if (direction === 'left') {
      movement.toRow = rowOrStart;
      movement.toCol = outIdx;
    } else if (direction === 'right') {
      movement.toRow = rowOrStart;
      movement.toCol = this.size - 1 - outIdx;
    } else if (direction === 'up') {
      movement.toRow = outIdx;
      movement.toCol = colOrStart;
    } else if (direction === 'down') {
      movement.toRow = this.size - 1 - outIdx;
      movement.toCol = colOrStart;
    }
  };

  GameEngine.prototype.setMergeDestination = function (merge, direction, outIdx, rowOrStart, colOrStart) {
    if (direction === 'left') {
      merge.row = rowOrStart;
      merge.col = outIdx;
    } else if (direction === 'right') {
      merge.row = rowOrStart;
      merge.col = this.size - 1 - outIdx;
    } else if (direction === 'up') {
      merge.row = outIdx;
      merge.col = colOrStart;
    } else if (direction === 'down') {
      merge.row = this.size - 1 - outIdx;
      merge.col = colOrStart;
    }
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
    if (this.getEmptyCells().length > 0) return false;

    for (var r = 0; r < this.size; r++) {
      for (var c = 0; c < this.size; c++) {
        var val = this.grid[r][c];
        if (c + 1 < this.size && this.grid[r][c + 1] === val) return false;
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
