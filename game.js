/**
 * Phaser.js 遊戲範本
 * 這是一個基本的 Phaser 3 遊戲框架
 */

// 遊戲場景類別
class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' })
  }

  // 預載入資源
  preload() {
    // 在這裡載入遊戲資源
    // this.load.image('player', 'assets/images/player.png')
    // this.load.audio('bgm', 'assets/audio/bgm.mp3')
  }

  // 建立遊戲物件
  create() {
    // 建立背景
    this.cameras.main.setBackgroundColor('#2d3436')

    // 顯示歡迎文字
    this.add.text(
      this.cameras.main.centerX,
      this.cameras.main.centerY,
      'Hello Phaser!',
      {
        fontSize: '32px',
        color: '#ffffff',
        fontFamily: 'Arial'
      }
    ).setOrigin(0.5)

    // 建立說明文字
    this.add.text(
      this.cameras.main.centerX,
      this.cameras.main.centerY + 50,
      '使用 Prompt 來修改這個遊戲',
      {
        fontSize: '16px',
        color: '#b2bec3',
        fontFamily: 'Arial'
      }
    ).setOrigin(0.5)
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
