// Mirrors the local save to window.VortexCredits.gameState when it exists.
// localStorage stays the primary save, so the game works without it.
// The Vortex balance is passed back exactly as loaded and never changed.
function CloudSave(game) {
  this.game    = game;
  this.storage = game.storageManager;
  this.timeKey = "2048-vortex:savedAt";
  this.field   = "vortex2048"; // Our entry inside the save's data object
  this.delay   = 2000;
  this.timer   = null;
  this.busy    = false;
  this.dirty   = false;

  this.watch();
  this.sync();
}

CloudSave.prototype.store = function () {
  var api = window.VortexCredits;
  return api && api.gameState ? api.gameState : null;
};

// Timestamp every change the player makes after startup
CloudSave.prototype.watch = function () {
  var self    = this;
  var storage = this.storage;

  ["setGameState", "clearGameState"].forEach(function (name) {
    var original = storage[name];

    storage[name] = function () {
      var before = storage.storage.getItem(storage.gameStateKey);
      original.apply(storage, arguments);

      if (before !== storage.storage.getItem(storage.gameStateKey)) {
        storage.storage.setItem(self.timeKey, Date.now());
        self.schedule();
      }
    };
  });

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden" && self.timer) self.sync();
  });
};

CloudSave.prototype.schedule = function () {
  var self = this;

  clearTimeout(this.timer);
  this.timer = setTimeout(function () { self.sync(); }, this.delay);
};

CloudSave.prototype.localSave = function () {
  return {
    bestScore: Number(this.storage.getBestScore()) || 0,
    gameState: this.storage.getGameState(),
    savedAt:   Number(this.storage.storage.getItem(this.timeKey)) || 0
  };
};

// Writes a newer cloud save into local storage and redraws the board
CloudSave.prototype.merge = function (remote) {
  if (!remote) return;

  var local   = this.localSave();
  var raw     = this.storage.storage;
  var best    = Number(remote.bestScore) || 0;
  var state   = remote.gameState &&
    this.storage.parseGameState(JSON.stringify(remote.gameState));
  var usable  = state || remote.gameState === null;
  var newer   = usable && Number(remote.savedAt) > local.savedAt;
  var changed = false;

  if (best > local.bestScore) {
    this.storage.setBestScore(best);
    changed = true;
  }

  if (newer) {
    if (state) {
      raw.setItem(this.storage.gameStateKey, JSON.stringify(state));
    } else {
      raw.removeItem(this.storage.gameStateKey);
    }
    raw.setItem(this.timeKey, remote.savedAt);
    changed = true;
  }

  if (changed) {
    // Redraw from storage without counting it as a player change
    this.game.actuator.continueGame();
    if (newer) {
      this.game.setup();
    } else {
      this.game.actuate();
    }
  }
};

// Load, merge, then save back using the loaded revision
CloudSave.prototype.sync = function () {
  var self  = this;
  var store = this.store();

  clearTimeout(this.timer);
  this.timer = null;

  if (!store || !window.Promise) return;
  if (this.busy) {
    this.dirty = true;
    return;
  }
  this.busy = true;

  var done = function () {
    self.busy = false;
    if (self.dirty) {
      self.dirty = false;
      self.schedule();
    }
  };

  Promise.resolve()
    .then(function () { return store.load(); })
    .then(function (save) {
      // Unknown or signed-out response: leave the cloud alone
      if (!save || save.revision === undefined) return;

      var data = {};
      var key;
      for (key in save.data) data[key] = save.data[key];

      var remote = data[self.field];
      self.merge(remote);

      data[self.field] = self.localSave();
      if (JSON.stringify(data[self.field]) === JSON.stringify(remote)) return;

      return store.save({
        balance:  save.balance,
        data:     data,
        revision: save.revision
      });
    })
    .then(done, function (error) {
      // Retried with a fresh load after the player's next move
      if (window.console) console.warn("Cloud save failed", error);
      done();
    });
};
