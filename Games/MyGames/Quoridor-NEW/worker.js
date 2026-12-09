/* Runs the AI off the main thread so the page never freezes. */
importScripts('engine.js', 'ai.js');

self.onmessage = function (e) {
  var d = e.data;
  var move = null;
  try {
    move = self.QuoridorAI.choose(d.state, d.elo, d.recent);
  } catch (err) {
    console.error('AI error', err);
  }
  self.postMessage({ id: d.id, move: move });
};
