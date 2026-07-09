/**
 * 料理泡泡龍遊戲骨架
 * 包含狀態列、泡泡區、顧客點餐區、發射區
 */

// 遊戲場景類別
class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' })
    // 目前泡泡與下一顆泡泡的顏色
    this.currentBubbleColor = 0x3498db
    this.nextBubbleColor = 0x2ecc71
    // 是否允許交換（發射後鎖定）
    this.canSwap = true
    // 泡泡圖形物件引用
    this.currentBubbleGraphics = null
    this.nextBubbleGraphics = null
    this.swapHintText = null
    // 情緒圖示相關
    this.emotionImage = null
    this.emotionText = null
    this.currentEmotion = 'happy'
  }

  // 預載入資源
  preload() {
    // 載入情緒圖片（若檔案不存在則自動忽略，create 時改用 emoji）
    this.load.image('emotion_happy', 'assets/images/emotion_happy.png')
    this.load.image('emotion_angry', 'assets/images/emotion_angry.png')
    this.load.image('emotion_sad', 'assets/images/emotion_sad.png')
  }

  // 建立遊戲物件
  create() {
    // 建立深色背景
    this.cameras.main.setBackgroundColor('#1a1a2e')

    const graphics = this.add.graphics()

    // ========== 上方 HUD 區 (800x60) ==========
    graphics.fillStyle(0x16213e, 1)
    graphics.fillRect(0, 0, 800, 60)
    graphics.lineStyle(1, 0x4a90d9, 1)
    graphics.strokeRect(0, 0, 800, 60)

    // HUD 文字：分數、時間、顧客、階段
    const statusStyle = { fontSize: '14px', color: '#e0e0e0', fontFamily: 'Arial' }

    this.add.text(20, 22, '分數 0', statusStyle)
    this.add.text(200, 22, '時間 00:00', statusStyle)
    this.add.text(400, 22, '顧客 0', statusStyle)
    this.add.text(580, 22, '階段 Lv1', statusStyle)

    // ========== 左側泡泡遊戲區 (600x460, y=60~520) ==========
    graphics.fillStyle(0x0f3460, 0.4)
    graphics.fillRect(0, 60, 600, 460)
    graphics.lineStyle(2, 0x4a90d9, 1)
    graphics.strokeRect(0, 60, 600, 460)

    // 泡泡區標籤
    this.add.text(10, 68, '泡泡區', { fontSize: '12px', color: '#4a90d9', fontFamily: 'Arial' })

    // ========== 下方發射區 (600x80, y=520~600) ==========
    graphics.fillStyle(0x16213e, 0.9)
    graphics.fillRect(0, 520, 600, 80)
    graphics.lineStyle(2, 0xe74c3c, 1)
    graphics.strokeRect(0, 520, 600, 80)

    // 發射區標籤
    this.add.text(10, 528, '發射區', { fontSize: '12px', color: '#e74c3c', fontFamily: 'Arial' })

    // 小廚師 placeholder（鍋子左側）
    const chefX = 220
    const chefY = 555
    graphics.fillStyle(0x2c3e50, 0.8)
    graphics.fillRect(chefX - 27, chefY - 35, 55, 70)
    graphics.lineStyle(2, 0xf39c12, 0.6)
    graphics.strokeRect(chefX - 27, chefY - 35, 55, 70)
    this.add.text(chefX, chefY, '廚師', {
      fontSize: '12px', color: '#f39c12', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 鍋子（發射器）- 橢圓形 90x55
    const cauldronX = 300
    const cauldronY = 565
    graphics.fillStyle(0x1a252f, 0.8)
    graphics.fillEllipse(cauldronX, cauldronY, 90, 55)
    graphics.lineStyle(3, 0xe67e22, 1)
    graphics.strokeEllipse(cauldronX, cauldronY, 90, 55)
    graphics.lineStyle(1, 0xf39c12, 0.6)
    graphics.strokeEllipse(cauldronX, cauldronY, 60, 35)
    this.add.text(cauldronX, cauldronY, '鍋', {
      fontSize: '16px', color: '#e67e22', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5)

    // 目前泡泡（鍋子正上方中心）
    this.currentBubbleX = 300
    this.currentBubbleY = 525
    this.currentBubbleGraphics = this.add.graphics()
    this.updateCurrentBubble()

    // 下一顆泡泡（鍋子右側）
    this.nextBubbleX = 420
    this.nextBubbleY = 555
    this.nextBubbleGraphics = this.add.graphics()
    this.updateNextBubble()

    // 下一顆泡泡提示文字
    this.swapHintText = this.add.text(this.nextBubbleX, this.nextBubbleY + 20, '按 X 交換', {
      fontSize: '11px', color: '#2ecc71', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 綁定 X 鍵交換目前泡泡與下一顆泡泡
    this.input.keyboard.on('keydown-X', () => {
      if (this.canSwap) {
        const tempColor = this.currentBubbleColor
        this.currentBubbleColor = this.nextBubbleColor
        this.nextBubbleColor = tempColor
        this.updateCurrentBubble()
        this.updateNextBubble()
      }
    })

    // ========== 右側顧客任務區 (200x540, x=600, y=60) ==========
    graphics.fillStyle(0x16213e, 0.8)
    graphics.fillRect(600, 60, 200, 540)
    graphics.lineStyle(2, 0x9b59b6, 1)
    graphics.strokeRect(600, 60, 200, 540)

    // ----- 顧客區 (x=600, y=60, w=200, h=180) -----
    graphics.fillStyle(0x2c3e50, 0.6)
    graphics.fillRect(610, 70, 180, 160)
    graphics.lineStyle(1, 0xe74c3c, 0.8)
    graphics.strokeRect(610, 70, 180, 160)

    // 顧客區標題
    this.add.text(700, 80, '目前顧客', {
      fontSize: '13px', color: '#e74c3c', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 顧客立繪 placeholder（圓形）
    graphics.lineStyle(2, 0xe74c3c, 0.5)
    graphics.strokeCircle(700, 125, 25)

    // 顧客名稱
    this.add.text(700, 158, '客人 A', {
      fontSize: '12px', color: '#bdc3c7', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 倒數計時
    this.add.text(700, 178, '30 秒', {
      fontSize: '14px', color: '#e74c3c', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5)

    // 顧客狀態
    this.add.text(700, 198, '等候中', {
      fontSize: '11px', color: '#f39c12', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // ===== 情緒圖示（顧客卡片右上角 36x36） =====
    const emotionX = 772
    const emotionY = 88
    const emotionAnchors = { happy: '😊', angry: '😡', sad: '😢' }

    if (this.textures.exists('emotion_happy')) {
      // 圖片已載入，使用 Image 顯示
      this.emotionImage = this.add.image(emotionX, emotionY, 'emotion_happy')
        .setDisplaySize(36, 36)
      this.emotionText = null
    } else {
      // 圖片不存在，使用 Text emoji placeholder
      this.emotionText = this.add.text(emotionX, emotionY, emotionAnchors.happy, {
        fontSize: '28px'
      }).setOrigin(0.5)
      this.emotionImage = null
    }

    // 情緒圖示浮動動畫
    const emotionTarget = this.emotionImage || this.emotionText
    this.tweens.add({
      targets: emotionTarget,
      y: emotionTarget.y - 4,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    })

    // ----- 已完成料理區 (x=600, y=240, w=200, h=80) -----
    graphics.fillStyle(0x2c3e50, 0.6)
    graphics.fillRect(610, 248, 180, 64)
    graphics.lineStyle(1, 0x2ecc71, 0.8)
    graphics.strokeRect(610, 248, 180, 64)

    // 已完成料理區標題
    this.add.text(700, 256, '已完成料理', {
      fontSize: '13px', color: '#2ecc71', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 5 個料理 icon placeholder
    const dishColors = [0xe74c3c, 0x3498db, 0xf1c40f, 0x2ecc71, 0x9b59b6]
    for (let i = 0; i < 5; i++) {
      const dx = 630 + i * 34
      const dy = 292
      graphics.lineStyle(2, dishColors[i], 0.6)
      graphics.strokeCircle(dx, dy, 12)
    }

    // 料理計數
    this.add.text(700, 310, '0 / 5', {
      fontSize: '11px', color: '#7f8c8d', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // ----- 點餐任務區 (x=600, y=320, w=200, h=280) -----
    graphics.fillStyle(0x2c3e50, 0.6)
    graphics.fillRect(610, 328, 180, 264)
    graphics.lineStyle(1, 0xf39c12, 0.8)
    graphics.strokeRect(610, 328, 180, 264)

    // 點餐任務區標題
    this.add.text(700, 338, '點餐任務', {
      fontSize: '13px', color: '#f39c12', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 料理卡片資料（假資料）
    const dishCards = [
      { name: '滷肉飯', recipe: '米 + 肉', count: 0, required: 3 },
      { name: '魚排飯', recipe: '米 + 魚', count: 0, required: 2 },
      { name: '蛋花湯', recipe: '蛋 + 水', count: 0, required: 1 },
      { name: '炒青菜', recipe: '菜 + 油', count: 0, required: 2 },
      { name: '滷蛋', recipe: '蛋 + 滷汁', count: 0, required: 1 }
    ]

    // 繪製最多 5 張料理卡片
    const cardHeight = 46
    const cardGap = 4
    const cardStartY = 352

    for (let i = 0; i < 5; i++) {
      const card = dishCards[i]
      const cardY = cardStartY + i * (cardHeight + cardGap)

      // 卡片背景
      graphics.fillStyle(0x1a252f, 0.8)
      graphics.fillRect(620, cardY, 160, cardHeight)
      graphics.lineStyle(1, 0xf39c12, 0.5)
      graphics.strokeRect(620, cardY, 160, cardHeight)

      // 料理名稱
      this.add.text(700, cardY + 10, card.name, {
        fontSize: '12px', color: '#f1c40f', fontFamily: 'Arial', fontStyle: 'bold'
      }).setOrigin(0.5)

      // 配方
      this.add.text(700, cardY + 24, card.recipe, {
        fontSize: '11px', color: '#bdc3c7', fontFamily: 'Arial'
      }).setOrigin(0.5)

      // 需求份數
      this.add.text(700, cardY + 38, `${card.count} / ${card.required}`, {
        fontSize: '11px', color: '#7f8c8d', fontFamily: 'Arial'
      }).setOrigin(0.5)
    }
  }

  // 更新目前泡泡顯示
  updateCurrentBubble() {
    this.currentBubbleGraphics.clear()
    this.currentBubbleGraphics.fillStyle(0x1a252f, 0.8)
    this.currentBubbleGraphics.fillCircle(this.currentBubbleX, this.currentBubbleY, 16)
    this.currentBubbleGraphics.lineStyle(2, this.currentBubbleColor, 0.8)
    this.currentBubbleGraphics.strokeCircle(this.currentBubbleX, this.currentBubbleY, 16)
  }

  // 更新下一顆泡泡顯示
  updateNextBubble() {
    this.nextBubbleGraphics.clear()
    this.nextBubbleGraphics.fillStyle(0x1a252f, 0.8)
    this.nextBubbleGraphics.fillCircle(this.nextBubbleX, this.nextBubbleY, 12)
    this.nextBubbleGraphics.lineStyle(2, this.nextBubbleColor, 0.8)
    this.nextBubbleGraphics.strokeCircle(this.nextBubbleX, this.nextBubbleY, 12)
  }

  // 切換顧客情緒圖示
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

  // 遊戲更新迴圈
  update(time, delta) {
    // 在這裡更新遊戲邏輯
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
