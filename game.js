/**
 * 料理泡泡龍遊戲
 * 包含狀態列、泡泡區、顧客點餐區、發射區
 * 完整泡泡龍核心玩法：六角盤面、發射、三消、浮空消除、Game Over
 */

// ===== 常數定義 =====
const BUBBLE_RADIUS = 18.88

// 六角格水平間距 = 直徑；垂直間距 = 半徑 * √3
const HEX_COL_W = BUBBLE_RADIUS * 2
const HEX_ROW_H = BUBBLE_RADIUS * Math.sqrt(3)

const GAME_AREA_RIGHT = 15 * HEX_COL_W + BUBBLE_RADIUS * 2
const GAME_AREA_LEFT = 800 - GAME_AREA_RIGHT - 200
const GAME_AREA_TOP = 60
const GAME_AREA_BOTTOM = 520
const FAIL_LINE_Y = 490
const LAUNCHER_X = GAME_AREA_LEFT + GAME_AREA_RIGHT / 2
const LAUNCHER_Y = 565
const BUBBLE_SPEED = 700

let globalGridOffsetX = 0 // 將 globalGridOffsetX 宣告為全域變數，並在 initGrid 中初始化

// 泡泡種類
const BUBBLE_TYPES = ['rice', 'meat', 'fish', 'vegetable', 'egg']
const BUBBLE_COLORS = {
  rice:      0xf5e642,   // 黃（飯）
  meat:      0xe74c3c,   // 紅（肉）
  fish:      0x3498db,   // 藍（魚）
  vegetable: 0x2ecc71,   // 綠（菜）
  egg:       0xf39c12    // 橙（蛋）
}
const BUBBLE_LABELS = {
  rice: '飯', meat: '肉', fish: '魚', vegetable: '菜', egg: '蛋'
}

// ===== 輔助函式 =====
function randomType() {
  return BUBBLE_TYPES[Math.floor(Math.random() * BUBBLE_TYPES.length)]
}

// 六角格中心座標（row=0 為最頂列）
// globalGridOffsetX 會在 initGrid 中根據遊戲區域寬度動態計算
function hexToWorld(col, row) {
  const offsetX = (row % 2 === 1) ? HEX_COL_W / 2 : 0
  const x = globalGridOffsetX + BUBBLE_RADIUS + col * HEX_COL_W + offsetX
  const y = GAME_AREA_TOP + BUBBLE_RADIUS + row * HEX_ROW_H
  return { x, y }
}

// 世界座標 → 最近六角格（col, row）
function worldToHex(wx, wy) {
  const row = Math.round((wy - GAME_AREA_TOP - BUBBLE_RADIUS) / HEX_ROW_H)
  const offsetX = (row % 2 === 1) ? HEX_COL_W / 2 : 0
  // 注意這裡也要用 globalGridOffsetX
  const col = Math.round((wx - globalGridOffsetX - BUBBLE_RADIUS - offsetX) / HEX_COL_W)
  return { col, row }
}

// 某列最大欄數
function maxColsForRow(row) {
  const offsetX = (row % 2 === 1) ? HEX_COL_W / 2 : 0
    // 計算在沒有置中的情況下，可以放多少泡泡
    return Math.floor((GAME_AREA_RIGHT - BUBBLE_RADIUS - globalGridOffsetX - BUBBLE_RADIUS - offsetX) / HEX_COL_W) + 1
}

// 六角鄰居（6 方向）
function hexNeighbors(col, row) {
  const isOdd = row % 2 === 1

  return [
    { col: col - 1, row },
    { col: col + 1, row },
    { col, row: row - 1 },
    { col, row: row + 1 },
    { col: col + (isOdd ? 1 : -1), row: row - 1 },
    { col: col + (isOdd ? 1 : -1), row: row + 1 }
  ]
}

// 遊戲場景類別
class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' })

    // 目前泡泡與下一顆泡泡的種類
    this.currentBubbleType = 'rice'
    this.nextBubbleType = 'meat'

    // 舊版顏色（保留相容性）
    this.currentBubbleColor = BUBBLE_COLORS['rice']
    this.nextBubbleColor = BUBBLE_COLORS['meat']

    // 是否允許發射/交換
    this.canShoot = true
    this.canSwap = true

    // 泡泡圖形物件引用
    this.currentBubbleGraphics = null
    this.nextBubbleGraphics = null
    this.swapHintText = null

    // 情緒圖示相關
    this.emotionImage = null
    this.emotionText = null
    this.currentEmotion = 'happy'

    // 泡泡盤面：grid[row][col] = { type, graphics, labelText } | null
    this.grid = []

    // 飛行中的泡泡
    this.flyingBubble = null  // { graphics, labelText, x, y, vx, vy, type }

    // 瞄準線圖形
    this.aimGraphics = null

    // Game Over 狀態
    this.isGameOver = false

    // 分數
    this.score = 0
    this.scoreText = null
  }

  // 預載入資源
  preload() {
    this.load.image('emotion_happy', 'assets/images/emotion_happy.png')
    this.load.image('emotion_angry', 'assets/images/emotion_angry.png')
    this.load.image('emotion_sad', 'assets/images/emotion_sad.png')
  }

  // 建立遊戲物件
  create() {
    this.cameras.main.setBackgroundColor('#1a1a2e')

    const graphics = this.add.graphics()

    // ========== 上方 HUD 區 (800x60) ==========
    graphics.fillStyle(0x16213e, 1)
    graphics.fillRect(0, 0, 800, 60)
    graphics.lineStyle(1, 0x4a90d9, 1)
    graphics.strokeRect(0, 0, 800, 60)

    const statusStyle = { fontSize: '14px', color: '#e0e0e0', fontFamily: 'Arial' }

    this.scoreText = this.add.text(20, 22, '分數 0', statusStyle)
    this.add.text(200, 22, '時間 00:00', statusStyle)
    this.add.text(400, 22, '顧客 0', statusStyle)
    this.add.text(580, 22, '階段 Lv1', statusStyle)

    // ========== 左側泡泡遊戲區 (600x460, y=60~520) ==========
    graphics.fillStyle(0x0f3460, 0.4)
    graphics.fillRect(GAME_AREA_LEFT, 60, GAME_AREA_RIGHT - GAME_AREA_LEFT, 460)
    graphics.lineStyle(2, 0x4a90d9, 1)
    graphics.strokeRect(GAME_AREA_LEFT, 60, GAME_AREA_RIGHT - GAME_AREA_LEFT, 460)

    this.add.text(GAME_AREA_LEFT + 10, 68, '泡泡區', { fontSize: '12px', color: '#4a90d9', fontFamily: 'Arial' })

    // 失敗線（虛線紅線）
    const failGraphics = this.add.graphics()
    failGraphics.lineStyle(1, 0xff0000, 0.4)
    for (let x = GAME_AREA_LEFT; x < GAME_AREA_RIGHT; x += 10) {
      failGraphics.lineBetween(x, FAIL_LINE_Y, Math.min(x + 6, GAME_AREA_RIGHT), FAIL_LINE_Y)
    }

    // ========== 下方發射區 (600x80, y=520~600) ==========
    graphics.fillStyle(0x16213e, 0.9)
    graphics.fillRect(GAME_AREA_LEFT, 520, GAME_AREA_RIGHT - GAME_AREA_LEFT, 80)
    graphics.lineStyle(2, 0xe74c3c, 1)
    graphics.strokeRect(GAME_AREA_LEFT, 520, GAME_AREA_RIGHT - GAME_AREA_LEFT, 80)

    this.add.text(GAME_AREA_LEFT + 10, 528, '發射區', { fontSize: '12px', color: '#e74c3c', fontFamily: 'Arial' })

    // 小廚師 placeholder
    const chefX = GAME_AREA_LEFT + 220 - 100
    const chefY = 555
    graphics.fillStyle(0x2c3e50, 0.8)
    graphics.fillRect(chefX - 27, chefY - 35, 55, 70)
    graphics.lineStyle(2, 0xf39c12, 0.6)
    graphics.strokeRect(chefX - 27, chefY - 35, 55, 70)
    this.add.text(chefX, chefY, '廚師', {
      fontSize: '12px', color: '#f39c12', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 鍋子（發射器）
    const cauldronX = LAUNCHER_X
    const cauldronY = LAUNCHER_Y
    graphics.fillStyle(0x1a252f, 0.8)
    graphics.fillEllipse(cauldronX, cauldronY, 90, 55)
    graphics.lineStyle(3, 0xe67e22, 1)
    graphics.strokeEllipse(cauldronX, cauldronY, 90, 55)
    graphics.lineStyle(1, 0xf39c12, 0.6)
    graphics.strokeEllipse(cauldronX, cauldronY, 60, 35)
    this.add.text(cauldronX, cauldronY, '鍋', {
      fontSize: '16px', color: '#e67e22', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5)

    // 目前泡泡（鍋子正上方）
    this.currentBubbleX = LAUNCHER_X
    this.currentBubbleY = 525
    this.currentBubbleGraphics = this.add.graphics()
    this.currentBubbleLabel = this.add.text(this.currentBubbleX, this.currentBubbleY, '', {
      fontSize: '13px', color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(10)
    this.updateCurrentBubble()

    // 下一顆泡泡（鍋子右側）
    this.nextBubbleX = GAME_AREA_LEFT + 420 - 100
    this.nextBubbleY = 555
    this.nextBubbleGraphics = this.add.graphics()
    this.nextBubbleLabel = this.add.text(this.nextBubbleX, this.nextBubbleY, '', {
      fontSize: '11px', color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(10)
    this.updateNextBubble()

    // 下一顆泡泡提示文字
    this.swapHintText = this.add.text(this.nextBubbleX, this.nextBubbleY + 20, '按 X 交換', {
      fontSize: '11px', color: '#2ecc71', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 瞄準線圖形（深度低於泡泡）
    this.aimGraphics = this.add.graphics().setDepth(1)

    // 綁定 Space 發射
    this.input.keyboard.on('keydown-SPACE', () => {
      if (!this.isGameOver) this.shootBubble()
    })

    // 綁定滑鼠左鍵發射
    this.input.on('pointerdown', (pointer) => {
      if (pointer.leftButtonDown() && !this.isGameOver) {
        this.shootBubble()
      }
    })

    // 綁定 X 鍵交換
    this.input.keyboard.on('keydown-X', () => {
      if (this.canSwap && !this.isGameOver) {
        const tempType = this.currentBubbleType
        this.currentBubbleType = this.nextBubbleType
        this.nextBubbleType = tempType
        this.currentBubbleColor = BUBBLE_COLORS[this.currentBubbleType]
        this.nextBubbleColor = BUBBLE_COLORS[this.nextBubbleType]
        this.updateCurrentBubble()
        this.updateNextBubble()
      }
    })

    // ========== 右側顧客任務區 (200x540, x=600, y=60) ==========
    graphics.fillStyle(0x16213e, 0.8)
    graphics.fillRect(GAME_AREA_RIGHT, 60, 200, 540)
    graphics.lineStyle(2, 0x9b59b6, 1)
    graphics.strokeRect(GAME_AREA_RIGHT, 60, 200, 540)

    // ----- 顧客區 -----
    const customerAreaX = GAME_AREA_RIGHT + 15
    graphics.fillStyle(0x2c3e50, 0.6)
    graphics.fillRect(customerAreaX, 70, 170, 185)
    graphics.lineStyle(1, 0xe74c3c, 0.8)
    graphics.strokeRect(customerAreaX, 70, 170, 185)

    graphics.fillStyle(0x34495e, 0.6)
    graphics.fillRoundedRect(customerAreaX + 10, 75, 150, 140, 8)
    graphics.lineStyle(2, 0xe74c3c, 0.5)
    graphics.strokeRoundedRect(customerAreaX + 10, 75, 150, 140, 8)
    this.add.text(customerAreaX + 85, 140, '🧑‍🍳', { fontSize: '56px' }).setOrigin(0.5)

    this.add.text(customerAreaX + 85, 240, '30 秒', {
      fontSize: '14px', color: '#e74c3c', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5)

    // 情緒圖示
    const emotionX = customerAreaX + 140
    const emotionY = 95
    const emotionAnchors = { happy: '😊', angry: '😡', sad: '😢' }

    if (this.textures.exists('emotion_happy')) {
      this.emotionImage = this.add.image(emotionX, emotionY, 'emotion_happy').setDisplaySize(30, 30)
      this.emotionText = null
    } else {
      this.emotionText = this.add.text(emotionX, emotionY, emotionAnchors.happy, {
        fontSize: '24px'
      }).setOrigin(0.5)
      this.emotionImage = null
    }

    const emotionTarget = this.emotionImage || this.emotionText
    this.tweens.add({
      targets: emotionTarget,
      y: emotionTarget.y - 4,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    })

    // ----- 已完成料理區 -----
    graphics.fillStyle(0x2c3e50, 0.6)
    graphics.fillRect(customerAreaX, 260, 170, 60)
    graphics.lineStyle(1, 0x2ecc71, 0.8)
    graphics.strokeRect(customerAreaX, 260, 170, 60)

    this.completedDishIcons = []
    for (let i = 0; i < 5; i++) {
      const dx = customerAreaX + 29 + i * 28
      const dy = 290
      graphics.lineStyle(2, 0x7f8c8d, 0.4)
      graphics.strokeCircle(dx, dy, 13)
      const placeholder = this.add.text(dx, dy, '', { fontSize: '18px' }).setOrigin(0.5)
      this.completedDishIcons.push(placeholder)
    }

    // ----- 點餐任務區 -----
    graphics.fillStyle(0x2c3e50, 0.6)
    graphics.fillRect(customerAreaX, 325, 170, 265)
    graphics.lineStyle(1, 0xf39c12, 0.8)
    graphics.strokeRect(customerAreaX, 325, 170, 265)

    this.add.text(customerAreaX + 85, 335, '點餐任務', {
      fontSize: '12px', color: '#f39c12', fontFamily: 'Arial'
    }).setOrigin(0.5)

    const dishCards = [
      { name: '滷肉飯', recipe: '🍚＋🥩→滷肉飯', count: 0, required: 3 },
      { name: '魚排飯', recipe: '🍚＋🐟→魚排飯', count: 0, required: 2 },
      { name: '蛋花湯', recipe: '🥚＋💧→蛋花湯', count: 0, required: 1 },
      { name: '炒青菜', recipe: '🥬＋🫒→炒青菜', count: 0, required: 2 },
      { name: '滷蛋',   recipe: '🥚＋🧂→滷蛋',   count: 0, required: 1 }
    ]

    const cardHeight = 40
    const cardGap = 4
    const cardStartY = 350

    for (let i = 0; i < 5; i++) {
      const card = dishCards[i]
      const cardY = cardStartY + i * (cardHeight + cardGap)
      graphics.fillStyle(0x1a252f, 0.8)
      graphics.fillRect(customerAreaX + 8, cardY, 154, cardHeight)
      graphics.lineStyle(1, 0xf39c12, 0.5)
      graphics.strokeRect(customerAreaX + 8, cardY, 154, cardHeight)
      this.add.text(customerAreaX + 16, cardY + 12, card.recipe, {
        fontSize: '11px', color: '#f1c40f', fontFamily: 'Arial', fontStyle: 'bold'
      })
      this.add.text(customerAreaX + 156, cardY + 12, `${card.count}/${card.required}`, {
        fontSize: '11px', color: '#7f8c8d', fontFamily: 'Arial'
      }).setOrigin(1, 0)
    }

    // ========== 初始化泡泡盤面 ==========
    this.initGrid()
  }

  // ===== 初始化六角盤面（偶數列 15 顆，奇數列 14 顆，置中不自動填滿）=====
  initGrid() {
    this.grid = []
    // 根據需求生成初始盤面
    // 偶數列（0, 2, 4...）: 15 顆泡泡
    // 奇數列（1, 3, 5...）: 14 顆泡泡
    // 計算盤面最大列寬（偶數列15顆，奇數列14顆）
    // 這邊假設偶數列會是最寬的，因為有 15 顆
    const maxRowWidth = 15 * HEX_COL_W
    // 重新計算 globalGridOffsetX 以置中整個網格
    // 偶數列寬度為 15 顆泡泡 + 兩側各半徑
    const evenRowVisualWidth = (15 * HEX_COL_W) + BUBBLE_RADIUS
    globalGridOffsetX = GAME_AREA_LEFT + (GAME_AREA_RIGHT - GAME_AREA_LEFT - evenRowVisualWidth) / 2

    // 根據需求生成初始盤面
    // 偶數列（0, 2, 4...）: 15 顆泡泡
    // 奇數列（1, 3, 5...）: 14 顆泡泡
    const rowConfigs = [
      { row: 0, cols: 15 },
      { row: 1, cols: 14 },
      { row: 2, cols: 15 },
      { row: 3, cols: 14 },
      { row: 4, cols: 15 }
    ]

    for (const config of rowConfigs) {
      const row = config.row
      const numCols = config.cols
      this.grid[row] = []

      for (let col = 0; col < numCols; col++) {
        // 確保在遊戲區上下邊界內
        const worldY = hexToWorld(col, row).y
        if (worldY + BUBBLE_RADIUS > GAME_AREA_BOTTOM) {
          this.grid[row][col] = null
          continue
        }

        const type = randomType()
        const bubble = this.createGridBubble(col, row, type)
        this.grid[row][col] = bubble
      }
    }
  }

  // 在盤面座標建立一顆泡泡（繪製並儲存）
  createGridBubble(col, row, type) {
    const pos = hexToWorld(col, row)
    const color = BUBBLE_COLORS[type]
    const gfx = this.add.graphics().setDepth(5)
    gfx.fillStyle(color, 1)
    gfx.fillCircle(pos.x, pos.y, BUBBLE_RADIUS)
    gfx.lineStyle(2, 0xffffff, 0.4)
    gfx.strokeCircle(pos.x, pos.y, BUBBLE_RADIUS)

    const label = this.add.text(pos.x, pos.y, BUBBLE_LABELS[type], {
      fontSize: '13px', color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(6)

    return { type, graphics: gfx, labelText: label, col, row }
  }

  // 移除盤面格子的泡泡
  removeGridBubble(col, row) {
    const cell = this.grid[row] && this.grid[row][col]
    if (!cell) return
    cell.graphics.destroy()
    cell.labelText.destroy()
    this.grid[row][col] = null
  }

  // ===== 更新目前泡泡顯示 =====
  updateCurrentBubble() {
    this.currentBubbleColor = BUBBLE_COLORS[this.currentBubbleType]
    this.currentBubbleGraphics.clear()
    this.currentBubbleGraphics.fillStyle(this.currentBubbleColor, 1)
    this.currentBubbleGraphics.fillCircle(this.currentBubbleX, this.currentBubbleY, BUBBLE_RADIUS)
    this.currentBubbleGraphics.lineStyle(2, 0xffffff, 0.6)
    this.currentBubbleGraphics.strokeCircle(this.currentBubbleX, this.currentBubbleY, BUBBLE_RADIUS)
    if (this.currentBubbleLabel) {
      this.currentBubbleLabel.setText(BUBBLE_LABELS[this.currentBubbleType])
    }
  }

  // ===== 更新下一顆泡泡顯示 =====
  updateNextBubble() {
    this.nextBubbleColor = BUBBLE_COLORS[this.nextBubbleType]
    this.nextBubbleGraphics.clear()
    this.nextBubbleGraphics.fillStyle(this.nextBubbleColor, 1)
    this.nextBubbleGraphics.fillCircle(this.nextBubbleX, this.nextBubbleY, 14.16)
    this.nextBubbleGraphics.lineStyle(2, 0xffffff, 0.5)
    this.nextBubbleGraphics.strokeCircle(this.nextBubbleX, this.nextBubbleY, 14.16)
    if (this.nextBubbleLabel) {
      this.nextBubbleLabel.setText(BUBBLE_LABELS[this.nextBubbleType])
    }
  }

  // ===== 切換顧客情緒圖示 =====
  setEmotion(emotion) {
    const emotionAnchors = { happy: '😊', angry: '😡', sad: '😢' }
    const imageKeys = { happy: 'emotion_happy', angry: 'emotion_angry', sad: 'emotion_sad' }
    this.currentEmotion = emotion
    if (this.emotionImage) {
      if (this.textures.exists(imageKeys[emotion])) {
        this.emotionImage.setTexture(imageKeys[emotion])
      }
    } else if (this.emotionText) {
      this.emotionText.setText(emotionAnchors[emotion] || '')
    }
  }

  // ===== 計算瞄準角度（從發射器到滑鼠）=====
  getAimAngle() {
    const pointer = this.input.activePointer
    const dx = pointer.x - LAUNCHER_X
    const dy = pointer.y - LAUNCHER_Y
    let angle = Math.atan2(dy, dx)
    // 限制角度：只能朝上方（不能朝下或平射）
    if (angle > -0.1) angle = -0.1
    if (angle < -Math.PI + 0.1) angle = -Math.PI + 0.1
    return angle
  }

  // ===== 繪製瞄準線（虛線＋反彈預測）=====
  drawAimLine() {
    this.aimGraphics.clear()
    if (!this.canShoot || this.flyingBubble || this.isGameOver) return

    const angle = this.getAimAngle()
    let vx = Math.cos(angle)
    let vy = Math.sin(angle)

    let x = LAUNCHER_X
    let y = this.currentBubbleY

    const segLen = 8      // 每段虛線長度
    const gapLen = 6      // 間隙長度
    const maxDist = GAME_AREA_RIGHT - GAME_AREA_LEFT // 最大預測距離 (遊戲區域寬度)
    const step = 4        // 每次推進步長

    this.aimGraphics.lineStyle(2, 0xffffff, 0.6)

    let dist = 0
    let drawing = true
    let dashAccum = 0
    let isLine = true

    while (dist < maxDist) {
      const nx = x + vx * step
      const ny = y + vy * step

      // 碰上牆
      if (ny <= GAME_AREA_TOP + BUBBLE_RADIUS) break

      // 碰右邊遊戲區邊界（反彈）
      if (nx + BUBBLE_RADIUS > GAME_AREA_RIGHT - (GAME_AREA_RIGHT - (15 * HEX_COL_W + BUBBLE_RADIUS)) / 2) {
        vx = -Math.abs(vx)
      }
      // 碰左牆（反彈）
    if (nx - BUBBLE_RADIUS < globalGridOffsetX + (GAME_AREA_RIGHT - (15 * HEX_COL_W + BUBBLE_RADIUS)) / 2) {
        vx = Math.abs(vx)
      }

      // 碰到盤面泡泡則停止
      if (this.checkCollisionAt(nx, ny)) break

      // 虛線繪製
      dashAccum += step
      if (isLine) {
        this.aimGraphics.lineBetween(x, y, nx, ny)
        if (dashAccum >= segLen) { isLine = false; dashAccum = 0 }
      } else {
        if (dashAccum >= gapLen) { isLine = true; dashAccum = 0 }
      }

      x = nx
      y = ny
      dist += step
    }
  }

  // ===== 檢查座標是否與盤面泡泡碰撞 =====
  checkCollisionAt(x, y) {
    for (let row = 0; row < this.grid.length; row++) {
      if (!this.grid[row]) continue
      for (let col = 0; col < this.grid[row].length; col++) {
        const cell = this.grid[row][col]
        if (!cell) continue
        const pos = hexToWorld(col, row)
        const dist = Math.hypot(x - pos.x, y - pos.y)
        if (dist < BUBBLE_RADIUS * 2 - 2) return true
      }
    }
    return false
  }

  // ===== 發射泡泡 =====
  shootBubble() {
    if (!this.canShoot || this.flyingBubble || this.isGameOver) return

    const angle = this.getAimAngle()
    const vx = Math.cos(angle) * BUBBLE_SPEED
    const vy = Math.sin(angle) * BUBBLE_SPEED

    const type = this.currentBubbleType
    const color = BUBBLE_COLORS[type]

    // 建立飛行泡泡圖形
    const gfx = this.add.graphics().setDepth(8)
    gfx.fillStyle(color, 1)
    gfx.fillCircle(0, 0, BUBBLE_RADIUS)
    gfx.lineStyle(2, 0xffffff, 0.6)
    gfx.strokeCircle(0, 0, BUBBLE_RADIUS)

    const lbl = this.add.text(0, 0, BUBBLE_LABELS[type], {
      fontSize: '13px', color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(9)

    this.flyingBubble = {
      graphics: gfx,
      labelText: lbl,
      x: LAUNCHER_X,
      y: this.currentBubbleY,
      vx, vy,
      type
    }

    // 隱藏目前泡泡（改由飛行泡泡代表）
    this.currentBubbleGraphics.setVisible(false)
    this.currentBubbleLabel.setVisible(false)

    // 鎖定發射與交換
    this.canShoot = false
    this.canSwap = false

    // 進入下一顆泡泡
    this.currentBubbleType = this.nextBubbleType
    this.nextBubbleType = randomType()
    this.currentBubbleColor = BUBBLE_COLORS[this.currentBubbleType]
    this.nextBubbleColor = BUBBLE_COLORS[this.nextBubbleType]
    // （目前泡泡顯示暫時隱藏，飛行完後再更新）
    this.updateNextBubble()
  }

  // ===== 更新飛行泡泡 =====
  updateFlyingBubble(delta) {
    if (!this.flyingBubble) return

    const fb = this.flyingBubble
    const dt = delta / 1000

    let nx = fb.x + fb.vx * dt
    let ny = fb.y + fb.vy * dt

    // 左右牆反彈
    if (nx - BUBBLE_RADIUS < GAME_AREA_LEFT) {
      nx = GAME_AREA_LEFT + BUBBLE_RADIUS
      fb.vx = Math.abs(fb.vx)
    }
    if (nx + BUBBLE_RADIUS > GAME_AREA_RIGHT) {
      nx = GAME_AREA_RIGHT - BUBBLE_RADIUS
      fb.vx = -Math.abs(fb.vx)
    }

    fb.x = nx
    fb.y = ny

    // 更新圖形位置
    fb.graphics.setPosition(nx, ny)
    fb.labelText.setPosition(nx, ny)

    // 碰到上牆停止
    if (ny - BUBBLE_RADIUS <= GAME_AREA_TOP) {
      fb.y = GAME_AREA_TOP + BUBBLE_RADIUS
      this.landBubble()
      return
    }

    // 碰到盤面泡泡停止
    if (this.checkFlyingCollision(nx, ny)) {
      this.landBubble()
      return
    }
  }

  // 檢查飛行泡泡是否碰到盤面泡泡
  checkFlyingCollision(x, y) {
    for (let row = 0; row < this.grid.length; row++) {
      if (!this.grid[row]) continue
      for (let col = 0; col < this.grid[row].length; col++) {
        const cell = this.grid[row][col]
        if (!cell) continue
        const pos = hexToWorld(col, row)
        const dist = Math.hypot(x - pos.x, y - pos.y)
        if (dist < BUBBLE_RADIUS * 2 - 1) return true
      }
    }
    return false
  }

  // ===== 泡泡著陸：吸附到六角格 =====
  landBubble() {
    const fb = this.flyingBubble
    if (!fb) return

    // 銷毀飛行泡泡圖形
    fb.graphics.destroy()
    fb.labelText.destroy()
    this.flyingBubble = null

    // 找最近的空六角格
    const { col, row } = this.findNearestEmptyHex(fb.x, fb.y)

    // 確保 grid 有足夠行數
    while (this.grid.length <= row) {
      this.grid.push([])
    }
    if (!this.grid[row]) this.grid[row] = []

    // 放置泡泡
    const bubble = this.createGridBubble(col, row, fb.type)
    this.grid[row][col] = bubble

    // 依序結算
    this.settleBubble(col, row)
  }

  // 找最近的空六角格（從世界座標）
  findNearestEmptyHex(wx, wy) {
    let best = null
    let bestDist = Infinity

    // 搜尋現有行 + 可能的新行
    const maxRow = Math.max(this.grid.length + 1, 20)
    for (let row = 0; row < maxRow; row++) {
      const cols = maxColsForRow(row)
      for (let col = 0; col < cols; col++) {
        const pos = hexToWorld(col, row)
        // 只考慮遊戲區內
        if (pos.x - BUBBLE_RADIUS < GAME_AREA_LEFT || pos.x + BUBBLE_RADIUS > GAME_AREA_RIGHT) continue
        if (pos.y < GAME_AREA_TOP || pos.y > GAME_AREA_BOTTOM) continue
        // 必須是空格
        if (this.grid[row] && this.grid[row][col]) continue
        // 必須鄰接現有泡泡或在第 0 行
        if (row === 0 || this.hasNeighbor(col, row)) {
          const dist = Math.hypot(wx - pos.x, wy - pos.y)
          if (dist < bestDist) {
            bestDist = dist
            best = { col, row }
          }
        }
      }
    }

    if (!best) {
      // 備用：直接轉換座標
      best = worldToHex(wx, wy)
      best.row = Math.max(0, best.row)
      best.col = Math.max(0, best.col)
    }
    return best
  }

  // 某格是否有鄰居（盤面中有泡泡）
  hasNeighbor(col, row) {
    const neighbors = hexNeighbors(col, row)
    for (const n of neighbors) {
      if (this.grid[n.row] && this.grid[n.row][n.col]) return true
    }
    return false
  }

  // ===== 結算：三消 → 浮空消除 → 允許發射 =====
  settleBubble(col, row) {
    // 1. 三消
    const matched = this.findMatches(col, row)
    if (matched.length >= 3) {
      for (const m of matched) {
        this.removeGridBubble(m.col, m.row)
      }
      this.score += matched.length * 10
      if (this.scoreText) this.scoreText.setText('分數 ' + this.score)
    }

    // 2. 浮空消除
    this.removeFloatingBubbles()

    // 3. Game Over 檢查（吸附後）
    if (this.checkGameOver()) return

    // 4. 允許再次發射
    this.currentBubbleGraphics.setVisible(true)
    this.currentBubbleLabel.setVisible(true)
    this.updateCurrentBubble()
    this.canShoot = true
    this.canSwap = true
  }

  // ===== BFS 找同色連通泡泡 =====
  findMatches(col, row) {
    const cell = this.grid[row] && this.grid[row][col]
    if (!cell) return []

    const type = cell.type
    const visited = new Set()
    const queue = [{ col, row }]
    const result = []

    while (queue.length > 0) {
      const curr = queue.shift()
      const key = `${curr.col},${curr.row}`
      if (visited.has(key)) continue
      visited.add(key)

      const c = this.grid[curr.row] && this.grid[curr.row][curr.col]
      if (!c || c.type !== type) continue

      result.push({ col: curr.col, row: curr.row })

      const neighbors = hexNeighbors(curr.col, curr.row)
      for (const n of neighbors) {
        const nKey = `${n.col},${n.row}`
        if (!visited.has(nKey)) {
          queue.push(n)
        }
      }
    }
    return result
  }

  // ===== 找浮空泡泡（未連接最頂行）並移除 =====
  removeFloatingBubbles() {
    // BFS 從第 0 行所有泡泡出發，標記所有連通格
    const connected = new Set()
    const queue = []

    if (this.grid[0]) {
      for (let col = 0; col < this.grid[0].length; col++) {
        if (this.grid[0][col]) {
          queue.push({ col, row: 0 })
          connected.add(`${col},0`)
        }
      }
    }

    while (queue.length > 0) {
      const curr = queue.shift()
      const neighbors = hexNeighbors(curr.col, curr.row)
      for (const n of neighbors) {
        const key = `${n.col},${n.row}`
        if (connected.has(key)) continue
        if (this.grid[n.row] && this.grid[n.row][n.col]) {
          connected.add(key)
          queue.push(n)
        }
      }
    }

    // 移除不在 connected 中的泡泡
    for (let row = 0; row < this.grid.length; row++) {
      if (!this.grid[row]) continue
      for (let col = 0; col < this.grid[row].length; col++) {
        const key = `${col},${row}`
        if (this.grid[row][col] && !connected.has(key)) {
          this.removeGridBubble(col, row)
        }
      }
    }
  }

  // ===== Game Over 檢查 =====
  checkGameOver() {
    for (let row = 0; row < this.grid.length; row++) {
      if (!this.grid[row]) continue
      for (let col = 0; col < this.grid[row].length; col++) {
        const cell = this.grid[row][col]
        if (!cell) continue
        const pos = hexToWorld(col, row)
        if (pos.y >= FAIL_LINE_Y) {
          this.triggerGameOver()
          return true
        }
      }
    }
    return false
  }

  // ===== 觸發 Game Over =====
  triggerGameOver() {
    this.isGameOver = true
    this.canShoot = false
    this.canSwap = false

    // 黑色半透明遮罩
    const overlay = this.add.graphics().setDepth(20)
    overlay.fillStyle(0x000000, 0.7)
    overlay.fillRect(0, 0, this.game.config.width, this.game.config.height)

    // GAME OVER 文字
    const centerX = this.game.config.width / 2
    const centerY = this.game.config.height / 2

    this.add.text(centerX, centerY - 40, 'GAME OVER', {
      fontSize: '48px', color: '#e74c3c', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(21)

    this.add.text(centerX, centerY + 20, `最終分數: ${this.score}`, {
      fontSize: '24px', color: '#ffffff', fontFamily: 'Arial'
    }).setOrigin(0.5).setDepth(21)

    this.add.text(centerX, centerY + 70, '點擊畫面重新開始', {
      fontSize: '18px', color: '#f39c12', fontFamily: 'Arial'
    }).setOrigin(0.5).setDepth(21)

    // 點擊重新開始
    this.input.once('pointerdown', () => {
      this.scene.restart()
    })
  }

  // ===== 遊戲更新迴圈 =====
  update(time, delta) {
    if (this.isGameOver) return

    // 更新飛行泡泡
    this.updateFlyingBubble(delta)

    // 繪製瞄準線（僅在可射擊且無飛行泡泡時）
    this.drawAimLine()
  }
}

// Phaser 遊戲設定
const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: 800,
  height: 600,
  backgroundColor: '#2d3436',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false
    }
  },
  scene: [GameScene]
}

// 建立遊戲實例
const game = new Phaser.Game(config)
