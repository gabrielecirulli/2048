window.fakeStorage = {
  _data: {},

  setItem: function (id, val) {
    return this._data[id] = String(val);
  },

  getItem: function (id) {
    return this._data.hasOwnProperty(id) ? this._data[id] : undefined;
  },

  removeItem: function (id) {
    return delete this._data[id];
  },

  clear: function () {
    return this._data = {};
  }
};

function LocalStorageManager() {
  // Namespaced because Arcade games share one origin
  this.bestScoreKey     = "2048-vortex:bestScore";
  this.gameStateKey     = "2048-vortex:gameState";
  this.migratedKey      = "2048-vortex:migrated";

  var supported = this.localStorageSupported();
  this.storage = supported ? window.localStorage : window.fakeStorage;

  this.migrateLegacySave();
}

// Copy saves made under the old key names, once. The originals are kept.
LocalStorageManager.prototype.migrateLegacySave = function () {
  try {
    if (this.storage.getItem(this.migratedKey)) return;

    var best  = this.storage.getItem("bestScore");
    var state = this.storage.getItem("gameState");

    if (best && !this.storage.getItem(this.bestScoreKey)) {
      this.storage.setItem(this.bestScoreKey, best);
    }
    if (state && !this.storage.getItem(this.gameStateKey) &&
        this.parseGameState(state)) {
      this.storage.setItem(this.gameStateKey, state);
    }
    this.storage.setItem(this.migratedKey, "1");
  } catch (error) {} // Storage full or blocked: carry on without migrating
};

// Returns the state if it is a usable 4x4 save, otherwise null
LocalStorageManager.prototype.parseGameState = function (stateJSON) {
  try {
    var state = JSON.parse(stateJSON);
    var grid  = state && state.grid;
    var valid = grid && grid.size === 4 && grid.cells.length === 4 &&
                grid.cells.every(function (column) {
                  return column.length === 4;
                });
    return valid ? state : null;
  } catch (error) {
    return null;
  }
};

LocalStorageManager.prototype.localStorageSupported = function () {
  var testKey = "test";

  try {
    var storage = window.localStorage;
    storage.setItem(testKey, "1");
    storage.removeItem(testKey);
    return true;
  } catch (error) {
    return false;
  }
};

// Best score getters/setters
LocalStorageManager.prototype.getBestScore = function () {
  return this.storage.getItem(this.bestScoreKey) || 0;
};

LocalStorageManager.prototype.setBestScore = function (score) {
  this.storage.setItem(this.bestScoreKey, score);
};

// Game state getters/setters and clearing
LocalStorageManager.prototype.getGameState = function () {
  var stateJSON = this.storage.getItem(this.gameStateKey);
  return stateJSON ? this.parseGameState(stateJSON) : null;
};

LocalStorageManager.prototype.setGameState = function (gameState) {
  this.storage.setItem(this.gameStateKey, JSON.stringify(gameState));
};

LocalStorageManager.prototype.clearGameState = function () {
  this.storage.removeItem(this.gameStateKey);
};
