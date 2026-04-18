export function getDomElements() {
  const board = document.getElementById('gameBoard');
  const startScreen = document.getElementById('startScreen');
  const gameContainer = document.getElementById('gameContainer');
  const rollDiceButton = document.getElementById('rollDice') as HTMLButtonElement;
  const endPhaseButton = document.getElementById('endPhase') as HTMLButtonElement;
  const resetGameButton = document.getElementById('resetGame') as HTMLButtonElement;
  const rulesToggle = document.getElementById('rulesToggle');
  const rulesContent = document.getElementById('rulesContent');
  const gameLog = document.getElementById('gameLog');

  if (
    !board ||
    !startScreen ||
    !gameContainer ||
    !rollDiceButton ||
    !endPhaseButton ||
    !resetGameButton ||
    !rulesToggle ||
    !rulesContent ||
    !gameLog
  ) {
    throw new Error('Brak wymaganych elementów DOM dla gry.');
  }

  return {
    board,
    startScreen,
    gameContainer,
    rollDiceButton,
    endPhaseButton,
    resetGameButton,
    rulesToggle,
    rulesContent,
    gameLog,
  };
}
