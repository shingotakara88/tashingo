const GAME_DEFAULTS = {
  points: 120,
  hp: 100,
  maxHp: 100,
  attack: 12,
  level: 1,
  exp: 0
};

const SHOP_COSTS = {
  potion: 30,
  attackBoost: 50
};

const SAVE_KEY = "lucky-quest-rpg-save";

const gameState = {
  points: 0,
  hp: 0,
  maxHp: 0,
  attack: 0,
  level: 0,
  exp: 0,
  enemy: null,
  rouletteReady: false,
  selectedCell: null,
  currentRoll: null,
  attemptCount: 0,
  isRouletteSpinning: false,
  isInBattle: false,
  isBattleBusy: false
};

const elements = {
  pointsValue: document.getElementById("pointsValue"),
  hpValue: document.getElementById("hpValue"),
  attackValue: document.getElementById("attackValue"),
  levelValue: document.getElementById("levelValue"),
  expValue: document.getElementById("expValue"),
  logArea: document.getElementById("logArea"),
  clearLogButton: document.getElementById("clearLogButton"),
  resetGameButton: document.getElementById("resetGameButton"),
  saveGameButton: document.getElementById("saveGameButton"),
  prepareRouletteButton: document.getElementById("prepareRouletteButton"),
  startRouletteButton: document.getElementById("startRouletteButton"),
  rouletteBoard: document.getElementById("rouletteBoard"),
  selectedCellText: document.getElementById("selectedCellText"),
  currentRollText: document.getElementById("currentRollText"),
  attemptCountText: document.getElementById("attemptCountText"),
  rouletteResultBanner: document.getElementById("rouletteResultBanner"),
  betInput: document.getElementById("betInput"),
  betLimitText: document.getElementById("betLimitText"),
  enemyName: document.getElementById("enemyName"),
  enemyDescription: document.getElementById("enemyDescription"),
  enemyHpValue: document.getElementById("enemyHpValue"),
  enemyAttackValue: document.getElementById("enemyAttackValue"),
  findEnemyButton: document.getElementById("findEnemyButton"),
  attackButton: document.getElementById("attackButton"),
  battleDamageBanner: document.getElementById("battleDamageBanner"),
  buyPotionButton: document.getElementById("buyPotionButton"),
  buyAttackButton: document.getElementById("buyAttackButton"),
  shopMessageBanner: document.getElementById("shopMessageBanner"),
  levelUpBanner: document.getElementById("levelUpBanner"),
  saveStatusText: document.getElementById("saveStatusText"),
  effectLayer: document.getElementById("effectLayer")
};

function getRequiredExp(level) {
  return level * 30;
}

function getBetLimit() {
  return Math.floor(gameState.points / 36);
}

function getCellLabel(index) {
  return `${index + 1}番`;
}

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArray(items) {
  const array = [...items];

  for (let index = array.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [array[index], array[swapIndex]] = [array[swapIndex], array[index]];
  }

  return array;
}

function clampState() {
  gameState.points = Math.max(0, Math.floor(gameState.points));
  gameState.maxHp = Math.max(1, Math.floor(gameState.maxHp));
  gameState.hp = Math.max(0, Math.min(Math.floor(gameState.hp), gameState.maxHp));
  gameState.attack = Math.max(1, Math.floor(gameState.attack));
  gameState.level = Math.max(1, Math.floor(gameState.level));
  gameState.exp = Math.max(0, Math.floor(gameState.exp));
}

function formatSaveTime(date) {
  return new Intl.DateTimeFormat("ja-JP", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function setSaveStatus(message) {
  elements.saveStatusText.textContent = message;
}

function focusNewestLog() {
  elements.logArea.scrollTop = 0;
}

function renderStatus() {
  clampState();
  elements.pointsValue.textContent = String(gameState.points);
  elements.hpValue.textContent = `${gameState.hp} / ${gameState.maxHp}`;
  elements.attackValue.textContent = String(gameState.attack);
  elements.levelValue.textContent = String(gameState.level);
  elements.expValue.textContent = `${gameState.exp} / ${getRequiredExp(gameState.level)}`;
  elements.betLimitText.textContent = `賭け上限: ${getBetLimit()}ポイント`;
}

function renderEnemy() {
  if (!gameState.enemy) {
    elements.enemyName.textContent = "敵なし";
    elements.enemyDescription.textContent = "敵を探すとランダムな敵が出現します";
    elements.enemyHpValue.textContent = "0 / 0";
    elements.enemyAttackValue.textContent = "0";
    elements.attackButton.disabled = true;
    return;
  }

  elements.enemyName.textContent = gameState.enemy.name;
  elements.enemyDescription.textContent = gameState.enemy.description;
  elements.enemyHpValue.textContent = `${gameState.enemy.hp} / ${gameState.enemy.maxHp}`;
  elements.enemyAttackValue.textContent = String(gameState.enemy.attack);
  elements.attackButton.disabled = gameState.isBattleBusy || gameState.enemy.hp <= 0 || gameState.hp <= 0;
}

function createLogEntry(message, type = "system") {
  const entry = document.createElement("div");
  entry.className = `log-entry ${type}`;
  entry.textContent = message;
  return entry;
}

function addLog(message, type = "system") {
  const entry = createLogEntry(message, type);
  elements.logArea.prepend(entry);
  focusNewestLog();
}

function clearLog() {
  elements.logArea.innerHTML = "";
  addLog("ログを初期化しました。", "system");
}

function hideRouletteResult() {
  elements.rouletteResultBanner.hidden = true;
  elements.rouletteResultBanner.textContent = "";
  elements.rouletteResultBanner.className = "result-banner";
}

function showRouletteResult(message, type) {
  elements.rouletteResultBanner.hidden = false;
  elements.rouletteResultBanner.textContent = message;
  elements.rouletteResultBanner.className = `result-banner ${type}`;
}

function hideBattleDamage() {
  elements.battleDamageBanner.hidden = true;
  elements.battleDamageBanner.textContent = "";
  elements.battleDamageBanner.className = "damage-banner";
}

function showBattleDamage(message, type) {
  elements.battleDamageBanner.hidden = false;
  elements.battleDamageBanner.textContent = message;
  elements.battleDamageBanner.className = `damage-banner ${type}`;
}

function hideShopMessage() {
  elements.shopMessageBanner.hidden = true;
  elements.shopMessageBanner.textContent = "";
  elements.shopMessageBanner.className = "shop-banner";
}

function showShopMessage(message, type) {
  elements.shopMessageBanner.hidden = false;
  elements.shopMessageBanner.textContent = message;
  elements.shopMessageBanner.className = `shop-banner ${type}`;
}

function hideLevelUpBanner() {
  elements.levelUpBanner.hidden = true;
  elements.levelUpBanner.textContent = "";
}

function showLevelUpBanner(message) {
  elements.levelUpBanner.hidden = false;
  elements.levelUpBanner.textContent = message;
}

function spawnFloatingText(text, variant) {
  const node = document.createElement("div");
  node.className = `floating-text ${variant}`;
  node.textContent = text;
  elements.effectLayer.append(node);
  window.setTimeout(() => {
    node.remove();
  }, 1100);
}

function spawnScreenFlash(variant) {
  const node = document.createElement("div");
  node.className = `screen-flash ${variant}`;
  elements.effectLayer.append(node);
  window.setTimeout(() => {
    node.remove();
  }, 600);
}

function updateRouletteInfo() {
  elements.selectedCellText.textContent =
    gameState.selectedCell === null ? "未選択" : getCellLabel(gameState.selectedCell);
  elements.currentRollText.textContent =
    gameState.currentRoll === null ? "待機中" : getCellLabel(gameState.currentRoll);
  elements.attemptCountText.textContent = `${gameState.attemptCount}回`;

  const cells = elements.rouletteBoard.querySelectorAll(".roulette-cell");
  cells.forEach((cell, index) => {
    cell.classList.toggle("selected", index === gameState.selectedCell);
    cell.classList.toggle("active", index === gameState.currentRoll);
    cell.classList.toggle(
      "hit",
      !gameState.isRouletteSpinning &&
      gameState.selectedCell !== null &&
      index === gameState.selectedCell &&
      gameState.currentRoll === gameState.selectedCell &&
      gameState.attemptCount > 0
    );
  });

  const canStart = gameState.rouletteReady && !gameState.isRouletteSpinning;
  elements.startRouletteButton.disabled = !canStart;
  elements.prepareRouletteButton.disabled = gameState.isRouletteSpinning;
  elements.betInput.disabled = gameState.isRouletteSpinning;
}

function updateBattleControls() {
  elements.findEnemyButton.disabled = gameState.isBattleBusy || gameState.hp <= 0;
  renderEnemy();
}

function updateShopControls() {
  elements.buyPotionButton.disabled = gameState.points < SHOP_COSTS.potion || gameState.hp >= gameState.maxHp;
  elements.buyAttackButton.disabled = gameState.points < SHOP_COSTS.attackBoost;
}

function buildSaveData() {
  return {
    points: gameState.points,
    hp: gameState.hp,
    maxHp: gameState.maxHp,
    attack: gameState.attack,
    level: gameState.level,
    exp: gameState.exp,
    savedAt: new Date().toISOString()
  };
}

function saveGame(options = {}) {
  const { silent = false } = options;

  try {
    const saveData = buildSaveData();
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    setSaveStatus(`保存済み: ${formatSaveTime(new Date(saveData.savedAt))}`);

    if (!silent) {
      showShopMessage("ゲームをセーブしました。", "success");
      spawnFloatingText("SAVED!", "big-win");
      addLog("ゲームをセーブしました。", "alert");
    }
  } catch (error) {
    setSaveStatus("保存失敗");
    if (!silent) {
      showShopMessage("セーブに失敗しました。ブラウザ設定を確認してください。", "warning");
      addLog("セーブに失敗しました。", "warning");
    }
  }
}

function applyLoadedState(saveData) {
  Object.assign(gameState, {
    points: Number(saveData.points),
    hp: Number(saveData.hp),
    maxHp: Number(saveData.maxHp),
    attack: Number(saveData.attack),
    level: Number(saveData.level),
    exp: Number(saveData.exp),
    enemy: null,
    rouletteReady: false,
    selectedCell: null,
    currentRoll: null,
    attemptCount: 0,
    isRouletteSpinning: false,
    isInBattle: false,
    isBattleBusy: false
  });
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      setSaveStatus("未保存");
      return false;
    }

    const saveData = JSON.parse(raw);
    applyLoadedState(saveData);
    clampState();
    renderStatus();
    updateRouletteInfo();
    updateBattleControls();
    updateShopControls();
    hideRouletteResult();
    hideBattleDamage();
    hideShopMessage();
    hideLevelUpBanner();

    if (saveData.savedAt) {
      setSaveStatus(`保存済み: ${formatSaveTime(new Date(saveData.savedAt))}`);
    } else {
      setSaveStatus("保存データを読込済み");
    }

    addLog("保存データを読み込みました。", "alert");
    showShopMessage("保存データを読み込みました。", "success");
    return true;
  } catch (error) {
    setSaveStatus("保存データ破損");
    addLog("保存データの読み込みに失敗したため、新しいゲームで開始します。", "warning");
    localStorage.removeItem(SAVE_KEY);
    return false;
  }
}

function processLevelUp() {
  let leveledUp = false;
  const levelMessages = [];

  while (gameState.exp >= getRequiredExp(gameState.level)) {
    gameState.exp -= getRequiredExp(gameState.level);
    gameState.level += 1;
    gameState.maxHp += 20;
    gameState.attack += 3;
    gameState.hp = gameState.maxHp;
    leveledUp = true;
    levelMessages.push(`レベル${gameState.level}になりました。最大HP+20、攻撃力+3、HP全回復。`);
  }

  if (!leveledUp) {
    return;
  }

  renderStatus();
  updateShopControls();
  showLevelUpBanner(levelMessages.join(" "));
  spawnFloatingText("LEVEL UP!", "levelup");
  spawnScreenFlash("win");
  levelMessages.forEach((message) => {
    addLog(message, "alert");
  });
}

function createRouletteBoard() {
  elements.rouletteBoard.innerHTML = "";

  for (let index = 0; index < 36; index += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "roulette-cell";
    button.textContent = String(index + 1);
    button.setAttribute("aria-label", `${index + 1}番のマスを選択`);
    button.addEventListener("click", () => selectRouletteCell(index));
    elements.rouletteBoard.append(button);
  }
}

function selectRouletteCell(index) {
  if (!gameState.rouletteReady || gameState.isRouletteSpinning) {
    return;
  }

  gameState.selectedCell = index;
  hideRouletteResult();
  updateRouletteInfo();
  addLog(`${getCellLabel(index)} を選択しました。賭けポイントを入力して開始できます。`, "system");
}

function normalizeBetInput() {
  const rawValue = elements.betInput.value.trim();

  if (rawValue === "") {
    return { valid: false, message: "賭けポイントを入力してください。" };
  }

  const bet = Number(rawValue);
  const limit = getBetLimit();

  if (!Number.isFinite(bet) || !Number.isInteger(bet)) {
    return { valid: false, message: "賭けポイントは整数で入力してください。" };
  }

  if (bet <= 0) {
    return { valid: false, message: "賭けポイントは1以上にしてください。" };
  }

  if (gameState.points <= 0 || limit <= 0) {
    return { valid: false, message: "所持ポイントが少ないため、今は賭けられません。" };
  }

  if (bet > limit) {
    return { valid: false, message: `賭けポイントは ${limit} 以下にしてください。` };
  }

  return { valid: true, bet };
}

function createEnemy() {
  const enemyTypes = [
    { name: "スライム", description: "ぬるりと迫る基本モンスター", hpBase: 55, hpRange: 30, atkBase: 6, atkRange: 4 },
    { name: "ウルフ", description: "素早い牙で連続攻撃を狙う", hpBase: 70, hpRange: 35, atkBase: 8, atkRange: 5 },
    { name: "ゴブリン", description: "荒っぽい一撃を放つ小鬼", hpBase: 80, hpRange: 40, atkBase: 10, atkRange: 6 },
    { name: "リザード", description: "硬い鱗を持つ中堅の敵", hpBase: 90, hpRange: 45, atkBase: 11, atkRange: 7 }
  ];

  const template = enemyTypes[randomInt(0, enemyTypes.length - 1)];
  const levelBonus = Math.max(0, gameState.level - 1);
  const maxHp = template.hpBase + randomInt(0, template.hpRange) + levelBonus * 18;
  const attack = template.atkBase + randomInt(0, template.atkRange) + levelBonus * 2;

  return {
    name: `${template.name} Lv.${gameState.level}`,
    description: template.description,
    hp: maxHp,
    maxHp,
    attack
  };
}

function calculateBattleRewards(enemy) {
  return {
    exp: 12 + gameState.level * 4 + Math.floor(enemy.maxHp / 18),
    points: 10 + gameState.level * 3 + Math.floor(enemy.attack * 1.5)
  };
}

function findEnemy() {
  if (gameState.hp <= 0) {
    addLog("HPが0です。今は敵を探せません。ショップで回復してから再挑戦しましょう。", "warning");
    return;
  }

  gameState.enemy = createEnemy();
  gameState.isInBattle = true;
  hideBattleDamage();
  updateBattleControls();
  addLog(`${gameState.enemy.name} が出現しました。HP ${gameState.enemy.hp}、攻撃力 ${gameState.enemy.attack}。`, "alert");
}

function buyPotion() {
  if (gameState.points < SHOP_COSTS.potion) {
    const message = "ポイント不足で回復薬を買えません。";
    showShopMessage(message, "warning");
    addLog(message, "warning");
    return;
  }

  if (gameState.hp >= gameState.maxHp) {
    const message = "HPが満タンなので回復薬は使えません。";
    showShopMessage(message, "warning");
    addLog(message, "warning");
    return;
  }

  gameState.points -= SHOP_COSTS.potion;
  gameState.hp = Math.min(gameState.maxHp, gameState.hp + 50);
  renderStatus();
  updateShopControls();

  const message = "回復薬を購入し、HPを50回復しました。";
  showShopMessage(message, "success");
  spawnFloatingText("+50 HP", "big-win");
  addLog(message, "alert");
  saveGame({ silent: true });
}

function buyAttackBoost() {
  if (gameState.points < SHOP_COSTS.attackBoost) {
    const message = "ポイント不足で攻撃強化を買えません。";
    showShopMessage(message, "warning");
    addLog(message, "warning");
    return;
  }

  gameState.points -= SHOP_COSTS.attackBoost;
  gameState.attack += 5;
  renderStatus();
  updateShopControls();

  const message = "攻撃強化を購入し、攻撃力が5上がりました。";
  showShopMessage(message, "success");
  spawnFloatingText("ATK +5", "big-win");
  addLog(message, "alert");
  saveGame({ silent: true });
}

async function attackEnemy() {
  if (!gameState.enemy || !gameState.isInBattle) {
    addLog("先に敵を探してください。", "warning");
    return;
  }

  if (gameState.isBattleBusy) {
    return;
  }

  if (gameState.hp <= 0) {
    addLog("HPが0のため攻撃できません。", "warning");
    return;
  }

  gameState.isBattleBusy = true;
  updateBattleControls();

  const playerDamage = randomInt(
    Math.max(1, gameState.attack - 3),
    Math.max(2, gameState.attack + 4)
  );

  gameState.enemy.hp = Math.max(0, gameState.enemy.hp - playerDamage);
  renderEnemy();
  showBattleDamage(`${gameState.enemy.name} に ${playerDamage} ダメージ`, "enemy-hit");
  spawnFloatingText(`-${playerDamage}`, "damage-to-enemy");
  spawnScreenFlash("hit");
  addLog(`${gameState.enemy.name} に ${playerDamage} ダメージを与えました。`, "system");

  if (gameState.enemy.hp <= 0) {
    const rewards = calculateBattleRewards(gameState.enemy);
    gameState.points += rewards.points;
    gameState.exp += rewards.exp;
    renderStatus();
    updateShopControls();
    showBattleDamage(
      `${gameState.enemy.name} を倒した。経験値 ${rewards.exp}、ポイント ${rewards.points} を獲得。`,
      "victory"
    );
    addLog(
      `${gameState.enemy.name} を倒しました。経験値 ${rewards.exp}、ポイント ${rewards.points} を獲得。`,
      "alert"
    );
    spawnFloatingText("VICTORY!", "big-win");
    spawnScreenFlash("win");
    processLevelUp();
    gameState.enemy = null;
    gameState.isInBattle = false;
    gameState.isBattleBusy = false;
    updateBattleControls();
    saveGame({ silent: true });
    return;
  }

  await wait(500);

  const enemyDamage = randomInt(
    Math.max(1, gameState.enemy.attack - 2),
    Math.max(2, gameState.enemy.attack + 3)
  );

  gameState.hp = Math.max(0, gameState.hp - enemyDamage);
  renderStatus();
  updateShopControls();
  showBattleDamage(`${gameState.enemy.name} の反撃。主人公は ${enemyDamage} ダメージ`, "player-hit");
  spawnFloatingText(`-${enemyDamage}`, "damage-to-player");
  spawnScreenFlash("danger");
  addLog(`${gameState.enemy.name} の反撃で ${enemyDamage} ダメージを受けました。`, "warning");

  if (gameState.hp <= 0) {
    showBattleDamage("力尽きました。HPが0になり戦闘不能です。", "defeat");
    addLog("主人公は力尽きました。ショップで回復して立て直しましょう。", "warning");
    gameState.isInBattle = false;
    gameState.enemy = null;
  }

  gameState.isBattleBusy = false;
  updateBattleControls();
  saveGame({ silent: true });
}

async function startRoulette() {
  if (!gameState.rouletteReady) {
    addLog("先に盤面を準備してください。", "warning");
    return;
  }

  if (gameState.selectedCell === null) {
    addLog("先に36マスの中から1つ選んでください。", "warning");
    return;
  }

  const validation = normalizeBetInput();
  if (!validation.valid) {
    addLog(validation.message, "warning");
    return;
  }

  const { bet } = validation;
  const cells = shuffleArray(Array.from({ length: 36 }, (_, index) => index));

  gameState.isRouletteSpinning = true;
  gameState.currentRoll = null;
  gameState.attemptCount = 0;
  hideRouletteResult();
  updateRouletteInfo();

  addLog(`${getCellLabel(gameState.selectedCell)} に ${bet} ポイント賭けました。ルーレットを開始します。`, "alert");

  while (gameState.isRouletteSpinning) {
    const currentIndex = cells[gameState.attemptCount];
    gameState.currentRoll = currentIndex;
    gameState.attemptCount += 1;
    updateRouletteInfo();

    if (currentIndex === gameState.selectedCell) {
      break;
    }

    const delay = Math.min(320, 80 + gameState.attemptCount * 6);
    await wait(delay);
  }

  const profit = (gameState.attemptCount - 18) * bet;
  gameState.points = Math.max(0, gameState.points + profit);
  gameState.isRouletteSpinning = false;
  updateRouletteInfo();
  renderStatus();
  updateShopControls();

  const resultType = profit >= 0 ? "win" : "lose";
  const resultText =
    profit >= 0
      ? `的中。${gameState.attemptCount}回かかり、${profit}ポイント獲得しました。`
      : `的中。${gameState.attemptCount}回で止まり、${Math.abs(profit)}ポイント失いました。`;

  showRouletteResult(resultText, resultType);
  if (resultType === "win") {
    spawnFloatingText(`+${profit}`, "big-win");
    spawnScreenFlash("win");
  } else {
    spawnFloatingText(`-${Math.abs(profit)}`, "damage-to-player");
    spawnScreenFlash("danger");
  }
  addLog(resultText, resultType === "win" ? "alert" : "warning");
  saveGame({ silent: true });
}

function resetGame() {
  Object.assign(gameState, structuredClone(GAME_DEFAULTS), {
    enemy: null,
    rouletteReady: false,
    selectedCell: null,
    currentRoll: null,
    attemptCount: 0,
    isRouletteSpinning: false,
    isInBattle: false,
    isBattleBusy: false
  });

  elements.betInput.value = "";
  hideRouletteResult();
  hideBattleDamage();
  hideShopMessage();
  hideLevelUpBanner();
  renderStatus();
  clearLog();
  addLog("ゲームを開始しました。小ゲームの盤面準備から進めましょう。", "alert");
  updateRouletteInfo();
  updateBattleControls();
  updateShopControls();
  localStorage.removeItem(SAVE_KEY);
  setSaveStatus("未保存");
}

function prepareRouletteBoard() {
  gameState.rouletteReady = true;
  gameState.selectedCell = null;
  gameState.currentRoll = null;
  gameState.attemptCount = 0;
  hideRouletteResult();
  createRouletteBoard();
  updateRouletteInfo();
  addLog("36マスのルーレット盤面を準備しました。好きなマスを1つ選んでください。", "system");
}

elements.clearLogButton.addEventListener("click", clearLog);
elements.resetGameButton.addEventListener("click", resetGame);
elements.saveGameButton.addEventListener("click", () => saveGame());
elements.prepareRouletteButton.addEventListener("click", prepareRouletteBoard);
elements.startRouletteButton.addEventListener("click", startRoulette);
elements.findEnemyButton.addEventListener("click", findEnemy);
elements.attackButton.addEventListener("click", attackEnemy);
elements.buyPotionButton.addEventListener("click", buyPotion);
elements.buyAttackButton.addEventListener("click", buyAttackBoost);
elements.betInput.addEventListener("input", () => {
  hideRouletteResult();
});

createRouletteBoard();
if (!loadGame()) {
  resetGame();
}
