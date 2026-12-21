// Injectable randomness for simulation code.
// Default source is Math.random, so Single Player behaves exactly as before.
// Multiplayer calls OP.Rand.seed(n) (deterministic) or supplies its own source.
window.OP = window.OP || {};
OP.Rand = {
  src: Math.random,
  next() { return this.src(); },
  seed(s) { this.src = OP.rng(s); },
  reset() { this.src = Math.random; }
};
