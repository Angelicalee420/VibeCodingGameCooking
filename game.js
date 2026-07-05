/**
 * 泡泡煉金遊戲骨架
 * 包含狀態列、泡泡區、資訊區、發射區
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

    // 狀態列文字：分數、時間、速度、下壓
    const statusStyle = { fontSize: '14px', color: '#e0e0e0', fontFamily: 'Arial' }

    this.add.text(20, 12, '分數 0', statusStyle)
    this.add.text(200, 12, '時間 00:00', statusStyle)
    this.add.text(400, 12, '速度 1', statusStyle)
    this.add.text(580, 12, '下壓 12', statusStyle)

    // ========== 左側泡泡區 (600x500, y從40開始) ==========
    // 泡泡區背景
    graphics.fillStyle(0x0f3460, 0.4)
    graphics.fillRect(0, 40, 600, 500)
    // 泡泡區框線
    graphics.lineStyle(2, 0x4a90d9, 1)
    graphics.strokeRect(0, 40, 600, 500)

    // 泡泡區標籤
    this.add.text(10, 48, '泡泡區', { fontSize: '12px', color: '#4a90d9', fontFamily: 'Arial' })

    // ========== 右側資訊區 (200x500, x從600開始) ==========
    // 資訊區背景
    graphics.fillStyle(0x16213e, 0.8)
    graphics.fillRect(600, 40, 200, 500)
    // 資訊區框線
    graphics.lineStyle(2, 0x9b59b6, 1)
    graphics.strokeRect(600, 40, 200, 500)

    // 資訊區標題
    this.add.text(700, 60, '世界之樹', {
      fontSize: '16px', color: '#f1c40f', fontFamily: 'Arial', fontStyle: 'bold'
    }).setOrigin(0.5)

    // 分隔線
    graphics.lineStyle(1, 0x9b59b6, 0.5)
    graphics.lineBetween(610, 82, 790, 82)

    // 低階供養區塊
    graphics.fillStyle(0x2c3e50, 0.6)
    graphics.fillRect(610, 90, 180, 80)
    graphics.lineStyle(1, 0x7f8c8d, 0.8)
    graphics.strokeRect(610, 90, 180, 80)
    this.add.text(700, 100, '低階供養', {
      fontSize: '13px', color: '#bdc3c7', fontFamily: 'Arial'
    }).setOrigin(0.5)
    this.add.text(700, 125, '—', {
      fontSize: '20px', color: '#7f8c8d', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 進階供養區塊
    graphics.fillStyle(0x2c3e50, 0.6)
    graphics.fillRect(610, 180, 180, 80)
    graphics.lineStyle(1, 0x7f8c8d, 0.8)
    graphics.strokeRect(610, 180, 180, 80)
    this.add.text(700, 190, '進階供養', {
      fontSize: '13px', color: '#bdc3c7', fontFamily: 'Arial'
    }).setOrigin(0.5)
    this.add.text(700, 215, '—', {
      fontSize: '20px', color: '#7f8c8d', fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 目前泡泡區塊
    graphics.fillStyle(0x1a252f, 0.8)
    graphics.fillRect(610, 270, 180, 100)
    graphics.lineStyle(1, 0x3498db, 0.8)
    graphics.strokeRect(610, 270, 180, 100)
    this.add.text(700, 283, '目前泡泡', {
      fontSize: '13px', color: '#3498db', fontFamily: 'Arial'
    }).setOrigin(0.5)
    // 目前泡泡 placeholder 圓形
    graphics.lineStyle(2, 0x3498db, 0.5)
    graphics.strokeCircle(700, 330, 28)

    // 下一顆泡泡區塊
    graphics.fillStyle(0x1a252f, 0.8)
    graphics.fillRect(610, 380, 180, 100)
    graphics.lineStyle(1, 0x2ecc71, 0.8)
    graphics.strokeRect(610, 380, 180, 100)
    this.add.text(700, 393, '下一顆泡泡', {
      fontSize: '13px', color: '#2ecc71', fontFamily: 'Arial'
    }).setOrigin(0.5)
    // 下一顆泡泡 placeholder 圓形
    graphics.lineStyle(2, 0x2ecc71, 0.5)
    graphics.strokeCircle(700, 440, 22)

    // ========== 下方發射區 (800x60, y從540開始) ==========
    // 發射區背景
    graphics.fillStyle(0x16213e, 0.9)
    graphics.fillRect(0, 540, 800, 60)
    // 發射區框線
    graphics.lineStyle(2, 0xe74c3c, 1)
    graphics.strokeRect(0, 540, 800, 60)

    // 發射區標籤
    this.add.text(10, 548, '發射區', { fontSize: '12px', color: '#e74c3c', fontFamily: 'Arial' })

    // 下方中央煉金鍋 placeholder（圓形）
    const cauldronX = 300  // 泡泡區中央 x
    const cauldronY = 570  // 發射區垂直中央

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
