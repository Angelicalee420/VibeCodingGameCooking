/**
 * 料理泡泡龍遊戲
 * 包含狀態列、泡泡區、顧客點餐區、發射區
 * 完整泡泡龍核心玩法：六角盤面、發射、三消、浮空消除、Game Over
 */

// ===== 常數定義 =====
const BUBBLE_RADIUS = 18.88
const GAME_AREA_LEFT = 0
const GAME_AREA_RIGHT = 580
const GAME_AREA_TOP = 60
const GAME_AREA_BOTTOM = 520
const FAIL_LINE_Y = 460
const LAUNCHER_X = 300
const LAUNCHER_Y = 565
const BUBBLE_SPEED = 700

// 六角格水平間距 = 直徑；垂直間距 = 半徑 * √3
// ===== 顧客資料 =====
const CUSTOMERS = [
  { id: 'customer_01', name: '上班族', image: '🧑‍💼', rewardType: 'unfreezeBubbles' },
  { id: 'customer_02', name: '女學生', image: '👩‍🎓', rewardType: 'clearBottomBubbles' },
  { id: 'customer_03', name: '老爺爺', image: '👴', rewardType: 'smallExplosion' },
  { id: 'customer_04', name: '運動員', image: '⛹️', rewardType: 'prioritizeFrozenBurned' },
  { id: 'customer_05', name: '小朋友', image: '🧒', rewardType: 'clearRandomBurnedBubbles' } // 保留，暫不設定效果
]

// 顧客獎勵類型定義
const CUSTOMER_REWARD_TYPES = {
  unfreezeBubbles: '解凍冷凍泡泡',
  clearBottomBubbles: '清除最底部泡泡',
  smallExplosion: '小範圍爆炸',
  prioritizeFrozenBurned: '優先清除冷凍或燒焦泡泡',
  clearRandomBurnedBubbles: '隨機清除最多 5 個燒焦泡泡，不足不補'
}

const HEX_COL_W = BUBBLE_RADIUS * 2
const HEX_ROW_H = BUBBLE_RADIUS * Math.sqrt(3)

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

// 客户狀態通知訊息
const CUSTOMER_NOTIFICATIONS = {
  arrival: [
    '我的餐點就拜託你了！',
    '今天想吃點好吃的！',
    '肚子已經準備好了！',
    '希望不用等太久！',
    '好期待今天的餐點！'
  ],
  success: [
    '太好吃了！',
    '這就是我想要的味道！',
    '等待果然值得！',
    '肚子和心情都滿足了！',
    '下次一定還會再來！'
  ],
  angry: [
    '我的餐點呢！',
    '等到肚子生氣了！',
    '這速度太離譜了！',
    '我真的等不下去！',
    '只能給你1星負評！'
  ],
  sad: [
    '期待好像落空了…',
    '肚子也失望了…',
    '差一點就完美了…',
    '今天沒有口福…',
    '心情有點空空的…'
  ]
}

// 料理食材 Emoji
const INGREDIENT_EMOJIS = {
  rice: '🍚',
  meat: '🥩',
  fish: '🐟',
  vegetable: '🥬',
  egg: '🥚'
}

// 料理資料
const RECIPES_BASIC = [
  { id: 'dish_rice_egg', name: '蛋炒飯', ingredients: ['rice', 'egg'], image: 'dish_rice_egg.png' },
  { id: 'dish_rice_vegetable', name: '上海菜飯', ingredients: ['rice', 'vegetable'], image: 'dish_rice_vegetable.png' },
  { id: 'dish_rice_fish', name: '鮮魚粥', ingredients: ['rice', 'fish'], image: 'dish_rice_fish.png' },
  { id: 'dish_rice_meat', name: '滷肉飯', ingredients: ['rice', 'meat'], image: 'dish_rice_meat.png' },
  { id: 'dish_egg_vegetable', name: '茶碗蒸', ingredients: ['egg', 'vegetable'], image: 'dish_egg_vegetable.png' },
  { id: 'dish_egg_fish', name: '玉子燒', ingredients: ['egg', 'fish'], image: 'dish_egg_fish.png' },
  { id: 'dish_egg_meat', name: '滑蛋牛肉', ingredients: ['egg', 'meat'], image: 'dish_egg_meat.png' },
  { id: 'dish_vegetable_fish', name: '酸菜魚', ingredients: ['vegetable', 'fish'], image: 'dish_vegetable_fish.png' },
  { id: 'dish_vegetable_meat', name: '青椒炒肉', ingredients: ['vegetable', 'meat'], image: 'dish_vegetable_meat.png' },
  { id: 'dish_fish_meat', name: '培根魚捲', ingredients: ['fish', 'meat'], image: 'dish_fish_meat.png' }
]

const RECIPES_ADVANCED = [
  { id: 'dish_rice_egg_vegetable', name: '石鍋拌飯', ingredients: ['rice', 'egg', 'vegetable'], image: 'dish_rice_egg_vegetable.png' },
  { id: 'dish_rice_egg_fish', name: '蛋包魚飯', ingredients: ['rice', 'egg', 'fish'], image: 'dish_rice_egg_fish.png' },
  { id: 'dish_rice_egg_meat', name: '豬排丼', ingredients: ['rice', 'egg', 'meat'], image: 'dish_rice_egg_meat.png' },
  { id: 'dish_rice_vegetable_fish', name: '米漢堡', ingredients: ['rice', 'vegetable', 'fish'], image: 'dish_rice_vegetable_fish.png' },
  { id: 'dish_rice_vegetable_meat', name: '生菜包肉', ingredients: ['rice', 'vegetable', 'meat'], image: 'dish_rice_vegetable_meat.png' },
  { id: 'dish_rice_fish_meat', name: '海陸燉飯', ingredients: ['rice', 'fish', 'meat'], image: 'dish_rice_fish_meat.png' },
  { id: 'dish_egg_vegetable_fish', name: '魚肉鹹派', ingredients: ['egg', 'vegetable', 'fish'], image: 'dish_egg_vegetable_fish.png' },
  { id: 'dish_egg_vegetable_meat', name: '漢堡排', ingredients: ['egg', 'vegetable', 'meat'], image: 'dish_egg_vegetable_meat.png' },
  { id: 'dish_egg_fish_meat', name: '大阪燒', ingredients: ['egg', 'fish', 'meat'], image: 'dish_egg_fish_meat.png' },
  { id: 'dish_vegetable_fish_meat', name: '海陸涼拌', ingredients: ['vegetable', 'fish', 'meat'], image: 'dish_vegetable_fish_meat.png' }
]

// ===== 輔助函式 =====
function randomType() {
  return BUBBLE_TYPES[Math.floor(Math.random() * BUBBLE_TYPES.length)]
}

// 六角格中心座標（row=0 為最頂列）
// globalGridOffsetX 會在 initGrid 中根據遊戲區域寬度動態計算
function hexToWorld(col, row, offsetDirection = 0) {
  const adjustedRow = row + offsetDirection;
  const offsetX = (adjustedRow % 2 === 1) ? HEX_COL_W / 2 : 0
  const x = globalGridOffsetX + BUBBLE_RADIUS + col * HEX_COL_W + offsetX
  const y = GAME_AREA_TOP + BUBBLE_RADIUS + row * HEX_ROW_H
  return { x, y }
}

// 世界座標 → 最近六角格（col, row）
function worldToHex(wx, wy, offsetDirection = 0) {
  const row = Math.round((wy - GAME_AREA_TOP - BUBBLE_RADIUS) / HEX_ROW_H);
  const adjustedRow = row + offsetDirection;
  const offsetX = (adjustedRow % 2 === 1) ? HEX_COL_W / 2 : 0
  // 注意這裡也要用 globalGridOffsetX
  const col = Math.round((wx - globalGridOffsetX - BUBBLE_RADIUS - offsetX) / HEX_COL_W)
  return { col, row }
}

// 某列最大欄數
// 某列最大欄數 (根據交錯方向決定 14 或 15 顆)
function maxColsForRow(row, offsetDirection = 0) {
  const adjustedRow = row + offsetDirection;
  return (adjustedRow % 2 === 0) ? 15 : 14;
}

// 六角鄰居（6 方向）
function hexNeighbors(col, row, offsetDirection = 0) {
  const adjustedRow = row + offsetDirection;
  const isOdd = adjustedRow % 2 === 1

  return [
    { col: col - 1, row },
    { col: col + 1, row },
    { col, row: row - 1 },
    { col, row: row + 1 },
    { col: col + (isOdd ? 1 : -1), row: row - 1 },
    { col: col + (isOdd ? 1 : -1), row: row + 1 }
  ]
}

// ===== 開機場景（只載入必要資源） =====
class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' })
  }

  preload() {
    // BootScene 只負責載入 Loading 與 Intro 畫面立即需要的必要資源
    this.load.image('loading_background', 'assets/images/loading_background.png')
    this.load.image('loading_chefhat', 'assets/images/loading_chefhat.png')
  }

  create() {
    // 設定背景色
    this.cameras.main.setBackgroundColor('#1a1a2e')

    // 隱藏系統游標
    this.game.canvas.style.cursor = 'none';

    // BootScene 載入完成，直接切換到 LoadingScene
    this.scene.start('LoadingScene')
  }
}

// ===== 載入場景（進度條顯示） =====
class LoadingScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LoadingScene' })
    this.hasTransitioned = false // 防止重複切換場景
    // 儲存 UI 元素的引用
    this.loadingBg = null
    this.progressBarBg = null
    this.progressBarFill = null
    this.progressHighlight = null
    this.chefHat = null
    this.chefHatBounceTween = null
    this.loadingText = null
    this.leftDecoHat = null
    this.rightDecoHat = null
    this.loadingTextContainer = null
    this.percentageText = null
  }

  preload() {
    // 隱藏系統游標
    this.game.canvas.style.cursor = 'none';
    // 設定背景色 (立即顯示)
    this.cameras.main.setBackgroundColor('#1a1a2e')

    // 顯示 loading_background 作為背景
    this.loadingBg = this.add.image(400, 300, 'loading_background')
    this.loadingBg.setDisplaySize(800, 600)
    this.loadingBg.setDepth(0)

    // 進度條參數
    const progressBarX = 400
    const progressBarY = 470
    const progressBarWidth = 470
    const progressBarHeight = 24
    const progressBarRadius = 12

    // 進度條背景與外框
    this.progressBarBg = this.add.graphics()
    this.progressBarBg.fillStyle(0xFFF0D4, 1) // 底層填充色
    this.progressBarBg.fillRoundedRect(
      progressBarX - progressBarWidth / 2,
      progressBarY - progressBarHeight / 2,
      progressBarWidth,
      progressBarHeight,
      progressBarRadius
    )
    this.progressBarBg.lineStyle(6, 0x320A01, 1) // 外框
    this.progressBarBg.strokeRoundedRect(
      progressBarX - progressBarWidth / 2,
      progressBarY - progressBarHeight / 2,
      progressBarWidth,
      progressBarHeight,
      progressBarRadius
    )
    this.progressBarBg.setDepth(2)

    // 進度條填滿（漸層）- 初始為空
    this.progressBarFill = this.add.graphics()
    this.progressBarFill.setDepth(3)

    // 進度高光
    this.progressHighlight = this.add.graphics()
    this.progressHighlight.setDepth(4)

    // 尾端廚師帽
    const chefHatMinX = progressBarX - progressBarWidth / 2 + 25
    const chefHatMaxX = progressBarX + progressBarWidth / 2 - 15
      this.chefHat = this.add.image(chefHatMinX, progressBarY - 8, 'loading_chefhat')
    this.chefHat.setDisplaySize(50, 42)
    this.chefHat.setRotation(Phaser.Math.DegToRad(-8)) // 初始旋轉 -8°
    this.chefHat.setDepth(5)
    // 記錄原始 scale
    this.chefHatOriginalScaleX = this.chefHat.scaleX
    this.chefHatOriginalScaleY = this.chefHat.scaleY
    this.chefHatMinX = chefHatMinX
    this.chefHatMaxX = chefHatMaxX

    // 帽子浮動動畫
    this.tweens.add({
      targets: this.chefHat,
      y: this.chefHat.y + 3,
      rotation: Phaser.Math.DegToRad(8),
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    })

    // 載入文字（會在 progress 事件中更新位置）
    this.loadingText = this.add.text(400, 425, '餐廳準備中...', {
      fontSize: '22px',
      color: '#FFFFFF',
      fontFamily: 'Noto Sans TC',
      fontStyle: 'bold',
      stroke: '#320A01',
      strokeThickness: 1
    })
    this.loadingText.setOrigin(0.5)
    this.loadingText.setDepth(6)

    // 左裝飾帽子
    this.leftDecoHat = this.add.image(0, 0, 'loading_chefhat')
    this.leftDecoHat.setDisplaySize(24, 20)
    this.leftDecoHat.setOrigin(0.5)
    this.leftDecoHat.setDepth(6)

    // 右裝飾帽子
    this.rightDecoHat = this.add.image(0, 0, 'loading_chefhat')
    this.rightDecoHat.setDisplaySize(24, 20)
    this.rightDecoHat.setOrigin(0.5)
    this.rightDecoHat.setDepth(6)

    // 百分比文字
    this.percentageText = this.add.text(650, 470, '0%', {
      fontSize: '24px',
      color: '#FFFFFF',
      fontFamily: '"Noto Sans TC", Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#320A01',
      strokeThickness: 1
    })
    this.percentageText.setOrigin(0, 0.5)
    this.percentageText.setDepth(6)

    // ===== 加載所有遊戲資源 =====
    this.load.image('bg_main', 'assets/images/bg_main.png')
    this.load.image('intro', 'assets/images/intro.png')
    this.load.image('bg_start', 'assets/images/bg_start.png')

    this.load.image('ui_cursor', 'assets/images/ui_cursor.png')
    this.load.image('ui_cursor_hover', 'assets/images/ui_cursor_hover.png')
    this.load.image('ui_cursor_click', 'assets/images/ui_cursor_click.png')
    this.load.image('playgame', 'assets/images/playgame.png')
    this.load.image('coaching', 'assets/images/coaching.png')
    
    this.load.image('bubble_rice', 'assets/images/bubble_rice.png')
    this.load.image('bubble_meat', 'assets/images/bubble_meat.png')
    this.load.image('bubble_fish', 'assets/images/bubble_fish.png')
    this.load.image('bubble_vegetable', 'assets/images/bubble_vegetable.png')
    this.load.image('bubble_egg', 'assets/images/bubble_egg.png')
    this.load.image('bubble_burned_overlay', 'assets/images/bubble_burned_overlay.png')
    this.load.image('bubble_frozen_overlay', 'assets/images/bubble_frozen_overlay.png')

    this.load.image('emotion_happy', 'assets/images/emotion_happy.png')
    this.load.image('emotion_angry', 'assets/images/emotion_angry.png')
    this.load.image('emotion_sad', 'assets/images/emotion_sad.png')
    
    this.load.image('icon_score', 'assets/images/icon_score.png')
    this.load.image('icon_timer', 'assets/images/icon_timer.png')
    this.load.image('icon_customer', 'assets/images/icon_customer.png')
    this.load.image('icon_level', 'assets/images/icon_level.png')
    this.load.image('pot_launcher', 'assets/images/pot_launcher.png')
    
    // 火焰動畫幀
    this.load.image('fire_01', 'assets/images/fire_01.png')
    this.load.image('fire_02', 'assets/images/fire_02.png')
    this.load.image('fire_03', 'assets/images/fire_03.png')
    this.load.image('fire_04', 'assets/images/fire_04.png')
    this.load.image('fire_05', 'assets/images/fire_05.png')
    this.load.image('fire_06', 'assets/images/fire_06.png')
    this.load.image('fire_07', 'assets/images/fire_07.png')
    this.load.image('fire_08', 'assets/images/fire_08.png')
    this.load.image('fire_09', 'assets/images/fire_09.png')
    this.load.image('fire_10', 'assets/images/fire_10.png')
    
    this.load.image('chef', 'assets/images/chef.png')
    this.load.image('chef_idle_01', 'assets/images/chef_idle_01.png')
    this.load.image('chef_idle_02', 'assets/images/chef_idle_02.png')
    this.load.image('chef_idle_03', 'assets/images/chef_idle_03.png')
    this.load.image('chef_idle_04', 'assets/images/chef_idle_04.png')
    
    this.load.image('customer_01', 'assets/images/customer_01.png')
    this.load.image('customer_01_angry', 'assets/images/customer_01_angry.png')
    this.load.image('customer_01_sad', 'assets/images/customer_01_sad.png')
    this.load.image('customer_02', 'assets/images/customer_02.png')
    this.load.image('customer_02_angry', 'assets/images/customer_02_angry.png')
    this.load.image('customer_02_sad', 'assets/images/customer_02_sad.png')
    this.load.image('customer_03', 'assets/images/customer_03.png')
    this.load.image('customer_03_angry', 'assets/images/customer_03_angry.png')
    this.load.image('customer_03_sad', 'assets/images/customer_03_sad.png')
    this.load.image('customer_04', 'assets/images/customer_04.png')
    this.load.image('customer_04_angry', 'assets/images/customer_04_angry.png')
    this.load.image('customer_04_sad', 'assets/images/customer_04_sad.png')
     this.load.image('customer_05', 'assets/images/customer_05.png')
     this.load.image('customer_05_angry', 'assets/images/customer_05_angry.png')
     this.load.image('customer_05_sad', 'assets/images/customer_05_sad.png')

     // 加載 customer_XX_satisfied 圖片
     this.load.image('customer_01_satisfied', 'assets/images/customer_01_satisfied.png')
     this.load.image('customer_02_satisfied', 'assets/images/customer_02_satisfied.png')
     this.load.image('customer_03_satisfied', 'assets/images/customer_03_satisfied.png')
     this.load.image('customer_04_satisfied', 'assets/images/customer_04_satisfied.png')
     this.load.image('customer_05_satisfied', 'assets/images/customer_05_satisfied.png')

     // 載入顧客圖片輪播幀 (M9-6: 正常圖片輪播)
     // customer_01 default 幀
     this.load.image('customer_01_default_01', 'assets/images/customer_01_default_01.png')
     this.load.image('customer_01_default_02', 'assets/images/customer_01_default_02.png')
     this.load.image('customer_01_default_03', 'assets/images/customer_01_default_03.png')
     this.load.image('customer_01_default_04', 'assets/images/customer_01_default_04.png')
     this.load.image('customer_01_default_05', 'assets/images/customer_01_default_05.png')
     // customer_02 default 幀
     this.load.image('customer_02_default_01', 'assets/images/customer_02_default_01.png')
     this.load.image('customer_02_default_02', 'assets/images/customer_02_default_02.png')
     this.load.image('customer_02_default_03', 'assets/images/customer_02_default_03.png')
     this.load.image('customer_02_default_04', 'assets/images/customer_02_default_04.png')
     this.load.image('customer_02_default_05', 'assets/images/customer_02_default_05.png')
     // customer_03 default 幀
     this.load.image('customer_03_default_01', 'assets/images/customer_03_default_01.png')
     this.load.image('customer_03_default_02', 'assets/images/customer_03_default_02.png')
     this.load.image('customer_03_default_03', 'assets/images/customer_03_default_03.png')
     this.load.image('customer_03_default_04', 'assets/images/customer_03_default_04.png')
     this.load.image('customer_03_default_05', 'assets/images/customer_03_default_05.png')
     // customer_04 default 幀
     this.load.image('customer_04_default_01', 'assets/images/customer_04_default_01.png')
     this.load.image('customer_04_default_02', 'assets/images/customer_04_default_02.png')
     this.load.image('customer_04_default_03', 'assets/images/customer_04_default_03.png')
     this.load.image('customer_04_default_04', 'assets/images/customer_04_default_04.png')
     this.load.image('customer_04_default_05', 'assets/images/customer_04_default_05.png')
     // customer_05 default 幀
     this.load.image('customer_05_default_01', 'assets/images/customer_05_default_01.png')
     this.load.image('customer_05_default_02', 'assets/images/customer_05_default_02.png')
     this.load.image('customer_05_default_03', 'assets/images/customer_05_default_03.png')
     this.load.image('customer_05_default_04', 'assets/images/customer_05_default_04.png')
     this.load.image('customer_05_default_05', 'assets/images/customer_05_default_05.png')

     this.load.image('dish_rice_egg', 'assets/images/dish_rice_egg.png')
    this.load.image('dish_rice_vegetable', 'assets/images/dish_rice_vegetable.png')
    this.load.image('dish_rice_fish', 'assets/images/dish_rice_fish.png')
    this.load.image('dish_rice_meat', 'assets/images/dish_rice_meat.png')
    this.load.image('dish_egg_vegetable', 'assets/images/dish_egg_vegetable.png')
    this.load.image('dish_egg_fish', 'assets/images/dish_egg_fish.png')
    this.load.image('dish_egg_meat', 'assets/images/dish_egg_meat.png')
    this.load.image('dish_vegetable_fish', 'assets/images/dish_vegetable_fish.png')
    this.load.image('dish_vegetable_meat', 'assets/images/dish_vegetable_meat.png')
    this.load.image('dish_fish_meat', 'assets/images/dish_fish_meat.png')

    this.load.image('dish_rice_egg_vegetable', 'assets/images/dish_rice_egg_vegetable.png')
    this.load.image('dish_rice_egg_fish', 'assets/images/dish_rice_egg_fish.png')
    this.load.image('dish_rice_egg_meat', 'assets/images/dish_rice_egg_meat.png')
    this.load.image('dish_rice_vegetable_fish', 'assets/images/dish_rice_vegetable_fish.png')
    this.load.image('dish_rice_vegetable_meat', 'assets/images/dish_rice_vegetable_meat.png')
    this.load.image('dish_rice_fish_meat', 'assets/images/dish_rice_fish_meat.png')
    this.load.image('dish_egg_vegetable_fish', 'assets/images/dish_egg_vegetable_fish.png')
    this.load.image('dish_egg_vegetable_meat', 'assets/images/dish_egg_vegetable_meat.png')
    this.load.image('dish_egg_fish_meat', 'assets/images/dish_egg_fish_meat.png')
    this.load.image('dish_vegetable_fish_meat', 'assets/images/dish_vegetable_fish_meat.png')
    
    this.load.image('ui_order_title', 'assets/images/ui_order_title.png')
    this.load.image('btn_settings', 'assets/images/btn_settings.png')
    this.load.image('btn_music_on', 'assets/images/btn_music_on.png')
    this.load.image('btn_music_off', 'assets/images/btn_music_off.png')
    this.load.image('btn_sound_on', 'assets/images/btn_sound_on.png')
    this.load.image('btn_sound_off', 'assets/images/btn_sound_off.png')
     this.load.image('ui_order_card', 'assets/images/ui_order_card.png')
      this.load.image('ui_order_done', 'assets/images/ui_order_done.png')
      this.load.image('passanimation_button', 'assets/images/passanimation_button.png')

      // ===== 操作教學圖片預載 =====
      this.load.image('bg_tutorial', 'assets/images/bg_tutorial.png')
      this.load.image('btn_close', 'assets/images/btn_close.png')

      // ===== ESC 暫停選單圖片預載 (M12-6) =====
      this.load.image('settings_board', 'assets/images/settings_board.png')
      this.load.image('btn_settings_back_to_game', 'assets/images/btn_settings_back_to_game.png')
      this.load.image('btn_settings_restart', 'assets/images/btn_settings_restart.png')
      this.load.image('btn_settings_back_to_home', 'assets/images/btn_settings_back_to_home.png')

      // ===== Game Over 場景圖片預載 =====
     this.load.image('the_end_bg', 'assets/images/the_end_bg.png')
     this.load.image('the_end_btn_home', 'assets/images/the_end_btn_home.png')
     this.load.image('the_end_btn_retry', 'assets/images/the_end_btn_retry.png')
     this.load.image('the_end_chef_01', 'assets/images/the_end_chef_01.png')
     this.load.image('the_end_chef_02', 'assets/images/the_end_chef_02.png')
     this.load.image('the_end_chef_03', 'assets/images/the_end_chef_03.png')

     this.load.audio('transform', 'assets/audio/transform.wav')

    this.load.audio('bgm_title', 'assets/audio/bgm_title.wav')
    this.load.audio('bgm_game_normal', 'assets/audio/bgm_game_normal.wav')
    this.load.audio('shoot', 'assets/audio/shoot.wav')
    this.load.audio('bubble_hit', 'assets/audio/bubble_hit.wav')
    this.load.audio('match', 'assets/audio/match.wav')
    this.load.audio('drop', 'assets/audio/drop.wav')
    this.load.audio('dish_complete', 'assets/audio/dish_complete.wav')
    this.load.audio('customer_success', 'assets/audio/customer_success.wav')
    this.load.audio('game_over', 'assets/audio/game_over.wav')
    this.load.audio('countdown_warning', 'assets/audio/countdown_warning.wav')
    this.load.audio('customer_fail_angry', 'assets/audio/customer_fail_angry.wav')
    this.load.audio('customer_fail_sad', 'assets/audio/customer_fail_sad.wav')
    this.load.audio('burn', 'assets/audio/burn.wav')
    this.load.audio('freeze', 'assets/audio/freeze.wav')
    this.load.audio('reward_effect', 'assets/audio/reward_effect.wav')
    this.load.audio('reward_explosion', 'assets/audio/reward_explosion.wav')

    // 監聽載入進度事件
    this.load.on('progress', (progress) => {
      const progressBarX = 400
      const progressBarY = 470
      const progressBarWidth = 470
      const progressBarHeight = 24
      const progressBarRadius = 12

      // 更新進度條填滿
      const currentFilledWidth = progress * progressBarWidth
      const fillX = progressBarX - progressBarWidth / 2
      const fillY = progressBarY - progressBarHeight / 2

      this.progressBarFill.clear()
      
      if (currentFilledWidth > 0) {
        // 使用漸層色
        this.progressBarFill.fillStyle(0xFF9F1C, 1)
        this.progressBarFill.fillRoundedRect(
          fillX,
          fillY,
          currentFilledWidth,
          progressBarHeight,
          progressBarRadius
        )

      }

      // 移除高光
      this.progressHighlight.clear()

      // 更新廚師帽位置
      const hatX = Phaser.Math.Clamp(
        this.chefHatMinX + (this.chefHatMaxX - this.chefHatMinX) * progress,
        this.chefHatMinX,
        this.chefHatMaxX
      )
      this.chefHat.x = hatX

      // 帽子彈跳效果
      if (this.chefHatBounceTween === null) {
        this.chefHatBounceTween = this.tweens.add({
          targets: this.chefHat,
          scaleX: this.chefHatOriginalScaleX * 1.05,
          scaleY: this.chefHatOriginalScaleY * 1.05,
          duration: 100,
          yoyo: true,
          repeat: 0,
          ease: 'Sine.easeOut',
          onComplete: () => {
            // 恢復原始尺寸
            this.chefHat.setDisplaySize(50, 42)
            this.chefHatBounceTween = null
          }
        })
      }

      // 更新文字與裝飾帽位置
      this.leftDecoHat.x = this.loadingText.x - this.loadingText.width / 2 - 30
      this.leftDecoHat.y = this.loadingText.y
      this.rightDecoHat.x = this.loadingText.x + this.loadingText.width / 2 + 30
      this.rightDecoHat.y = this.loadingText.y

      // 更新百分比
      const percentage = Math.round(progress * 100)
      this.percentageText.setText(percentage + '%')
    })

    // 監聽單一檔案載入失敗事件
    this.load.on('fileerror', (file) => {
      console.warn(`資源載入失敗: ${file.src}`)
    })

    // 監聽載入完成事件 (取代 update() 中的邏輯)
    this.load.on('complete', () => {
      // 防止重複切換場景
      if (this.hasTransitioned) return
      this.hasTransitioned = true

      const progressBarX = 400
      const progressBarY = 470
      const progressBarWidth = 470
      const progressBarHeight = 24
      const progressBarRadius = 12

      // 強制顯示 100%
      this.percentageText.setText('100%')
      
      // 進度條填滿至完整
      const filledWidth = progressBarWidth
      const fillX = progressBarX - progressBarWidth / 2
      const fillY = progressBarY - progressBarHeight / 2
      
      this.progressBarFill.clear()
      this.progressBarFill.fillStyle(0xFF9F1C, 1)
      this.progressBarFill.fillRoundedRect(fillX, fillY, filledWidth, progressBarHeight, progressBarRadius)


      // 移除高光
      this.progressHighlight.clear()

      // 帽子停在右側合法位置
      this.chefHat.x = this.chefHatMaxX

      // 停留 200ms 後進入 IntroScene
      this.time.delayedCall(200, () => {
        // 清除 LoadingScene 的元素與 Tween
        this.cleanupLoadingScene()

        // 進入 IntroScene
        this.scene.start('IntroScene')
      })
    })
  }

  cleanupLoadingScene() {
    // 清除背景
    if (this.loadingBg && this.loadingBg.active) {
      this.loadingBg.destroy()
    }

    // 清除進度條
    if (this.progressBarBg && this.progressBarBg.active) {
      this.progressBarBg.destroy()
    }
    if (this.progressBarFill && this.progressBarFill.active) {
      this.progressBarFill.destroy()
    }
    if (this.progressHighlight && this.progressHighlight.active) {
      this.progressHighlight.destroy()
    }

    // 清除帽子 Tween
    if (this.chefHatBounceTween) {
      this.chefHatBounceTween.stop()
      this.chefHatBounceTween = null
    }

    // 清除廚師帽（會自動清除其 Tween）
    if (this.chefHat && this.chefHat.active) {
      this.chefHat.destroy()
    }

    // 清除文字
    if (this.loadingText && this.loadingText.active) {
      this.loadingText.destroy()
    }

    // 清除裝飾帽
    if (this.leftDecoHat && this.leftDecoHat.active) {
      this.leftDecoHat.destroy()
    }
    if (this.rightDecoHat && this.rightDecoHat.active) {
      this.rightDecoHat.destroy()
    }

    // 清除百分比
    if (this.percentageText && this.percentageText.active) {
      this.percentageText.destroy()
    }
  }

}

// ===== 介紹場景 =====
class IntroScene extends Phaser.Scene {
  constructor() {
    super({ key: 'IntroScene' })
    this.introDOM = null
    this.skipButtonDOM = null
    this.audioPlayFailed = false // 新增音訊播放失敗旗標
    this.musicPlayTimeout = null // 紀錄音訊播放超時的計時器
    this.fallbackTimer = null // 備援計時器，統一管理所有延遲切換
    this.isAudioReady = false // 紀錄音訊是否已準備好播放
    this.audioReadyEvent = null // 紀錄音訊 ready 事件
    this.skipAnimationCheckInterval = null // 檢查是否跳過動畫的間隔
    this.audioDurationTimer = null // 紀錄音訊自然播放完成的計時器
    this.isTransitioning = false // 防止重複點擊
    this.customCursor = null // 新增自訂游標實例
  }

  create() {
    // 檢查游標紋理是否存在
    const cursorTexturesExist = this.textures.exists('ui_cursor') &&
                                this.textures.exists('ui_cursor_hover') &&
                                this.textures.exists('ui_cursor_click');

    if (cursorTexturesExist) {
      // 隱藏系統游標
      this.game.canvas.style.cursor = 'none';
      // 建立自訂游標
      this.customCursor = new CustomCursor(this);
    } else {
      // 紋理不存在時，恢復系統預設箭頭
      this.game.canvas.style.cursor = 'default';
      console.warn('Custom cursor textures not found. Using default system cursor.');
    }

    // 使用原生 HTML img 元素顯示 APNG 動畫
    const introImageElement = document.createElement('img')
    introImageElement.src = 'assets/images/intro.png'
    introImageElement.style.width = '800px'
    introImageElement.style.height = '600px'
    introImageElement.style.objectFit = 'contain'
    introImageElement.style.pointerEvents = 'none'
    introImageElement.style.display = 'block'

    // 將 HTML img 元素加入 Phaser DOM Element
    this.introDOM = this.add.dom(400, 300, introImageElement)
    this.introDOM.setDepth(0)

    // 建立跳過按鈕 (DOM 元素)
    const skipButtonImageElement = document.createElement('img')
    skipButtonImageElement.src = 'assets/images/passanimation_button.png'
    skipButtonImageElement.style.width = '120px'
    skipButtonImageElement.style.height = '38px'
    skipButtonImageElement.style.position = 'absolute'
    skipButtonImageElement.style.top = '20px'
    skipButtonImageElement.style.left = '660px'
    skipButtonImageElement.style.cursor = 'pointer' // 使用系統指標游標
    skipButtonImageElement.style.pointerEvents = 'auto' // 確保可點擊
    skipButtonImageElement.style.zIndex = '10' // 確保在 intro.png 上方

    const gameContainer = document.getElementById('game-container')
    gameContainer.appendChild(skipButtonImageElement)
    this.skipButtonDOM = skipButtonImageElement

    // 綁定跳過按鈕事件
    this.skipButtonPointerDownHandler = () => this.skipIntro();
    this.skipButtonPointerOverHandler = () => {
      this.skipButtonDOM.style.transition = 'transform 120ms ease-out, opacity 120ms ease-out';
      this.skipButtonDOM.style.transform = 'scale(1.08) translateY(-1px)';
      this.skipButtonDOM.style.opacity = '0.92';
    };
    this.skipButtonPointerOutHandler = () => {
      this.skipButtonDOM.style.transition = 'transform 120ms ease-out, opacity 120ms ease-out';
      this.skipButtonDOM.style.transform = 'scale(1) translateY(0)';
      this.skipButtonDOM.style.opacity = '1';
    };

    this.skipButtonDOM.addEventListener('pointerdown', this.skipButtonPointerDownHandler);
    this.skipButtonDOM.addEventListener('pointerover', this.skipButtonPointerOverHandler);
    this.skipButtonDOM.addEventListener('pointerout', this.skipButtonPointerOutHandler);

    // 播放背景音樂
    this.transformSound = this.sound.add('transform', { volume: 0.5, loop: false })

    // 檢查音訊是否能播放，並設定安全備援
      // M9-5: transform.wav 保持正常播放，音效播放完成仍可呼叫 transitionToStartScene()
      this.transformSound.once('complete', () => {
        // 移除 transformSound complete 事件中的場景切換。
        // 音效播放完成時，不可呼叫 transitionToStartScene()
        // 場景切換現在由 fallbackTimer (4000ms) 或玩家按下 Skip 處理。
      });

      // 處理音訊播放失敗的情況
      // M9-5: 移除原本音訊播放失敗時的 fallbackTimer 設定，因為現在總是有一個 4000ms 的計時器
      this.transformSound.once('playerror', () => {
        console.warn('Audio playback failed or was blocked. The 4-second fallback timer will handle the transition.');
        this.audioPlayFailed = true;
      });

      if (this.sound.isLocked) {
      console.warn('AudioContext is locked for transform sound. Setting up unlock listener.');
      // 如果音訊被鎖定，等待 user interaction 來解鎖並播放
      this.game.events.once('visibilitychange', () => {
        if (document.visibilityState === 'visible' && this.sound.isLocked) {
          console.log('Game visible, attempting to unlock audio context...');
          this.sound.unlock();
        }
      });
      this.input.once('pointerdown', () => {
        if (this.sound.isLocked) {
          console.log('Pointerdown, attempting to unlock audio context for transform sound...');
          this.sound.unlock();
        }
      });
      this.sound.once('unlocked', () => {
        console.log('AudioContext unlocked for transform sound, playing now.');
        this.transformSound.play();
      });
    } else {
      // 如果沒有鎖定，直接播放
      this.transformSound.play();
    }

    // M9-5: IntroScene create() 開始後立即建立一個 Timer，4000ms 後呼叫 transitionToStartScene()
    // 此 Timer 只建立一次
    this.fallbackTimer = this.time.delayedCall(4000, () => {
      this.transitionToStartScene();
    });

    // 設置一個檢查機制，如果音訊沒有在短時間內開始播放，則視為播放失敗
    this.musicPlayTimeout = this.time.delayedCall(1000, () => {
      if (!this.transformSound.isPlaying && !this.audioPlayFailed && !this.isTransitioning) {
        console.warn('Audio did not start playing in time or was blocked. The 4-second fallback timer will handle the transition.');
        this.audioPlayFailed = true;
        // 不再設定 fallbackTimer，因為已經有一個 4000ms 的計時器在處理
       }
     });
   }

  update() {
    // 更新自訂游標位置
    if (this.customCursor) {
        this.customCursor.updateCursorPosition(this.input.activePointer);
    }
  }

  skipIntro() {
    // 清除所有相關計時器
    if (this.musicPlayTimeout) {
      this.musicPlayTimeout.remove();
      this.musicPlayTimeout = null;
    }
    // M9-5: 移除 audioDurationTimer 的處理，因為現在只依賴 fallbackTimer
    if (this.fallbackTimer) {
      this.fallbackTimer.remove();
      this.fallbackTimer = null;
    }

    // 停止音樂
    if (this.transformSound && this.transformSound.isPlaying) {
      this.transformSound.stop();
    }

    // 清除 intro DOM
    if (this.introDOM) {
      this.introDOM.destroy();
      this.introDOM = null;
    }
    // 清除 Skip Button
    if (this.skipButtonDOM && this.skipButtonDOM.parentNode) {
      this.skipButtonDOM.removeEventListener('pointerdown', this.skipButtonPointerDownHandler);
      this.skipButtonDOM.removeEventListener('pointerover', this.skipButtonPointerOverHandler);
      this.skipButtonDOM.removeEventListener('pointerout', this.skipButtonPointerOutHandler);
      this.skipButtonDOM.parentNode.removeChild(this.skipButtonDOM);
      this.skipButtonDOM = null;
      this.skipButtonPointerDownHandler = null;
      // 移除 pointerover 和 pointerout 事件處理器引用
      this.skipButtonPointerOverHandler = null;
      this.skipButtonPointerOutHandler = null;
    }

    this.transitionToStartScene()
  }

  shutdown() {
    // 場景關閉時清理
    this.cleanup()
  }

  destroy() {
    // 場景銷毀時完全清理
    this.cleanup()
  }

  transitionToStartScene() {
    // 檢查是否正在過渡，避免重複切換
    if (this.isTransitioning) {
      return;
    }
    this.isTransitioning = true;

    // 清理所有相關計時器和 DOM 元素
    this.cleanup();

    // 進入 StartScene
    this.scene.start('StartScene');
  }

  cleanup() {
    // 清除計時器
    if (this.musicPlayTimeout) {
      this.musicPlayTimeout.remove();
      this.musicPlayTimeout = null;
    }
    // M9-5: 移除 audioDurationTimer 的處理，因為現在只依賴 fallbackTimer
    if (this.audioDurationTimer) {
      this.audioDurationTimer.remove();
      this.audioDurationTimer = null;
    }
    if (this.fallbackTimer) {
      this.fallbackTimer.remove();
      this.fallbackTimer = null;
    }

    // 清除所有元素
    if (this.introDOM) {
      this.introDOM.destroy();
      this.introDOM = null;
    }
    if (this.skipButtonDOM && this.skipButtonDOM.parentNode) {
      this.skipButtonDOM.removeEventListener('pointerdown', this.skipButtonPointerDownHandler);
      this.skipButtonDOM.removeEventListener('pointerover', this.skipButtonPointerOverHandler);
      this.skipButtonDOM.removeEventListener('pointerout', this.skipButtonPointerOutHandler);
      this.skipButtonDOM.parentNode.removeChild(this.skipButtonDOM);
      this.skipButtonDOM = null;
      this.skipButtonPointerDownHandler = null;
      this.skipButtonPointerOverHandler = null;
      this.skipButtonPointerOutHandler = null;
    }

    if (this.transformSound) {
      this.transformSound.stop();
      this.transformSound.destroy();
      this.transformSound = null;
    }

    // 銷毀自訂游標
    if (this.customCursor) {
      this.customCursor.destroy();
      this.customCursor = null;
    }
  }
}

// ===== 啟動場景 =====
class StartScene extends Phaser.Scene {
    constructor() {
     super({ key: 'StartScene' })
     this.isPopupOpen = false
     this.mainButtons = [] // 用於儲存主介面按鈕的引用
     this.bgmTitleSound = null // 開始場景背景音樂
     this.customCursor = null // 新增自訂游標實例
    
    // ===== 操作教學相關屬性 =====
    this.tutorialBg = null // 教學背景圖片
    this.closeButton = null // 關閉按鈕
    this.closeButtonTween = null // 關閉按鈕的 Tween
    this.closeButtonBaseScaleX = 1 // 關閉按鈕基準 Scale X
    this.closeButtonBaseScaleY = 1 // 關閉按鈕基準 Scale Y
   }

     create() {
    // 每次進入 StartScene.create() 時，重新初始化相關屬性
    this.isPopupOpen = false
    this.mainButtons.forEach(button => {
        if (button && button.active) {
            button.destroy()
        }
    })
    this.mainButtons = [] // 清空 mainButtons 陣列
    if (this.tutorialBg && this.tutorialBg.active) {
        this.tutorialBg.destroy()
    }
    this.tutorialBg = null
    if (this.closeButton && this.closeButton.active) {
        this.closeButton.destroy()
    }
    this.closeButton = null
    if (this.closeButtonTween) {
        this.closeButtonTween.stop()
        this.closeButtonTween = null
    }
    // 將自訂游標 Hover 狀態恢復為 false
    if (this.customCursor) {
        this.customCursor.setHoverState(false)
    }


    // 檢查游標紋理是否存在
    const cursorTexturesExist = this.textures.exists('ui_cursor') &&
                                this.textures.exists('ui_cursor_hover') &&
                                this.textures.exists('ui_cursor_click');

    if (cursorTexturesExist) {
      // 隱藏系統游標
      this.game.canvas.style.cursor = 'none';
      // 建立自訂游標
      this.customCursor = new CustomCursor(this);
    } else {
      // 紋理不存在時，恢復系統預設箭頭
      this.game.canvas.style.cursor = 'default';
      console.warn('Custom cursor textures not found. Using default system cursor.');
      this.customCursor = null; // 確保 customCursor 為 null
    }

     // 停止並移除所有遊戲場景的 bgm_game_normal 實例
       const allSounds = this.sound.sounds
       for (let i = allSounds.length - 1; i >= 0; i--) {
         const sound = allSounds[i]
         if (sound && sound.key === 'bgm_game_normal') {
           if (sound.isPlaying) {
             sound.stop()
           }
           sound.destroy()
         }
       }

       // 停止並移除所有舊的 bgm_title 實例，避免疊音
       for (let i = allSounds.length - 1; i >= 0; i--) {
         const sound = allSounds[i]
         if (sound && sound.key === 'bgm_title' && sound !== this.bgmTitleSound) {
           if (sound.isPlaying) {
             sound.stop()
           }
           sound.destroy()
         }
       }

       // 創建新的 bgm_title 實例（每次進入開始場景都創建新實例）
       this.bgmTitleSound = this.sound.add('bgm_title', {
         volume: 0.4, // 背景音樂音量為 40%
         loop: true
       })
       if (this.sound.isLocked) {
         console.log('AudioContext is locked, waiting for user interaction to play bgm_title');
         this.sound.once('unlocked', () => {
           this.bgmTitleSound.play();
           console.log('StartScene: bgm_title unlocked and started playing');
         });
       } else {
         this.bgmTitleSound.play();
         console.log('StartScene: bgm_title created and started playing');
       }



    // 「開始遊戲」圖片按鈕
    const playButton = this.add.image(400, 249, 'playgame')
    playButton.setDisplaySize(250, 66)
    playButton.setOrigin(0.5)
    playButton.setInteractive()
    playButton.setDepth(2)

    // 永久微動態
    this.tweens.add({
      targets: playButton,
      props: {
        scaleX: { value: 1.03, duration: 1300, ease: 'Sine.easeInOut' },
        scaleY: { value: 1.03, duration: 1300, ease: 'Sine.easeInOut' },
        y: { value: playButton.y + 3, duration: 1300, ease: 'Sine.easeInOut' }
      },
      yoyo: true,
      repeat: -1
    })

    // 處理按鈕的滑鼠互動來更新自訂游標狀態
    playButton.on('pointerover', () => {
      if (this.customCursor) {
        this.customCursor.setHoverState(true)
      }
      // 停止微動態 Tween
      this.tweens.getTweensOf(playButton).forEach(tween => {
        if (tween.id !== undefined && !tween.isPaused) { // 檢查是否為永久微動態 Tween
          tween.pause()
        }
      })
      // Hover 特效
      this.tweens.add({
        targets: playButton,
        scaleX: 1.08,
        scaleY: 1.08,
        alpha: 0.95,
        duration: 120,
        ease: 'Back.easeOut'
      })
    })

    playButton.on('pointerout', () => {
      if (this.customCursor) {
        this.customCursor.setHoverState(false)
      }
      // 恢復 Scale 和 Alpha
      this.tweens.add({
        targets: playButton,
        scaleX: 1,
        scaleY: 1,
        alpha: 1,
        duration: 120,
        ease: 'Back.easeOut',
        onComplete: () => {
          // 重新啟動微動態 Tween
          this.tweens.getTweensOf(playButton).forEach(tween => {
            if (tween.id !== undefined && tween.isPaused) {
              tween.resume()
            }
          })
        }
      })
    })

    // 「操作說明」圖片按鈕
    const coachingButton = this.add.image(734, 537, 'coaching')
    coachingButton.setDisplaySize(100, 96)
    coachingButton.setOrigin(0.5)
    coachingButton.setInteractive()
    coachingButton.setDepth(2)

    this.mainButtons.push(playButton, coachingButton);

    // 綁定事件
    playButton.on('pointerdown', () => { if (!this.isPopupOpen) this.scene.start('GameScene'); });
    coachingButton.on('pointerdown', () => { if (!this.isPopupOpen) this.showTutorial(); });

    // 「操作說明」按鈕的 Hover 特效
    coachingButton.on('pointerover', () => {
      if (this.customCursor) {
        this.customCursor.setHoverState(true);
      }
      this.tweens.add({
        targets: coachingButton,
        scaleX: 1.08,
        scaleY: 1.08,
        rotation: Phaser.Math.Between(-2, 2) * 0.0174533, // 轉換度數為弧度
        duration: 120,
        ease: 'Back.easeOut'
      });
    });

    coachingButton.on('pointerout', () => {
      if (this.customCursor) {
        this.customCursor.setHoverState(false);
      }
      this.tweens.add({
        targets: coachingButton,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        duration: 120,
        ease: 'Back.easeOut'
      });
    });

     this.setGifBackground(); // Set GIF background when entering StartScene


       // 監聽 StartScene 的 shutdown 與 destroy 事件 (使用 once 避免重複綁定)
      this.events.once('shutdown', () => {
        // 場景關閉時清理
        if (this.bgmTitleSound) {
          if (this.bgmTitleSound.isPlaying) {
            this.bgmTitleSound.stop()
          }
          this.bgmTitleSound.destroy()
          this.bgmTitleSound = null
        }
        console.log('StartScene shutdown: bgm_title 已停止並移除')
        this.clearGifBackground(); // Clear GIF background when leaving StartScene

        // 清理操作教學相關物件
        if (this.closeButtonTween) {
          this.closeButtonTween.stop()
          this.closeButtonTween = null
        }
        if (this.tutorialBg && this.tutorialBg.active) {
          this.tutorialBg.destroy()
          this.tutorialBg = null
        }
        if (this.closeButton && this.closeButton.active) {
          this.closeButton.destroy()
          this.closeButton = null
        }
        this.mainButtons = [] // 清空 mainButtons
        this.isPopupOpen = false // 恢復 isPopupOpen 狀態
        // 將自訂游標 Hover 狀態恢復為 false
        if (this.customCursor) {
            this.customCursor.setHoverState(false)
        }

        // 銷毀自訂游標
        if (this.customCursor) {
          this.customCursor.destroy();
          this.customCursor = null;
        }
      })

      this.events.once('destroy', () => {
        // 場景銷毀時完全清理
        if (this.bgmTitleSound) {
          if (this.bgmTitleSound.isPlaying) {
            this.bgmTitleSound.stop()
          }
          this.bgmTitleSound.destroy()
          this.bgmTitleSound = null
        }
        console.log('StartScene destroy: bgm_title 已完全移除')
        this.clearGifBackground(); // Clear GIF background when StartScene is destroyed

        // 清理操作教學相關物件
        if (this.closeButtonTween) {
          this.closeButtonTween.stop()
          this.closeButtonTween = null
        }
        if (this.tutorialBg && this.tutorialBg.active) {
          this.tutorialBg.destroy()
          this.tutorialBg = null
        }
        if (this.closeButton && this.closeButton.active) {
          this.closeButton.destroy()
          this.closeButton = null
        }
        this.mainButtons = [] // 清空 mainButtons
        this.isPopupOpen = false // 恢復 isPopupOpen 狀態
        // 將自訂游標 Hover 狀態恢復為 false
        if (this.customCursor) {
            this.customCursor.setHoverState(false)
        }

        // 銷毀自訂游標
        if (this.customCursor) {
          this.customCursor.destroy();
          this.customCursor = null;
        }
      })
   }

   update() {
     // 更新自訂游標位置
     if (this.customCursor) {
       this.customCursor.updateCursorPosition(this.input.activePointer);
     }
   }

   // 設定 GIF 背景
   setGifBackground() {
     const gameContainer = document.getElementById('game-container');
     if (gameContainer) {
       gameContainer.style.backgroundImage = 'url("assets/images/bg_start.gif")';
       gameContainer.style.backgroundSize = '800px 600px';
       gameContainer.style.backgroundPosition = 'center';
       gameContainer.style.backgroundRepeat = 'no-repeat';
     }
   }

   // 清除 GIF 背景
   clearGifBackground() {
     const gameContainer = document.getElementById('game-container');
     if (gameContainer) {
       gameContainer.style.backgroundImage = '';
       gameContainer.style.backgroundSize = '';
       gameContainer.style.backgroundPosition = '';
       gameContainer.style.backgroundRepeat = '';
     }
   }

   // 禁用主介面按鈕
   disableMainButtons() {
    this.mainButtons.forEach(button => {
      // 只處理仍存在且仍為 active 的按鈕
      if (button && button.active) {
        button.disableInteractive();
      }
    });
  }

  // 啟用主介面按鈕
  enableMainButtons() {
    this.mainButtons.forEach(button => {
      // 只處理仍存在且仍為 active 的按鈕
      if (button && button.active) {
        button.setInteractive();
      }
    });
  }

  // 顯示提示訊息
  showAlert(title, message) {
    if (this.isPopupOpen) return // 如果已有彈窗開啟，則不重複建立

    // 建立半透明遮罩
    const overlay = this.add.graphics()
    overlay.fillStyle(0x000000, 0.5)
    overlay.fillRect(0, 0, 800, 600)
    overlay.setDepth(10)

    // 建立彈窗背景
    const dialog = this.add.graphics()
    dialog.fillStyle(0x2c3e50, 1)
    dialog.fillRoundedRect(200, 200, 400, 200, 16)
    dialog.lineStyle(2, 0x3498db, 1)
    dialog.strokeRoundedRect(200, 200, 400, 200, 16)
    dialog.setDepth(11)

    // 標題
    const titleText = this.add.text(400, 240, title, {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold'
    })
    titleText.setOrigin(0.5)
    titleText.setDepth(12)

    // 訊息
    const messageText = this.add.text(400, 300, message, {
      fontSize: '18px',
      color: '#e0e0e0',
      fontFamily: 'Arial'
    })
    messageText.setOrigin(0.5)
    messageText.setDepth(12)

    // 關閉按鈕
    const buttonBg = this.add.graphics()
    buttonBg.fillStyle(0x3498db, 1)
    buttonBg.fillRoundedRect(325, 350, 150, 40, 8)
    buttonBg.lineStyle(2, 0xffffff, 1)
    buttonBg.strokeRoundedRect(325, 350, 150, 40, 8)
    buttonBg.setDepth(11)

    const buttonText = this.add.text(400, 370, '關閉', {
      fontSize: '16px',
      color: '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold'
    })
    buttonText.setOrigin(0.5)
    buttonText.setDepth(12)

    // 將所有彈窗元素儲存起來，方便管理
    this.popupElements = [overlay, dialog, titleText, messageText, buttonBg, buttonText]

    // 關閉按鈕互動設定
    buttonBg.setInteractive(new Phaser.Geom.Rectangle(325, 350, 150, 40), Phaser.Geom.Rectangle.Contains)
    buttonText.disableInteractive()

    buttonBg.on('pointerdown', () => this.closeAlert())
    buttonText.on('pointerdown', () => this.closeAlert())

    this.isPopupOpen = true // 設定彈窗開啟狀態
    this.disableMainButtons() // 禁用主介面按鈕
  }

  // 關閉提示訊息
  closeAlert() {
     if (!this.isPopupOpen) return // 防止重複關閉

     this.popupElements.forEach(element => element.destroy())
     this.isPopupOpen = false
     this.enableMainButtons() // 啟用主介面按鈕
   }

  // ===== 操作教學相關方法 =====
  showTutorial() {
    if (this.isPopupOpen) return // 如果已有彈窗開啟，則不重複建立

    // 建立教學背景圖片
    this.tutorialBg = this.add.image(400, 300, 'bg_tutorial')
    this.tutorialBg.setDisplaySize(800, 600)
    this.tutorialBg.setOrigin(0.5)
    this.tutorialBg.setDepth(10)
    this.tutorialBg.setInteractive() // 阻擋滑鼠點擊穿透

    // 建立關閉按鈕
    this.closeButton = this.add.image(714, 70, 'btn_close')
    this.closeButton.setDisplaySize(107, 65)
    this.closeButton.setOrigin(0.5)
    this.closeButton.setDepth(11)
    this.closeButton.setInteractive()

    // 立即記錄基準 Scale
    this.closeButtonBaseScaleX = this.closeButton.scaleX
    this.closeButtonBaseScaleY = this.closeButton.scaleY

    // 綁定關閉按鈕事件
    this.closeButton.on('pointerdown', () => this.onCloseButtonClick())
    this.closeButton.on('pointerover', () => this.onCloseButtonHoverIn())
    this.closeButton.on('pointerout', () => this.onCloseButtonHoverOut())

    this.isPopupOpen = true // 設定彈窗開啟狀態
    this.disableMainButtons() // 禁用主介面按鈕
  }

   closeTutorial() {
     if (!this.isPopupOpen) return // 防止重複關閉

     // 先停止並清除 Tween
     if (this.closeButtonTween) {
       this.closeButtonTween.stop()
       this.closeButtonTween = null
     }

     // 將自訂游標 Hover 狀態恢復為 false
     if (this.customCursor) {
       this.customCursor.setHoverState(false)
     }

     // 銷毀教學背景和關閉按鈕
     if (this.tutorialBg && this.tutorialBg.active) {
       this.tutorialBg.destroy()
       this.tutorialBg = null
     }
     if (this.closeButton && this.closeButton.active) {
       this.closeButton.destroy()
       this.closeButton = null
     }

     // 清空相關引用 (已在 destroy 和 shutdown 中處理，這裡確保一致性)
// 【刪除】this.mainButtons = []

     this.isPopupOpen = false
     this.enableMainButtons() // 啟用主介面按鈕
   }

  onCloseButtonClick() {
    if (!this.isPopupOpen || !this.closeButton || !this.closeButton.active) return // 防止已關閉或按鈕無效時再次點擊

    // 停止現有的 Tween 避免累積
    if (this.closeButtonTween) {
      this.closeButtonTween.stop()
      this.closeButtonTween = null // 清空舊 Tween 引用
    }

    // 快速縮小至 0.95
    if (this.closeButton && this.closeButton.active) { // 再次確認按鈕存在且活躍
      this.closeButtonTween = this.tweens.add({
        targets: this.closeButton,
        scaleX: this.closeButtonBaseScaleX * 0.95,
        scaleY: this.closeButtonBaseScaleY * 0.95,
        duration: 60,
        ease: 'Linear',
        yoyo: true,
        onComplete: () => {
          this.closeButtonTween = null // 清空 Tween 引用
          this.closeTutorial()
        }
      })
    } else {
        this.closeTutorial() // 如果按鈕不存在，直接關閉教學
    }
  }

  onCloseButtonHoverIn() {
    if (!this.isPopupOpen || !this.closeButton || !this.closeButton.active) return // 防止已關閉或按鈕無效時觸發
    if (this.customCursor) {
      this.customCursor.setHoverState(true)
    }

    // 停止現有的 Tween 避免累積
    if (this.closeButtonTween) {
      this.closeButtonTween.stop()
      this.closeButtonTween = null // 清空舊 Tween 引用
    }

    // 放大至 1.08
    if (this.closeButton && this.closeButton.active) { // 再次確認按鈕存在且活躍
      this.closeButtonTween = this.tweens.add({
        targets: this.closeButton,
        scaleX: this.closeButtonBaseScaleX * 1.08,
        scaleY: this.closeButtonBaseScaleY * 1.08,
        duration: 120,
        ease: 'Back.easeOut'
      })
    }
  }

  onCloseButtonHoverOut() {
    if (!this.isPopupOpen || !this.closeButton || !this.closeButton.active) return // 防止已關閉或按鈕無效時觸發
    if (this.customCursor) {
      this.customCursor.setHoverState(false)
    }

    // 停止現有的 Tween 避免累積
    if (this.closeButtonTween) {
      this.closeButtonTween.stop()
      this.closeButtonTween = null // 清空舊 Tween 引用
    }

    // 恢復原始大小
    if (this.closeButton && this.closeButton.active) { // 再次確認按鈕存在且活躍
      this.closeButtonTween = this.tweens.add({
        targets: this.closeButton,
        scaleX: this.closeButtonBaseScaleX,
        scaleY: this.closeButtonBaseScaleY,
        duration: 120,
        ease: 'Back.easeOut'
      })
    }
  }


}

// 遊戲場景類別
class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' })

    // 目前泡泡與下一顆泡泡的種類
    this.currentBubbleType = 'rice'
    this.nextBubbleType = 'meat'

    // 舊版顏色（保留相容性）
    // 是否允許發射/交換
     this.canShoot = true
     this.canSwap = true


    // 泡泡圖形物件引用
    this.currentBubbleSprite = null
    this.nextBubbleSprite = null
    this.swapHintText = null

    // 情緒圖示相關
    this.emotionImage = null
    this.emotionText = null
    this.currentEmotion = 'happy'

    // 泡泡盤面：grid[row][col] = { type, sprite, col, row, frozen, burned } | null
    this.grid = []

    // 飛行中的泡泡
    this.flyingBubble = null  // { sprite, x, y, vx, vy, type }

    // 瞄準線圖形
    this.aimGraphics = null

    // Game Over 狀態
    this.isGameOver = false

    // 分數
    this.score = 0
    this.scoreText = null
    this.customerCount = 0

    // 新增分數和連擊相關屬性
    this.comboCount = 0 // 連擊數
    this.customerSuccessCount = 0 // 成功服務的顧客數，用於計算連擊
    this.lastScoredDish = null // 新增，用於追蹤最後一個已加分的料理，防止重複加分

    // 任務資料
    this.currentOrders = []
    this.completedDishes = []
    this.completedDishNames = [] // 新增，用於儲存已完成料理的名稱
    this.totalCompletedDishCount = 0 // 新增，用於追蹤整局完成的料理總份數

    // 顧客資料
    this.currentCustomer = null
    this.customerCount = 0
    this.customerCountText = null

    // 顧客倒數計時
    this.customerTimer = 30 // 初始 30 秒
    this.customerTimerText = null
    this.customerTimerEvent = null // 計時器事件

     this.customerImage = null // 用於顯示顧客圖片

     // 顧客圖片容器，用於縮放
     this.customerImageContainer = null

     // 顧客圖片輪播計時器
     this.customerImageCarouselTimer = null // 圖片切換 Timer
     this.customerImagePauseTimer = null // 停留 3 秒 Timer

     // 下壓機制
    this.shootCount = 0 // 有效發射計數（每完成 8 次下壓一次）
    this.SHOOTS_PER_PRESS = 8 // 每 8 次有效發射下壓一次

    // 顧客轉換狀態
    this.isCustomerTransitioning = false

     // 盤面頂列交錯方向 (0 或 1)，用於計算六角格座標
     // 0: 偶數列寬 (15 顆), 奇數列窄 (14 顆)
     // 1: 偶數列窄 (14 顆), 奇數列寬 (15 顆)
     this.currentTopRowOffsetDirection = 0

       // 客户通知相關屬性
       this.notificationBg = null // 通知背景圖形
       this.notificationImage = null // 新增：通知情緒立繪
       this.notificationText = null // 通知文字
       this.notificationTweens = [] // 追蹤進行中的動畫
       this.isNotificationActive = false // 是否有通知在顯示

        // 音效相關屬性
        this.bgmSound = null // 背景音樂
        this.hasPlayedGameOverSound = false // 遊戲結束音效旗標，確保不重複播放
        this.lastSettlementResult = null // 記錄上次結算結果，用於區分播放的音效
        this.hasPlayedCountdownWarning = false // 倒數警告音旗標
        this.hasPlayedCurrentCustomerFailSound = false // 當前顧客失敗音旗標，防止重複播放
        this.countdownWarningSound = null // 目前正在播放的倒數警告音效引用
        this.countdownTextTween = null // 倒數文字動畫的 Tween 引用

         // 盤面清空獎勵相關
         this.isBoardClearRewardTriggered = false // 防止重複觸發盤面清空獎勵

          // ===== 暫停相關屬性 =====
         this.isPaused = false // 布爾值，標記遊戲是否暫停
         this.pauseUI = [] // 儲存暫停選單的所有 UI 元素
         this.pauseOverlay = null // 儲存半透明黑色遮罩的參考
         this.pauseMenuBg = null // 儲存菜單背景的參考
         this.pauseButtons = {} // 儲存三個按鈕的參考
         this.escKey = null // ESC 鍵的引用
         this.settingsButton = null // 設定按鈕的引用

         // 音樂和音效狀態管理
         this.isMusicOn = true
         this.isSoundOn = true
         this.musicButton = null // 音樂按鈕引用
         this.soundButton = null // 音效按鈕引用

         // 任務卡動畫相關屬性
         this.taskCardContainers = [] // 儲存任務卡容器的引用
          this.taskCardOriginalPositions = [] // 儲存任務卡原始位置
          this.taskCardDoneStatus = [] // 追蹤任務卡是否已播放完成動畫
          this.nextCustomerInfo = null // 儲存下一個顧客的資料，用於過渡動畫
           this.customCursor = null; // 新增自訂游標實例
         this.chefSprite = null; // 新增廚師 sprite 引用
     this.chefAnimationTimer = null; // 新增廚師動畫計時器引用
     this.currentBubbleIdleTween = null; // 新增泡泡待機動畫 Tween 引用
     this.currentBubbleBaseState = { x: 0, y: 0, scaleX: 0, scaleY: 0, rotation: 0 }; // 儲存泡泡基準狀態
     
     // 火焰動畫相關屬性
     this.fireAnimationTimer = null; // 火焰動畫計時器引用
     this.fireSprite = null; // 火焰 sprite 引用
     this.fireAnimationSequence = [ // 火焰動畫序列定義
       { texture: 'fire_01', duration: 100 },
       { texture: 'fire_02', duration: 100 },
       { texture: 'fire_03', duration: 100 },
       { texture: 'fire_04', duration: 100 },
       { texture: 'fire_05', duration: 100 },
       { texture: 'fire_06', duration: 100 },
       { texture: 'fire_07', duration: 100 },
       { texture: 'fire_08', duration: 100 },
       { texture: 'fire_09', duration: 100 },
       { texture: 'fire_10', duration: 3000 } // 停留 3 秒
     ];
     this.currentFireFrameIndex = 0; // 當前火焰動畫幀索引
     }

    // ===== 重設所有遊戲狀態 =====
   resetGameState() {
     this.currentBubbleType = 'rice'
     this.nextBubbleType = 'meat'
     this.canShoot = true
     this.canSwap = true
     this.grid = []
     this.flyingBubble = null
     this.isGameOver = false
     this.score = 0
     this.customerCount = 0
     this.comboCount = 0
     this.customerSuccessCount = 0
     this.lastScoredDish = null
     this.currentOrders = []
     this.completedDishes = []
     this.completedDishNames = []
     this.totalCompletedDishCount = 0 // 重設整局完成料理份數
     this.currentCustomer = null
     this.customerTimer = 30
     this.customerTimerEvent = null
      this.shootCount = 0
      this.isCustomerTransitioning = false
      this.currentTopRowOffsetDirection = 0 // 重設為初始狀態

      // 重設顧客圖片輪播計時器
      if (this.customerImageCarouselTimer) {
        this.customerImageCarouselTimer.remove(false);
        this.customerImageCarouselTimer = null;
      }
      if (this.customerImagePauseTimer) {
        this.customerImagePauseTimer.remove(false);
        this.customerImagePauseTimer = null;
      }

      // 重設任務卡動畫相關狀態
     this.taskCardContainers = []
     this.taskCardOriginalPositions = []
     this.taskCardDoneStatus = []
     this.nextCustomerInfo = null

       // 本局遊玩時間相關
     this.sessionSeconds = 0 // 重設為 0
     if (this.playTimerEvent) {
       this.playTimerEvent.remove(false)
       this.playTimerEvent = null
     }

      // 本局遊玩時間相關
      this.sessionSeconds = 0 // 本局累計秒數
      this.hudTimeText = null // HUD 時間文字引用
      this.playTimerEvent = null // 遊玩時間計時器引用

         // 重設音效相關狀態
         this.hasPlayedGameOverSound = false
         this.lastSettlementResult = null
         this.hasPlayedCountdownWarning = false
         this.hasPlayedCurrentCustomerFailSound = false


           // 重啟廚師待機動畫（從 chef_idle_01 開始）
           if (this.chefSprite) {

           }
        }

    // ===== 顯示客户通知訊息 =====
    showCustomerNotification(messageType) {
      // 防止重複通知
      if (this.isNotificationActive) {
        this.clearNotification()
      }

      // 獲取隨機訊息
      const messageList = CUSTOMER_NOTIFICATIONS[messageType]
      if (!messageList || messageList.length === 0) return

      const message = Phaser.Utils.Array.GetRandom(messageList)

      // 設定通知為活動狀態
      this.isNotificationActive = true
      this.notificationTweens = []

      // 取得當前顧客 ID
      const customerId = this.currentCustomer ? this.currentCustomer.id : 'customer_01'
      const emotionImageKey = `${customerId}_${messageType}` // 例如: customer_01_angry

      // 建立黑色背景矩形 (初始完全透明，並設定原點為中心)
      this.notificationBg = this.add.rectangle(400, 300, 800, 100, 0x000000).setOrigin(0.5).setAlpha(0).setDepth(19)

      // 建立顧客情緒立繪 (初始完全透明)
      // 建立顧客情緒立繪 (初始完全透明)
      // 只有在生氣或傷心時才顯示立繪
      if (messageType === 'angry' || messageType === 'sad') {
        this.notificationImage = this.add.image(0, 0, emotionImageKey).setAlpha(0).setDepth(20)
        // 顧客 default 圖片固定為 setDisplaySize(57, 68)
        if (emotionImageKey.includes("default")) {
          this.notificationImage.setDisplaySize(57, 68);
        } else {
          this.notificationImage.setDisplaySize(115, 137); // 固定寬高
        }
      } else {
        this.notificationImage = null // 不顯示立繪時設為 null
      }

      // 建立文字 (初始完全透明)
      this.notificationText = this.add.text(0, 0, message, {
        fontSize: '26px',
        fontFamily: '"Noto Sans TC", Arial, sans-serif',
        fontStyle: 'bold',
        color: '#f5b53f',
        stroke: '#221507',
        strokeThickness: 1,
        align: 'center',
        wordWrap: { width: 450 } // 調整文字寬度以適應圖片
      }).setOrigin(0.5).setAlpha(0).setDepth(20)

      // 計算圖片和文字的組合寬度，並進行水平置中
      let imageWidth = 0
      let textWidth = this.notificationText.width // 實際渲染後的文字寬度
      let totalWidth = textWidth
      let startX = 400 - totalWidth / 2 // 整組內容的起始 X 座標

      if (this.notificationImage) {
        imageWidth = this.notificationImage.displayWidth
        totalWidth = imageWidth + 20 + textWidth // 圖片寬 + 間距 + 文字寬
        startX = 400 - totalWidth / 2 // 整組內容的起始 X 座標

        this.notificationImage.x = startX + imageWidth / 2
        this.notificationImage.y = 300 + this.notificationImage.displayHeight / 2 - 90 // 底部對齊背景底部，調整 Y 偏移值
      }
      
      this.notificationText.x = (this.notificationImage) ? (startX + imageWidth + 20 + textWidth / 2) : 400
      this.notificationText.y = 300 // 文字中心對齊，移除 Y 偏移值

      // 暫停遊戲控制
      this.canShoot = false
      this.canSwap = false
      if (this.customerTimerEvent) {
        this.customerTimerEvent.paused = true
      }

      // 背景、圖片、文字淡入 (250ms，不透明度從 0 到 0.7/1)
      const fadeInDuration = 250
      const delayDuration = 1350

      const bgFadeInTween = this.tweens.add({
        targets: this.notificationBg,
        alpha: 0.7,
        duration: fadeInDuration,
        ease: 'Linear'
      })
      this.notificationTweens.push(bgFadeInTween)

      if (this.notificationImage) {
        const imageFadeInTween = this.tweens.add({
          targets: this.notificationImage,
          alpha: 1,
          duration: fadeInDuration,
          ease: 'Linear'
        })
        this.notificationTweens.push(imageFadeInTween)
      }

      const textFadeInTween = this.tweens.add({
        targets: this.notificationText,
        alpha: 1,
        duration: fadeInDuration,
        ease: 'Linear'
      })
      this.notificationTweens.push(textFadeInTween)

      // 停留一段時間後開始淡出
      this.time.delayedCall(fadeInDuration + delayDuration, () => {
        this.startNotificationFadeOut()
      })
    }

    // ===== 開始通知淡出 =====
    startNotificationFadeOut() {
      if (!this.notificationBg || !this.notificationText) return

      // 停止進行中的動畫，避免與淡出動畫衝突
      this.notificationTweens.forEach(tween => {
        if (tween && tween.isPlaying()) {
          tween.stop()
        }
      })
      this.notificationTweens = []

      const fadeOutDuration = 250

      // 背景淡出 (250ms，不透明度從 0.7 到 0)
      const bgFadeOutTween = this.tweens.add({
        targets: this.notificationBg,
        alpha: 0,
        duration: fadeOutDuration,
        ease: 'Linear'
      })
      this.notificationTweens.push(bgFadeOutTween)

      // 圖片淡出 (250ms，不透明度從 1 到 0)
      if (this.notificationImage) {
        const imageFadeOutTween = this.tweens.add({
          targets: this.notificationImage,
          alpha: 0,
          duration: fadeOutDuration,
          ease: 'Linear'
        })
        this.notificationTweens.push(imageFadeOutTween)
      }

      // 文字淡出 (250ms，不透明度從 1 到 0)
      const textFadeOutTween = this.tweens.add({
        targets: this.notificationText,
        alpha: 0,
        duration: fadeOutDuration,
        ease: 'Linear',
        onComplete: () => {
          this.clearNotification()
        }
      })
      this.notificationTweens.push(textFadeOutTween)
    }

    // ===== 清除通知 =====
    clearNotification() {
      // 停止所有進行中的動畫
      this.notificationTweens.forEach(tween => {
        if (tween && tween.isPlaying()) {
          tween.stop()
        }
      })
      this.notificationTweens = []

      // 完全銷毀背景矩形
      if (this.notificationBg) {
        this.notificationBg.destroy()
        this.notificationBg = null
      }

      // 完全銷毀文字
      if (this.notificationText) {
        this.notificationText.destroy()
        this.notificationText = null
      }

      // 完全銷毀圖片
      if (this.notificationImage) {
        this.notificationImage.destroy()
        this.notificationImage = null
      }

      // 重設通知活動狀態
      this.isNotificationActive = false

      // 恢復遊戲控制
      this.canShoot = true
      this.canSwap = true
      if (this.customerTimerEvent) {
        this.customerTimerEvent.paused = false
      }
    }

    // ===== 切換背景音樂狀態 =====
    toggleMusic() {
      this.isMusicOn = !this.isMusicOn;
      if (this.isMusicOn) {
        // 切換為開啟音樂
        // 如果遊戲仍在暫停，只更新狀態與圖片，不立即播放
        if (!this.isPaused) {
          if (this.bgmSound && this.bgmSound.isPaused === true) {
            this.bgmSound.resume();
          } else if (this.bgmSound && this.bgmSound.isPlaying === false) {
            this.bgmSound.play();
          }
        }
      } else {
        // 切換為關閉音樂
        if (this.bgmSound && this.bgmSound.isPlaying) {
          this.bgmSound.pause();
        }
      }
      if (this.musicButton) {
        this.musicButton.setTexture(this.isMusicOn ? 'btn_music_on' : 'btn_music_off');
      }
    }

    // ===== 切換遊戲音效狀態 =====
    toggleSound() {
      this.isSoundOn = !this.isSoundOn;
      if (!this.isSoundOn) {
        // 如果音效關閉，停止倒數警告音
        this.stopCountdownWarning();
      }
      if (this.soundButton) {
        this.soundButton.setTexture(this.isSoundOn ? 'btn_sound_on' : 'btn_sound_off');
      }
    }

    // ===== 安全音效播放方法 =====
    playSfx(key, config) {
      if (this.isSoundOn) {
        this.sound.play(key, config);
      }
    }


  // ===== 觸發顧客成功獎勵 =====
  triggerReward(rewardType) {
    // 根據獎勵類型觸發相應效果
    console.log(`觸發獎勵：${CUSTOMER_REWARD_TYPES[rewardType]} (${rewardType})`)
    
    if (rewardType === 'unfreezeBubbles') {
      this.unfreezeBubblesReward()
    } else if (rewardType === 'clearBottomBubbles') {
      this.clearBottomBubblesReward()
    } else if (rewardType === 'smallExplosion') {
      this.smallExplosionReward()
    } else if (rewardType === 'prioritizeFrozenBurned') {
      this.prioritizeFrozenBurnedReward()
    } else if (rewardType === 'clearRandomBurnedBubbles') {
      this.clearRandomBurnedBubblesReward()
    }
  }

  // ===== 解凍冷凍泡泡獎勵 (上班族) =====
  unfreezeBubblesReward() {
    // 收集盤面上所有的冷凍泡泡
    const frozenBubbles = []
    for (let row = 0; row < this.grid.length; row++) {
      if (!this.grid[row]) continue
      for (let col = 0; col < this.grid[row].length; col++) {
        const bubble = this.grid[row][col]
        if (bubble && bubble.frozen) {
          frozenBubbles.push(bubble)
        }
      }
    }

    // 盤面存在冷凍泡泡時，維持目前規則
    if (frozenBubbles.length > 0) {
      // 隨機打亂冷凍泡泡陣列
      Phaser.Utils.Array.Shuffle(frozenBubbles)

      // 選取最多 5 顆冷凍泡泡進行解凍
      const bubblesToUnfreeze = frozenBubbles.slice(0, Math.min(5, frozenBubbles.length))

      console.log(`解凍 ${bubblesToUnfreeze.length} 顆冷凍泡泡`)

      // 逐一解凍這些冷凍泡泡
      for (const bubble of bubblesToUnfreeze) {
        // 播放解凍抖動，並在動畫完成後解除冷凍狀態並隱藏 Overlay
        this.playBubbleShakeAnimation(bubble, 2.5, 300, () => {
          bubble.frozen = false; // 解除冷凍狀態
          this.updateBubbleAppearance(bubble); // 更新泡泡外觀 (會將 frozenOverlay 隱藏)
        });
        // 立即更新外觀，確保 frozenOverlay 顯示
        this.updateBubbleAppearance(bubble); 
      }

      // 播放一般獎勵音效
      this.playSfx('reward_effect', { volume: 1 })

      // 此獎勵不執行浮空判定
      // 此獎勵不增加任何分數
    } else {
      // 如果盤面完全沒有冷凍泡泡，進行保底清除效果
      console.log('盤面上沒有冷凍泡泡，執行保底隨機清除效果')

      // 收集盤面上所有現有泡泡
      const allBubbles = []
      for (let row = 0; row < this.grid.length; row++) {
        if (!this.grid[row]) continue
        for (let col = 0; col < this.grid[row].length; col++) {
          const bubble = this.grid[row][col]
          if (bubble) {
            allBubbles.push({ bubble: bubble, col: col, row: row })
          }
        }
      }

      // 如果盤面完全沒有泡泡，則不進行隨機清除，交由既有的盤面清空獎勵流程處理
      if (allBubbles.length === 0) {
        console.log('盤面完全沒有泡泡，不進行隨機清除')
        return
      }

      // 隨機選取最多 5 顆泡泡進行清除
      Phaser.Utils.Array.Shuffle(allBubbles)
      const bubblesToClear = allBubbles.slice(0, Math.min(5, allBubbles.length))

      console.log(`保底清除 ${bubblesToClear.length} 顆泡泡`)

      // 清除選中的泡泡
      for (const item of bubblesToClear) {
        this.removeGridBubble(item.col, item.row)
      }

      // 清除完成後執行浮空泡泡判定
      const floatingRemoved = this.removeFloatingBubbles()
      if (floatingRemoved > 0) {
        this.addScore(floatingRemoved * 20) // 浮空泡泡得分
        console.log(`清除 ${floatingRemoved} 顆浮空泡泡`)
      }

      // 播放一般獎勵音效
      this.playSfx('reward_effect', { volume: 1 })
    }
   }



  // ===== 清除最底部泡泡獎勵 (女學生) =====
  clearBottomBubblesReward() {
    // 1. 從盤面最底部開始往上尋找
    let rowToClear = -1
    for (let r = this.grid.length - 1; r >= 0; r--) {
      // 2. 找到第一個仍有泡泡的列
      if (this.grid[r] && this.grid[r].some(bubble => bubble !== null)) {
        rowToClear = r
        break
      }
    }

    // 4. 如果盤面沒有任何泡泡，則不發生效果。
    if (rowToClear === -1) {
      console.log('盤面沒有泡泡可清除，獎勵無效')
      return
    }

    // 3. 只清除該列。
    console.log(`清除盤面最底部實際有泡泡的列: ${rowToClear}`)

    if (this.grid[rowToClear]) {
      for (let col = 0; col < this.grid[rowToClear].length; col++) {
        if (this.grid[rowToClear][col]) {
          this.removeGridBubble(col, rowToClear)
        }
      }
      // 清除整列後，將該列設為空 (如果 grid 是稀疏陣列，則設為 null)
      this.grid[rowToClear] = []
    }

     // 5. 清除最底部一排後，仍維持原本的浮空泡泡判定。
     // 6. 浮空泡泡仍依原本規則計分。
     const floatingRemoved = this.removeFloatingBubbles()
     if (floatingRemoved > 0) {
       this.addScore(floatingRemoved * 20) // 浮空泡泡得分
       console.log(`清除 ${floatingRemoved} 顆浮空泡泡`)
     }

      // 播放一般獎勵音效
      this.playSfx('reward_effect', { volume: 1 })
   }


  // ===== 小範圍爆炸獎勵 (老爺爺) =====
  smallExplosionReward() {
    const existingBubbles = []
    for (let row = 0; row < this.grid.length; row++) {
      if (!this.grid[row]) continue
      for (let col = 0; col < this.grid[row].length; col++) {
        const bubble = this.grid[row][col]
        if (bubble) {
          existingBubbles.push({ col, row })
        }
      }
    }

    if (existingBubbles.length === 0) {
      console.log('盤面沒有泡泡可觸發爆炸，獎勵無效')
      return
    }

    // 隨機選擇一個存在的泡泡作為中心
    const center = Phaser.Utils.Array.GetRandom(existingBubbles)
    console.log(`觸發小範圍爆炸，中心點: (${center.col}, ${center.row})`)

    // 爆炸範圍包括中心泡泡及其相鄰 6 個方向
    const bubblesToClear = [{ col: center.col, row: center.row }]
    const neighbors = hexNeighbors(center.col, center.row, this.currentTopRowOffsetDirection)
    for (const n of neighbors) {
      // 檢查相鄰位置是否有泡泡
      if (this.getBubbleAt(n.col, n.row)) {
        bubblesToClear.push(n)
      }
    }

    // 清除爆炸範圍內的泡泡
    for (const bubblePos of bubblesToClear) {
      this.removeGridBubble(bubblePos.col, bubblePos.row)
    }

     // 爆炸結束後執行浮空判定
     const floatingRemoved = this.removeFloatingBubbles()
     if (floatingRemoved > 0) {
       this.addScore(floatingRemoved * 20) // 浮空泡泡得分
       console.log(`清除 ${floatingRemoved} 顆浮空泡泡`)
     }

     // 播放爆炸獎勵音效（老爺爺特殊音效）
     if (this.isSoundOn) {
       this.playSfx('reward_explosion', { volume: 1 })
     }
   }

   // ===== 優先處理冷凍或燒焦泡泡獎勵 (運動員) =====
   prioritizeFrozenBurnedReward() {
     const processedBubbles = [] // 追蹤已處理的泡泡，最多 5 顆
     const bubbles = []

     // 收集所有泡泡
     for (let row = 0; row < this.grid.length; row++) {
       if (!this.grid[row]) continue
       for (let col = 0; col < this.grid[row].length; col++) {
         const bubble = this.grid[row][col]
         if (bubble) {
           bubbles.push(bubble)
         }
       }
     }

     if (bubbles.length === 0) {
       console.log('盤面沒有泡泡，運動員獎勵無效')
       return
     }

     // 盤面存在冷凍或燒焦泡泡時，維持目前規則
     const frozenBubbles = bubbles.filter(b => b.frozen)
     const burnedBubbles = bubbles.filter(b => b.burned)

     if (frozenBubbles.length > 0 || burnedBubbles.length > 0) {
       // 1. 優先處理冷凍泡泡 (只解凍，不消除)
       Phaser.Utils.Array.Shuffle(frozenBubbles)

        for (const bubble of frozenBubbles) {
          if (processedBubbles.length >= 5) break
          // 播放解凍抖動，並在動畫完成後解除冷凍狀態並隱藏 Overlay
          this.playBubbleShakeAnimation(bubble, 2.5, 300, () => {
            bubble.frozen = false; // 解除冷凍狀態
            this.updateBubbleAppearance(bubble); // 更新泡泡外觀 (會將 frozenOverlay 隱藏)
          });
          // 立即更新外觀，確保 frozenOverlay 顯示
          this.updateBubbleAppearance(bubble); 
          processedBubbles.push(bubble)
        }

       // 2. 若冷凍泡泡不足 5 顆，再處理燒焦泡泡 (直接清除)
       if (processedBubbles.length < 5) {
         const burnedBubblesToProcess = burnedBubbles.filter(b => !processedBubbles.includes(b)) // 排除已處理的冷凍泡泡
         Phaser.Utils.Array.Shuffle(burnedBubblesToProcess)

         for (const bubble of burnedBubblesToProcess) {
           if (processedBubbles.length >= 5) break
           this.removeGridBubble(bubble.col, bubble.row) // 清除燒焦泡泡
           processedBubbles.push(bubble)
         }
       }

       if (processedBubbles.length > 0) {
         console.log(`運動員獎勵處理了 ${processedBubbles.length} 顆泡泡`)
         let burnedBubblesActuallyRemoved = false // 新增旗標，追蹤是否有燒焦泡泡被實際清除

         // 檢查 processedBubbles 中是否有泡泡在處理後不再是 frozen 且不是 burned 的（即燒焦泡泡被清除了）
         // 這裡需要更精確地判斷：只有當處理的泡泡是 burned 狀態，並且被 removeGridBubble 移除了才算
         // processedBubbles 陣列中儲存的是原始的 bubble 物件，需要檢查它們是否真的從 grid 中移除了

         // 重新檢查是否有 burned 泡泡被清除 (因為 processedBubbles 裡面可能同時包含 frozen 和 burned 的原始泡泡)
         // 更好的方式是在 removeGridBubble 的地方追蹤
         // 由於 removeGridBubble 會真正從 grid 中移除，因此這裡檢查 processedBubbles 中是否有泡泡在移除前是 burned 狀態的

         // 在處理燒焦泡泡時設定此旗標
         const initialBurnedBubbles = bubbles.filter(b => b.burned)
         for (const bubble of initialBurnedBubbles) {
           if (processedBubbles.includes(bubble) && !this.getBubbleAt(bubble.col, bubble.row)) {
             // 如果泡泡在 processedBubbles 裡面，且它已經不在 grid 上了，代表它被清除了
             burnedBubblesActuallyRemoved = true
             break
           }
         }

         // 只有在實際清除燒焦泡泡時才執行浮空判定
         if (burnedBubblesActuallyRemoved) {
           const floatingRemoved = this.removeFloatingBubbles()
           if (floatingRemoved > 0) {
             this.addScore(floatingRemoved * 20) // 浮空泡泡得分
             console.log(`清除 ${floatingRemoved} 顆浮空泡泡`)
           }
          } else {
            console.log('本次運動員獎勵沒有清除燒焦泡泡，不執行浮空判定。')
          }

          // 播放一般獎勵音效
      if (this.isSoundOn) {
        this.playSfx('reward_effect', { volume: 1 })
      }
      } else {
        console.log('沒有冷凍或燒焦泡泡可處理，運動員獎勵無效')
      }
     } else {
       // 如果盤面完全沒有冷凍泡泡，也沒有燒焦泡泡，進行保底清除效果
       console.log('盤面沒有冷凍或燒焦泡泡，執行保底隨機清除效果')

       // 收集盤面上所有現有普通泡泡
       const normalBubbles = bubbles.filter(b => !b.frozen && !b.burned)

       if (normalBubbles.length === 0) {
         console.log('盤面完全沒有泡泡，不進行隨機清除')
         return
       }

       // 隨機選取最多 5 顆普通泡泡進行清除
       Phaser.Utils.Array.Shuffle(normalBubbles)
       const bubblesToClear = normalBubbles.slice(0, Math.min(5, normalBubbles.length))

       console.log(`保底清除 ${bubblesToClear.length} 顆泡泡`)

       // 清除選中的泡泡
       for (const bubble of bubblesToClear) {
         this.removeGridBubble(bubble.col, bubble.row)
       }

       // 清除完成後執行浮空泡泡判定
       const floatingRemoved = this.removeFloatingBubbles()
       if (floatingRemoved > 0) {
       this.addScore(floatingRemoved * 20) // 浮空泡泡得分
       console.log(`清除 ${floatingRemoved} 顆浮空泡泡`)
     }

     // 播放一般獎勵音效
     this.playSfx('reward_effect', { volume: 1 })
     }
   }

   // 建立遊戲物件
   create() {
    // 檢查游標紋理是否存在
    const cursorTexturesExist = this.textures.exists('ui_cursor') &&
                                this.textures.exists('ui_cursor_hover') &&
                                this.textures.exists('ui_cursor_click');

    if (cursorTexturesExist) {
      // 隱藏系統游標
      this.game.canvas.style.cursor = 'none';
      // 建立自訂游標
      this.customCursor = new CustomCursor(this);
    } else {
      // 紋理不存在時，恢復系統預設箭頭
      this.game.canvas.style.cursor = 'default';
      console.warn('Custom cursor textures not found. Using default system cursor.');
    }

      // 重設所有遊戲狀態
     this.resetGameState()

       // ===== 啟動背景音樂 (在狀態重設後) =====
       // 停止並移除所有開始場景的 bgm_title 實例
      const allSounds = this.sound.sounds
      for (let i = allSounds.length - 1; i >= 0; i--) {
        const sound = allSounds[i]
        if (sound && sound.key === 'bgm_title') {
          if (sound.isPlaying) {
            sound.stop()
          }
          sound.destroy()
        }
      }

      // 停止並移除所有舊的 bgm_game_normal 實例，避免疊音
      for (let i = allSounds.length - 1; i >= 0; i--) {
        const sound = allSounds[i]
        if (sound && sound.key === 'bgm_game_normal' && sound !== this.bgmSound) {
          if (sound.isPlaying) {
            sound.stop()
          }
          sound.destroy()
        }
      }

      // 創建新的 bgm_game_normal 實例（每次進入遊戲場景都創建新實例）
      this.bgmSound = this.sound.add('bgm_game_normal', {
        volume: 0.4, // 背景音樂音量為 40%（音效的 40%）
        loop: true
      });
      if (this.isMusicOn) {
        if (this.sound.isLocked) {
          console.log('AudioContext is locked for bgm_game_normal, waiting for user interaction to play');
          this.sound.once('unlocked', () => {
            this.bgmSound.play();
            console.log('GameScene: bgm_game_normal unlocked and started playing');
          });
        } else {
          this.bgmSound.play();
          console.log('GameScene: bgm_game_normal created and started playing');
        }
      }

      // 監聽 GameScene 的 shutdown 與 destroy 事件
      this.events.once('shutdown', () => {
        // 場景關閉時清理
        if (this.bgmSound) {
          if (this.bgmSound.isPlaying) {
            this.bgmSound.stop()
          }
          this.bgmSound.destroy()
          this.bgmSound = null
        }
        console.log('GameScene shutdown: bgm_game_normal 已停止並移除')

         // 清除廚師動畫 Timer
         this.clearChefAnimationTimers()
         console.log('GameScene shutdown: 廚師動畫 Timer 已清除')

          // 清除火焰動畫 Timer
          this.destroyFireAnimation()
          console.log('GameScene shutdown: 火焰動畫 Timer 已清除')

        // 銷毀自訂游標
        if (this.customCursor) {
          this.customCursor.destroy();
          this.customCursor = null;
        }

        this.stopCurrentBubbleIdleAnimation(); // 場景關閉時停止泡泡待機動畫
      })

      // 在右上角新增設定按鈕
      const settingsButton = this.add.image(766, 26, 'btn_settings')
        .setOrigin(0.5)
        .setDisplaySize(31, 31)
        .setInteractive() // 高於 HUD (通常 Depth 會是 1~10，這裡設定 99 確保高於一般 HUD)

      settingsButton.on('pointerdown', () => {
        // Game Over 或顧客轉場期間不可開啟設定選單（會由 togglePause 處理）
        this.togglePause();
      });

      // 設定按鈕 Hover 效果
      settingsButton.on('pointerover', () => {
        if (this.customCursor) this.customCursor.setHoverState(true);
        // 如果有舊的 Tween 在播放，先停止並清除
        if (this.settingsButtonHoverTween) {
          this.settingsButtonHoverTween.stop();
          this.settingsButtonHoverTween = null;
        }
        this.settingsButtonHoverTween = this.tweens.add({
          targets: settingsButton,
          scaleX: 1.15,
          scaleY: 1.15,
          duration: 100,
          ease: 'Back.easeOut'
        });
      });
      settingsButton.on('pointerout', () => {
        if (this.customCursor) this.customCursor.setHoverState(false);
        // 如果有舊的 Tween 在播放，先停止並清除
        if (this.settingsButtonHoverTween) {
          this.settingsButtonHoverTween.stop();
          this.settingsButtonHoverTween = null;
        }
        this.settingsButtonHoverTween = this.tweens.add({
          targets: settingsButton,
          scaleX: 1.0,
          scaleY: 1.0,
          duration: 100,
          ease: 'Back.easeIn'
        });
      });

      this.settingsButton = settingsButton; // 儲存設定按鈕的引用，以便後續管理

      // 監聽 ESC 鍵的按下事件
      this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
      this.escKey.on('down', () => {
        this.togglePause();
      });
      
      this.events.once('destroy', () => {
        // 場景銷毀時完全清理
        if (this.bgmSound) {
          if (this.bgmSound.isPlaying) {
            this.bgmSound.stop()
          }
          this.bgmSound.destroy()
          this.bgmSound = null
        }
        console.log('GameScene destroy: bgm_game_normal 已完全移除')

         // 清除廚師動畫 Timer
         this.clearChefAnimationTimers()
         console.log('GameScene destroy: 廚師動畫 Timer 已完全清除')

          // 清除火焰動畫 Timer
          this.destroyFireAnimation()
          console.log('GameScene destroy: 火焰動畫 Timer 已完全清除')

        // 移除 ESC 鍵盤監聽，避免重新開始遊戲後累積多組鍵盤事件
        if (this.escKey) {
          this.escKey.destroy();
          this.escKey = null;
        }
        this.stopCurrentBubbleIdleAnimation(); // 場景銷毀時停止泡泡待機動畫
      })

     // M11-1A: 設定正式背景圖片
     const bgMain = this.add.sprite(400, 300, 'bg_main');
     bgMain.setDepth(-1); // 確保在所有其他元素之下

     const graphics = this.add.graphics()

    const statusTextStyle = {
      fontSize: '16px',
      fontFamily: '"Noto Sans TC", Arial, sans-serif',
      fontStyle: 'bold',
      strokeThickness: 1,
      stroke: '#221507'
    };

    // 狀態列圖示與文字
    const iconSize = 20; // 圖示固定尺寸 20x20
    const textY = 24; // 所有文字和圖示的垂直位置

    // 分數
    let scoreX = 20;
    const scoreIcon = this.add.image(scoreX, textY, 'icon_score').setOrigin(0, 0.5).setDisplaySize(iconSize, iconSize);
    scoreX += iconSize + 5;
    const scoreTitle = this.add.text(scoreX, textY, '分數', { ...statusTextStyle, color: '#FFF082' }).setOrigin(0, 0.5);
    scoreX += scoreTitle.width + 5;
    this.scoreText = this.add.text(scoreX, textY, '0', { ...statusTextStyle, color: '#FFFFFF' }).setOrigin(0, 0.5);

    // 時間
    let timerX = 200;
    const timerIcon = this.add.image(timerX, textY, 'icon_timer').setOrigin(0, 0.5).setDisplaySize(iconSize, iconSize);
    timerX += iconSize + 5;
    const timerTitle = this.add.text(timerX, textY, '時間', { ...statusTextStyle, color: '#FFF082' }).setOrigin(0, 0.5);
    timerX += timerTitle.width + 5;
    this.hudTimeText = this.add.text(timerX, textY, '00:00', { ...statusTextStyle, color: '#FFFFFF' }).setOrigin(0, 0.5);

    // 顧客
    let customerX = 400;
    const customerIcon = this.add.image(customerX, textY, 'icon_customer').setOrigin(0, 0.5).setDisplaySize(iconSize, iconSize);
    customerX += iconSize + 5;
    const customerTitle = this.add.text(customerX, textY, '顧客', { ...statusTextStyle, color: '#FFF082' }).setOrigin(0, 0.5);
    customerX += customerTitle.width + 5;
    this.customerCountText = this.add.text(customerX, textY, `0`, { ...statusTextStyle, color: '#FFFFFF' }).setOrigin(0, 0.5);

    // 階段
    let levelX = 580;
    const levelIcon = this.add.image(levelX, textY, 'icon_level').setOrigin(0, 0.5).setDisplaySize(iconSize, iconSize);
    levelX += iconSize + 5;
    const levelTitle = this.add.text(levelX, textY, '階段', { ...statusTextStyle, color: '#FFF082' }).setOrigin(0, 0.5);
    levelX += levelTitle.width + 5;
    this.levelText = this.add.text(levelX, textY, 'Lv1', { ...statusTextStyle, color: '#FFFFFF' }).setOrigin(0, 0.5);



    // this.add.text(10, 68, '泡泡區', { fontSize: '12px', color: '#4a90d9', fontFamily: 'Arial' }) // M11-4: 隱藏泡泡區文字

    // 失敗線（虛線紅線）
    const failGraphics = this.add.graphics()
    failGraphics.lineStyle(1, 0xff0000, 0.4)
    for (let x = 0; x < GAME_AREA_RIGHT; x += 10) {
      failGraphics.lineBetween(x, FAIL_LINE_Y, Math.min(x + 6, GAME_AREA_RIGHT), FAIL_LINE_Y)
    }



    // this.add.text(10, 528, '發射區', { fontSize: '12px', color: '#e74c3c', fontFamily: 'Arial' }) // M11-4: 隱藏發射區文字

    // 小廚師圖片 (M11-4)
    // 廚師圖像 (使用 Timer 控制的自訂動畫)
    const chefX = 210; // Original chefX
    const chefY = 525; // Original chefY
    this.chefSprite = this.add.image(chefX, chefY, 'chef_idle_01');
    this.chefSprite.setDisplaySize(90, 123); // Original display size
    this.chefSprite.setOrigin(0.5); // Original origin
    this.chefSprite.setDepth(1); // Original depth
    
    // 啟動廚師待機動畫邏輯
    this.startChefIdleAnimation();

     // 鍋子（發射器）圖片 - 改為火焰動畫版本 (M11-4)
     this.fireSprite = this.add.image(LAUNCHER_X, LAUNCHER_Y - 10, 'fire_01').setDisplaySize(112, 70).setOrigin(0.5).setDepth(1);
     
     // 啟動火焰動畫
     this.startFireAnimation();

    // 目前泡泡（鍋子正上方）
    this.currentBubbleX = LAUNCHER_X
    this.currentBubbleY = 520
    this.currentBubbleSprite = this.add.sprite(this.currentBubbleX, this.currentBubbleY, `bubble_${this.currentBubbleType}`).setOrigin(0.5).setDepth(10)
    this.currentBubbleSprite.setDisplaySize(BUBBLE_RADIUS * 2, BUBBLE_RADIUS * 2)
    this.currentBubbleLabel = this.add.text(this.currentBubbleX, this.currentBubbleY, '', {
      fontSize: '13px', color: '#ffffff', fontFamily: 'Noto Sans TC, Arial, sans-serif', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(10).setVisible(false) // 標籤隱藏
    this.updateCurrentBubble()
    this.startCurrentBubbleIdleAnimation(); // 啟動泡泡待機動畫

    // 下一顆泡泡（鍋子右側）
    this.nextBubbleX = 420
    this.nextBubbleY = 545
    this.nextBubbleSprite = this.add.sprite(this.nextBubbleX, this.nextBubbleY, `bubble_${this.nextBubbleType}`).setOrigin(0.5).setDepth(10)
    this.nextBubbleSprite.setDisplaySize(BUBBLE_RADIUS * 2 * 0.9, BUBBLE_RADIUS * 2 * 0.9)
    this.nextBubbleLabel = this.add.text(this.nextBubbleX, this.nextBubbleY, '', {
      fontSize: '11px', color: '#ffffff', fontFamily: 'Noto Sans TC, Arial, sans-serif', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(10).setVisible(false) // 標籤隱藏
    this.updateNextBubble()

    // 下一顆泡泡提示文字
    this.swapHintText = this.add.text(this.nextBubbleX, this.nextBubbleY + 30, '按 X 交換', {
      fontSize: '12px', color: '#81FF00', fontFamily: 'Noto Sans TC, Arial, sans-serif', stroke: '#221507', strokeThickness: 1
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
           this.startCurrentBubbleIdleAnimation(); // 泡泡交換後啟動待機動畫
         }
       })

    this.customerImageContainer = this.add.container(695, 97)

    this.customerNameText = this.add.text(700, 215, '', {
      fontSize: '18px', color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5).setVisible(false)

    this.customerTimerText = this.add.text(630, 97, '30 秒', {
      fontSize: '20px', color: '#FF5138', fontFamily: 'Noto Sans TC, Arial, sans-serif', fontStyle: 'bold', stroke: '#1F1902', strokeThickness: 1
    }).setOrigin(0.5).setText(`${this.customerTimer} 秒`)

    // 初始化顧客倒數計時器
    this.initCustomerTimer()

    // 情緒圖示
    const emotionX = 759
    const emotionY = 87

    if (this.textures.exists('emotion_happy')) {
      this.emotionImage = this.add.image(emotionX, emotionY, 'emotion_happy').setDisplaySize(37, 37).setVisible(false)
      this.emotionText = null
    } else {
      this.emotionText = this.add.text(emotionX, emotionY, '', {
        fontSize: '24px'
      }).setOrigin(0.5)
      this.emotionImage = null
    }

    // 如果 emotionImage 存在，則套用動畫
    if (this.emotionImage) {
      this.tweens.add({
        targets: this.emotionImage,
        y: this.emotionImage.y - 4,
        duration: 800,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      })
    } else if (this.emotionText) {
      // 如果 emotionText 存在，則套用動畫
      this.tweens.add({
        targets: this.emotionText,
        y: this.emotionText.y - 4,
        duration: 800,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      })
    }



    this.completedDishIcons = []
    for (let i = 0; i < 5; i++) {
      const initialX = 617; // 第一張完成料理圖片的中心 X 座標
      const initialY = 151; // 第一張完成料理圖片的中心 Y 座標
      const spacingX = 38; // 圖片中心點水平間距

      const dx = initialX + i * spacingX;
      const dy = initialY;
      // 不再繪製圓框

      // 創建圖片佔位符，初始不可見
      const dishImage = this.add.image(dx, dy, 'dish_rice_egg') // 初始圖片不重要，會被替換
        .setOrigin(0.5)
        .setDepth(6)
        .setVisible(false);
      this.completedDishIcons.push(dishImage);
    }



    // this.add.text(700, 335, '點餐任務', {
    //   fontSize: '12px', color: '#f39c12', fontFamily: 'Arial'
    // }).setOrigin(0.5)
    // M11-3B: 顯示點餐任務標題圖片
    this.add.image(685, 240, 'ui_order_title').setDisplaySize(140, 37).setDepth(6);

    this.taskCards = [] // 儲存任務卡相關的物件
    const cardWidth = 185
    const cardHeight = 56
    const cardGap = 10 // 修改為 10px 的間隔
    const cardStartX = 687 // 第一張任務卡中心點 X
    const cardStartY = 294 // 第一張任務卡中心點 Y

    for (let i = 0; i < 5; i++) {
      const cardY = cardStartY + i * (cardHeight + cardGap) // 調整 Y 座標計算方式
      
      // M11-4: 任務卡背景圖
      const cardBg = this.add.image(cardStartX, cardY, 'ui_order_card')
        .setDisplaySize(cardWidth, cardHeight)
        .setDepth(6)
        .setVisible(false)

      // 容器，用於包裝食材圖片、加號、料理名稱、完成份數，方便整體置中
      const contentContainer = this.add.container(cardStartX, cardY)
        .setDepth(7)
        .setVisible(false)
      
      const textStartX = -cardWidth / 2 + 10; // 料理名稱與食材圖片的左側起始點

      // 食材圖片群組
      const ingredientGroup = this.add.container(textStartX, -10) // 相對於 contentContainer 的偏移，整體向上移動 10px

      // 料理名稱
      const nameText = this.add.text(textStartX + 3, 15, '', { // 相對於 contentContainer 的偏移
        fontSize: '14px', color: '#46260a', fontFamily: '"Noto Sans TC", Arial, sans-serif', fontStyle: 'bold', align: 'left'
      }).setOrigin(0, 0.5)

      // 進度計數
      const countText = this.add.text(cardWidth / 2 - 15, 15, '', { // 相對於 contentContainer 的偏移，靠右對齊
        fontSize: '14px', color: '#46260a', fontFamily: '"Noto Sans TC", Arial, sans-serif', fontStyle: 'bold'
      }).setOrigin(1, 0.5) // 右中對齊

       contentContainer.add([ingredientGroup, nameText, countText])
       
       this.taskCards.push({
         cardBg: cardBg,
         contentContainer: contentContainer,
         ingredientGroup: ingredientGroup,
         nameText: nameText,
         countText: countText,
         doneStamp: null // 初始化完成印章引用為 null
       })
     }

     // ========== 初始化任務資料 ==========
     this.initOrders()

    // 更新任務卡顯示
    this.updateTaskCards()

    // ========== 初始化顧客 ==========
    this.initCustomer()

      // ========== 初始化泡泡盤面 ==========
      this.initGrid()

       // 初始化本局時間計時器
       this.initPlayTimer()

      // 顯示第一位顧客到達的通知
      this.time.delayedCall(500, () => {
        this.showCustomerNotification('arrival')
      })

      // 初始化 HUD 階段顯示
      this.updateLevelHUD();
    }

    // ===== 暫停功能相關函數 =====

    // 切換遊戲暫停/恢復狀態
    togglePause() {
      // 如果遊戲已經 Game Over 或顧客轉場中，則不允許暫停/恢復
      if (this.isGameOver || this.isCustomerTransitioning) {
        return;
      }

      if (this.isPaused) {
        this.resumeGame();
      } else {
        this.pauseGame();
      }
    }

    // 暫停遊戲並顯示暫停菜單
    pauseGame() {
      // 檢查是否已經暫停
      if (this.isPaused) {
        return
      }

      // 設定暫停狀態
      this.isPaused = true

      // 隱藏並禁用設定按鈕
      if (this.settingsButton) {
        this.settingsButton.setVisible(false)
        this.settingsButton.disableInteractive()
      }
       // 暫停計時器
       if (this.customerTimerEvent) {
         this.customerTimerEvent.paused = true
       }
       if (this.playTimerEvent) {
         this.playTimerEvent.paused = true
       }
       // 暫停火焰動畫計時器
       if (this.fireAnimationTimer) {
         this.fireAnimationTimer.paused = true
       }

      // 暫停所有 Tween 動畫
      this.tweens.pauseAll()

      // 暫停背景音樂
      if (this.bgmSound && this.bgmSound.isPlaying) {
        this.bgmSound.pause()
      }

      // 禁止玩家操作
      this.canShoot = false
      this.canSwap = false

      // 建立暫停 UI
      this.createPauseUI()
    }

     // 建立暫停選單的完整視覺介面 (M12-6: 美術替換版本)
     createPauseUI() {
       // 檢查是否已經建立過
       if (this.pauseUI.length > 0) {
         return
       }

       // 元素 1：半透明黑色遮罩
       this.pauseOverlay = this.add.rectangle(400, 300, 800, 600, 0x000000, 0.7)
         .setOrigin(0.5)
         .setDepth(50)
         .setInteractive() // 阻止玩家點擊穿透
       this.pauseUI.push(this.pauseOverlay)

       // 元素 2：settings_board.png 背景 (362 x 472, 位置 X=400 Y=300)
       this.pauseMenuBg = this.add.image(400, 300, 'settings_board')
         .setOrigin(0.5)
         .setDepth(51)
         .setDisplaySize(362, 472)
       this.pauseUI.push(this.pauseMenuBg)

       // 初始化 pauseButtons 物件
       this.pauseButtons = {}

       // 元素 3：返回遊戲按鈕 (btn_settings_back_to_game.png, 261x74, X=400 Y=201)
       const resumeBtn = this.add.image(400, 201, 'btn_settings_back_to_game')
         .setOrigin(0.5)
         .setDepth(52)
         .setDisplaySize(261, 74)
         .setInteractive()
         .setScale(1)
       this.pauseUI.push(resumeBtn)
       this.pauseButtons.resume = resumeBtn

       // 元素 4：重新開始按鈕 (btn_settings_restart.png, 261x74, X=400 Y=288)
       const restartBtn = this.add.image(400, 288, 'btn_settings_restart')
         .setOrigin(0.5)
         .setDepth(52)
         .setDisplaySize(261, 74)
         .setInteractive()
         .setScale(1)
       this.pauseUI.push(restartBtn)
       this.pauseButtons.restart = restartBtn

       // 元素 5：返回首頁按鈕 (btn_settings_back_to_home.png, 261x74, X=400 Y=374)
       const homeBtn = this.add.image(400, 374, 'btn_settings_back_to_home')
         .setOrigin(0.5)
         .setDepth(52)
         .setDisplaySize(261, 74)
         .setInteractive()
         .setScale(1)
       this.pauseUI.push(homeBtn)
       this.pauseButtons.home = homeBtn

       // 音樂開關按鈕 (btn_music_on/off.png, 70x70, X=357 Y=458)
       this.musicButton = this.add.image(357, 458, this.isMusicOn ? 'btn_music_on' : 'btn_music_off')
         .setOrigin(0.5)
         .setDepth(52)
         .setDisplaySize(70, 70)
         .setInteractive()
         .setScale(1)
       this.pauseUI.push(this.musicButton)

       // 音效開關按鈕 (btn_sound_on/off.png, 70x70, X=443 Y=458)
       this.soundButton = this.add.image(443, 458, this.isSoundOn ? 'btn_sound_on' : 'btn_sound_off')
         .setOrigin(0.5)
         .setDepth(52)
         .setDisplaySize(70, 70)
         .setInteractive()
         .setScale(1)
       this.pauseUI.push(this.soundButton)

       // 為所有暫停選單按鈕設定互動效果（Hover 動畫、游標狀態、按下縮小）
       const pauseInteractiveElements = [
         resumeBtn,
         restartBtn,
         homeBtn,
         this.musicButton,
         this.soundButton
       ]

       // 綁定按鈕功能事件
       resumeBtn.on('pointerdown', () => this.resumeGame());
       restartBtn.on('pointerdown', () => this.restartGame());
       homeBtn.on('pointerdown', () => this.backToStartScene());
       this.musicButton.on('pointerdown', () => this.toggleMusic());
       this.soundButton.on('pointerdown', () => this.toggleSound());

       // 為所有按鈕設定 Hover 動畫和游標狀態
       pauseInteractiveElements.forEach(element => {
          // Hover 進入：放大至 1.08，透明度 1，約 120ms
          element.on('pointerover', () => {
            if (this.customCursor) this.customCursor.setHoverState(true)
            // 停止舊的 Tween
            this.tweens.killTweensOf(element)
            this.tweens.add({
              targets: element,
              scale: 1.08,
              duration: 120,
              ease: 'Back.easeOut'
            })
          })

          // Hover 移出：恢復至 scale 1，約 120ms
          element.on('pointerout', () => {
            if (this.customCursor) this.customCursor.setHoverState(false)
            // 停止舊的 Tween
            this.tweens.killTweensOf(element)
            this.tweens.add({
              targets: element,
              scale: 1,
              duration: 120,
              ease: 'Back.easeOut'
            })
          })

          // 按下時縮小至 0.95
          element.on('pointerdown', () => {
            // 停止舊的 Tween
            this.tweens.killTweensOf(element)
            this.tweens.add({
              targets: element,
              scale: 0.95,
              duration: 80,
              ease: 'Back.easeIn'
            })
          })
       })
     }

    // 恢復遊戲
    resumeGame() {
      // 檢查是否未暫停
      if (!this.isPaused) {
        return
      }

      // 設定為非暫停狀態
      this.isPaused = false

      // 恢復背景音樂，僅在 isMusicOn 為 true 時處理
      if (this.isMusicOn && this.bgmSound) {
        if (this.bgmSound.isPaused === true) {
          this.bgmSound.resume();
        } else if (this.bgmSound.isPlaying === false) {
          this.bgmSound.play();
        }
      }

      // 顯示並啟用設定按鈕
      if (this.settingsButton) {
        this.settingsButton.setVisible(true)
        this.settingsButton.setInteractive()
      }
      // 銷毀暫停 UI
      this.destroyPauseUI()

       // 恢復計時器
       if (this.customerTimerEvent) {
         this.customerTimerEvent.paused = false
       }
       if (this.playTimerEvent) {
         this.playTimerEvent.paused = false
       }
       // 恢復火焰動畫計時器
       if (this.fireAnimationTimer) {
         this.fireAnimationTimer.paused = false
       }

      // 恢復所有 Tween 動畫
      this.tweens.resumeAll()

      // 恢復背景音樂

      // 允許玩家操作
      this.canShoot = true
      this.canSwap = true
    }

    // 完全重新開始遊戲
    restartGame() {
      // 設定為非暫停狀態
      this.isPaused = false

      // 停止並完全清除所有計時器
      if (this.customerTimerEvent) {
        this.customerTimerEvent.remove()
        this.customerTimerEvent = null
      }
      if (this.playTimerEvent) {
        this.playTimerEvent.remove()
        this.playTimerEvent = null
      }

      // 停止並殺死所有 Tween 動畫
      this.tweens.killAll()
      this.stopCurrentBubbleIdleAnimation(); // 重啟遊戲時停止泡泡待機動畫

      // 停止所有音效並銷毀背景音樂
      this.sound.stopAll()
      if (this.bgmSound) {
        this.bgmSound.destroy()
        this.bgmSound = null
      }

      // 銷毀暫停 UI
      this.destroyPauseUI()

      // 重新啟動場景
      this.scene.restart()
    }

    // 完全清除遊戲並返回首頁
    backToStartScene() {
      // 設定為非暫停狀態
      this.isPaused = false

      // 停止並完全清除所有計時器
      if (this.customerTimerEvent) {
        this.customerTimerEvent.remove()
        this.customerTimerEvent = null
      }
      if (this.playTimerEvent) {
        this.playTimerEvent.remove()
        this.playTimerEvent = null
      }

      // 停止並殺死所有 Tween 動畫
      this.tweens.killAll()
      this.stopCurrentBubbleIdleAnimation(); // 返回首頁時停止泡泡待機動畫

      // 停止所有音效並銷毀背景音樂
      this.sound.stopAll()
      if (this.bgmSound) {
        this.bgmSound.destroy()
        this.bgmSound = null
      }

      // 銷毀暫停 UI
      this.destroyPauseUI()

      // 停止當前場景後啟動首頁場景
      this.scene.stop()
      this.scene.start('StartScene')
    }

    // 完全銷毀暫停菜單的所有 UI 元素
    destroyPauseUI() {
      // 檢查 pauseUI 陣列是否包含元素
       if (this.pauseUI.length > 0) {
         // 使用反向迴圈，確保在移除元素時不會影響到迭代
         for (let i = this.pauseUI.length - 1; i >= 0; i--) {
           const element = this.pauseUI[i];
           if (element) {
             // 移除事件監聽器（假設是互動式物件）
             if (element.removeInteractive) {
               element.removeInteractive();
             }
             // 對於按鈕文字或圖形，可能需要額外移除其上的 pointerdown 監聽器
             // 這裡假設所有在 pauseUI 中的元素都是 Phaser.GameObjects.GameObject 的子類別，並且可能帶有互動性
             // 如果 element 是一個容器，可能需要遍歷其子元素
             
             element.destroy(); // 銷毀物件
           }
         }
         this.pauseUI = []; // 清空陣列
       }

      // 重設所有相關參考
      this.pauseOverlay = null
      this.pauseMenuBg = null
      this.pauseButtons = {}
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
    globalGridOffsetX = GAME_AREA_LEFT + (GAME_AREA_RIGHT - GAME_AREA_LEFT - maxRowWidth) / 2

    // 根據需求生成初始盤面
    // 偶數列（0, 2, 4...）: 15 顆泡泡
    // 奇數列（1, 3, 5...）: 14 顆泡泡
    for (let row = 0; row < 5; row++) { // 初始化前 5 行
      this.grid[row] = [];
      // 使用 maxColsForRow 決定每行的泡泡數量
      const numCols = maxColsForRow(row, this.currentTopRowOffsetDirection);

      for (let col = 0; col < numCols; col++) {
        // 確保在遊戲區上下邊界內
        const worldY = hexToWorld(col, row, this.currentTopRowOffsetDirection).y
        if (worldY + BUBBLE_RADIUS > GAME_AREA_BOTTOM) {
          this.grid[row][col] = null
          continue
        }

        const type = randomType()
        const bubble = this.createGridBubble(col, row, type, this.currentTopRowOffsetDirection)
        this.grid[row][col] = bubble
      }
    }
  }

  // ===== 初始化任務資料 =====
    initOrders(playAnimation = true) {
     // 清除舊的任務卡容器、位置和狀態
     this.taskCardContainers.forEach(container => container.destroy());
     this.taskCardContainers = [];
     this.taskCardOriginalPositions = [];
     this.taskCardDoneStatus = [];
     
     // 清理舊的 doneStamp 引用
     this.taskCards.forEach(card => {
       if (card.doneStamp) {
         card.doneStamp = null;
       }
     });

    let numOrders = 0;
    const customerNumber = this.customerCount + 1; // 從 1 開始計算顧客數

    if (customerNumber >= 1 && customerNumber <= 10) {
      numOrders = 1; // 第 1～10 位顧客：固定 1 張任務
    } else if (customerNumber >= 11 && customerNumber <= 20) {
      numOrders = Phaser.Math.Between(1, 2); // 第 11～20 位顧客：隨機 1～2 張任務
    } else if (customerNumber >= 21 && customerNumber <= 30) {
      numOrders = Phaser.Math.Between(2, 3); // 第 21～30 位顧客：隨機 2～3 張任務
    } else if (customerNumber >= 31 && customerNumber <= 40) {
      numOrders = Phaser.Math.Between(2, 4); // 第 31～40 位顧客：隨機 2～4 張任務
    } else if (customerNumber >= 41) {
      numOrders = Phaser.Math.Between(2, 5); // 第 41 位顧客起：隨機 2～5 張任務
    }

     let availableRecipes = RECIPES_BASIC.slice();
     let selectedRecipes = [];
     let numAdvanced = 0;

     if (customerNumber >= 26) {
       // 第 16 位顧客開始，可同時從 RECIPES_BASIC 與 RECIPES_ADVANCED 抽取任務
       availableRecipes = availableRecipes.concat(RECIPES_ADVANCED.slice());

       // 計算允許的進階料理數量上限
       let maxAllowedAdvanced = 0;
       if (numOrders >= 2) {
         maxAllowedAdvanced = Math.floor(numOrders / 2);
       }
       
       // 實際進階料理數量在 1 到上限之間隨機決定，不必每次都抽滿。
       // 如果 maxAllowedAdvanced 為 0，則 numAdvanced 也為 0。
       if (maxAllowedAdvanced > 0) {
         numAdvanced = Phaser.Math.Between(0, maxAllowedAdvanced);
       }
       
       // 每位顧客至少保留 1 道 RECIPES_BASIC
       // 如果 numOrders 等於 numAdvanced，確保至少保留一個 RECIPES_BASIC。
       if (numOrders > 0 && numAdvanced === numOrders) {
         numAdvanced = numOrders - 1;
       }

       // 同一位顧客不可抽到重複料理或重複 id。
       // 為了實現去重和類型限制，我們需要更複雜的抽取邏輯。
       let basicRecipesPool = RECIPES_BASIC.slice();
       let advancedRecipesPool = RECIPES_ADVANCED.slice();
       let tempSelectedRecipes = [];

       // 確保至少保留 1 道 RECIPES_BASIC
       // 先抽取一個基礎料理
       if (numOrders > 0 && basicRecipesPool.length > 0) {
         const basicRecipe = Phaser.Utils.Array.RemoveRandomElement(basicRecipesPool);
         tempSelectedRecipes.push(basicRecipe);
       }
       
       // 抽取進階料理
       for (let i = 0; i < numAdvanced && advancedRecipesPool.length > 0; i++) {
         const advancedRecipe = Phaser.Utils.Array.RemoveRandomElement(advancedRecipesPool);
         // 確保不重複
         if (!tempSelectedRecipes.some(r => r.id === advancedRecipe.id)) {
           tempSelectedRecipes.push(advancedRecipe);
         } else {
           // 如果重複，則嘗試再抽一個，但不無限循環
           i--;
         }
       }

       // 補足剩餘的任務，從基礎料理池抽取
       while (tempSelectedRecipes.length < numOrders && basicRecipesPool.length > 0) {
         const basicRecipe = Phaser.Utils.Array.RemoveRandomElement(basicRecipesPool);
         if (!tempSelectedRecipes.some(r => r.id === basicRecipe.id)) {
           tempSelectedRecipes.push(basicRecipe);
         }
       }

       selectedRecipes = tempSelectedRecipes;

     } else {
       // 第 1～15 位顧客：只能從 RECIPES_BASIC 抽取任務
       // 從 RECIPES_BASIC 中隨機選出 numOrders 道不同料理
       let basicRecipesPool = RECIPES_BASIC.slice();
       while (selectedRecipes.length < numOrders && basicRecipesPool.length > 0) {
         const recipe = Phaser.Utils.Array.RemoveRandomElement(basicRecipesPool);
         selectedRecipes.push(recipe);
       }
     }

     this.currentOrders = selectedRecipes.map(recipe => ({
       id: recipe.id,
       name: recipe.name,
       ingredients: recipe.ingredients,
       image: recipe.image,
       required: 0, // 初始設定為 0，稍後依顧客階段設定實際需求份數
       progress: 0
     }));


       let totalRequiredAmount = 0; // 本次顧客的「總需求份數」
       
       if (customerNumber >= 1 && customerNumber <= 20) {
         totalRequiredAmount = this.currentOrders.length; // 每張任務固定 1 份，總份數即為任務數量
       } else if (customerNumber >= 21 && customerNumber <= 30) {
         totalRequiredAmount = Phaser.Math.Between(2, 3); // 總需求隨機 2～3 份
         totalRequiredAmount = Math.max(totalRequiredAmount, this.currentOrders.length); // 但不得低於任務張數
       } else if (customerNumber >= 31 && customerNumber <= 40) {
         totalRequiredAmount = Phaser.Math.Between(2, 4); // 總需求隨機 2～4 份
         totalRequiredAmount = Math.max(totalRequiredAmount, this.currentOrders.length); // 但不得低於任務張數
         } else if (customerNumber >= 41) {
           let minAmount, maxAmount;
           switch (numOrders) {
             case 2:
               minAmount = 2;
               maxAmount = 3;
               break;
             case 3:
               minAmount = 3;
               maxAmount = 4;
               break;
             case 4:
               minAmount = 4;
               maxAmount = 6;
               break;
             case 5:
               minAmount = 5;
               maxAmount = 8;
               break;
             default:
               // 如果 numOrders 不是 2-5 之間的數，則預設為任務數量到任務數量 + 3
               minAmount = numOrders;
               maxAmount = numOrders + 3;
               break;
           }
           totalRequiredAmount = Phaser.Math.Between(minAmount, maxAmount);
         }
       
       // 分配規則
       let assignedCounts = new Array(this.currentOrders.length).fill(1); // 每張任務至少 1 份
       let currentTotalAssigned = this.currentOrders.length;
       
       // 將剩餘份數隨機分配到不同任務
       let remainingAmount = totalRequiredAmount - currentTotalAssigned;
       
       // 處理特殊規則：最多只有一張任務可以是 3 份，其餘最多 2 份
       let allowThreePortions = (customerNumber >= 31); // 第 31 位開始允許一張 3 份
       let threePortionAssigned = false;
       
       while (remainingAmount > 0) {
         const potentialIncreaseIndexes = [];
         for (let i = 0; i < assignedCounts.length; i++) {
           // 如果允許 3 份且還沒分配過 3 份，則該任務可以到 3 份
           if (allowThreePortions && !threePortionAssigned && assignedCounts[i] < 3) {
             potentialIncreaseIndexes.push(i);
           } else if (assignedCounts[i] < 2) { // 否則最多到 2 份
             potentialIncreaseIndexes.push(i);
           }
         }
         
         if (potentialIncreaseIndexes.length === 0) {
           break; // 如果沒有任務可以再增加份數，停止分配
         }
         
         const indexToIncrease = Phaser.Utils.Array.GetRandom(potentialIncreaseIndexes);
         
         if (allowThreePortions && !threePortionAssigned && assignedCounts[indexToIncrease] === 2) {
           assignedCounts[indexToIncrease]++;
           threePortionAssigned = true;
         } else if (assignedCounts[indexToIncrease] < 2) {
           assignedCounts[indexToIncrease]++;
         } else {
           // 如果已經達到上限（2份或已有一張3份），則不增加
           // 這種情況不應該發生，因為我們已經在 potentialIncreaseIndexes 中過濾了
           // 但作為防呆措施可以留著
           break;
         }
         remainingAmount--;
       }
       
       // 將計算出的份數應用到 currentOrders
       for (let i = 0; i < this.currentOrders.length; i++) {
         this.currentOrders[i].required = assignedCounts[i];
       }
       
         this.completedDishes = []
         this.completedDishNames = [] // 清空已完成料理名稱

    // 清空舊的任務卡顯示物件
    this.taskCards.forEach(card => {
      card.cardBg.destroy();
      // card.contentContainer.destroy(); // contentContainer 現在由 taskCardContainers 管理
    });
    this.taskCards = [];

    // 在這裡處理任務卡的創建與動畫
    const cardWidth = 185;
    const cardHeight = 56;
    const cardGap = 10;
    const cardStartX = 687;
    const cardStartY = 294;

    for (let i = 0; i < numOrders; i++) { // 只創建 numOrders 數量的任務卡
      const cardY = cardStartY + i * (cardHeight + cardGap);

      // 儲存原始位置
      this.taskCardOriginalPositions.push({ x: cardStartX, y: cardY });

      // 任務卡背景圖
      const cardBg = this.add.image(0, 0, 'ui_order_card') // 相對於容器的座標
        .setDisplaySize(cardWidth, cardHeight)
        .setDepth(0); // 在容器內部的深度

      // 容器，用於包裝食材圖片、加號、料理名稱、完成份數，方便整體置中
      const contentContainer = this.add.container(cardStartX, cardY)
        .setDepth(6) // 容器的深度
        .setVisible(false); // 初始隱藏
      
      const textStartX = -cardWidth / 2 + 10;

      // 食材圖片群組
      const ingredientGroup = this.add.container(textStartX, -10); // 相對於 contentContainer 的偏移，整體向上移動 10px

      // 料理名稱
      const nameText = this.add.text(textStartX + 3, 15, '', { // 相對於 contentContainer 的偏移
        fontSize: '14px', color: '#46260a', fontFamily: '"Noto Sans TC", Arial, sans-serif', fontStyle: 'bold', align: 'left'
      }).setOrigin(0, 0.5);

      // 進度計數
      const countText = this.add.text(cardWidth / 2 - 15, 15, '', { // 相對於 contentContainer 的偏移，靠右對齊
        fontSize: '14px', color: '#46260a', fontFamily: '"Noto Sans TC", Arial, sans-serif', fontStyle: 'bold'
      }).setOrigin(1, 0.5); // 右中對齊

       contentContainer.add(cardBg); // 將背景加入容器
       contentContainer.add(ingredientGroup);
       contentContainer.add(nameText);
       contentContainer.add(countText);
       
       this.taskCards.push({
         cardBg: cardBg,
         contentContainer: contentContainer,
         ingredientGroup: ingredientGroup,
         nameText: nameText,
         countText: countText,
         doneStamp: null // 初始化完成印章引用為 null
       });
       this.taskCardContainers.push(contentContainer); // 儲存容器引用

      if (playAnimation) {
        // 設定初始動畫狀態
        contentContainer.x = cardStartX + 35; // 從右側 35px 處開始
        contentContainer.alpha = 0;
        contentContainer.setVisible(true);

        // 進場動畫
        this.tweens.add({
          targets: contentContainer,
          x: cardStartX,
          alpha: 1,
          duration: 250,
          ease: 'Cubic.easeOut',
          delay: i * 80,
          onComplete: () => {
            // 動畫結束後確保位置和透明度精準
            contentContainer.x = cardStartX;
            contentContainer.alpha = 1;
          }
        });
      } else {
        // 如果不播放動畫，則直接設定為可見
        contentContainer.setVisible(true);
      }
    }
  }

   // ===== 初始化顧客資料 =====
   initCustomer() {
    this.currentCustomer = Phaser.Utils.Array.GetRandom(CUSTOMERS)
    this.currentCustomer.rewardTriggered = false // 初始化獎勵觸發狀態
    this.updateCustomerImage(this.currentCustomer.id)
    this.customerNameText.setText(this.currentCustomer.name)
  }

  // ===== 新增分數 =====
   addScore(points) {
     this.score += points
     if (this.scoreText) this.scoreText.setText(this.score)
   }

   // ===== 顯示 Combo 文字動畫 =====
   showComboText(comboCount, bonusScore) {
     // 建立容器來容納 Combo 文字
     const container = this.add.container(290, 170)
     container.setDepth(1000) // 確保在最上層
     
     // 獲得既有的文字樣式配置
     const textStyle = {
       fontSize: '30px',
       fontFamily: 'Noto Sans TC',
       fontStyle: 'bold',
       color: '#f5b53f', // 金黃色
       stroke: '#221507',
       strokeThickness: 2
     }
     
     // 建立 Combo 文字
     const comboText = this.add.text(0, 0, `Combo x${comboCount}`, textStyle)
     comboText.setOrigin(0.5)
     container.add(comboText)
     
     // 建立 Bonus 分數文字
     const bonusText = this.add.text(0, 35, `Bonus +${bonusScore}`, textStyle)
     bonusText.setOrigin(0.5)
     container.add(bonusText)
     
     // 設定初始狀態
     container.setAlpha(0)
     container.setScale(0.8)
     
     // 建立動畫序列
     // Alpha: 0 → 1 → 0
     // Scale: 0.8 → 1.15 → 1.0
     // Y: +25px 向上漂浮
     // 總時間 800ms
     
     const tween1 = this.tweens.add({
       targets: container,
       alpha: { from: 0, to: 1 },
       scale: { from: 0.8, to: 1.15 },
       y: container.y - 25,
       duration: 400,
       ease: 'Cubic.easeOut'
     })
     
     const tween2 = this.tweens.add({
       targets: container,
       alpha: { from: 1, to: 0 },
       scale: { from: 1.15, to: 1.0 },
       duration: 400,
       delay: 600,
       ease: 'Cubic.easeIn',
       onComplete: () => {
         // 動畫結束後完全銷毀容器
         container.destroy()
       }
     })
   }

   // ===== 初始化顧客倒數計時器 =====
   initCustomerTimer() {
     // 停止上一位顧客可能殘留的警告音
     this.stopCountdownWarning();
     // 清除倒數文字動畫並恢復初始狀態
     this.clearCountdownTextAnimation();
     
     if (this.customerTimerEvent) {
       this.customerTimerEvent.remove(false)
     }
     this.customerTimer = 30
     this.hasPlayedCountdownWarning = false // 重設倒數警告音旗標
     this.customerTimerText.setText(`${this.customerTimer} 秒`)
     // 將文字縮放恢復為 1
     this.customerTimerText.setScale(1);
     // 將文字顏色恢復原本的 #FF5138
     this.customerTimerText.setColor('#FF5138');
     this.customerTimerEvent = this.time.addEvent({
       delay: 1000,
       callback: this.customerCountdown, 
       callbackScope: this,
       loop: true
     })
   }

  // ===== 顧客倒數計時 =====
   customerCountdown() {
     if (this.isGameOver || this.isCustomerTransitioning) return

     // 在倒數到 0 之前，先停止警告音和清理文字動畫
     if (this.customerTimer === 1) {
       this.stopCountdownWarning();
       this.clearCountdownTextAnimation();
     }

     this.customerTimer--
     this.customerTimerText.setText(`${this.customerTimer} 秒`)
     
     // 當顧客倒數剩餘 10～1 秒時，每次秒數更新都播放一次警告音
     if (this.customerTimer <= 10 && this.customerTimer >= 1) {
       // 停止上一個警告音（如果還在播放）
       this.stopCountdownWarning();
       // 播放警告音
       if (this.isSoundOn) {
         this.countdownWarningSound = this.sound.add('countdown_warning', { volume: 1 });
         this.countdownWarningSound.play();
       }

       // 倒數文字動態效果
       this.clearCountdownTextAnimation(); // 先停止前一個動畫，並恢復基本狀態
       this.customerTimerText.setColor('#FF0000'); // 脈衝開始時改成較亮紅色

       this.countdownTextTween = this.tweens.add({
         targets: this.customerTimerText,
         scaleX: 1.18,
         scaleY: 1.18,
         duration: 150, // 快速放大
         ease: 'Sine.easeOut',
         yoyo: true,
         onComplete: () => {
           this.customerTimerText.setColor('#FF5138'); // 動畫完成後恢復原本的顏色
           this.countdownTextTween = null; // 清除 Tween 引用
         }
       });
     }
     
     if (this.customerTimer <= 0) {
       this.customerTimerEvent.remove(false)
       // 在進入成功或失敗流程前，再次確保警告音和文字動畫已停止
       this.stopCountdownWarning();
       this.clearCountdownTextAnimation();

       const allTasksCompleted = this.currentOrders.every(order => order.progress >= order.required)
       if (!allTasksCompleted) {
         this.customerFail()
       } else {
         this.customerPass()
       }
     }
   }

     // ===== 顧客成功處理 =====
     customerPass() {
       // 立即停止目前倒數警告音，並清空警告音引用
       this.stopCountdownWarning();
       // 清除倒數文字動畫
       this.clearCountdownTextAnimation();
       
       console.log('進入 customerPass 函式')
       if (this.isCustomerTransitioning) return
       this.isCustomerTransitioning = true
       
       this.customerCount++
       this.customerCountText.setText(this.customerCount)
       this.updateLevelHUD(); // 更新 HUD 階段顯示
       this.setEmotion('happy')
     this.updateCustomerImage(this.currentCustomer.id, this.currentEmotion)

       // ===== 新增：Combo 系統 =====
       // Combo 計數 +1
       this.comboCount++
       
       // 計算額外 Combo 分數
       let comboBonus = 0
       if (this.comboCount === 2) {
         comboBonus = 100
       } else if (this.comboCount === 3) {
         comboBonus = 250
       } else if (this.comboCount === 4) {
         comboBonus = 450
       } else if (this.comboCount === 5) {
         comboBonus = 700
       } else if (this.comboCount === 6) {
         comboBonus = 1000
       } else if (this.comboCount >= 7) {
         comboBonus = 1000 + (this.comboCount - 6) * 400
       }
       
       // 加分並顯示 Combo 提示（只有 Combo >= 2 時）
       if (this.comboCount >= 2) {
         this.addScore(comboBonus)
         // 顯示 Combo 文字動畫
         this.showComboText(this.comboCount, comboBonus)
       }

       // 觸發顧客成功獎勵
       if (this.currentCustomer) {
         this.triggerReward(this.currentCustomer.rewardType)
       }

       // 顯示成功通知訊息


       // 在通知消失後進行轉換（通知總時間：250ms淡入 + 1350ms停留 + 250ms淡出 = 1850ms）
       this.time.delayedCall(2100, () => {
         // 延遲約 0.3 秒播放顧客成功音效
         this.time.delayedCall(300, () => {
           this.playSfx('customer_success', { volume: 1 })
         })
         
         this.resetCustomerAndOrders()
         this.isCustomerTransitioning = false
         
         // 顯示下一位顧客到達的通知
         this.time.delayedCall(300, () => {
           this.showCustomerNotification('arrival')
         })
       }, [], this)
     }

    // ===== 顧客失敗處理 =====
     customerFail() {
       // 立即停止目前倒數警告音，並清空警告音引用
       this.stopCountdownWarning();
       // 清除倒數文字動畫
       this.clearCountdownTextAnimation();
       
       if (this.isCustomerTransitioning) return
       this.isCustomerTransitioning = true

       // ===== 新增：Combo 系統 - 失敗時歸零 =====
       this.comboCount = 0

       this.customerCount++
       this.customerCountText.setText(this.customerCount)
       this.updateLevelHUD(); // 更新 HUD 階段顯示

       // 隨機決定懲罰類型（冷凍或燒焦），但要先決定，再播放音效
       const shouldFreeze = Math.random() < 0.5

       // 隨機顯示對應情緒
       const emotion = shouldFreeze ? 'sad' : 'angry'
       this.setEmotion(emotion)
       this.updateCustomerImage(this.currentCustomer.id, emotion) // 更新右上角顧客立繪

       // 顯示對應的失敗通知訊息
       const notificationType = shouldFreeze ? 'sad' : 'angry'
       this.showCustomerNotification(notificationType)

       // 在通知消失後進行轉換（通知總時間：250ms淡入 + 1350ms停留 + 250ms淡出 = 1850ms）
       this.time.delayedCall(2100, () => {
         // 重設本次顧客失敗音旗標
         this.hasPlayedCurrentCustomerFailSound = false

         if (shouldFreeze) {
           // 冷凍事件
           const normalBubbles = []
           for (let r = 0; r < this.grid.length; r++) {
             if (!this.grid[r]) continue
             for (let c = 0; c < this.grid[r].length; c++) {
               const bubble = this.grid[r][c]
               if (bubble && !bubble.frozen && !bubble.burned) {
                 normalBubbles.push(bubble)
               }
             }
           }

           Phaser.Utils.Array.Shuffle(normalBubbles)
           const bubblesToFreeze = normalBubbles.slice(0, Math.min(5, normalBubbles.length))

           for (const bubble of bubblesToFreeze) {
             bubble.frozen = true
             bubble.burned = false
             this.updateBubbleAppearance(bubble)
             this.playBubbleShakeAnimation(bubble, 3, 350) // 冷凍抖動
           }

           // 播放冷凍懲罰音效：先播放 customer_fail_sad，約 0.3 秒後播放 freeze
           if (!this.hasPlayedCurrentCustomerFailSound && bubblesToFreeze.length > 0) {
             this.hasPlayedCurrentCustomerFailSound = true
             this.playSfx('customer_fail_sad', { volume: 1 })
             this.time.delayedCall(300, () => {
               this.playSfx('freeze', { volume: 1 })
             })
           }
         } else {
           // 燒焦事件
           const normalBubbles = []
           for (let r = 0; r < this.grid.length; r++) {
             if (!this.grid[r]) continue
             for (let c = 0; c < this.grid[r].length; c++) {
               const bubble = this.grid[r][c]
               if (bubble && !bubble.frozen && !bubble.burned) {
                 normalBubbles.push(bubble)
               }
             }
           }

           Phaser.Utils.Array.Shuffle(normalBubbles)
           const bubblesToBurn = normalBubbles.slice(0, Math.min(5, normalBubbles.length))

           for (const bubble of bubblesToBurn) {
             bubble.burned = true
             bubble.frozen = false
             this.updateBubbleAppearance(bubble)
             this.playBubbleShakeAnimation(bubble, 3, 350) // 燒焦抖動
           }

           // 播放燒焦懲罰音效：先播放 customer_fail_angry，約 0.3 秒後播放 burn
           if (!this.hasPlayedCurrentCustomerFailSound && bubblesToBurn.length > 0) {
             this.hasPlayedCurrentCustomerFailSound = true
             this.playSfx('customer_fail_angry', { volume: 1 })
             this.time.delayedCall(300, () => {
               this.playSfx('burn', { volume: 1 })
             })
           }
         }

         this.resetCustomerAndOrders()
         this.isCustomerTransitioning = false

         // 顯示下一位顧客到達的通知
         this.time.delayedCall(300, () => {
           this.showCustomerNotification('arrival')
         })
       }, [], this)
     }

  // ===== 更新泡泡外觀（統一處理冷凍和燒焦）=====
  updateBubbleAppearance(bubble) {
    if (!bubble || !bubble.sprite) return;

    // 確保沒有任何 tint
    bubble.sprite.setTint(0xffffff); // 白色，無染色

    // 處理冷凍覆蓋圖片
    if (bubble.frozen) {
        if (!bubble.frozenOverlay) {
            bubble.frozenOverlay = this.add.sprite(bubble.sprite.x, bubble.sprite.y, 'bubble_frozen_overlay');
            bubble.frozenOverlay.setDisplaySize(BUBBLE_RADIUS * 2, BUBBLE_RADIUS * 2);
            bubble.frozenOverlay.setOrigin(0.5);
            bubble.frozenOverlay.setDepth(bubble.sprite.depth + 1); // 確保在泡泡上方
        }
        bubble.frozenOverlay.setVisible(true);
        if (bubble.burnedOverlay) bubble.burnedOverlay.setVisible(false); // 冷凍和燒焦不可同時顯示
    } else {
        if (bubble.frozenOverlay) bubble.frozenOverlay.setVisible(false);
    }

    // 處理燒焦覆蓋圖片
    if (bubble.burned) {
        if (!bubble.burnedOverlay) {
            bubble.burnedOverlay = this.add.sprite(bubble.sprite.x, bubble.sprite.y, 'bubble_burned_overlay');
            bubble.burnedOverlay.setDisplaySize(BUBBLE_RADIUS * 2, BUBBLE_RADIUS * 2);
            bubble.burnedOverlay.setOrigin(0.5);
            bubble.burnedOverlay.setDepth(bubble.sprite.depth + 1); // 確保在泡泡上方
        }
        bubble.burnedOverlay.setVisible(true);
        if (bubble.frozenOverlay) bubble.frozenOverlay.setVisible(false); // 冷凍和燒焦不可同時顯示
    } else {
        if (bubble.burnedOverlay) bubble.burnedOverlay.setVisible(false);
    }

    // 主動同步狀態圖片位置
    this.syncBubbleOverlayPosition(bubble);
  }



  // ===== 重設顧客與訂單 =====
  resetCustomerAndOrders() {
    console.log('進入 resetCustomerAndOrders 函式');

    // 設置過渡狀態為 true，阻止遊戲操作
    this.isCustomerTransitioning = true;

    // 清空情緒區並重設為正常
    if (this.emotionImage) {
      this.emotionImage.setVisible(false);
    }
    this.currentEmotion = 'happy'; // 內部狀態設為 happy

    // 停止顧客計時器
    if (this.customerTimerEvent) {
      this.customerTimerEvent.remove(false);
    }

    // 停止倒數警告音和清理文字動畫
    this.stopCountdownWarning();
    this.clearCountdownTextAnimation();

    // 檢查是否有任務卡需要離場動畫
    const activeCardCount = this.taskCardContainers.filter(container => container.visible).length;

    if (activeCardCount > 0) {
      let completedAnimations = 0;
      this.taskCardContainers.forEach((container, index) => {
        if (container.visible) {
          this.tweens.add({
            targets: container,
            x: container.x - 35, // 往左滑出 35px
            alpha: 0, // 淡出
            duration: 200, // 動畫 200ms
            ease: 'Cubic.easeOut',
            delay: index * 60, // 每張間隔 60ms
             onComplete: () => {
               container.setVisible(false);
               completedAnimations++;
               if (completedAnimations === activeCardCount) {
                 // 所有卡片離場後，才重設顧客與任務資料
                 this.performCustomerAndOrderReset();
               }
             }
           });
         }
       });
     } else {
       // 如果沒有活躍的卡片，直接重設
       this.performCustomerAndOrderReset();
     }
    }

    // ===== 廚師待機動畫 (Timer 控制) =====
    startChefIdleAnimation() {
      // 清除舊 Timer
      if (this.chefAnimationTimer) {
        this.chefAnimationTimer.remove();
        this.chefAnimationTimer = null;
      }

      // 動畫序列定義
      // 播放順序: 01 → 02 → 03 → 04 → 停留3秒 → 03 → 02 → 01 → 停留3秒 → 重複
      const animationSequence = [
        { texture: 'chef_idle_01', duration: 75 },
        { texture: 'chef_idle_02', duration: 75 },
        { texture: 'chef_idle_03', duration: 75 },
        { texture: 'chef_idle_04', duration: 75 },
        { texture: 'chef_idle_04', duration: 1500 }, // 停留 1.5 秒
        { texture: 'chef_idle_03', duration: 75 },
        { texture: 'chef_idle_02', duration: 75 },
        { texture: 'chef_idle_01', duration: 75 },
        { texture: 'chef_idle_01', duration: 1500 }  // 停留 1.5 秒
      ];

      let currentFrameIndex = 0;

      const playNextFrame = () => {
        if (!this.chefSprite || !this.chefSprite.active) {
          return; // 如果 sprite 已銷毀或不活躍，停止動畫
        }

        const frameData = animationSequence[currentFrameIndex];
        this.chefSprite.setTexture(frameData.texture);

        currentFrameIndex = (currentFrameIndex + 1) % animationSequence.length;

        this.chefAnimationTimer = this.time.delayedCall(frameData.duration, playNextFrame);
      };

      // 啟動第一幀
      playNextFrame();
    }

     // ===== 清除廚師動畫所有計時器 =====
     clearChefAnimationTimers() {
       if (this.chefAnimationTimer) {
         this.chefAnimationTimer.remove();
         this.chefAnimationTimer = null;
       }
       if (this.chefSprite) {
         this.chefSprite.destroy(); // 完全銷毀 Sprite
         this.chefSprite = null; // 清空引用
       }
     }

     // ===== 火焰動畫系統 =====
      // 啟動火焰動畫
      startFireAnimation() {
        // 如果 fireAnimationTimer 存在，移除舊的 Timer
        if (this.fireAnimationTimer) {
          this.fireAnimationTimer.remove();
          this.fireAnimationTimer = null;
        }

        // 重設當前幀索引
        this.currentFireFrameIndex = 0;

        const playNextFrame = () => {
          if (!this.fireSprite || !this.fireSprite.active) {
            return; // 如果 sprite 已銷毀或不活躍，停止動畫
          }

          const frameData = this.fireAnimationSequence[this.currentFireFrameIndex];
          this.fireSprite.setTexture(frameData.texture);

          this.currentFireFrameIndex = (this.currentFireFrameIndex + 1) % this.fireAnimationSequence.length;

          this.fireAnimationTimer = this.time.delayedCall(frameData.duration, playNextFrame);
        };

        // 啟動第一幀
        playNextFrame();
      }

     // 停止火焰動畫
     stopFireAnimation() {
       if (this.fireAnimationTimer) {
         this.fireAnimationTimer.remove();
         this.fireAnimationTimer = null;
       }
       // 重置為 fire_01
       if (this.fireSprite && this.fireSprite.active) {
         this.fireSprite.setTexture('fire_01');
       }
     }

      // ===== 清除火焰動畫所有計時器 (只清除 Timer，不銷毀 Sprite) =====
      clearFireAnimationTimers() {
        if (this.fireAnimationTimer) {
          this.fireAnimationTimer.remove();
          this.fireAnimationTimer = null;
        }
      }

      // ===== 銷毀火焰動畫相關資源 (停止 Timer 並銷毀 Sprite) =====
      destroyFireAnimation() {
        if (this.fireAnimationTimer) {
          this.fireAnimationTimer.remove();
          this.fireAnimationTimer = null;
        }
        if (this.fireSprite) {
          this.fireSprite.destroy();
          this.fireSprite = null;
        }
      }

  // 執行顧客和訂單的實際重設邏輯
  performCustomerAndOrderReset() {
    // 重新初始化顧客
    this.initCustomer();
    // 移除重複的 updateCustomerImage() 呼叫，因為 initCustomer() 內部已經會呼叫一次 normal 狀態的 updateCustomerImage()
    // 避免 happy 狀態立即覆蓋掉剛啟動的 normal 輪播
    // 重新初始化訂單，並播放進場動畫
    this.initOrders(true);
    this.updateTaskCards(); // 更新卡片內容
    // 清空已完成料理區
    this.completedDishNames = [];
    this.updateCompletedDishes();
    // 重設倒數計時
    this.initCustomerTimer();
    // 重設盤面清空獎勵狀態，為下一位顧客準備
    this.isBoardClearRewardTriggered = false;

    // 重設過渡狀態為 false
    this.isCustomerTransitioning = false;
  }



  // ===== 播放任務卡完成動畫 (單張) =====
  playTaskCardCompleteAnimation(cardIndex) {
    if (this.taskCardDoneStatus[cardIndex]) {
      return; // 如果已經播放過，則不再重複播放
    }

    const container = this.taskCardContainers[cardIndex];
    if (!container) return;

    const taskCardData = this.taskCards[cardIndex];
    
    // 檢查是否已經建立過完成印章，避免重複疊加
    if (taskCardData.doneStamp) {
      // 如果已存在，表示已經建立過，則不再建立
      this.taskCardDoneStatus[cardIndex] = true;
      return;
    }

    // 疊加完成印章 ui_order_done.png
    // 建立完成印章，與任務卡同樣尺寸和位置
    const doneStamp = this.add.image(0, 0, 'ui_order_done')
      .setDisplaySize(
        taskCardData.cardBg.displayWidth,
        taskCardData.cardBg.displayHeight
      )
      .setOrigin(0.5);
    
    // 將完成印章加入容器
    container.add(doneStamp);
    
    // 儲存完成印章引用，避免重複建立
    taskCardData.doneStamp = doneStamp;
    
    // 完成印章初始透明度為 0，進場淡入
    doneStamp.setAlpha(0);
    this.tweens.add({
      targets: doneStamp,
      alpha: 1,
      duration: 300,
      ease: 'Linear'
    });

    // 卡片放大縮小動畫
    this.tweens.add({
      targets: container,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 125,
      ease: 'Sine.easeOut',
      yoyo: true,
      onComplete: () => {
        container.setScale(1);
      }
    });

    // 星光效果
    const sparkleCount = Phaser.Math.Between(4, 6);
    for (let i = 0; i < sparkleCount; i++) {
      const startAngle = Phaser.Math.Between(0, 360);
      const distance = Phaser.Math.Between(10, 30);
      const endX = container.x + distance * Math.cos(Phaser.Math.DEG_TO_RAD * startAngle);
      const endY = container.y + distance * Math.sin(Phaser.Math.DEG_TO_RAD * startAngle);

      const sparkle = this.add.circle(container.x, container.y, Phaser.Math.Between(2, 4), 0xFFD700); // 金色星光
      sparkle.setAlpha(1);
      sparkle.setDepth(10);

      this.tweens.add({
        targets: sparkle,
        x: endX,
        y: endY,
        radius: 0, // 縮小
        alpha: 0, // 淡出
        duration: Phaser.Math.Between(300, 600), // 隨機動畫時間
        ease: 'Cubic.easeOut',
        onComplete: () => {
          sparkle.destroy();
        }
      });
    }

    this.taskCardDoneStatus[cardIndex] = true; // 標記為已播放
  }

  // ===== 更新任務卡顯示 =====
  // ===== 更新任務卡顯示 =====
  updateTaskCards() {
    for (let i = 0; i < this.taskCardContainers.length; i++) {
      const container = this.taskCardContainers[i];
      const taskCardData = this.taskCards[i]; // 舊有的 taskCards 儲存方式
      const order = this.currentOrders[i];

      if (order) {
        // 如果有訂單，確保容器可見
        container.setVisible(true);

        // 更新料理名稱和份數
          taskCardData.nameText.setText(order.name);
          taskCardData.countText.setText(`${order.progress}/${order.required}`);

          // 文字顏色固定為 #46260a，無論任務是否完成
          const textColor = '#46260a';
          taskCardData.nameText.setColor(textColor);
          taskCardData.countText.setColor(textColor);

        // 處理任務卡底圖和完成動畫
        if (order.progress >= order.required) {
          if (!this.taskCardDoneStatus[i]) { // 只有第一次完成時播放動畫
            this.playTaskCardCompleteAnimation(i);
          }
        } else {
          // 未完成的卡片底圖應為 ui_order_card
          if (taskCardData.cardBg.texture.key !== 'ui_order_card') {
            taskCardData.cardBg.setTexture('ui_order_card');
            this.taskCardDoneStatus[i] = false; // 重設播放狀態，確保下次完成仍可播放
          }
        }

        // 清空並重新添加食材圖片和加號
        taskCardData.ingredientGroup.removeAll(true);
        const ingredients = order.ingredients;
        const ingredientBubbleSize = 26;
        const plusSignFontSize = 22;
        const plusSignColor = '#46260a'; // 固定顏色

        let currentX = 0;
        ingredients.forEach((ingredient, index) => {
          const bubble = this.add.image(currentX + ingredientBubbleSize / 2, 0, `bubble_${ingredient}`)
            .setDisplaySize(ingredientBubbleSize, ingredientBubbleSize)
            .setOrigin(0.5);
          taskCardData.ingredientGroup.add(bubble);
          currentX += ingredientBubbleSize;

          if (index < ingredients.length - 1) {
            const plus = this.add.text(currentX + plusSignFontSize / 2, 0, '+', {
              fontSize: `${plusSignFontSize}px`,
              color: plusSignColor,
              fontFamily: 'Arial',
              fontStyle: 'bold'
            }).setOrigin(0.5);
            taskCardData.ingredientGroup.add(plus);
            currentX += plusSignFontSize;
          }
        });

      } else {
        // 如果沒有對應的訂單，則隱藏該容器
        container.setVisible(false);
      }
    }
  }

  // ===== 初始化本局時間計時器 =====
  initPlayTimer() {
    if (this.playTimerEvent) {
      this.playTimerEvent.remove(false);
    }
    this.sessionSeconds = 0;
    this.updateHudTimeText(); // 先更新一次 HUD，顯示 "時間 00:00"
    this.playTimerEvent = this.time.addEvent({
      delay: 1000,
      callback: this.updatePlayTime,
      callbackScope: this,
      loop: true
    });
  }

  // ===== 每秒更新本局時間 =====
  updatePlayTime() {
    if (this.isGameOver) {
      this.playTimerEvent.remove(false); // Game Over 停止計時
      return;
    }
    this.sessionSeconds++;
    this.updateHudTimeText();
  }

  // ===== 更新 HUD 時間文字 =====
  updateHudTimeText() {
    const minutes = Math.floor(this.sessionSeconds / 60);
    const seconds = this.sessionSeconds % 60;
    const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    if (this.hudTimeText) {
      this.hudTimeText.setText(formattedTime);
    }
  }

  // ===== 更新已完成料理顯示 =====
  updateCompletedDishes() {
    const targetWidth = 33;
    const targetHeight = 27;

    // 獲取所有食譜，以便根據 id 查找圖片
    const allRecipes = [...RECIPES_BASIC, ...RECIPES_ADVANCED];

    for (let i = 0; i < 5; i++) {
      const dishImage = this.completedDishIcons[i];
      if (i < this.completedDishNames.length) {
        const dishId = this.completedDishNames[i]; // 這裡儲存的是 dish id，例如 'dish_rice_egg'
        const recipe = allRecipes.find(r => r.id === dishId); // 找到對應的食譜

        if (recipe && this.textures.exists(recipe.id)) {
          dishImage.setTexture(recipe.id);
          dishImage.setVisible(true);

          // 計算縮放比例，保持原始比例並置中
          const originalWidth = dishImage.width; // 圖片原始寬度
          const originalHeight = dishImage.height; // 圖片原始高度

          const scaleX = targetWidth / originalWidth;
          const scaleY = targetHeight / originalHeight;
          const scale = Math.min(scaleX, scaleY); // 等比例縮放，取較小值以完整顯示圖片

          dishImage.setScale(scale); // 套用縮放
        } else {
          // 如果找不到圖片或食譜，隱藏並清除
          dishImage.setVisible(false);
          dishImage.setTexture('__MISSING'); // 清除紋理
        }
      } else {
        // 超出已完成料理數量，隱藏圖片
        dishImage.setVisible(false);
        dishImage.setTexture('__MISSING'); // 清除紋理
      }
    }
  }

  // ===== 泡泡抖動動畫 =====
  // 只對冷凍或燒焦的狀態圖片執行抖動，原泡泡保持靜止
  playBubbleShakeAnimation(bubble, strength, duration, onCompleteCallback = null) {
    if (!bubble) return;

    // 決定要抖動的是冷凍還是燒焦的狀態圖片
    let overlayToShake = null;
    let wasRemoveOverlay = false; // 追蹤是否需要在動畫完成後移除 Overlay
    
    if (bubble.frozen && bubble.frozenOverlay && bubble.frozenOverlay.active) {
      overlayToShake = bubble.frozenOverlay;
    } else if (bubble.burned && bubble.burnedOverlay && bubble.burnedOverlay.active) {
      overlayToShake = bubble.burnedOverlay;
    }

    // 如果沒有有效的狀態圖片要抖動，則返回
    if (!overlayToShake) return;

    // 停止任何正在進行的抖動動畫
    if (overlayToShake.shakeActiveTween) {
      overlayToShake.shakeActiveTween.stop();
      overlayToShake.shakeActiveTween = null;
      // 確保回到正確位置
      overlayToShake.x = overlayToShake.baseX;
      overlayToShake.y = overlayToShake.baseY;
    }

    // 記錄狀態圖片的正確位置
    overlayToShake.baseX = overlayToShake.x;
    overlayToShake.baseY = overlayToShake.y;

    // 建立新的抖動動畫，只對狀態圖片執行
    overlayToShake.shakeActiveTween = this.tweens.add({
      targets: overlayToShake,
      x: { from: overlayToShake.baseX, to: overlayToShake.baseX + strength }, // 左右抖動
      ease: 'Sine.easeInOut',
      duration: duration / 2, // 一次抖動週期的總時間為 duration
      yoyo: true,
      repeat: 0, // 不重複，只執行一次完整的來回抖動
      onComplete: () => {
        overlayToShake.x = overlayToShake.baseX; // 確保動畫結束後回到正確位置
        overlayToShake.shakeActiveTween = null;
        if (onCompleteCallback) {
          onCompleteCallback();
        }
      },
      onStop: () => {
        overlayToShake.x = overlayToShake.baseX; // 如果動畫被停止，也要確保回到正確位置
      }
     });
   }

  // ===== 發射泡泡縮放動畫 (80-100ms，相對縮放±5-8%) =====
  playShootScaleAnimation(sprite) {
    if (!sprite) return;
    
    const duration = 90; // 80-100ms，取中間值90ms
    
    // 取得目前縮放
    const currentScaleX = sprite.scaleX;
    const currentScaleY = sprite.scaleY;
    
    // 相對縮放：-6%（中間值）
    const scaleReduction = 0.94; // 原始大小的 94%
    const targetScaleX = currentScaleX * scaleReduction;
    const targetScaleY = currentScaleY * scaleReduction;
    
    this.tweens.add({
      targets: sprite,
      scaleX: targetScaleX,
      scaleY: targetScaleY,
      ease: 'Sine.easeInOut',
      duration: duration / 2,
      yoyo: true,
      repeat: 0,
      onComplete: () => {
        // 確保回到原本大小
        sprite.scaleX = currentScaleX;
        sprite.scaleY = currentScaleY;
      }
    });
  }

   // ===== 吸附泡泡抖動動畫 (120-150ms，相對縮放±5-8%，柔和來回一次) =====
   playAttachShakeAnimation(bubble) {
     if (!bubble || !bubble.sprite) return;
     
     const duration = 135; // 120-150ms，取中間值135ms
     
     // 取得目前縮放
     const currentScaleX = bubble.sprite.scaleX;
     const currentScaleY = bubble.sprite.scaleY;
     
     // 相對縮放：-6%（中間值，±5-8% 的中間値）
     const scaleReduction = 0.94;
     const targetScaleX = currentScaleX * scaleReduction;
     const targetScaleY = currentScaleY * scaleReduction;
     
     // 【修正】停止所有其他縮放動畫，確保同時只有一個縮放動畫在進行
     if (bubble.attachShakeTween) {
       bubble.attachShakeTween.stop();
       bubble.attachShakeTween = null;
     }
     if (bubble.recipeBounce) {
       bubble.recipeBounce.stop();
       bubble.recipeBounce = null;
       // 恢復原本大小
       bubble.sprite.scaleX = currentScaleX;
       bubble.sprite.scaleY = currentScaleY;
     }
     if (bubble.matchShakeTween) {
       bubble.matchShakeTween.stop();
       bubble.matchShakeTween = null;
       // 恢復原本大小
       bubble.sprite.scaleX = currentScaleX;
       bubble.sprite.scaleY = currentScaleY;
     }
     
     // 確保 Overlay 也能保持對齊
     bubble.attachShakeTween = this.tweens.add({
       targets: bubble.sprite,
       scaleX: targetScaleX,
       scaleY: targetScaleY,
       ease: 'Sine.easeInOut',
       duration: duration / 2,
       yoyo: true,
       repeat: 0,
       onUpdate: () => {
         // 同步 Overlay 位置
         this.syncBubbleOverlayPosition(bubble);
       },
       onComplete: () => {
         // 確保回到原本大小
         bubble.sprite.scaleX = currentScaleX;
         bubble.sprite.scaleY = currentScaleY;
         this.syncBubbleOverlayPosition(bubble);
         bubble.attachShakeTween = null;
       }
     });
   }

   // ===== 料理合成縮放彈跳 (120-160ms，相對縮放±5-8%，先放大再縮回) =====
   playRecipeBounceAnimation(col, row) {
     if (!this.grid[row] || !this.grid[row][col]) return;
     
     const bubble = this.grid[row][col];
     if (!bubble || !bubble.sprite) return;
     
     const duration = 140; // 120-160ms，取中間值140ms
     
     // 取得目前縮放
     const currentScaleX = bubble.sprite.scaleX;
     const currentScaleY = bubble.sprite.scaleY;
     
     // 相對縮放：+6%（中間値，±5-8% 的中間値）
     const scaleIncrease = 1.06;
     const targetScaleX = currentScaleX * scaleIncrease;
     const targetScaleY = currentScaleY * scaleIncrease;
     
     // 【修正】停止所有其他縮放動畫，優先級：料理完成動畫 > 其他動畫
     if (bubble.attachShakeTween) {
       bubble.attachShakeTween.stop();
       bubble.attachShakeTween = null;
       // 恢復原本大小
       bubble.sprite.scaleX = currentScaleX;
       bubble.sprite.scaleY = currentScaleY;
     }
     if (bubble.recipeBounce) {
       bubble.recipeBounce.stop();
       bubble.recipeBounce = null;
     }
     if (bubble.matchShakeTween) {
       bubble.matchShakeTween.stop();
       bubble.matchShakeTween = null;
       // 恢復原本大小
       bubble.sprite.scaleX = currentScaleX;
       bubble.sprite.scaleY = currentScaleY;
     }
     
     bubble.recipeBounce = this.tweens.add({
       targets: bubble.sprite,
       scaleX: targetScaleX,
       scaleY: targetScaleY,
       ease: 'Sine.easeInOut',
       duration: duration / 2,
       yoyo: true,
       repeat: 0,
       onComplete: () => {
         // 確保回到原本大小
         bubble.sprite.scaleX = currentScaleX;
         bubble.sprite.scaleY = currentScaleY;
         bubble.recipeBounce = null;
       }
     });
   }

   // ===== 三消泡泡抖動/縮放 (140-180ms，相對縮放±5-8%) =====
   playMatchShakeAnimation(bubble) {
     if (!bubble || !bubble.sprite) return;
     
     const duration = 160; // 140-180ms，取中間值160ms
     
     // 取得目前縮放
     const currentScaleX = bubble.sprite.scaleX;
     const currentScaleY = bubble.sprite.scaleY;
     
     // 相對縮放：-6%（中間値，±5-8% 的中間値）
     const scaleReduction = 0.94;
     const targetScaleX = currentScaleX * scaleReduction;
     const targetScaleY = currentScaleY * scaleReduction;
     
     // 【修正】停止所有其他縮放動畫，優先級：三消動畫高於吸附動畫
     if (bubble.attachShakeTween) {
       bubble.attachShakeTween.stop();
       bubble.attachShakeTween = null;
       // 恢復原本大小
       bubble.sprite.scaleX = currentScaleX;
       bubble.sprite.scaleY = currentScaleY;
     }
     if (bubble.matchShakeTween) {
       bubble.matchShakeTween.stop();
       bubble.matchShakeTween = null;
     }
     if (bubble.recipeBounce) {
       // 料理動畫優先級更高，不中斷料理動畫
       // 只停止其他的三消抖動
       bubble.matchShakeTween = null;
       return;
     }
     
     bubble.matchShakeTween = this.tweens.add({
       targets: bubble.sprite,
       scaleX: targetScaleX,
       scaleY: targetScaleY,
       ease: 'Sine.easeInOut',
       duration: duration / 2,
       yoyo: true,
       repeat: 0,
       onComplete: () => {
         // 確保回到原本大小
         bubble.sprite.scaleX = currentScaleX;
         bubble.sprite.scaleY = currentScaleY;
         bubble.matchShakeTween = null;
       }
     });
   }

   // 在盤面座標建立一顆泡泡（繪製並儲存）
  createGridBubble(col, row, type, offsetDirection = 0) {
    const pos = hexToWorld(col, row, this.currentTopRowOffsetDirection)
    // 使用圖片而非圖形繪製
    const sprite = this.add.sprite(pos.x, pos.y, `bubble_${type}`).setOrigin(0.5).setDepth(5)
    sprite.setDisplaySize(BUBBLE_RADIUS * 2, BUBBLE_RADIUS * 2) // 調整圖片大小

    // 新增 originalX 和 originalY 屬性
    const bubble = { type, sprite: sprite, col, row, frozen: false, burned: false, frozenOverlay: null, burnedOverlay: null, originalX: pos.x, originalY: pos.y }
    this.updateBubbleAppearance(bubble) // 更新外觀，包含冷凍燒焦狀態
    return bubble
  }

   // 移除盤面格子的泡泡
   removeGridBubble(col, row) {
     const cell = this.grid[row] && this.grid[row][col]
     if (!cell) return

     // 停止並清理所有動畫 Tween
     if (cell.attachShakeTween) {
       cell.attachShakeTween.stop()
       cell.attachShakeTween = null
     }
     if (cell.recipeBounce) {
       cell.recipeBounce.stop()
       cell.recipeBounce = null
     }
     if (cell.matchShakeTween) {
       cell.matchShakeTween.stop()
       cell.matchShakeTween = null
     }

     // 完全清理狀態圖片
     if (cell.frozenOverlay) {
       if (cell.frozenOverlay.shakeActiveTween) {
         cell.frozenOverlay.shakeActiveTween.stop()
         cell.frozenOverlay.shakeActiveTween = null
       }
       cell.frozenOverlay.destroy()
       cell.frozenOverlay = null
     }
     if (cell.burnedOverlay) {
       if (cell.burnedOverlay.shakeActiveTween) {
         cell.burnedOverlay.shakeActiveTween.stop()
         cell.burnedOverlay.shakeActiveTween = null
       }
       cell.burnedOverlay.destroy()
       cell.burnedOverlay = null
     }

     cell.sprite.destroy()
     this.grid[row][col] = null
   }

  // ===== 主動同步狀態圖片位置 =====
  syncBubbleOverlayPosition(bubble) {
    if (!bubble || !bubble.sprite) return;

    // 同步冷凍覆蓋圖片位置
    if (bubble.frozenOverlay && bubble.frozenOverlay.active) {
      bubble.frozenOverlay.setPosition(bubble.sprite.x, bubble.sprite.y);
    }

    // 同步燒焦覆蓋圖片位置
    if (bubble.burnedOverlay && bubble.burnedOverlay.active) {
      bubble.burnedOverlay.setPosition(bubble.sprite.x, bubble.sprite.y);
    }
  }

  // 取得盤面格子的泡泡 (輔助料理判定)
  getBubbleAt(col, row) {
    return this.grid[row] && this.grid[row][col]
  }

   // ===== 更新目前泡泡顯示 =====
   updateCurrentBubble() {
     this.currentBubbleSprite.setTexture(`bubble_${this.currentBubbleType}`)
     this.currentBubbleSprite.setVisible(true)
   }

   // ===== 更新下一顆泡泡顯示 =====
   updateNextBubble() {
     this.nextBubbleSprite.setTexture(`bubble_${this.nextBubbleType}`)
     this.nextBubbleSprite.setVisible(true)
   }

  // ===== 切換顧客情緒圖示 =====
  setEmotion(emotion) {
    const emotionAnchors = { happy: '😊', angry: '😡', sad: '😢' }
    const imageKeys = { happy: 'emotion_happy', angry: 'emotion_angry', sad: 'emotion_sad' }
    this.currentEmotion = emotion
    if (this.emotionImage) {
      if (emotion === null) {
        this.emotionImage.setVisible(false)
      } else if (this.textures.exists(imageKeys[emotion])) {
        this.emotionImage.setTexture(imageKeys[emotion])
        this.emotionImage.setVisible(true)
      }
    } else if (this.emotionText) {
      if (emotion === null) {
        this.emotionText.setText('')
      } else {
        this.emotionText.setText(emotionAnchors[emotion] || '')
      }
    }
  }

  // ===== 更新顧客圖片顯示 =====
   updateCustomerImage(customerId, emotion = 'normal') {
      // 停止舊的圖片輪播 Timer
      if (this.customerImageCarouselTimer) {
        this.customerImageCarouselTimer.remove(false);
        this.customerImageCarouselTimer = null;
      }
      if (this.customerImagePauseTimer) {
        this.customerImagePauseTimer.remove(false);
        this.customerImagePauseTimer = null;
      }

      // 移除舊的顧客圖片
      if (this.customerImage) {
        this.customerImage.destroy();
        this.customerImage = null;
      }

      let imageKey = customerId;
      if (emotion === 'angry') {
        imageKey = `${customerId}_angry`;
      } else if (emotion === 'happy') {
        imageKey = `${customerId}_satisfied`;
      } else if (emotion === 'sad') {
        imageKey = `${customerId}_sad`;
      }

      // 建立新的顧客圖片
      if (customerId && this.textures.exists(imageKey)) {
        this.customerImage = this.add.image(0, 0, imageKey); // 圖片原點為 container 中心
        this.customerImage.setOrigin(0.5); // 圖片中心對齊 container 中心

        this.customerImage.setDisplaySize(57, 68);
        this.customerImage.setDepth(10); // 確保在其他 UI 元素之上
        this.customerImageContainer.add(this.customerImage); // 將圖片加入容器

        // 僅在 normal 狀態下啟動圖片輪播
        if (emotion === 'normal') {
          // 輪播幀序列：01、02、03、04、05，每張 180ms
          let currentFrameIndex = 0; // 0 = default_01, 1 = default_02, ..., 4 = default_05
          const frames = [1, 2, 3, 4, 5]; // 幀編號
          const frameDuration = 180; // ms

          const nextFrame = () => {
            // 顯示下一張圖片
            const frameNumber = frames[currentFrameIndex];
            const textureKey = `${customerId}_default_${String(frameNumber).padStart(2, '0')}`;
            
            if (this.customerImage && this.textures.exists(textureKey)) {
              this.customerImage.setTexture(textureKey);
              this.customerImage.setDisplaySize(57, 68);
              this.customerImage.setOrigin(0.5);
            }

            currentFrameIndex++;
            
            if (currentFrameIndex < frames.length) {
              // 繼續播放下一張
              this.customerImageCarouselTimer = this.time.delayedCall(frameDuration, nextFrame);
            } else {
              // 已播放完所有 5 張，等待 3 秒後重新開始
              this.customerImagePauseTimer = this.time.delayedCall(3000, () => {
                // 重新啟動輪播
                if (this.customerImage && !this.isGameOver) {
                  currentFrameIndex = 0;
                  nextFrame();
                }
              });
            }
          };

          // 開始輪播（先顯示 default_01）
          currentFrameIndex = 0;
          nextFrame();
        }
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
    const maxDist = 600   // 最大預測距離
    const step = 4        // 每次推進步長

    this.aimGraphics.lineStyle(2, 0xf5b53f, 0.6) // M11-4: 瞄準輔助線顏色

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
      if (nx + BUBBLE_RADIUS > GAME_AREA_RIGHT) {
        vx = -Math.abs(vx)
      }
      // 碰左牆（反彈）
    if (nx - BUBBLE_RADIUS < globalGridOffsetX) {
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
        const pos = hexToWorld(col, row, this.currentTopRowOffsetDirection)
        const dist = Math.hypot(x - pos.x, y - pos.y)
        if (dist < BUBBLE_RADIUS * 2 - 2) return true
      }
    }
    return false
  }

   // ===== 發射泡泡 =====
   shootBubble() {
     if (!this.canShoot || this.flyingBubble || this.isGameOver) return

     this.stopCurrentBubbleIdleAnimation(); // 發射前停止待機動畫

     const angle = this.getAimAngle()
     const vx = Math.cos(angle) * BUBBLE_SPEED
     const vy = Math.sin(angle) * BUBBLE_SPEED

     const type = this.currentBubbleType

      // 建立飛行泡泡 Sprite
      const sprite = this.add.sprite(LAUNCHER_X, this.currentBubbleY, `bubble_${type}`).setOrigin(0.5).setDepth(8)
      sprite.setDisplaySize(BUBBLE_RADIUS * 2, BUBBLE_RADIUS * 2)

      this.flyingBubble = {
        sprite: sprite,
        x: LAUNCHER_X,
        y: this.currentBubbleY,
        vx, vy,
        type
      }

      // 播放發射泡泡縮放動畫（輕微縮小再恢復，80-100ms）
      this.playShootScaleAnimation(sprite)

      // 隱藏目前泡泡
      this.currentBubbleSprite.setVisible(false)

    // 播放發射音效
    this.playSfx('shoot', { volume: 1 })

      // 鎖定發射與交換
      this.canShoot = false
      this.canSwap = false

      // 進入下一顆泡泡
      this.currentBubbleType = this.nextBubbleType
      this.nextBubbleType = randomType()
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
    fb.sprite.setPosition(nx, ny)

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
        const pos = hexToWorld(col, row, this.currentTopRowOffsetDirection)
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
     fb.sprite.destroy()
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

      // 播放吸附泡泡抖動動畫（左右位移2-3px，120-150ms）
      this.playAttachShakeAnimation(bubble)

      // 讓周圍相鄰的泡泡也顯示抖動特效，增加遊戲的視覺反饋
      const neighbors = hexNeighbors(col, row, this.currentTopRowOffsetDirection)
      for (const neighbor of neighbors) {
        const neighborBubble = this.getBubbleAt(neighbor.col, neighbor.row)
        if (neighborBubble) {
          // 延遲約 20 毫秒後開始鄰近泡泡的抖動，製造波紋效果
          this.time.delayedCall(20, () => {
            this.playAttachShakeAnimation(neighborBubble)
          })
        }
      }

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
      const cols = maxColsForRow(row, this.currentTopRowOffsetDirection)
      for (let col = 0; col < cols; col++) {
        const pos = hexToWorld(col, row, this.currentTopRowOffsetDirection)
        // 只考慮遊戲區內
        if (pos.x - BUBBLE_RADIUS < globalGridOffsetX || pos.x + BUBBLE_RADIUS > GAME_AREA_RIGHT) continue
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
      best = worldToHex(wx, wy, this.currentTopRowOffsetDirection)
      best.row = Math.max(0, best.row)
      best.col = Math.max(0, best.col)
    }
    return best
  }

  // 某格是否有鄰居（盤面中有泡泡）
  hasNeighbor(col, row) {
    const neighbors = hexNeighbors(col, row, this.currentTopRowOffsetDirection)
    for (const n of neighbors) {
      if (this.grid[n.row] && this.grid[n.row][n.col]) return true
    }
    return false
  }

    // ===== 結算：三消 → 浮空消除 → 下壓檢查 → 允許發射 =====
    settleBubble(col, row) {
      // 0. 料理判定
      const recipeCompleted = this.checkAndCompleteRecipe(col, row)
      if (recipeCompleted) {
        // 【修正】如果有料理完成，checkAndCompleteRecipe 已經處理了所有後續流程
        // 包括：動畫完成 → 泡泡移除 → 浮空判定 → 下壓 → 恢復發射
        // 這裡直接返回，不需要再執行額外操作
        return
      }

       // 1. 三消
       let matchFound = false
       const matched = this.findMatches(col, row)
       if (matched.length >= 3) {
         matchFound = true
         let normalBubblesRemoved = 0
         const bubblesWithAnimation = []
         
         // 首先播放動畫
         for (const m of matched) {
           const bubble = this.getBubbleAt(m.col, m.row)
            if (bubble && bubble.frozen) {
              // 冷凍泡泡只解除冰層
              bubble.frozen = false
              this.updateBubbleAppearance(bubble)
              this.playBubbleShakeAnimation(bubble, 2.5, 300) // 解凍抖動
            } else if (bubble && !bubble.burned) {
             // 普通泡泡播放三消抖動動畫
             this.playMatchShakeAnimation(bubble)
             bubblesWithAnimation.push({ col: m.col, row: m.row })
             normalBubblesRemoved++
            }
         }
         
         this.addScore(normalBubblesRemoved * 10)
         
         // 播放三消音效
          this.playSfx('match', { volume: 1 })
         
         // 延遲移除泡泡，讓動畫播放（約160ms）
         this.time.delayedCall(170, () => {
           for (const item of bubblesWithAnimation) {
             this.removeGridBubble(item.col, item.row)
           }
           
            // 2. 浮空消除
            const floatingRemoved = this.removeFloatingBubbles()
            
            // 如果有浮空泡泡掉落，分數已在 addScore 中處理
            if (floatingRemoved > 0) {
              this.addScore(floatingRemoved * 20)
            }
           
           // 3. Game Over 檢查（吸附後）
           if (this.checkGameOver()) return

           // 4. 記錄有效發射計數並檢查下壓
           this.shootCount++
           if (this.shootCount >= this.SHOOTS_PER_PRESS) {
             this.shootCount = 0
             this.pressDownBubbles()
             // 下壓完成後檢查 Game Over
             if (this.checkGameOver()) return
           }

           // 5. 允許再次發射
           this.currentBubbleSprite.setVisible(true)
           this.updateCurrentBubble()
        this.canShoot = true
        this.canSwap = true
        this.startCurrentBubbleIdleAnimation();
           
           // 檢查盤面清空獎勵（所有動畫結束後）
           this.time.delayedCall(100, () => {
             if (this.isBoardEmpty() && !this.isBoardClearRewardTriggered) {
               console.log('盤面已清空，觸發盤面清空獎勵！')
               this.triggerBoardClearReward()
             }
           }, [], this)
         }, [], this)
         
         return
       }
       
        // 如果沒有三消，繼續原來的流程
        // 2. 浮空消除
        const floatingRemoved = this.removeFloatingBubbles()
        
        // 如果有浮空泡泡掉落，分數已在 addScore 中處理
        if (floatingRemoved > 0) {
          this.addScore(floatingRemoved * 20)
        }
       
       // 如果沒有三消也沒有浮空，播放泡泡吸附音效
       if (!matchFound && floatingRemoved === 0) {
          this.playSfx('bubble_hit', { volume: 1 })
       }

       // 3. Game Over 檢查（吸附後）
       if (this.checkGameOver()) return

       // 4. 記錄有效發射計數並檢查下壓
       this.shootCount++
       if (this.shootCount >= this.SHOOTS_PER_PRESS) {
         this.shootCount = 0
         this.pressDownBubbles()
         // 下壓完成後檢查 Game Over
         if (this.checkGameOver()) return
       }

        // 5. 允許再次發射
        this.currentBubbleSprite.setVisible(true)
        this.updateCurrentBubble()
        this.canShoot = true
        this.canSwap = true
        this.startCurrentBubbleIdleAnimation();
        
        // 檢查盤面清空獎勵（所有動畫結束後）
        this.time.delayedCall(100, () => {
          if (this.isBoardEmpty() && !this.isBoardClearRewardTriggered) {
            console.log('盤面已清空，觸發盤面清空獎勵！')
            this.triggerBoardClearReward()
          }
        }, [], this)
     }

   // ===== 料理配方判定與完成 =====
   checkAndCompleteRecipe(centerCol, centerRow) {
     const centerBubble = this.getBubbleAt(centerCol, centerRow)
     if (!centerBubble) return false

     // 取得新泡泡的相鄰格
     const neighbors = hexNeighbors(centerCol, centerRow, this.currentTopRowOffsetDirection)

       // 優先進行三食材判定
       let threeIngredientRecipeCompleted = false
       // 取得中心泡泡的六個鄰居
       for (let j = 0; j < neighbors.length; j++) {
         for (let k = j + 1; k < neighbors.length; k++) { // 確保選擇兩個不同的鄰居
           const neighbor1 = neighbors[j]
           const neighbor2 = neighbors[k]

           const bubble1 = this.getBubbleAt(neighbor1.col, neighbor1.row)
           const bubble2 = this.getBubbleAt(neighbor2.col, neighbor2.row)

           if (!bubble1 || !bubble2) continue

           // 檢查泡泡是否為冷凍或燒焦
           if (centerBubble.frozen || centerBubble.burned ||
               bubble1.frozen || bubble1.burned ||
               bubble2.frozen || bubble2.burned) {
             continue
           }

           const ingredients = [centerBubble.type, bubble1.type, bubble2.type]
           ingredients.sort()

           for (let i = 0; i < this.currentOrders.length; i++) {
             const order = this.currentOrders[i]
             if (order.progress >= order.required) continue

             const orderIngredients = [...order.ingredients].sort()

              // 判斷是否為三食材配方
              if (orderIngredients.length === 3 &&
                  ingredients[0] === orderIngredients[0] &&
                  ingredients[1] === orderIngredients[1] &&
                  ingredients[2] === orderIngredients[2]) {

                // 【修正】料理成功！先播放泡泡縮放彈跳動畫
                this.playRecipeBounceAnimation(centerCol, centerRow)
                this.playRecipeBounceAnimation(neighbor1.col, neighbor1.row)
                this.playRecipeBounceAnimation(neighbor2.col, neighbor2.row)
                
                // 【修正】延遲移除泡泡，等動畫完成（約140ms），然後執行結算
                this.time.delayedCall(150, () => {
                  // 確保本次參與料理的泡泡真正被移除
                  this.removeGridBubble(centerCol, centerRow)
                   this.removeGridBubble(neighbor1.col, neighbor1.row)
                   this.removeGridBubble(neighbor2.col, neighbor2.row)

                   // 【修正】泡泡全部移除完成後，再更新
                   if (order.progress < order.required) {
                     order.progress += 1
                     this.totalCompletedDishCount += 1
                     this.addScore(100)
                     // 每個成功合成的料理都播放一次視覺回饋
                     this.playSunExplosionEffect(order)
                   }

                   this.updateTaskCards()
                   if (order.progress >= order.required && !this.completedDishNames.includes(order.id)) {
                     this.completedDishNames.push(order.id)
                     this.updateCompletedDishes()
                   }

                  const allTasksCompleted = this.currentOrders.every(order => order.progress >= order.required)
                  if (allTasksCompleted && !this.isCustomerTransitioning && !this.currentCustomer.rewardTriggered) {
                    console.log('所有訂單完成，觸發顧客成功流程！')
                    this.customerTimerEvent.remove(false)
                    this.customerPass()
                    this.currentCustomer.rewardTriggered = true
                  }
                  
                  // 【修正】泡泡移除完成後才執行後續遊戲流程
                  this.completeRecipeAndSettle()
                }, [], this)

                threeIngredientRecipeCompleted = true
                return true // 一次發射最多完成一份料理
             }
           }
         }
       }

       // 如果沒有三食材料理完成，才進行雙食材判定
       if (!threeIngredientRecipeCompleted) {
         // 雙食材判定 (保留原流程)
         for (const n of neighbors) {
           const neighborBubble = this.getBubbleAt(n.col, n.row)
           if (!neighborBubble) continue

           const ingredients = [centerBubble.type, neighborBubble.type]
           ingredients.sort()

           // 如果配方中的任一顆泡泡為冷凍或燒焦狀態，則不得完成料理
           if (centerBubble.frozen || neighborBubble.frozen || centerBubble.burned || neighborBubble.burned) {
             continue
           }

           for (let i = 0; i < this.currentOrders.length; i++) {
             const order = this.currentOrders[i]
             if (order.progress >= order.required) continue

             const orderIngredients = [...order.ingredients].sort()

              // 判斷是否為雙食材配方
              if (orderIngredients.length === 2 && ingredients[0] === orderIngredients[0] && ingredients[1] === orderIngredients[1]) {
                // 【修正】料理成功！先播放泡泡縮放彈跳動畫
                this.playRecipeBounceAnimation(centerCol, centerRow)
                this.playRecipeBounceAnimation(n.col, n.row)
                
                // 【修正】延遲移除泡泡，等動畫完成（約140ms），然後執行結算
                this.time.delayedCall(150, () => {
                  // 確保本次參與料理的泡泡真正被移除
                  this.removeGridBubble(centerCol, centerRow)
                  this.removeGridBubble(n.col, n.row)

                   // 【修正】泡泡全部移除完成後，再更新
                   if (order.progress < order.required) {
                     order.progress += 1
                     this.totalCompletedDishCount += 1
                     this.addScore(100)
                     // 每個成功合成的料理都播放一次視覺回饋
                     this.playSunExplosionEffect(order)
                   }

                   this.updateTaskCards()
                   if (order.progress >= order.required && !this.completedDishNames.includes(order.id)) {
                     this.completedDishNames.push(order.id)
                     this.updateCompletedDishes()
                   }

                  const allTasksCompleted = this.currentOrders.every(order => order.progress >= order.required)
                  if (allTasksCompleted && !this.isCustomerTransitioning && !this.currentCustomer.rewardTriggered) {
                    console.log('所有訂單完成，觸發顧客成功流程！')
                    this.customerTimerEvent.remove(false)
                    this.customerPass()
                    this.currentCustomer.rewardTriggered = true
                  }
                  
                  // 【修正】泡泡移除完成後才執行後續遊戲流程
                  this.completeRecipeAndSettle()
                }, [], this)
                
                return true
             }
           }
         }
       }
     return false
   }

   // 【新增】料理完成後的結算流程（確保料理泡泡完全移除後才執行）
   completeRecipeAndSettle() {
    // 播放料理完成音效
    this.playSfx('dish_complete', { volume: 1 })
     
     // 【修正】在浮空消除開始前，料理動畫尚未完成前：
     // 不可執行浮空判定、下壓、恢復發射等後續流程
     // 直到此函式被呼叫，才開始執行這些操作
     
     // 1. 浮空消除
     const floatingRemoved = this.removeFloatingBubbles()
     
     // 如果有浮空泡泡掉落
     if (floatingRemoved > 0) {
       this.addScore(floatingRemoved * 20)
     }

     // 2. Game Over 檢查
     if (this.checkGameOver()) return

     // 3. 記錄有效發射計數並檢查下壓
     this.shootCount++
     if (this.shootCount >= this.SHOOTS_PER_PRESS) {
       this.shootCount = 0
       this.pressDownBubbles()
       // 下壓完成後檢查 Game Over
       if (this.checkGameOver()) return
     }

     // 4. 恢復發射與交換
     this.currentBubbleSprite.setVisible(true)
     this.updateCurrentBubble()
     this.canShoot = true
     this.canSwap = true
     // 確保完成料理後下一顆泡泡重新播放待機動畫
     this.startCurrentBubbleIdleAnimation()
     
     // 5. 檢查盤面清空獎勵
     this.time.delayedCall(100, () => {
       if (this.isBoardEmpty() && !this.isBoardClearRewardTriggered) {
         console.log('盤面已清空，觸發盤面清空獎勵！')
         this.triggerBoardClearReward()
       }
     }, [], this)
   }

  // ===== BFS 找同色連通泡泡 =====
  findMatches(col, row) {
    const cell = this.grid[row] && this.grid[row][col]
    // 燒焦泡泡不可作為三消起點，直接返回空陣列
    if (!cell || cell.burned) return []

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
      // 燒焦泡泡不可加入同色連通群組，不可被計入 matched 數量
      if (!c || c.type !== type || c.burned) continue

      result.push({ col: curr.col, row: curr.row })

       const neighbors = hexNeighbors(curr.col, curr.row, this.currentTopRowOffsetDirection)
      for (const n of neighbors) {
        const nKey = `${n.col},${n.row}`
        // 檢查鄰居是否存在且不是燒焦泡泡，才加入佇列
        const neighborBubble = this.grid[n.row] && this.grid[n.row][n.col]
        if (!visited.has(nKey) && neighborBubble && !neighborBubble.burned) {
          queue.push(n)
        }
      }
    }
    return result
  }

   // ===== 找浮空泡泡（未連接最頂行）並移除 =====
   removeFloatingBubbles() {
     let removedCount = 0
     const floatingBubbles = [] // 初始化浮空泡泡清單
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
      const neighbors = hexNeighbors(curr.col, curr.row, this.currentTopRowOffsetDirection)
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
           floatingBubbles.push(this.grid[row][col])
         }
       }
     }

     if (floatingBubbles.length === 0) {
       return 0 // 如果沒有浮空泡泡，直接結束
     }
     
     // 播放掉落音效 (只播放一次)
     this.playSfx('drop', { volume: 1 })

      for (const bubble of floatingBubbles) {
        // 停止所有進行中的狀態圖片抖動動畫
        if (bubble.frozenOverlay && bubble.frozenOverlay.shakeActiveTween) {
          bubble.frozenOverlay.shakeActiveTween.stop()
          bubble.frozenOverlay.shakeActiveTween = null
        }
        if (bubble.burnedOverlay && bubble.burnedOverlay.shakeActiveTween) {
          bubble.burnedOverlay.shakeActiveTween.stop()
          bubble.burnedOverlay.shakeActiveTween = null
        }
        
        // 完全清理狀態圖片
        if (bubble.frozenOverlay) {
          bubble.frozenOverlay.destroy()
          bubble.frozenOverlay = null
        }
        if (bubble.burnedOverlay) {
          bubble.burnedOverlay.destroy()
          bubble.burnedOverlay = null
        }
        
        // 從盤面資料中移除泡泡
        this.grid[bubble.row][bubble.col] = null

        // 播放掉落動畫 (向下掉落、輕微旋轉、逐漸淡出)
        this.tweens.add({
          targets: bubble.sprite,
          y: bubble.sprite.y + 100, // 向下掉落 100 像素
          rotation: 0.5, // 輕微旋轉 (弧度)
          alpha: 0, // 逐漸淡出
          duration: 400, // 動畫持續時間 400ms
          ease: 'Quad.easeOut',
          onComplete: () => {
            bubble.sprite.destroy() // 動畫結束後銷毀泡泡圖片
          }
        })
        removedCount++
      }
      return removedCount
    }

    // ===== 檢查盤面是否清空 =====
    isBoardEmpty() {
      for (let row = 0; row < this.grid.length; row++) {
        if (!this.grid[row]) continue
        for (let col = 0; col < this.grid[row].length; col++) {
          if (this.grid[row][col]) return false
        }
      }
      return true
    }

    // ===== 盤面清空獎勵處理 =====
    triggerBoardClearReward() {
      if (this.isBoardClearRewardTriggered) {
        console.log('盤面清空獎勵已經觸發過，防止重複觸發')
        return
      }

      // 標記已觸發，防止重複
      this.isBoardClearRewardTriggered = true

      // 1. 立即加分 500 分
      this.addScore(5000)
      console.log('盤面清空獎勵：加分 5000')

      // 2. 顯示通知
      this.showBoardClearNotification()

      // 3. 通知消失後重新補充盤面（延遲處理）
      // 通知總時間：250ms淡入 + 1350ms停留 + 250ms淡出 = 1850ms
      this.time.delayedCall(2100, () => {
        this.refillBoardWithFiveRows()
        // 重設狀態，準備下一次發射
        this.currentBubbleSprite.setVisible(true)
        this.updateCurrentBubble()
        this.canShoot = true
        this.canSwap = true
      }, [], this)
    }

    // ===== 顯示盤面清空通知 =====
    showBoardClearNotification() {
      // 防止重複通知
      if (this.isNotificationActive) {
        this.clearNotification()
      }

      const message = '主廚大爆發！ +5000'

      // 設定通知為活動狀態
      this.isNotificationActive = true
      this.notificationTweens = []

      // 建立黑色背景矩形 (初始完全透明，並設定原點為中心)
      this.notificationBg = this.add.rectangle(400, 300, 800, 100, 0x000000).setOrigin(0.5).setAlpha(0).setDepth(19)

      // 建立文字 (初始完全透明)
      this.notificationText = this.add.text(400, 300, message, {
        fontSize: '26px',
        fontFamily: '"Noto Sans TC", Arial, sans-serif',
        fontStyle: 'bold',
        color: '#f5b53f',
        stroke: '#221507',
        strokeThickness: 1,
        align: 'center',
        wordWrap: { width: 700 }
      }).setOrigin(0.5).setAlpha(0).setDepth(20)

      // 暫停遊戲控制
      this.canShoot = false
      this.canSwap = false
      if (this.customerTimerEvent) {
        this.customerTimerEvent.paused = true
      }

      // 背景淡入 (250ms，不透明度從 0 到 0.7)
      const bgFadeInTween = this.tweens.add({
        targets: this.notificationBg,
        alpha: 0.7,
        duration: 250,
        ease: 'Linear'
      })
      this.notificationTweens.push(bgFadeInTween)

      // 文字淡入 (250ms，不透明度從 0 到 1)
      const textFadeInTween = this.tweens.add({
        targets: this.notificationText,
        alpha: 1,
        duration: 250,
        ease: 'Linear'
      })
      this.notificationTweens.push(textFadeInTween)

      // 停留 1350 毫秒（進場 250ms 後開始計時）
      const delayTimer = this.time.delayedCall(250 + 1350, () => {
        this.startBoardClearNotificationFadeOut()
      })
    }

    // ===== 盤面清空通知淡出 =====
    startBoardClearNotificationFadeOut() {
      if (!this.notificationBg || !this.notificationText) return

      // 停止進行中的動畫，避免與淡出動畫衝突
      this.notificationTweens.forEach(tween => {
        if (tween && tween.isPlaying()) {
          tween.stop()
        }
      })
      this.notificationTweens = []

      // 背景淡出 (250ms，不透明度從 0.7 到 0)
      const bgFadeOutTween = this.tweens.add({
        targets: this.notificationBg,
        alpha: 0,
        duration: 250,
        ease: 'Linear'
      })
      this.notificationTweens.push(bgFadeOutTween)

      // 文字淡出 (250ms，不透明度從 1 到 0)
      const textFadeOutTween = this.tweens.add({
        targets: this.notificationText,
        alpha: 0,
        duration: 250,
        ease: 'Linear',
        onComplete: () => {
          this.clearBoardClearNotification()
        }
      })
      this.notificationTweens.push(textFadeOutTween)
    }

    // ===== 清除盤面清空通知 =====
    clearBoardClearNotification() {
      // 停止所有進行中的動畫
      this.notificationTweens.forEach(tween => {
        if (tween && tween.isPlaying()) {
          tween.stop()
        }
      })
      this.notificationTweens = []

      // 完全銷毀背景矩形
      if (this.notificationBg) {
        this.notificationBg.destroy()
        this.notificationBg = null
      }

      // 完全銷毀文字
      if (this.notificationText) {
        this.notificationText.destroy()
        this.notificationText = null
      }

      // 重設通知活動狀態
      this.isNotificationActive = false

      // 恢復遊戲控制
      this.canShoot = true
      this.canSwap = true
      if (this.customerTimerEvent) {
        this.customerTimerEvent.paused = false
      }
    }

    // ===== 停止目前倒數警告音的功能 =====
    stopCountdownWarning() {
      if (this.countdownWarningSound && this.countdownWarningSound.isPlaying) {
        this.countdownWarningSound.stop();
        if (this.countdownWarningSound) {
        this.countdownWarningSound.destroy(); // 銷毀音效實例以釋放資源
      }
      this.countdownWarningSound = null; // 清空引用
      }
    }

    // ===== 清除並恢復倒數文字動畫的功能 =====
    clearCountdownTextAnimation() {
      if (this.countdownTextTween) {
        this.countdownTextTween.stop();
        this.countdownTextTween = null;
      }
      this.customerTimerText.setScale(1);
      this.customerTimerText.setColor('#FF5138');
    }

    // ===== 啟動目前泡泡待機動畫 =====
    startCurrentBubbleIdleAnimation() {
        if (!this.currentBubbleSprite) return;

        // 啟動新的待機動畫前，先停止並清除既有的 currentBubbleIdleTween。
        if (this.currentBubbleIdleTween) {
            this.currentBubbleIdleTween.stop();
            this.currentBubbleIdleTween = null;
        }

        // 強制將 currentBubbleSprite 恢復為固定狀態
        this.currentBubbleSprite.x = this.currentBubbleX;
        this.currentBubbleSprite.y = this.currentBubbleY;
        this.currentBubbleSprite.displayWidth = BUBBLE_RADIUS * 2;
        this.currentBubbleSprite.displayHeight = BUBBLE_RADIUS * 2;
        this.currentBubbleSprite.rotation = 0;

        // 恢復固定狀態後，再記錄 currentBubbleBaseState。
        this.currentBubbleBaseState = {
            x: this.currentBubbleSprite.x,
            y: this.currentBubbleSprite.y,
            scaleX: this.currentBubbleSprite.scaleX,
            scaleY: this.currentBubbleSprite.scaleY,
            rotation: this.currentBubbleSprite.rotation,
        };

        // 待機動畫仍維持：上浮 4px, 放大至基準尺寸的 1.03 倍, 旋轉 1 度, 1600ms, yoyo, repeat: -1
        this.currentBubbleIdleTween = this.tweens.add({
            targets: this.currentBubbleSprite,
            y: this.currentBubbleBaseState.y - 4, // 上浮 4px
            scaleX: this.currentBubbleBaseState.scaleX * 1.03, // 放大至基準尺寸的 1.03 倍
            scaleY: this.currentBubbleBaseState.scaleY * 1.03,
            rotation: this.currentBubbleBaseState.rotation + Phaser.Math.DegToRad(1), // 旋轉 1 度
            duration: 1600,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1
        });
    }

    // ===== 停止目前泡泡待機動畫 =====
    stopCurrentBubbleIdleAnimation() {
        if (this.currentBubbleIdleTween) {
            this.currentBubbleIdleTween.stop();
            this.currentBubbleIdleTween = null;
        }

        // 停止舊 Tween 後，恢復固定基準狀態。
        if (this.currentBubbleSprite) {
            this.currentBubbleSprite.x = this.currentBubbleX;
            this.currentBubbleSprite.y = this.currentBubbleY;
            this.currentBubbleSprite.displayWidth = BUBBLE_RADIUS * 2;
            this.currentBubbleSprite.displayHeight = BUBBLE_RADIUS * 2;
            this.currentBubbleSprite.rotation = 0;
        }
    }

    // ===== 重新補充盤面五排 =====
    refillBoardWithFiveRows() {
      // 1. 清空盤面資料 - 銷毀所有現有泡泡精靈
      for (let row = 0; row < this.grid.length; row++) {
        if (!this.grid[row]) continue
        for (let col = 0; col < this.grid[row].length; col++) {
          const bubble = this.grid[row][col]
          if (bubble) {
            // 停止所有進行中的抖動動畫
            if (bubble.frozenOverlay && bubble.frozenOverlay.shakeActiveTween) {
              bubble.frozenOverlay.shakeActiveTween.stop()
              bubble.frozenOverlay.shakeActiveTween = null
            }
            if (bubble.burnedOverlay && bubble.burnedOverlay.shakeActiveTween) {
              bubble.burnedOverlay.shakeActiveTween.stop()
              bubble.burnedOverlay.shakeActiveTween = null
            }
            
            // 銷毀狀態圖片
            if (bubble.frozenOverlay) {
              bubble.frozenOverlay.destroy()
              bubble.frozenOverlay = null
            }
            if (bubble.burnedOverlay) {
              bubble.burnedOverlay.destroy()
              bubble.burnedOverlay = null
            }
            
            // 銷毀泡泡精靈
            if (bubble.sprite) {
              bubble.sprite.destroy()
            }
          }
        }
      }
      
      // 2. 重設盤面為空白盤面
      this.grid = []
      console.log('盤面已清空，準備建立新的五排泡泡')

      // 3. 從第 0 列開始建立五排泡泡
      for (let i = 0; i < 5; i++) {
        const newRow = i  // 固定從第 0 列開始
        const numCols = maxColsForRow(newRow, this.currentTopRowOffsetDirection)

        // 確保 grid 有足夠行數
        while (this.grid.length <= newRow) {
          this.grid.push([])
        }
        if (!this.grid[newRow]) {
          this.grid[newRow] = []
        }

        // 為新行新增隨機食材泡泡（全部為普通泡泡，不帶冷凍或燒焦狀態）
        for (let col = 0; col < numCols; col++) {
          const type = randomType()
          const bubble = this.createGridBubble(col, newRow, type, this.currentTopRowOffsetDirection)
          this.grid[newRow][col] = bubble
        }
      }

      console.log('五排泡泡建立完成，現在重設盤面清空獎勵防重複狀態')
      
      // 4. 重設盤面清空獎勵防重複狀態（在五排建立完成後）
      this.isBoardClearRewardTriggered = false
      console.log('盤面清空獎勵防重複狀態已重設，玩家可再次清空盤面獲得獎勵')
    }

    // ===== 下壓盤面：所有泡泡向下移動一列，頂部新增隨機食材 =====
    pressDownBubbles() {
      this.currentTopRowOffsetDirection = 1 - this.currentTopRowOffsetDirection; // 切換頂列交錯方向
      const newGrid = [];

      // 1. 所有現有泡泡 row+1，col 保持不變
      for (let row = 0; row < this.grid.length; row++) {
        if (!this.grid[row]) continue;
        for (let col = 0; col < this.grid[row].length; col++) {
          const oldBubble = this.grid[row][col];
          if (oldBubble) {
            const newRow = row + 1;
            const newCol = col; // col 完全保持不變

            // 確保 newGrid 有足夠的行數
            while (newGrid.length <= newRow) {
              newGrid.push([]);
            }
            // 確保 newGrid[newRow] 是陣列
            if (!newGrid[newRow]) {
              newGrid[newRow] = [];
            }

            // 將舊泡泡移動到新位置
            // 不需要銷毀舊的 sprite，直接更新其位置
            oldBubble.row = newRow;
            oldBubble.col = newCol;
            const newPos = hexToWorld(newCol, newRow, this.currentTopRowOffsetDirection);
            const oldScreenX = oldBubble.sprite.x;
            oldBubble.sprite.setPosition(newPos.x, newPos.y);

            // ====== 新增：處理抖動動畫和更新原始位置 ====== 
            // 如果狀態圖片正在抖動，停止舊的抖動動畫
            if (oldBubble.frozenOverlay && oldBubble.frozenOverlay.shakeActiveTween) {
              oldBubble.frozenOverlay.shakeActiveTween.stop();
              oldBubble.frozenOverlay.shakeActiveTween = null;
            }
            if (oldBubble.burnedOverlay && oldBubble.burnedOverlay.shakeActiveTween) {
              oldBubble.burnedOverlay.shakeActiveTween.stop();
              oldBubble.burnedOverlay.shakeActiveTween = null;
            }
            // 更新泡泡的正確位置記錄
            oldBubble.originalX = newPos.x;
            oldBubble.originalY = newPos.y;
            // ===========================================

            // 主動同步狀態圖片位置（冷凍或燒焦狀態圖片跟隨泡泡移動）
            this.syncBubbleOverlayPosition(oldBubble);

            // 將泡泡添加到新網格
            newGrid[newRow][newCol] = oldBubble;
          }
        }
      }

      // 2. 最上方 row 0 新增一列新泡泡 (15 顆)
      const newTopRowIndex = 0;
      while (newGrid.length <= newTopRowIndex) {
        newGrid.push([]);
      }
      if (!newGrid[newTopRowIndex]) {
        newGrid[newTopRowIndex] = [];
      }

      const numColsForNewRow = maxColsForRow(newTopRowIndex, this.currentTopRowOffsetDirection); // 最頂層固定 15 顆
      for (let col = 0; col < numColsForNewRow; col++) {
        const type = randomType();
        const bubble = this.createGridBubble(col, newTopRowIndex, type, this.currentTopRowOffsetDirection);
        newGrid[newTopRowIndex][col] = bubble;
      }

      // 3. 更新 this.grid 為 newGrid
      this.grid = newGrid;


    }

  // ===== Game Over 檢查 =====
  checkGameOver() {
    for (let row = 0; row < this.grid.length; row++) {
      if (!this.grid[row]) continue
      for (let col = 0; col < this.grid[row].length; col++) {
        const cell = this.grid[row][col]
        if (!cell) continue
        const pos = hexToWorld(col, row, this.currentTopRowOffsetDirection)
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
      // 確保遊戲結束音效只播放一次
      if (this.hasPlayedGameOverSound) return
      this.hasPlayedGameOverSound = true
      
      this.isGameOver = true
      this.canShoot = false
      this.canSwap = false
      if (this.customerTimerEvent) {
        this.customerTimerEvent.remove(false)
      }

      if (this.playTimerEvent) {
        this.playTimerEvent.remove(false)
        this.playTimerEvent = null
      }

      // 停止背景音樂並播放遊戲結束音效
       if (this.bgmSound && this.bgmSound.isPlaying) {
         this.bgmSound.stop()
       }
       this.playSfx('game_over', { volume: 1 })
       this.stopCurrentBubbleIdleAnimation(); // 遊戲結束時停止泡泡待機動畫

       // ===== 背景 =====
       // the_end_bg.png 800×600
      const bg = this.add.image(400, 300, 'the_end_bg')
      bg.setDisplaySize(800, 600)
      bg.setDepth(20)
      bg.setOrigin(0.5)

      // ===== 廚師動畫 =====
      // 位置：X=111, Y=435，尺寸：150×298
      // 確保每次呼叫 triggerGameOver 時，清除舊的動畫計時器
      this.clearChefAnimationTimers();

      // 如果 this.chefSprite 不存在，或已失效、 inactive，則重新建立
      if (!this.chefSprite || !this.chefSprite.active || !this.chefSprite.scene) {
        this.chefSprite = this.add.image(111, 435, 'the_end_chef_01');
        this.chefSprite.setDisplaySize(150, 298);
        this.chefSprite.setDepth(21);
        this.chefSprite.setOrigin(0.5);
      }
      
      // 確保每次進入 triggerGameOver() 時都明確設定為可見、啟用並設定紋理
      this.chefSprite.setVisible(true);
      this.chefSprite.setActive(true);
      this.chefSprite.setTexture('the_end_chef_01');

      const chefAnimationSequence = [
        { key: 'the_end_chef_01', duration: 175 },
        { key: 'the_end_chef_02', duration: 175 },
        { key: 'the_end_chef_03', duration: 175 },
        { key: 'the_end_chef_03', duration: 2000 }, // 停留在 the_end_chef_03 共 2 秒
        { key: 'the_end_chef_02', duration: 175 },
        { key: 'the_end_chef_01', duration: 175 },
        { key: 'the_end_chef_01', duration: 2000 }  // 停留在 the_end_chef_01 共 2 秒
      ];

      let currentSequenceIndex = 0;

      const playChefAnimation = () => {
        // 清除現有的計時器，避免重複建立
        if (this.chefAnimationTimer) {
          this.chefAnimationTimer.remove();
        }

        const currentFrameData = chefAnimationSequence[currentSequenceIndex];
        if (currentFrameData) {
          this.chefSprite.setTexture(currentFrameData.key);
          this.chefAnimationTimer = this.time.delayedCall(currentFrameData.duration, () => {
            currentSequenceIndex = (currentSequenceIndex + 1) % chefAnimationSequence.length;
            playChefAnimation(); // 繼續播放下一個幀
          }, [], this);
        }
      };

      playChefAnimation(); // 開始播放動畫

      // ===== 統計數字（無標題） =====
      const textStyle = {
        fontSize: '50px',
        color: '#4d2606',
        fontFamily: 'Noto Sans TC',
        fontStyle: 'bold',
        stroke: '#4d2606',
        strokeThickness: 1
      }

      // 總分 X=391, Y=220
      this.add.text(391, 220, `${this.score}`, textStyle)
        .setOrigin(0, 0.5)
        .setDepth(21)

      // 完成顧客 X=444, Y=298
      this.add.text(444, 298, `${this.customerCount}`, textStyle)
        .setOrigin(0, 0.5)
        .setDepth(21)

      // 完成料理 X=444, Y=382
      this.add.text(444, 382, `${this.totalCompletedDishCount}`, textStyle)
        .setOrigin(0, 0.5)
        .setDepth(21)

      // ===== Retry 按鈕 =====
      // 圖片：the_end_btn_retry.png，尺寸：192×78，位置：X=312, Y=490
      const retryButton = this.add.image(312, 490, 'the_end_btn_retry')
      retryButton.setDisplaySize(192, 78)
      retryButton.setDepth(21)
      retryButton.setOrigin(0.5)
      retryButton.setInteractive()

      // Retry 按鈕 Hover 效果
      retryButton.on('pointerover', () => {
        if (this.customCursor) {
          this.customCursor.setHoverState(true)
        }
        this.tweens.add({
          targets: retryButton,
          scaleX: 1.08,
          scaleY: 1.08,
          duration: 120,
          ease: 'Back.easeOut'
        })
      })

      retryButton.on('pointerout', () => {
        if (this.customCursor) {
          this.customCursor.setHoverState(false)
        }
        this.tweens.add({
          targets: retryButton,
          scaleX: 1,
          scaleY: 1,
          duration: 120,
          ease: 'Back.easeOut'
        })
      })

      retryButton.on('pointerdown', () => {
        this.clearChefAnimationTimers(); // 清除廚師動畫計時器
        if (this.bgmSound && this.bgmSound.isPlaying) {
          this.bgmSound.stop()
        }
        this.scene.restart()
      })

      // ===== Home 按鈕 =====
      // 圖片：the_end_btn_home.png，尺寸：192×78，位置：X=514, Y=490
      const homeButton = this.add.image(514, 490, 'the_end_btn_home')
      homeButton.setDisplaySize(192, 78)
      homeButton.setDepth(21)
      homeButton.setOrigin(0.5)
      homeButton.setInteractive()

      // Home 按鈕 Hover 效果
      homeButton.on('pointerover', () => {
        if (this.customCursor) {
          this.customCursor.setHoverState(true)
        }
        this.tweens.add({
          targets: homeButton,
          scaleX: 1.08,
          scaleY: 1.08,
          duration: 120,
          ease: 'Back.easeOut'
        })
      })

      homeButton.on('pointerout', () => {
        if (this.customCursor) {
          this.customCursor.setHoverState(false)
        }
        this.tweens.add({
          targets: homeButton,
          scaleX: 1,
          scaleY: 1,
          duration: 120,
          ease: 'Back.easeOut'
        })
      })

      homeButton.on('pointerdown', () => {
        this.clearChefAnimationTimers(); // 清除廚師動畫計時器
        if (this.bgmSound && this.bgmSound.isPlaying) {
          this.bgmSound.stop()
        }
        this.scene.start('StartScene')
      })

      // 處理按鈕的滑鼠互動來更新自訂游標狀態
      const gameOverInteractiveElements = [retryButton, homeButton]
      gameOverInteractiveElements.forEach(element => {
        element.on('pointerover', () => { if (this.customCursor) this.customCursor.setHoverState(true) })
        element.on('pointerout', () => { if (this.customCursor) this.customCursor.setHoverState(false) })
      })
    }

  // ===== 遊戲更新迴圈 =====
  update(time, delta) {
    if (this.isGameOver) return
    if (this.isCustomerTransitioning) return

    // 更新飛行泡泡
    this.updateFlyingBubble(delta)

     // 繪製瞄準線（僅在可射擊且無飛行泡泡時）
     this.drawAimLine()
   }
    // ===== 隨機清除最多 5 個燒焦泡泡獎勵 (小朋友) =====
    clearRandomBurnedBubblesReward() {
    // 1. 收集盤面上所有燒焦泡泡
    const allBurnedBubbles = []
    for (let row = 0; row < this.grid.length; row++) {
      if (!this.grid[row]) continue
      for (let col = 0; col < this.grid[row].length; col++) {
        const bubble = this.grid[row][col]
        if (bubble && bubble.burned) {
          allBurnedBubbles.push({ bubble: bubble, col: col, row: row })
        }
      }
    }

    // 盤面存在燒焦泡泡時，維持目前規則
    if (allBurnedBubbles.length > 0) {
      // 2. 隨機選取最多 5 顆燒焦泡泡。若燒焦泡泡少於 5 顆，就全部清除。
      // 3. 被選中的燒焦泡泡直接整顆清除。
      let bubblesToClear = []
      Phaser.Utils.Array.Shuffle(allBurnedBubbles)
      bubblesToClear = allBurnedBubbles.slice(0, Math.min(5, allBurnedBubbles.length))

      let actualClearedCount = 0
      if (bubblesToClear.length > 0) {
        console.log(`小朋友獎勵：準備清除 ${bubblesToClear.length} 顆燒焦泡泡`)
        for (const item of bubblesToClear) {
          this.removeGridBubble(item.col, item.row)
          actualClearedCount++
        }
      }

      // 8. 有實際清除燒焦泡泡時，執行既有浮空判定。
      if (actualClearedCount > 0) {
        console.log(`小朋友獎勵：實際清除了 ${actualClearedCount} 顆燒焦泡泡，執行浮空判定。`)
        const floatingRemoved = this.removeFloatingBubbles()
        if (floatingRemoved > 0) {
          // 9. 浮空泡泡依既有分數規則處理。
          this.addScore(floatingRemoved * 20) // 浮空泡泡得分
          console.log(`小朋友獎勵：浮空判定清除了 ${floatingRemoved} 顆浮空泡泡。`)
        }
       }

       // 播放一般獎勵音效
       this.playSfx('reward_effect', { volume: 1 })
    } else {
      // 如果盤面完全沒有燒焦泡泡，進行保底清除效果
      console.log('盤面上沒有燒焦泡泡，執行保底隨機清除效果')

      // 收集盤面上所有現有泡泡
      const allBubbles = []
      for (let row = 0; row < this.grid.length; row++) {
        if (!this.grid[row]) continue
        for (let col = 0; col < this.grid[row].length; col++) {
          const bubble = this.grid[row][col]
          if (bubble) {
            allBubbles.push({ bubble: bubble, col: col, row: row })
          }
        }
      }

      // 若盤面完全沒有泡泡，則不進行隨機清除，交由既有的盤面清空獎勵流程處理
      if (allBubbles.length === 0) {
        console.log('盤面完全沒有泡泡，不進行隨機清除')
       // 播放一般獎勵音效
       this.playSfx('reward_effect', { volume: 1 })
        return
      }

      // 隨機選取最多 5 顆泡泡進行清除
      Phaser.Utils.Array.Shuffle(allBubbles)
      const bubblesToClear = allBubbles.slice(0, Math.min(5, allBubbles.length))

      let actualClearedCount = 0
      if (bubblesToClear.length > 0) {
        console.log(`保底清除 ${bubblesToClear.length} 顆泡泡`)
        for (const item of bubblesToClear) {
          this.removeGridBubble(item.col, item.row)
          actualClearedCount++
        }
      }

      // 清除完成後執行浮空泡泡判定
      if (actualClearedCount > 0) {
        const floatingRemoved = this.removeFloatingBubbles()
        if (floatingRemoved > 0) {
          this.addScore(floatingRemoved * 20) // 浮空泡泡得分
          console.log(`清除 ${floatingRemoved} 顆浮空泡泡`)
        }
      }

       // 播放一般獎勵音效
       this.playSfx('reward_effect', { volume: 1 })
     }
    }

  // ===== 料理完成視覺特效 - 簡潔料理完成演出 =====
  playSunExplosionEffect(order) {
    const effectX = 290 // 特效中心 X 座標
    const effectY = 290 // 特效中心 Y 座標
    const dishTexture = order.id
    const dishName = order.name

    // 儲存所有特效元素以便後續銷毀
    const effectElements = {
      whiteFlash: null,
      dishImage: null,
      dishText: null,
      goldenRing1: null,
      goldenRing2: null,
      radialGlowOuter: null,
      radialGlowMiddle: null,
      radialGlowCore: null,
      tweens: [] // 追蹤所有 Tween 以便銷毀
    }

    // ===== 1. 淡金白色圓形閃光 (約 120～180ms 內擴大並淡出) =====
    effectElements.whiteFlash = this.add.circle(effectX, effectY, 1, 0xFFFFFF)
      .setAlpha(1)
      .setDepth(15)
      .setScale(0) // 初始縮放為0

    const flashDuration = Phaser.Math.Between(80, 120) // 隨機 80-120ms
    effectElements.tweens.push(this.tweens.add({
      targets: effectElements.whiteFlash,
      scale: 2.5, // 擴大到一定大小
      alpha: 0, // 淡出
      duration: flashDuration,
      ease: 'Quad.easeOut',
      onComplete: () => {
        effectElements.whiteFlash.destroy()
        effectElements.whiteFlash = null
      }
    }))

    // ===== 2. 料理圖片 (固定等比例尺寸 115×94px) =====
    // 首先取得圖片原始尺寸以計算縮放
    const texture = this.textures.get(dishTexture)
    const originalWidth = texture.source[0].width
    const originalHeight = texture.source[0].height
    const originalAspect = originalWidth / originalHeight

    // 調整後的目標展示尺寸，以最短邊接近 94px，長邊約 115～130px 且不拉伸或裁切
    // 這裡我們將寬度限制設為 130，高度限制設為 94，然後找出最能符合且保持比例的縮放
    const maxWidth = 130; // 長邊約 115～130px
    const minSide = 94; // 最短邊至少接近 94px

    let targetScale; // 基礎縮放值

    // 確保最短邊至少接近 94px
    if (originalWidth < originalHeight) {
      // 原始圖片是直向
      targetScale = minSide / originalWidth;
      // 如果縮放後的高度超過最大允許的高度，則改以高度為基準
      if (originalHeight * targetScale > maxWidth) {
        targetScale = maxWidth / originalHeight;
      }
    } else {
      // 原始圖片是橫向或正方形
      targetScale = minSide / originalHeight;
      // 如果縮放後的寬度超過最大允許的寬度，則改以寬度為基準
      if (originalWidth * targetScale > maxWidth) {
        targetScale = maxWidth / originalWidth;
      }
    }
    const baseScale = targetScale; // 最終的基礎縮放比例

    // 初始進場尺寸為正常展示尺寸的 35%
    const initialScale = baseScale * 0.35
    // 彈出時放大至正常展示尺寸的 1.3 倍
    const peakScale = baseScale * 1.3

    effectElements.dishImage = this.add.image(effectX, effectY, dishTexture)
      .setScale(initialScale)
      .setAlpha(1)
      .setDepth(16)

    effectElements.tweens.push(this.tweens.add({
      targets: effectElements.dishImage,
      scaleX: peakScale,
      scaleY: peakScale,
      duration: 400,
      ease: 'Back.easeOut',
      rotation: Phaser.Math.DegToRad(12), // 新增旋轉效果
      onComplete: () => {
        effectElements.tweens.push(this.tweens.add({
          targets: effectElements.dishImage,
          scaleX: baseScale, // 回到正常展示大小
          scaleY: baseScale,
          duration: 200,
          ease: 'Sine.easeIn'
        }))
      }
    }))

    // ===== 3. 三圈金色擴散圓環 =====
    const ringColor = 0xFFFF00 // 更亮的金黃色
    const ringDuration = 550 // 總持續時間

    // 第一圈立即播放
    effectElements.goldenRing1 = this.add.graphics()
      .setDepth(14)

    effectElements.tweens.push(this.tweens.add({
      targets: { radius: 1, alpha: 0.9 },
      radius: 180, // 擴大半徑
      alpha: 0, // 淡出
      duration: ringDuration,
      ease: 'Quad.easeOut',
      onUpdate: (tween) => {
        if (effectElements.goldenRing1 && effectElements.goldenRing1.active) {
          effectElements.goldenRing1.clear()
          effectElements.goldenRing1.lineStyle(6, ringColor, tween.targets[0].alpha)
          effectElements.goldenRing1.strokeCircle(effectX, effectY, tween.targets[0].radius)
        }
      },
      onComplete: () => {
        if (effectElements.goldenRing1) {
          effectElements.goldenRing1.destroy()
          effectElements.goldenRing1 = null
        }
      }
    }))

    // 第二圈延遲約 100ms
    this.time.delayedCall(100, () => {
      effectElements.goldenRing2 = this.add.graphics()
        .setDepth(14)

      effectElements.tweens.push(this.tweens.add({
        targets: { radius: 1, alpha: 0.9 },
        radius: 180,
        alpha: 0,
        duration: ringDuration,
        ease: 'Quad.easeOut',
        onUpdate: (tween) => {
          if (effectElements.goldenRing2 && effectElements.goldenRing2.active) {
            effectElements.goldenRing2.clear()
            effectElements.goldenRing2.lineStyle(6, ringColor, tween.targets[0].alpha)
            effectElements.goldenRing2.strokeCircle(effectX, effectY, tween.targets[0].radius)
          }
        },
        onComplete: () => {
          if (effectElements.goldenRing2) {
            effectElements.goldenRing2.destroy()
            effectElements.goldenRing2 = null
          }
        }
      }))
    })

    // 第三圈延遲約 200ms (新增)
    this.time.delayedCall(200, () => {
      effectElements.goldenRing3 = this.add.graphics()
        .setDepth(14)

      effectElements.tweens.push(this.tweens.add({
        targets: { radius: 1, alpha: 0.9 },
        radius: 180,
        alpha: 0,
        duration: ringDuration,
        ease: 'Quad.easeOut',
        onUpdate: (tween) => {
          if (effectElements.goldenRing3 && effectElements.goldenRing3.active) {
            effectElements.goldenRing3.clear()
            effectElements.goldenRing3.lineStyle(6, ringColor, tween.targets[0].alpha)
            effectElements.goldenRing3.strokeCircle(effectX, effectY, tween.targets[0].radius)
          }
        },
        onComplete: () => {
          if (effectElements.goldenRing3) {
            effectElements.goldenRing3.destroy()
            effectElements.goldenRing3 = null
          }
        }
      }))
    })
    // ===== 4. 12 條分段放射光 (三層柔光，每條 9 段) =====
    // 外層柔光
    effectElements.radialGlowOuter = this.add.graphics()
      .setDepth(11)

    // 立即執行一次 Blur 相容性檢查與套用
    if (effectElements.radialGlowOuter && effectElements.radialGlowOuter.postFX && typeof effectElements.radialGlowOuter.postFX.addBlur === 'function') {
        try {
            effectElements.radialGlowOuter.postFX.addBlur(7);
        } catch (e) {
            console.warn("radialGlowOuter addBlur failed, using graphics fallback:", e);
        }
    }
    // 中層金光
    effectElements.radialGlowMiddle = this.add.graphics()
      .setDepth(12)
    // 中心亮芯
    effectElements.radialGlowCore = this.add.graphics()
      .setDepth(13)

    // 預先生成光柱配置（16 條，每條配置固定，不在 onUpdate 中隨機生成）
    const rayCount = 16
    const rayConfigs = []
    for (let i = 0; i < rayCount; i++) {
      // 基礎角度均勻分布
      const baseAngle = (i / rayCount) * Math.PI * 2
      // 加入 ±4～6 度的小幅差異
      const angleVariance = Phaser.Math.Between(4, 6) * (Math.random() > 0.5 ? 1 : -1)
      const angleVarianceRad = Phaser.Math.DegToRad(angleVariance)
      // 光柱長度不同，約 55～95px
      const rayLength = Phaser.Math.Between(55, 95)
      
      rayConfigs.push({
        angle: baseAngle + angleVarianceRad,
        length: rayLength
      })
    }

    // 每條光柱配置參數
    const segmentCount = 9
    // 線寬與 Alpha 配置（9 段）
    const lineWidths = [36, 30, 27, 21, 15, 10.5, 6, 3, 1.5]
    const alphas = [0.425, 0.35, 0.30, 0.25, 0.19, 0.10, 0.05, 0.025, 0.0125]
    const colors = [0xffffd6, 0xffffd6, 0xffedb8, 0xffedb8, 0xffedb8, 0xffe6a8, 0xffe6a8, 0xffe6a8, 0xffe6a8]

    // 動畫參數
    const animationDuration = 700 // 約 700ms 內完成動畫
    const maxRotationAngle = Phaser.Math.DegToRad(14) // 約 14 度旋轉
    const extensionLength = 12 // 光柱伸長約 10～14px

    effectElements.tweens.push(this.tweens.add({
      targets: { rotation: 0, alphaPhase: 0, extension: 0 }, // alphaPhase 用於控制兩階段淡出
      rotation: maxRotationAngle,
      extension: extensionLength,
      duration: animationDuration,
      ease: 'Sine.easeOut',
      onUpdate: (tween) => {
        const currentRotation = tween.targets[0].rotation
        const currentExtension = tween.targets[0].extension
        let currentAlpha; // 計算出的當前 alpha 值
        const progress = tween.progress;

        // 前 200ms 維持 Alpha 1，之後 500ms 淡出至 0
        if (progress <= (200 / animationDuration)) {
          currentAlpha = 1;
        } else {
          // 計算淡出階段的進度 (從 200ms 到 700ms)
          const fadeOutDuration = animationDuration - 200;
          const fadeOutProgress = (tween.elapsed - 200) / fadeOutDuration;
          currentAlpha = 1 - fadeOutProgress; // 從 1 淡出到 0
        }

        currentAlpha = Phaser.Math.Clamp(currentAlpha, 0, 1); // 確保 Alpha 值在 0 到 1 之間

        effectElements.radialGlowOuter.clear()
        effectElements.radialGlowMiddle.clear()
        effectElements.radialGlowCore.clear()

        // 為每條光柱繪製分段
        for (let rayIdx = 0; rayIdx < rayCount; rayIdx++) {
          const rayConfig = rayConfigs[rayIdx]
          const rayAngle = rayConfig.angle + currentRotation
          const totalRayLength = rayConfig.length + currentExtension

          // 分段繪製每條光柱
          for (let segIdx = 0; segIdx < segmentCount; segIdx++) {
            const segmentLength = totalRayLength / segmentCount
            const x1 = effectX + Math.cos(rayAngle) * (segmentLength * segIdx)
            const y1 = effectY + Math.sin(rayAngle) * (segmentLength * segIdx)
            const x2 = effectX + Math.cos(rayAngle) * (segmentLength * (segIdx + 1))
            const y2 = effectY + Math.sin(rayAngle) * (segmentLength * (segIdx + 1))

            const lineWidth = lineWidths[segIdx]
            const segmentAlpha = alphas[segIdx] * currentAlpha
            const segmentColor = colors[segIdx]

            // 外層柔光 (線寬 1.65 倍，Alpha 0.3 倍)
            const outerWidth = lineWidth * 1.65
            const outerAlpha = segmentAlpha * 0.3
            const outerAngleOffset = Phaser.Math.DegToRad(1) // 偏移 1 度
            effectElements.radialGlowOuter.lineStyle(outerWidth, 0xffe6a8, outerAlpha)
            effectElements.radialGlowOuter.lineBetween(
              effectX + Math.cos(rayAngle + outerAngleOffset) * (segmentLength * segIdx),
              effectY + Math.sin(rayAngle + outerAngleOffset) * (segmentLength * segIdx),
              effectX + Math.cos(rayAngle + outerAngleOffset) * (segmentLength * (segIdx + 1)),
              effectY + Math.sin(rayAngle + outerAngleOffset) * (segmentLength * (segIdx + 1))
            )

            // 中層金光 (主線)
            effectElements.radialGlowMiddle.lineStyle(lineWidth, segmentColor, segmentAlpha)
            effectElements.radialGlowMiddle.lineBetween(x1, y1, x2, y2)

            // 中心亮芯 (線寬 0.38 倍，Alpha 1.2 倍，上限 0.65)
            const coreWidth = Math.max(1, lineWidth * 0.38)
            const coreAlpha = Math.min(0.65, segmentAlpha * 1.2)
            effectElements.radialGlowCore.lineStyle(coreWidth, 0xffffff, coreAlpha)
            effectElements.radialGlowCore.lineBetween(x1, y1, x2, y2)
          }
        }
      },
      onComplete: () => {
        if (effectElements.radialGlowOuter && effectElements.radialGlowOuter.active) {
          effectElements.radialGlowOuter.destroy()
          effectElements.radialGlowOuter = null
        }
        if (effectElements.radialGlowMiddle && effectElements.radialGlowMiddle.active) {
          effectElements.radialGlowMiddle.destroy()
          effectElements.radialGlowMiddle = null
        }
        if (effectElements.radialGlowCore && effectElements.radialGlowCore.active) {
          effectElements.radialGlowCore.destroy()
          effectElements.radialGlowCore = null
        }
      }
    }))

    // ===== 5. 「料理名稱＋完成！」文字 (下方顯示，固定位置，縮放彈跳後淡出) =====
    const textBaseY = effectY + 85; // 文字位置固定在料理中心下方 85px
    const textInitialScale = 0.75; // 初始縮放為正常大小的 75%
    const textPeakScale = 1.25; // 略微放大至正常大小的 1.25 倍
    const textNormalScale = 1.05; // 回彈至正常大小 1.05 倍

    effectElements.dishText = this.add.text(effectX, textBaseY, `${dishName} 完成！`, {
      fontSize: '30px',
      color: '#f5b53f',
      fontFamily: '"Fredoka","Huninn","Noto Sans TC", Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#221507',
      strokeThickness: 2
    })
      .setOrigin(0.5)
      .setAlpha(0)
      .setScale(textInitialScale) // 初始縮放
      .setDepth(17)

    // 第一段：淡入並略微放大
    effectElements.tweens.push(this.tweens.add({
      targets: effectElements.dishText,
      alpha: 1, // 淡入
      scaleX: textPeakScale, // 略微放大
      scaleY: textPeakScale,
      duration: Phaser.Math.Between(200, 250), // 200～250ms
      ease: 'Quad.easeOut',
      onComplete: () => {
        // 第二段：回彈至正常大小
        effectElements.tweens.push(this.tweens.add({
          targets: effectElements.dishText,
          scaleX: textNormalScale, // 回彈至正常大小
          scaleY: textNormalScale,
          duration: Phaser.Math.Between(150, 200), // 150～200ms
          ease: 'Sine.easeIn',
          onComplete: () => {
            // 第三段：停留後淡出
            this.time.delayedCall(Phaser.Math.Between(500, 550), () => { // 停留 500～550ms
              effectElements.tweens.push(this.tweens.add({
                targets: effectElements.dishText,
                alpha: 0, // 淡出
                duration: Phaser.Math.Between(300, 350), // 300～350ms
                ease: 'Linear',
                onComplete: () => {
                  effectElements.dishText.destroy()
                  effectElements.dishText = null
                }
              }))
            })
          }
        }))
      }
    }))

    // ===== 6. 約 560ms 後，料理圖片縮小並飛向右上方完成料理顯示區，再淡出銷毀 =====
    this.time.delayedCall(860, () => {
      const targetX = 617 + (this.completedDishNames.length * 38) - 19; // 右上方完成料理顯示區的 X 座標
      const targetY = 151; // 右上方完成料理顯示區的 Y 座標

      effectElements.tweens.push(this.tweens.add({
        targets: effectElements.dishImage,
        x: targetX,
        y: targetY,
        scaleX: initialScale, // 縮小至初始進場尺寸的 35%
        scaleY: initialScale,
        alpha: 0, // 淡出
        duration: 300, // 飛行時間
        ease: 'Sine.easeIn',
        onComplete: () => {
          effectElements.dishImage.destroy()
          effectElements.dishImage = null
        }
      }))
    })

    // ===== 7. 整段演出控制在約 1500ms，清理所有臨時物件 (最終清理) =====
    this.time.delayedCall(1500, () => {
      // 確保所有未銷毀的物件都被銷毀
      if (effectElements.whiteFlash) { effectElements.whiteFlash.destroy(); effectElements.whiteFlash = null; }
      if (effectElements.dishImage) { effectElements.dishImage.destroy(); effectElements.dishImage = null; }
      if (effectElements.dishText) { effectElements.dishText.destroy(); effectElements.dishText = null; }
      if (effectElements.goldenRing1 && effectElements.goldenRing1.active) { effectElements.goldenRing1.destroy(); effectElements.goldenRing1 = null; }
      if (effectElements.goldenRing2 && effectElements.goldenRing2.active) { effectElements.goldenRing2.destroy(); effectElements.goldenRing2 = null; }
      if (effectElements.goldenRing3 && effectElements.goldenRing3.active) { effectElements.goldenRing3.destroy(); effectElements.goldenRing3 = null; }
      if (effectElements.radialGlowOuter) { effectElements.radialGlowOuter.destroy(); effectElements.radialGlowOuter = null; }
      if (effectElements.radialGlowMiddle) { effectElements.radialGlowMiddle.destroy(); effectElements.radialGlowMiddle = null; }
      if (effectElements.radialGlowCore) { effectElements.radialGlowCore.destroy(); effectElements.radialGlowCore = null; }

      // 停止所有 Tween (理論上此時應已完成或銷毀)
      effectElements.tweens.forEach(tween => {
        if (tween && tween.isPlaying()) {
          tween.stop()
        }
      })
       effectElements.tweens = []
     })
   }

    // ===== 更新 HUD 階段顯示 =====
    updateLevelHUD() {
      let level = 1;
      if (this.customerCount >= 1 && this.customerCount <= 10) {
        level = 1;
      } else if (this.customerCount >= 11 && this.customerCount <= 20) {
        level = 2;
      } else if (this.customerCount >= 21 && this.customerCount <= 30) {
        level = 3;
      } else if (this.customerCount >= 31 && this.customerCount <= 40) {
        level = 4;
      } else if (this.customerCount >= 41) {
        level = 5;
      }
       this.levelText.setText(`Lv${level}`);
     }
   }

// ===== 自訂游標類別 =====
class CustomCursor {
  constructor(scene) {
    this.scene = scene;
    this.cursorImage = null;
    this.isHoveringInteractive = false; // 追蹤是否懸停在互動元素上
    this.isHidden = false; // 追蹤游標是否被隱藏
    this.activePointers = 0; // 追蹤活動的 pointer 數量

    this.initCursor();
  }

  initCursor() {
    // 隱藏系統游標
    this.scene.game.canvas.style.cursor = 'none';

    // 建立自訂游標圖片
    this.cursorImage = this.scene.add.image(0, 0, 'ui_cursor')
      .setOrigin(0.13, 0.13) // 調整 Origin，讓游標尖端與點擊位置一致
      .setDisplaySize(48, 48) // 固定顯示尺寸
      .setDepth(10000) // 設定最高深度
      .setScrollFactor(0); // 不隨相機捲動

    this.isHidden = false;

    // 監聽 pointermove 事件來更新游標位置
    this.scene.input.on('pointermove', this.updateCursorPosition, this);
    // 監聽 pointerdown 和 pointerup 事件來切換游標圖片
    this.scene.input.on('pointerdown', this.onPointerDown, this);
    this.scene.input.on('pointerup', this.onPointerUp, this);
    this.scene.input.on('gameout', this.onGameOut, this); // 滑鼠離開遊戲視窗
    this.scene.input.on('gameover', this.onGameOver, this); // 滑鼠進入遊戲視窗
  }

  // 更新游標位置
  updateCursorPosition(pointer) {
    if (this.cursorImage && !this.isHidden) {
      this.cursorImage.x = pointer.x;
      this.cursorImage.y = pointer.y;

      // 檢查是否懸停在互動元素上，並更新游標外觀
      // 這裡需要一個方法來判斷當前 pointer 是否在任何 interactive 物件上
      // 由於 Phaser 沒有直接暴露這個狀態，我們需要手動追蹤
      // 暫時先假設 this.isHoveringInteractive 已經被外部管理
      if (this.isHoveringInteractive) {
        this.setCursor('hover');
      } else {
        this.setCursor('normal');
      }
    }
  }

  // 設定游標圖片
  setCursor(type) {
    if (!this.cursorImage) return;

    let textureKey;
    switch (type) {
      case 'hover':
        textureKey = 'ui_cursor_hover';
        break;
      case 'click':
        textureKey = 'ui_cursor_click';
        break;
      case 'normal':
      default:
        textureKey = 'ui_cursor';
        break;
    }
    // 避免重複設定相同的貼圖
    if (this.cursorImage.texture.key !== textureKey) {
      this.cursorImage.setTexture(textureKey);
    }
  }

  // 處理 pointerdown 事件
  onPointerDown(pointer) {
    if (pointer.primaryDown && this.cursorImage && !this.isHidden) {
      this.setCursor('click');
    }
  }

  // 處理 pointerup 事件
  onPointerUp(pointer) {
    if (this.cursorImage && !this.isHidden) {
      // 根據是否懸停在互動元素上來決定恢復 hover 或 normal 狀態
      if (this.isHoveringInteractive) {
        this.setCursor('hover');
      } else {
        this.setCursor('normal');
      }
    }
  }

  // 處理滑鼠離開遊戲視窗
  onGameOut() {
    if (this.cursorImage) {
      this.cursorImage.setVisible(false);
      this.isHidden = true;
    }
    // 恢復系統游標（備用方案）
    this.scene.game.canvas.style.cursor = 'default';
  }

  // 處理滑鼠進入遊戲視窗
  onGameOver() {
    if (this.cursorImage) {
      this.cursorImage.setVisible(true);
      this.isHidden = false;
      this.updateCursorPosition(this.scene.input.activePointer); // 進入時更新一次位置
    }
    // 隱藏系統游標
    this.scene.game.canvas.style.cursor = 'none';
  }

  // 銷毀游標物件和事件監聽
  destroy() {
    // 移除事件監聽
    this.scene.input.off('pointermove', this.updateCursorPosition, this);
    this.scene.input.off('pointerdown', this.onPointerDown, this);
    this.scene.input.off('pointerup', this.onPointerUp, this);
    this.scene.input.off('gameout', this.onGameOut, this);
    this.scene.input.off('gameover', this.onGameOver, this);

    // 銷毀圖片
    if (this.cursorImage) {
      this.cursorImage.destroy();
      this.cursorImage = null;
    }
  }

  // 讓場景能夠設定游標的 hover 狀態
  setHoverState(isHovering) {
    this.isHoveringInteractive = isHovering;
    if (!this.scene.input.activePointer.isDown) { // 如果沒有按下滑鼠，才更新外觀
      this.setCursor(isHovering ? 'hover' : 'normal');
    }
  }
}

// ===== 加載場景 =====


    // Phaser 遊戲設定
    const config = {
      type: Phaser.AUTO,
      width: 800,
    height: 600,
    transparent: true, // 允許 Canvas 透明，讓下方 CSS 背景可見
    parent: 'game-container',
      dom: {
        createContainer: true
      },
      physics: {
        default: 'arcade',
        arcade: {
          // debug: true,
          gravity: { y: 0 }
        }
      },
      scene: [BootScene, LoadingScene, IntroScene, StartScene, GameScene]
    }

// 建立遊戲實例
const game = new Phaser.Game(config)
