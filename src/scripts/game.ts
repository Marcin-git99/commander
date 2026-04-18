import {
  letters,
  player1Units,
  player2Units,
  unitDefinitions,
  unitSVGs,
} from './game/constants';
import { getDomElements } from './game/dom';

document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  let board;
  let startScreen;
  let gameContainer;
  let rollDiceButton;
  let endPhaseButton;
  let resetGameButton;
  let rulesToggle;
  let rulesContent;
  let gameLog;

  try {
    ({
      board,
      startScreen,
      gameContainer,
      rollDiceButton,
      endPhaseButton,
      resetGameButton,
      rulesToggle,
      rulesContent,
      gameLog,
    } = getDomElements());
  } catch (error) {
    console.error(error);
    return;
  }

  // Game Variables
  let selectedUnit = null;
  let movePoints = 0;
  let currentPlayer = 1;
  let phase = 'move';
  let diceRolled = false;
  let movedUnits = [];
  let attackedUnits = [];
  let disorganizedUnits = new Map();
  let playerSide = 1;
  let computerSide = 2;
  let communicationLost = { 1: false, 2: false };
  let skipNextTurn = { 1: false, 2: false };


  // Enable or disable player control buttons
  function setControlsEnabled(enabled: boolean) {
    rollDiceButton.disabled = !enabled;
    endPhaseButton.disabled = !enabled;
  }

  // Initialize the game board
  function initializeBoard() {
    board.innerHTML = '';
    for (let i = 1; i <= 8; i++) {
      for (let j = 0; j < letters.length; j++) {
        const cell = document.createElement('div');
        cell.classList.add('cell');
        cell.dataset.position = letters[j] + i;

        // Add coordinate label
        const label = document.createElement('div');
        label.classList.add('cell-label');
        label.textContent = letters[j] + i;
        cell.appendChild(label);

        cell.addEventListener('click', handleCellClick);
        board.appendChild(cell);
      }
    }
  }

  // Add a unit to the board
  function addUnit(position, type, player) {
    const cell = document.querySelector(`.cell[data-position='${position}']`);
    if (cell) {
      const unitWrapper = document.createElement('div');
      unitWrapper.classList.add('unit-wrapper');

      const unit = document.createElement('div');
      unit.classList.add('unit', `player${player}`);
      unit.dataset.type = type;
      unit.dataset.player = player;
      unit.dataset.hits = 0;
      unit.innerHTML = unitSVGs[type];

      // Add hit counter (initially hidden)
      const hitCounter = document.createElement('div');
      hitCounter.classList.add('hit-counter');
      hitCounter.textContent = '0';
      hitCounter.style.display = 'none';

      // Add unit type label
      const typeLabel = document.createElement('div');
      typeLabel.classList.add('unit-type');
      typeLabel.textContent = unitDefinitions[type].displayName.substring(0, 3);

      unitWrapper.appendChild(unit);
      unitWrapper.appendChild(hitCounter);
      unitWrapper.appendChild(typeLabel);
      cell.appendChild(unitWrapper);
    }
  }

  // Place all units on the board
  function placeUnits() {
    player1Units.forEach(([position, type]) => addUnit(position, type, 1));
    player2Units.forEach(([position, type]) => addUnit(position, type, 2));
  }

  // Handle cell click events
  function handleCellClick(event) {
    if (currentPlayer !== playerSide) return; // Prevent clicks during computer turn

    const cell = event.currentTarget;
    const unitWrapper = cell.querySelector('.unit-wrapper');

    if (unitWrapper) {
      const unit = unitWrapper.querySelector('.unit');
      if (unit.dataset.player == currentPlayer) {
        if (phase === 'move') {
          selectUnitForMove(unit);
        } else if (phase === 'attack') {
          selectUnitForAttack(unit);
        }
      } else if (selectedUnit && phase === 'attack') {
        // Attack enemy unit
        const attackerType = selectedUnit.dataset.type;
        const attackRange = unitDefinitions[attackerType].attackRange;
        const attackerPos = selectedUnit.parentElement.parentElement.dataset.position;
        const defenderPos = cell.dataset.position;
        const distance = calculateDistance(attackerPos, defenderPos);

        if (distance <= attackRange) {
          attack(selectedUnit, unit);
        } else {
          addLogEntry(`Cel poza zasięgiem ataku (${distance} pól).`);
        }
      }
    } else if (selectedUnit && phase === 'move') {
      // Move unit to empty cell
      moveUnit(cell);
    }
  }

  // Select a unit for movement
  function selectUnitForMove(unit) {
    if (movedUnits.includes(unit)) {
      addLogEntry(`Ta jednostka już się poruszyła w tej turze.`);
      return;
    }

    if (disorganizedUnits.has(unit)) {
      addLogEntry(`Jednostka w dezorganizacji może tylko się wycofać.`);
    }

    clearHighlights();
    selectedUnit = unit;
    unit.classList.add('highlight');

    // Show possible moves
    showPossibleMoves(unit);
  }

  // Show possible moves for a unit
  function showPossibleMoves(unit) {
    const unitType = unit.dataset.type;
    const moveRange = unitDefinitions[unitType].moveRange;
    const currentPos = unit.parentElement.parentElement.dataset.position;
    const isDisorganized = disorganizedUnits.has(unit);

    document.querySelectorAll('.cell').forEach((cell) => {
      const pos = cell.dataset.position;
      const distance = calculateDistance(currentPos, pos);

      if (distance <= moveRange && distance > 0 && !cell.querySelector('.unit-wrapper')) {
        if (distance === 2 && isPathBlocked(currentPos, pos, currentPlayer)) return;
        if (isDisorganized) {
          // Disorganized units can only retreat
          const [currentX, currentY] = [currentPos.charCodeAt(0), parseInt(currentPos.slice(1))];
          const [targetX, targetY] = [pos.charCodeAt(0), parseInt(pos.slice(1))];

          if (
            (currentPlayer === 1 && targetY < currentY) ||
            (currentPlayer === 2 && targetY > currentY)
          ) {
            cell.classList.add('possible-move');
          }
        } else {
          cell.classList.add('possible-move');
        }
      }
    });
  }

  // Select a unit for attack
  function selectUnitForAttack(unit) {
    if (attackedUnits.includes(unit)) {
      addLogEntry(`Ta jednostka już atakowała w tej turze.`);
      return;
    }

    if (disorganizedUnits.has(unit)) {
      addLogEntry(`Jednostka w dezorganizacji nie może atakować.`);
      return;
    }

    clearHighlights();
    selectedUnit = unit;
    unit.classList.add('attacker');

    // Show possible attack targets
    showPossibleAttacks(unit);
  }

  // Show possible attack targets
  function showPossibleAttacks(unit) {
    const unitType = unit.dataset.type;
    const attackRange = unitDefinitions[unitType].attackRange;
    const currentPos = unit.parentElement.parentElement.dataset.position;

    document.querySelectorAll('.cell').forEach((cell) => {
      const enemyWrapper = cell.querySelector(
        `.unit-wrapper .unit.player${currentPlayer === 1 ? 2 : 1}`
      );
      if (enemyWrapper) {
        const pos = cell.dataset.position;
        const distance = calculateDistance(currentPos, pos);

        if (distance <= attackRange) {
          cell.classList.add('possible-attack');
        }
      }
    });
  }

  // Clear all highlights from the board
  function clearHighlights() {
    if (selectedUnit) {
      selectedUnit.classList.remove('highlight', 'attacker');
      selectedUnit = null;
    }

    document.querySelectorAll('.possible-move, .possible-attack').forEach((cell) => {
      cell.classList.remove('possible-move', 'possible-attack');
    });
  }

  // Move a unit to a target cell
  function moveUnit(targetCell) {
    const targetPos = targetCell.dataset.position;
    const unitType = selectedUnit.dataset.type;
    const moveRange = unitDefinitions[unitType].moveRange;
    const moveCost = unitDefinitions[unitType].moveCost;
    const currentPos = selectedUnit.parentElement.parentElement.dataset.position;
    const distance = calculateDistance(currentPos, targetPos);
    const isDisorganized = disorganizedUnits.has(selectedUnit);

    if (distance <= moveRange && moveCost <= movePoints) {
      if (distance === 2 && isPathBlocked(currentPos, targetPos, currentPlayer)) {
        addLogEntry(`Ruch zablokowany przez jednostkę na ścieżce.`);
        return;
      }

      if (isDisorganized) {
        // Check if this is a retreat
        const [currentX, currentY] = [currentPos.charCodeAt(0), parseInt(currentPos.slice(1))];
        const [targetX, targetY] = [targetPos.charCodeAt(0), parseInt(targetPos.slice(1))];

        if (
          (currentPlayer === 1 && targetY >= currentY) ||
          (currentPlayer === 2 && targetY <= currentY)
        ) {
          addLogEntry(`Jednostka w dezorganizacji może tylko się wycofać.`);
          return;
        }
      }

      // Move the unit (move the entire wrapper)
      targetCell.appendChild(selectedUnit.parentElement);
      movePoints -= moveCost;
      movedUnits.push(selectedUnit);

      addLogEntry(
        `Gracz ${currentPlayer}: Poruszono jednostką ${unitDefinitions[unitType].displayName} z ${currentPos} na ${targetPos}.`
      );
      document.getElementById('diceResult').textContent = `Pozostałe punkty ruchu: ${movePoints}`;

      clearHighlights();
    }
  }

  // Calculate distance between two positions
  function calculateDistance(pos1, pos2) {
    const [x1, y1] = [pos1.charCodeAt(0), parseInt(pos1.slice(1))];
    const [x2, y2] = [pos2.charCodeAt(0), parseInt(pos2.slice(1))];
    return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2));
  }

  // Check if a cell at given position contains a unit that blocks passage
  // Friendly units always block; enemy units block only if NOT disorganized
  function isCellBlocking(pos: string, movingPlayer: number): boolean {
    const cell = document.querySelector(`.cell[data-position='${pos}']`);
    if (!cell) return false;
    const wrapper = cell.querySelector('.unit-wrapper');
    if (!wrapper) return false;
    const unit = wrapper.querySelector('.unit') as HTMLElement;
    const isEnemy = parseInt(unit.dataset.player!) !== movingPlayer;
    return !isEnemy || !disorganizedUnits.has(unit);
  }

  // Returns true if the path from fromPos to toPos (distance=2) is impassable
  function isPathBlocked(fromPos: string, toPos: string, movingPlayer: number): boolean {
    const x1 = fromPos.charCodeAt(0);
    const y1 = parseInt(fromPos.slice(1));
    const x2 = toPos.charCodeAt(0);
    const y2 = parseInt(toPos.slice(1));
    const dx = x2 - x1;
    const dy = y2 - y1;
    const sx = dx > 0 ? 1 : dx < 0 ? -1 : 0;
    const sy = dy > 0 ? 1 : dy < 0 ? -1 : 0;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    // Straight or diagonal (1 intermediate cell)
    if (absDx === 0 || absDy === 0 || absDx === absDy) {
      return isCellBlocking(String.fromCharCode(x1 + sx) + (y1 + sy), movingPlayer);
    }

    // L-shaped (1,2) or (2,1): two possible paths — blocked only if BOTH are blocked
    const inter1 = absDx === 1
      ? String.fromCharCode(x1) + (y1 + sy)
      : String.fromCharCode(x1 + sx) + y1;
    const inter2 = String.fromCharCode(x1 + sx) + (y1 + sy);
    return isCellBlocking(inter1, movingPlayer) && isCellBlocking(inter2, movingPlayer);
  }

  // Handle attack between units
  function attack(attacker, defender) {
    if (attackedUnits.includes(attacker)) {
      addLogEntry(`Ta jednostka już atakowała w tej turze.`);
      return;
    }

    if (disorganizedUnits.has(attacker)) {
      addLogEntry(`Jednostka w dezorganizacji nie może atakować.`);
      return;
    }

    const diceRoll = Math.floor(Math.random() * 6) + 1;
    document.getElementById('attackResult').textContent = `Atak: wyrzucono ${diceRoll} oczek`;

    attackedUnits.push(attacker);

    if (diceRoll >= 4) {
      // Successful attack
      handleSuccessfulAttack(attacker, defender, diceRoll);
    } else {
      // Failed attack
      addLogEntry(
        `Gracz ${currentPlayer}: Atak jednostką ${unitDefinitions[attacker.dataset.type].displayName} nieudany (${diceRoll}).`
      );
    }

    clearHighlights();
  }

  // Handle a successful attack
  function handleSuccessfulAttack(attacker, defender, diceRoll) {
    const defenderType = defender.dataset.type;
    let hits = parseInt(defender.dataset.hits) + 1;
    defender.dataset.hits = hits;

    const defenderWrapper = defender.parentElement;
    const hitCounter = defenderWrapper.querySelector('.hit-counter');
    hitCounter.textContent = hits;
    hitCounter.style.display = 'flex';

    const hitsToDisorganize = unitDefinitions[defenderType].hitsToDisorganize;
    const hitsToDestroy = unitDefinitions[defenderType].hitsToDestroy;
    const attackerPlayer = attacker.dataset.player;
    const defenderPlayer = defender.dataset.player;
    const attackerPos = attacker.parentElement.parentElement.dataset.position;
    const defenderPos = defender.parentElement.parentElement.dataset.position;

    addLogEntry(
      `Gracz ${attackerPlayer}: Atak jednostką ${unitDefinitions[attacker.dataset.type].displayName} z ${attackerPos} na ${defenderPos} udany (${diceRoll}).`
    );

    if (disorganizedUnits.has(defender) || hits >= hitsToDestroy) {
      // Destroy unit
      defenderWrapper.parentElement.removeChild(defenderWrapper);
      addLogEntry(`Jednostka ${unitDefinitions[defenderType].displayName} gracza ${defenderPlayer} zniszczona!`);

      // Check if it was a communication unit - causes "bezwład" (paralysis)
      if (defenderType === 'communication') {
        handleCommunicationLoss(defenderPlayer);
      }

      // Check for win condition
      checkForWinCondition();
    } else if (hits >= hitsToDisorganize) {
      // Disorganize unit
      disorganizeUnit(defender);
      addLogEntry(
        `Jednostka ${unitDefinitions[defenderType].displayName} gracza ${defenderPlayer} w dezorganizacji!`
      );
    }
  }

  // Handle the loss of a communication unit
  function handleCommunicationLoss(player) {
    communicationLost[player] = true;
    skipNextTurn[player] = true;

    addLogEntry(`⚠️ Gracz ${player} stracił jednostkę łączności! Traci kolejkę ruchu i ataku.`);
    addLogEntry(
      `Wszystkie jednostki pancerne, zmechanizowane i artylerii gracza ${player} są zdezorganizowane do końca gry.`
    );

    // Find all units and apply permanent disorganization rules
    document.querySelectorAll(`.unit.player${player}`).forEach((unit) => {
      const type = unit.dataset.type;

      // Pancerne, zmechanizowane i artyleria - permanentna dezorganizacja
      if (type === 'armored' || type === 'mechanized' || type === 'artillery') {
        disorganizeUnit(unit, true); // permanent disorganization
      }

      // Piechoty które BYŁY już zdezorganizowane - pozostają tak do końca gry
      if (type === 'infantry' && disorganizedUnits.has(unit)) {
        disorganizedUnits.get(unit).permanent = true;
        disorganizedUnits.get(unit).turns = Infinity;
        addLogEntry(`Piechota gracza ${player} pozostaje w dezorganizacji do końca gry.`);
      }
    });
  }

  // Check if communication unit is disorganized - causes turn loss
  function checkCommunicationDisorganized(player) {
    const commUnit = document.querySelector(`.unit.player${player}[data-type="communication"]`);
    if (commUnit && disorganizedUnits.has(commUnit)) {
      return true;
    }
    return false;
  }

  // Disorganize a unit
  function disorganizeUnit(unit, permanent = false) {
    const unitWrapper = unit.parentElement;
    unitWrapper.classList.add('disorganized');

    // Keep track of disorganized units with status
    disorganizedUnits.set(unit, {
      turns: permanent ? Infinity : 1,
      permanent: permanent,
    });
  }

  // Recover units from disorganization (at end of turn)
  function recoverUnits() {
    disorganizedUnits.forEach((data, unit) => {
      if (!data.permanent && data.turns <= 0) {
        unit.parentElement.classList.remove('disorganized');
        disorganizedUnits.delete(unit);
        addLogEntry(
          `Jednostka ${unitDefinitions[unit.dataset.type].displayName} gracza ${unit.dataset.player} odzyskała sprawność.`
        );
      } else if (!data.permanent) {
        data.turns -= 1;
      }
    });
  }

  // Check for win condition
  function checkForWinCondition() {
    const player1Units = document.querySelectorAll('.unit.player1');
    const player2Units = document.querySelectorAll('.unit.player2');

    // Zniszczenie wszystkich jednostek = przegrana
    if (player1Units.length === 0) {
      endGame(2, 'Wszystkie jednostki gracza 1 zniszczone!');
    } else if (player2Units.length === 0) {
      endGame(1, 'Wszystkie jednostki gracza 2 zniszczone!');
    }
  }

  // End the game
  function endGame(winner, reason) {
    setTimeout(() => {
      alert(`KONIEC GRY: Gracz ${winner} wygrywa! ${reason}`);
      setTimeout(resetGame, 500);
    }, 500);
  }

  // Add entry to game log
  function addLogEntry(message) {
    const entry = document.createElement('div');
    entry.classList.add('log-entry');

    // Add player-specific styling if applicable
    if (message.includes('Gracz 1')) {
      entry.classList.add('log-player1');
    } else if (message.includes('Gracz 2')) {
      entry.classList.add('log-player2');
    } else if (message.includes('⚠️')) {
      entry.classList.add('log-system');
    }

    entry.textContent = message;
    gameLog.appendChild(entry);
    gameLog.scrollTop = gameLog.scrollHeight; // Auto-scroll to bottom
  }

  // Reset the game
  function resetGame() {
    board.innerHTML = '';
    selectedUnit = null;
    movePoints = 0;
    currentPlayer = 1;
    phase = 'move';
    diceRolled = false;
    movedUnits = [];
    attackedUnits = [];
    disorganizedUnits = new Map();
    communicationLost = { 1: false, 2: false };
    skipNextTurn = { 1: false, 2: false };
    playerSide = 1;
    computerSide = 2;

    document.getElementById('diceResult').textContent = 'Wyrzuć kostkę, aby rozpocząć turę';
    document.getElementById('attackResult').textContent = '';
    document.getElementById('turnIndicator').textContent = 'Tura gracza 1 - Faza ruchu';

    gameLog.innerHTML = '<div class="log-entry">Rozpoczęto nową grę.</div>';

    initializeBoard();
    placeUnits();

    setControlsEnabled(true);
    gameContainer.classList.add('hidden');
    startScreen.classList.remove('hidden');
  }

  // End current phase and move to next phase or player
  function endPhase() {
    if (phase === 'move') {
      // Move to attack phase
      phase = 'attack';
      document.getElementById('turnIndicator').textContent = `Tura gracza ${currentPlayer} - Faza ataku`;
      addLogEntry(`Gracz ${currentPlayer}: Rozpoczyna fazę ataku.`);
      clearHighlights();
    } else {
      // End turn and move to next player
      phase = 'move';
      let nextPlayer = currentPlayer === 1 ? 2 : 1;

      // Check if next player should skip turn (communication destroyed or disorganized)
      let skipTurn = false;
      if (skipNextTurn[nextPlayer]) {
        addLogEntry(`Gracz ${nextPlayer} traci kolejkę z powodu utraty jednostki łączności.`);
        skipNextTurn[nextPlayer] = false;
        skipTurn = true;
      } else if (checkCommunicationDisorganized(nextPlayer)) {
        addLogEntry(`⚠️ Gracz ${nextPlayer} traci kolejkę - jednostka łączności w dezorganizacji!`);
        skipTurn = true;
      }
      if (skipTurn) {
        nextPlayer = nextPlayer === 1 ? 2 : 1;
      }

      currentPlayer = nextPlayer;
      document.getElementById('turnIndicator').textContent = `Tura gracza ${currentPlayer} - Faza ruchu`;
      addLogEntry(`Tura gracza ${currentPlayer}: Faza ruchu.`);

      diceRolled = false;
      movedUnits = [];
      attackedUnits = [];
      recoverUnits();
      clearHighlights();

      document.getElementById('diceResult').textContent = 'Wyrzuć kostkę, aby rozpocząć turę';
      document.getElementById('attackResult').textContent = '';

      if (currentPlayer === computerSide) {
        setControlsEnabled(false);
        setTimeout(() => {
          rollDice(true);
          setTimeout(computerMove, 1000);
        }, 1000);
      } else {
        setControlsEnabled(true);
      }
    }
  }

  // Roll dice to determine movement points
  function rollDice(isComputerRoll = false) {
    // Już rzucono w tej turze
    if (diceRolled) return;
    // Gracz próbuje kliknąć przycisk podczas tury komputera
    if (currentPlayer === computerSide && !isComputerRoll) return;

    const diceResult = Math.floor(Math.random() * 6) + 1;
    movePoints = diceResult;
    diceRolled = true;

    document.getElementById(
      'diceResult'
    ).textContent = `Wynik rzutu: ${diceResult} (punkty ruchu: ${movePoints})`;
    addLogEntry(`Gracz ${currentPlayer}: Wyrzucił ${diceResult} oczek na kostce.`);
  }

  // Computer AI movement
  function computerMove() {
    // Simple AI for computer moves
    const computerUnits = Array.from(document.querySelectorAll(`.unit.player${computerSide}`));
    const playerUnits = Array.from(document.querySelectorAll(`.unit.player${playerSide}`));

    // Sort units by type priority (attack important units first)
    computerUnits.sort((a, b) => {
      const typePriority = {
        communication: 1,
        artillery: 2,
        armored: 3,
        mechanized: 4,
        infantry: 5,
      };
      return typePriority[a.dataset.type] - typePriority[b.dataset.type];
    });

    // Move units
    let remainingMoves = movePoints;
    for (const unit of computerUnits) {
      if (remainingMoves <= 0 || movedUnits.includes(unit)) continue;

      if (disorganizedUnits.has(unit)) {
        // Disorganized units can only retreat
        handleDisorganizedUnitMove(unit);
        continue;
      }

      const unitType = unit.dataset.type;
      const moveRange = unitDefinitions[unitType].moveRange;
      const moveCost = unitDefinitions[unitType].moveCost;

      if (remainingMoves >= moveCost) {
        // Find best move for this unit
        const bestCell = findBestMove(unit, playerUnits);
        if (bestCell) {
          // Validate move is within range
          const fromPos = unit.parentElement.parentElement.dataset.position;
          const toPos = bestCell.dataset.position;
          const actualDistance = calculateDistance(fromPos, toPos);

          if (actualDistance <= moveRange && !(actualDistance === 2 && isPathBlocked(fromPos, toPos, computerSide))) {
            // Move the unit
            bestCell.appendChild(unit.parentElement);
            remainingMoves -= moveCost;
            movedUnits.push(unit);

            addLogEntry(
              `Gracz ${computerSide}: Poruszono jednostką ${unitDefinitions[unitType].displayName} z ${fromPos} na ${toPos}.`
            );
          }
        }
      }
    }

    // Update UI
    document.getElementById('diceResult').textContent = `Pozostałe punkty ruchu: ${remainingMoves}`;
    movePoints = remainingMoves;

    // End move phase and start attack phase
    setTimeout(() => {
      endPhase(); // Move to attack phase
      setTimeout(computerAttack, 1000);
    }, 1500);
  }

  // Handle disorganized unit move (retreat)
  function handleDisorganizedUnitMove(unit) {
    const currentPos = unit.parentElement.parentElement.dataset.position;
    const [currentX, currentY] = [currentPos.charCodeAt(0), parseInt(currentPos.slice(1))];

    // Find retreat direction (away from enemy)
    const retreatY = computerSide === 1 ? currentY - 1 : currentY + 1;

    // Check if retreat is possible
    if ((computerSide === 1 && retreatY < 1) || (computerSide === 2 && retreatY > 8)) {
      // Can't retreat off board
      return;
    }

    // Find empty cells for retreat
    const possibleRetreats = [];
    for (let dx = -1; dx <= 1; dx++) {
      const newX = String.fromCharCode(currentX + dx);
      if (newX >= 'A' && newX <= 'J') {
        const newPos = newX + retreatY;
        const cell = document.querySelector(`.cell[data-position='${newPos}']`);
        if (cell && !cell.querySelector('.unit-wrapper')) {
          possibleRetreats.push(cell);
        }
      }
    }

    if (possibleRetreats.length > 0) {
      // Choose a random retreat cell
      const retreatCell = possibleRetreats[Math.floor(Math.random() * possibleRetreats.length)];
      const fromPos = currentPos;
      retreatCell.appendChild(unit.parentElement);
      movedUnits.push(unit);

      addLogEntry(
        `Gracz ${computerSide}: Jednostka ${unitDefinitions[unit.dataset.type].displayName} w dezorganizacji wycofała się z ${fromPos} na ${retreatCell.dataset.position}.`
      );
    }
  }

  // Computer AI attack phase
  function computerAttack() {
    const computerUnits = Array.from(document.querySelectorAll(`.unit.player${computerSide}`));
    const playerUnits = Array.from(document.querySelectorAll(`.unit.player${playerSide}`));

    // Sort units by attack priority
    computerUnits.sort((a, b) => {
      // Artillery first (can attack from distance)
      if (a.dataset.type === 'artillery' && b.dataset.type !== 'artillery') return -1;
      if (a.dataset.type !== 'artillery' && b.dataset.type === 'artillery') return 1;
      return 0;
    });

    // Sort targets by priority
    const targetPriority = {
      communication: 1,
      artillery: 2,
      armored: 3,
      mechanized: 4,
      infantry: 5,
    };

    playerUnits.sort((a, b) => {
      // Prioritize disorganized units
      if (disorganizedUnits.has(a) && !disorganizedUnits.has(b)) return -1;
      if (!disorganizedUnits.has(a) && disorganizedUnits.has(b)) return 1;

      // Then prioritize by unit type
      return targetPriority[a.dataset.type] - targetPriority[b.dataset.type];
    });

    // Try to attack with each unit
    for (const unit of computerUnits) {
      if (attackedUnits.includes(unit) || disorganizedUnits.has(unit)) continue;

      const unitType = unit.dataset.type;
      const attackRange = unitDefinitions[unitType].attackRange;
      const unitPos = unit.parentElement.parentElement.dataset.position;

      // Find targets in range
      for (const target of playerUnits) {
        const targetPos = target.parentElement.parentElement.dataset.position;
        const distance = calculateDistance(unitPos, targetPos);

        if (distance <= attackRange) {
          // Attack this target
          selectedUnit = unit;
          attack(unit, target);
          break; // Move to next attacker
        }
      }
    }

    // End turn
    setTimeout(endPhase, 1500);
  }

  // Find best move for a unit
  function findBestMove(unit, enemyUnits) {
    const unitType = unit.dataset.type;
    const moveRange = unitDefinitions[unitType].moveRange;
    const attackRange = unitDefinitions[unitType].attackRange;
    const currentPos = unit.parentElement.parentElement.dataset.position;

    // Different strategies based on unit type
    if (unitType === 'communication') {
      // Communication units should stay back
      return findSafePosition(unit);
    } else if (unitType === 'artillery') {
      // Artillery should move to get in range but stay back
      return findArtilleryPosition(unit, enemyUnits);
    } else {
      // Other units try to approach enemy
      return findOffensivePosition(unit, enemyUnits);
    }
  }

  // Find a safe position for a communication unit
  function findSafePosition(unit) {
    const currentPos = unit.parentElement.parentElement.dataset.position;
    const [currentX, currentY] = [currentPos.charCodeAt(0), parseInt(currentPos.slice(1))];

    // For blue player, safer positions are at the bottom row
    // For red player, safer positions are at the top row
    const safeY = computerSide === 1 ? 1 : 8;

    // Check if already in safe position
    if (currentY === safeY) return null;

    // Try to move toward safe row
    const moveDirection = currentY < safeY ? 1 : -1;
    const newY = currentY + moveDirection;

    // Check cells in the new row
    for (let dx = -1; dx <= 1; dx++) {
      const newX = String.fromCharCode(currentX + dx);
      if (newX >= 'A' && newX <= 'J') {
        const newPos = newX + newY;
        const cell = document.querySelector(`.cell[data-position='${newPos}']`);
        if (cell && !cell.querySelector('.unit-wrapper')) {
          return cell;
        }
      }
    }

    return null;
  }

  // Find a position for artillery to attack from a distance
  function findArtilleryPosition(unit, enemyUnits) {
    const currentPos = unit.parentElement.parentElement.dataset.position;
    const attackRange = unitDefinitions['artillery'].attackRange;
    const moveRange = unitDefinitions['artillery'].moveRange;
    const [currentX, currentY] = [currentPos.charCodeAt(0), parseInt(currentPos.slice(1))];

    // Find closest enemy unit
    let closestEnemy = null;
    let minEnemyDistance = Infinity;

    for (const enemy of enemyUnits) {
      const enemyPos = enemy.parentElement.parentElement.dataset.position;
      const distance = calculateDistance(currentPos, enemyPos);

      if (distance < minEnemyDistance) {
        minEnemyDistance = distance;
        closestEnemy = enemy;
      }
    }

    if (!closestEnemy) return null;

    // If already in range, don't move
    if (minEnemyDistance <= attackRange) return null;

    const enemyPos = closestEnemy.parentElement.parentElement.dataset.position;
    const [enemyX, enemyY] = [enemyPos.charCodeAt(0), parseInt(enemyPos.slice(1))];

    // Find best cell within moveRange (1 for artillery)
    let bestCell = null;
    let bestDistance = minEnemyDistance;

    // Check all cells within moveRange
    for (let dx = -moveRange; dx <= moveRange; dx++) {
      for (let dy = -moveRange; dy <= moveRange; dy++) {
        // Skip if outside moveRange (Chebyshev distance)
        if (Math.max(Math.abs(dx), Math.abs(dy)) > moveRange) continue;
        if (dx === 0 && dy === 0) continue;

        const newX = String.fromCharCode(currentX + dx);
        const newY = currentY + dy;

        if (newX >= 'A' && newX <= 'J' && newY >= 1 && newY <= 8) {
          const newPos = newX + newY;
          const cell = document.querySelector(`.cell[data-position='${newPos}']`);

          if (cell && !cell.querySelector('.unit-wrapper')) {
            const newDistance = calculateDistance(newPos, enemyPos);

            // Ideal position is exactly at attack range
            if (newDistance === attackRange) {
              return cell;
            } else if (newDistance < bestDistance) {
              // Any closer position is better than current
              bestDistance = newDistance;
              bestCell = cell;
            }
          }
        }
      }
    }

    return bestCell;
  }

  // Find position to approach enemy for offensive units
  function findOffensivePosition(unit, enemyUnits) {
    const currentPos = unit.parentElement.parentElement.dataset.position;
    const unitType = unit.dataset.type;
    const moveRange = unitDefinitions[unitType].moveRange;
    const attackRange = unitDefinitions[unitType].attackRange;

    // Find highest priority target
    const targetPriority = {
      communication: 1,
      artillery: 2,
      armored: 3,
      mechanized: 4,
      infantry: 5,
    };

    let bestTarget = null;
    let bestPriority = Infinity;

    for (const enemy of enemyUnits) {
      const priority = targetPriority[enemy.dataset.type];
      if (priority < bestPriority) {
        bestPriority = priority;
        bestTarget = enemy;
      }
    }

    if (!bestTarget) return null;

    const targetPos = bestTarget.parentElement.parentElement.dataset.position;
    const distance = calculateDistance(currentPos, targetPos);

    // If already in attack range, don't move
    if (distance <= attackRange) return null;

    // Try to get closer to target
    const [targetX, targetY] = [targetPos.charCodeAt(0), parseInt(targetPos.slice(1))];
    const [currentX, currentY] = [currentPos.charCodeAt(0), parseInt(currentPos.slice(1))];

    let bestCell = null;
    let bestDistance = distance;

    // Check all cells within move range
    for (let dx = -moveRange; dx <= moveRange; dx++) {
      for (let dy = -moveRange; dy <= moveRange; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) <= moveRange) {
          const newX = String.fromCharCode(currentX + dx);
          const newY = currentY + dy;

          if (newX >= 'A' && newX <= 'J' && newY >= 1 && newY <= 8) {
            const newPos = newX + newY;
            const cell = document.querySelector(`.cell[data-position='${newPos}']`);

            if (cell && !cell.querySelector('.unit-wrapper')) {
              const newDistance = calculateDistance(newPos, targetPos);

              if (newDistance < bestDistance) {
                bestDistance = newDistance;
                bestCell = cell;
              }
            }
          }
        }
      }
    }

    return bestCell;
  }

  // Event listeners
  document.getElementById('player1Button').addEventListener('click', () => {
    playerSide = 1;
    computerSide = 2;
    startScreen.classList.add('hidden');
    gameContainer.classList.remove('hidden');
    setControlsEnabled(true);
    initializeBoard();
    placeUnits();
  });

  document.getElementById('player2Button').addEventListener('click', () => {
    playerSide = 2;
    computerSide = 1;
    startScreen.classList.add('hidden');
    gameContainer.classList.remove('hidden');
    setControlsEnabled(false);
    initializeBoard();
    placeUnits();

    // Start computer's turn
    setTimeout(() => {
      rollDice(true);
      setTimeout(computerMove, 1000);
    }, 1000);
  });

  rollDiceButton.addEventListener('click', () => rollDice());
  endPhaseButton.addEventListener('click', endPhase);
  resetGameButton.addEventListener('click', resetGame);

  // Toggle rules display
  rulesToggle.addEventListener('click', () => {
    if (rulesContent.style.display === 'block') {
      rulesContent.style.display = 'none';
      rulesToggle.textContent = 'Pokaż zasady gry ▼';
    } else {
      rulesContent.style.display = 'block';
      rulesToggle.textContent = 'Ukryj zasady gry ▲';
    }
  });
});
