/**
 * 料理泡泡龍遊戲骨架
 * 包含狀態列、泡泡區、顧客點餐區、發射區
 */

// 遊戲場景類別
class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' })
  }

  // 預載入資源
  preload() {
    // 在這裡載入遊戲資源
  }

  // 建立遊戲物件
  create() {
    // 建立深色背景
    this.cameras.main.setBackgroundColor('#1a1a2e')

    const graphics = this.add.graphics()

    // ========== 上方狀態列 (800x40) ==========
    // 狀態列背景
    graphics.fillStyle(0x16213e, 1)
    graphics.fillRect(0, 0, 800, 40)
    graphics.lineStyle(1, 0x4a90d9, 1)
    graphics.strokeRect(0, 0, 800, 40)

    // 狀態列文字：分數、時間、顧客、階段
    const statusStyle = { fontSize: '14px', color: '#e0e0e0', fontFamily: 'Arial' }

    this.add.text(20, 12, '分數 0', statusStyle)
    this.add.text(200, 12, '時間 00:00', statusStyle)
    this.add.text(400, 12, '顧客 0', statusStyle)
    this.add.text(580, 12, '階段 Lv1', statusStyle)

    // ========== 左側泡泡區 (600x500, y從40開始) ==========
    // 泡泡區背景
    graphics.fillStyle(0x0f3460, 0.4)
    graphics.fillRect(0, 40, 600, 500)
    // 泡泡區框線
    graphics.lineStyle(2, 0x4a90d9, 1)
    graphics.strokeRect(0, 40, 600, 500)

    // 泡泡區標籤
    this.add.text(10, 48, '泡泡區', { fontSize: '12px', color: '#4a90d9', fontFamily: 'Arial' })

    // ========== 右側顧客點餐區 (200x500, x從600開始) ==========
    // 資訊區背景
    graphics.fillStyle(0x16213e, 0.8)
    graphics.fillRect(600, 40, 200, 500)
    // 資訊區框線
    graphics.lineStyle(2, 0x9b59b6, 1)
    graphics.strokeRect(600, 40, 200, 500)

    // 資訊區標題
    this.add.text(700, 60, '顧客點餐', {
      fontSize: '16px', color: '#f1c40f', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5)

    // 分隔線
    graphics.lineStyle(1, 0x9b59b6, 0.5)
    graphics.lineBetween(610, 82, 790, 82)

    // ----- 顧客區 (y=90~220) -----
    graphics.fillStyle(0x2c3e50, 0.6)
    graphics.fillRect(610, 90, 180, 130)
    graphics.lineStyle(1, 0xe74c3c, 0.8)
    graphics.strokeRect(610, 90, 180, 130)

    // 顧客區標題
    this.add.text(700, 100, '目前顧客', {
      fontSize: '13px', color: '#e74c3c', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 顧客立繪 placeholder（圓形）
    graphics.lineStyle(2, 0xe74c3c, 0.5)
    graphics.strokeCircle(700, 145, 25)

    // 顧客名稱
    this.add.text(700, 178, '客人 A', {
      fontSize: '12px', color: '#bdc3c7', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 倒數計時
    this.add.text(700, 198, '30 秒', {
      fontSize: '14px', color: '#e74c3c', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5)

    // ----- 已完成料理區 (y=230~340) -----
    graphics.fillStyle(0x2c3e50, 0.6)
    graphics.fillRect(610, 230, 180, 110)
    graphics.lineStyle(1, 0x2ecc71, 0.8)
    graphics.strokeRect(610, 230, 180, 110)

    // 已完成料理區標題
    this.add.text(700, 240, '已完成料理', {
      fontSize: '13px', color: '#2ecc71', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 5 個料理 icon placeholder
    const dishColors = [0xe74c3c, 0x3498db, 0xf1c40f, 0x2ecc71, 0x9b59b6]
    for (let i = 0; i < 5; i++) {
      const dx = 630 + i * 34
      const dy = 285
      graphics.lineStyle(2, dishColors[i], 0.6)
      graphics.strokeCircle(dx, dy, 14)
    }

    // 料理計數
    this.add.text(700, 318, '0 / 5', {
      fontSize: '12px', color: '#7f8c8d', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // ----- 點餐任務區 (y=350~530) -----
    graphics.fillStyle(0x2c3e50, 0.6)
    graphics.fillRect(610, 350, 180, 180)
    graphics.lineStyle(1, 0xf39c12, 0.8)
    graphics.strokeRect(610, 350, 180, 180)

    // 點餐任務區標題
    this.add.text(700, 362, '點餐任務', {
      fontSize: '13px', color: '#f39c12', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 料理配方卡片
    graphics.fillStyle(0x1a252f, 0.8)
    graphics.fillRect(620, 380, 160, 50)
    graphics.lineStyle(1, 0xf39c12, 0.5)
    graphics.strokeRect(620, 380, 160, 50)
    this.add.text(700, 393, '滷肉飯', {
      fontSize: '13px', color: '#f1c40f', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5)
    this.add.text(700, 413, '米 + 肉', {
      fontSize: '12px', color: '#bdc3c7', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 第二張配方卡片 placeholder
    graphics.fillStyle(0x1a252f, 0.8)
    graphics.fillRect(620, 440, 160, 50)
    graphics.lineStyle(1, 0x7f8c8d, 0.5)
    graphics.strokeRect(620, 440, 160, 50)
    this.add.text(700, 453, '???', {
      fontSize: '13px', color: '#7f8c8d', fontFamily: 'Arial'
    }).setOrigin(0.5)
    this.add.text(700, 473, '完成上一道解鎖', {
      fontSize: '11px', color: '#7f8c8d', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // ========== 下方發射區 (600x60, y從540開始) ==========
    // 發射區背景
    graphics.fillStyle(0x16213e, 0.9)
    graphics.fillRect(0, 540, 600, 60)
    // 發射區框線
    graphics.lineStyle(2, 0xe74c3c, 1)
    graphics.strokeRect(0, 540, 600, 60)

    // 發射區標籤
    this.add.text(10, 548, '發射區', { fontSize: '12px', color: '#e74c3c', fontFamily: 'Arial' })

    // 目前泡泡（鍋子左側）
    const currentBubbleX = 220
    const currentBubbleY = 570
    graphics.fillStyle(0x1a252f, 0.8)
    graphics.fillCircle(currentBubbleX, currentBubbleY, 24)
    graphics.lineStyle(2, 0x3498db, 0.8)
    graphics.strokeCircle(currentBubbleX, currentBubbleY, 24)
    this.add.text(currentBubbleX, currentBubbleY - 36, '目前', {
      fontSize: '11px', color: '#3498db', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 鍋子（發射器）在左側發射區中央
    const cauldronX = 300
    const cauldronY = 570

    // 煉金鍋外圓
    graphics.lineStyle(3, 0xe67e22, 1)
    graphics.strokeCircle(cauldronX, cauldronY, 22)
    // 煉金鍋內圓（裝飾）
    graphics.lineStyle(1, 0xf39c12, 0.6)
    graphics.strokeCircle(cauldronX, cauldronY, 14)
    // 煉金鍋標籤
    this.add.text(cauldronX, cauldronY, '鍋', {
      fontSize: '14px', color: '#e67e22', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5)

    // 下一顆泡泡（鍋子右側）
    const nextBubbleX = 380
    const nextBubbleY = 570
    graphics.fillStyle(0x1a252f, 0.8)
    graphics.fillCircle(nextBubbleX, nextBubbleY, 20)
    graphics.lineStyle(2, 0x2ecc71, 0.8)
    graphics.strokeCircle(nextBubbleX, nextBubbleY, 20)
    this.add.text(nextBubbleX, nextBubbleY - 32, '下一顆', {
      fontSize: '11px', color: '#2ecc71', fontFamily: 'Arial'
    }).setOrigin(0.5)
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
