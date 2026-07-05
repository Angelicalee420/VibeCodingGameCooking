/**
 * @file network-core.js
 * @description 網路核心模組 - 處理 Socket.IO 連線與場景管理
 * @readonly 此檔案由平台維護，請勿手動修改
 * @version 1.0.0
 */

// ============================================
// 第一部分：常數定義
// ============================================

/**
 * Socket Server URL
 * @readonly
 * @description 可透過 window.SOCKET_SERVER_URL 覆蓋
 */
const SOCKET_SERVER_URL = window.SOCKET_SERVER_URL || 'http://localhost:3001'

/**
 * Socket 事件常數
 * @readonly
 * @internal
 * @description 與 Socket Server 端一致的事件名稱，請勿修改
 */
const SocketEvents = Object.freeze({
  // 大廳事件
  GET_ROOMS: 'getRooms',
  ROOM_LIST: 'roomList',
  CREATE_ROOM: 'createRoom',
  ROOM_CREATED: 'roomCreated',

  // 房間事件
  JOIN_ROOM: 'joinRoom',
  ROOM_JOINED: 'roomJoined',
  LEAVE_ROOM: 'leaveRoom',
  ROOM_UPDATE: 'roomUpdate',
  PLAYER_JOINED: 'playerJoined',
  PLAYER_LEFT: 'playerLeft',
  PLAYER_READY: 'playerReady',
  START_GAME: 'startGame',
  GAME_STARTED: 'gameStarted',

  // 遊戲同步事件
  PLAYER_MOVE: 'playerMove',
  PLAYER_ACTION: 'playerAction',
  OBJECT_HIT: 'objectHit',
  GAME_STATE: 'gameState',

  // 系統事件
  ERROR: 'error'
})

/**
 * 同步事件類型
 * @readonly
 * @api
 * @description 遊戲場景使用 SyncAdapter.onSync() 時的事件類型
 */
const SyncEventTypes = Object.freeze({
  MOVE: 'move',
  ACTION: 'action',
  HIT: 'hit',
  STATE: 'state'
})

// ============================================
// 第二部分：NetworkManager 類別
// ============================================

/**
 * 全域網路管理器實例
 * @type {NetworkManager|null}
 * @internal
 */
let globalNetworkManager = null

/**
 * 網路管理器 - 處理 Socket.IO 連線
 * @class
 * @readonly 此類別由平台維護，請勿修改
 * @internal 請使用 SyncAdapter 進行網路操作
 */
class NetworkManager {
  /**
   * @param {Phaser.Scene} scene - Phaser 場景實例
   */
  constructor(scene) {
    /** @type {Phaser.Scene} */
    this.scene = scene
    /** @type {SocketIOClient.Socket|null} */
    this.socket = null
    /** @type {boolean} */
    this.isConnected = false
    /** @type {number} */
    this.reconnectAttempts = 0
    /** @type {number} */
    this.maxReconnectAttempts = 5
    /** @type {number} */
    this.reconnectDelay = 1000
    /** @type {Phaser.GameObjects.Text|null} */
    this.statusText = null

    // 如果已有全域連線，複用它
    if (globalNetworkManager && globalNetworkManager.socket && globalNetworkManager.isConnected) {
      this.socket = globalNetworkManager.socket
      this.isConnected = true
      this.createStatusDisplay()
      this.updateStatusDisplay('已連線', '#4caf50')

      // 延遲觸發連線成功事件（讓場景完成初始化）
      setTimeout(() => {
        if (this.scene && this.scene.events) {
          this.scene.events.emit('socketConnected')
        }
      }, 100)
      return
    }

    this.createStatusDisplay()
    this.connect()

    // 設為全域
    globalNetworkManager = this
  }

  /**
   * 建立連線狀態顯示
   * @internal
   */
  createStatusDisplay() {
    // 連線狀態顯示在右下角
    this.statusText = this.scene.add.text(780, 580, '連線中...', {
      fontSize: '14px',
      color: '#ffa726',
      fontFamily: 'Arial'
    }).setOrigin(1, 1).setDepth(1000)
  }

  /**
   * 連接到 Socket 伺服器
   * @internal
   */
  connect() {
    try {
      this.socket = io(SOCKET_SERVER_URL, {
        transports: ['websocket', 'polling'],
        timeout: 5000
      })

      this.socket.on('connect', () => {
        console.log('已連接到伺服器')
        this.isConnected = true
        this.reconnectAttempts = 0
        this.updateStatusDisplay('已連線', '#4caf50')

        // 同步全域狀態
        if (globalNetworkManager) {
          globalNetworkManager.isConnected = true
          globalNetworkManager.socket = this.socket
        }

        // 觸發連線成功事件，通知場景可以開始請求資料
        if (this.scene && this.scene.events) {
          this.scene.events.emit('socketConnected')
        }
      })

      this.socket.on('disconnect', (reason) => {
        console.log('與伺服器斷線:', reason)
        this.isConnected = false
        this.updateStatusDisplay('已斷線', '#f44336')

        // 自動重連，除非是手動斷線
        if (reason !== 'io client disconnect') {
          this.scheduleReconnect()
        }
      })

      this.socket.on('connect_error', (error) => {
        console.log('連線錯誤:', error)
        this.isConnected = false
        this.updateStatusDisplay('連線錯誤', '#f44336')
        this.scheduleReconnect()
      })

      this.socket.on('reconnect', (attemptNumber) => {
        console.log('重新連線成功，嘗試次數:', attemptNumber)
        this.isConnected = true
        this.reconnectAttempts = 0
        this.updateStatusDisplay('已重新連線', '#4caf50')
      })

      this.socket.on('reconnect_error', () => {
        console.log('重新連線失敗')
        this.scheduleReconnect()
      })

    } catch (error) {
      console.error('建立 Socket 連線失敗:', error)
      this.updateStatusDisplay('連線失敗', '#f44336')
      this.scheduleReconnect()
    }
  }

  /**
   * 排程重新連線（指數退避）
   * @internal
   */
  scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.updateStatusDisplay('無法連線', '#f44336')
      return
    }

    this.reconnectAttempts++
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1)

    this.updateStatusDisplay(`重連中... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`, '#ff9800')

    setTimeout(() => {
      if (!this.isConnected) {
        console.log(`嘗試重新連線 (${this.reconnectAttempts}/${this.maxReconnectAttempts})`)
        this.connect()
      }
    }, delay)
  }

  /**
   * 更新連線狀態顯示
   * @internal
   * @param {string} text - 顯示文字
   * @param {string} color - 顏色
   */
  updateStatusDisplay(text, color) {
    if (this.statusText) {
      this.statusText.setText(text)
      this.statusText.setColor(color)
    }
  }

  /**
   * 斷開連線
   * @internal
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
    this.isConnected = false
    this.updateStatusDisplay('已斷線', '#f44336')
  }

  /**
   * 發送訊息到伺服器
   * @internal 請使用 SyncAdapter.sendXXX 方法
   * @param {string} event - 事件名稱
   * @param {Object} data - 資料
   */
  emit(event, data) {
    if (this.socket && this.isConnected) {
      this.socket.emit(event, data)
    } else {
      console.warn('Socket 未連線，無法發送訊息:', event)
    }
  }

  /**
   * 監聽來自伺服器的訊息
   * @internal
   * @param {string} event - 事件名稱
   * @param {Function} callback - 回呼函式
   */
  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback)
    }
  }

  /**
   * 移除事件監聽
   * @internal
   * @param {string} event - 事件名稱
   * @param {Function} [callback] - 回呼函式
   */
  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback)
    }
  }
}

// ============================================
// 第三部分：SyncAdapter 抽象層
// ============================================

/**
 * 同步適配器 - 遊戲場景與網路層的橋樑
 * @class
 * @api 遊戲程式碼應透過此介面進行網路同步
 * @readonly
 * @description 提供標準化的同步 API，未來更換通訊協定只需修改此類別
 */
class SyncAdapter {
  /**
   * @param {NetworkManager} networkManager - 網路管理器
   * @param {Phaser.Scene} scene - Phaser 場景
   * @param {Object} options - 選項
   * @param {boolean} options.isHost - 是否為房主
   * @param {string} options.playerId - 玩家 ID
   * @param {number} [options.moveThrottle=50] - 移動事件節流間隔 (ms)
   */
  constructor(networkManager, scene, options) {
    /** @private */
    this._network = networkManager
    /** @private */
    this._scene = scene
    /** @private */
    this._isHost = options.isHost || false
    /** @private */
    this._playerId = options.playerId
    /** @private */
    this._moveThrottle = options.moveThrottle || 50
    /** @private */
    this._lastMoveTime = 0
    /** @private */
    this._handlers = new Map()
  }

  // ========== 發送方法 ==========

  /**
   * 發送玩家移動事件
   * @api
   * @param {number} x - X 座標
   * @param {number} y - Y 座標
   * @param {number} [velocityX=0] - X 速度
   * @param {number} [velocityY=0] - Y 速度
   * @returns {boolean} 是否成功發送（考慮節流）
   */
  sendMove(x, y, velocityX = 0, velocityY = 0) {
    const now = Date.now()
    if (now - this._lastMoveTime < this._moveThrottle) {
      return false
    }
    this._lastMoveTime = now

    this._network.emit(SocketEvents.PLAYER_MOVE, {
      x,
      y,
      velocityX,
      velocityY,
      timestamp: now
    })
    return true
  }

  /**
   * 發送玩家動作事件
   * @api
   * @param {string} action - 動作名稱（如 'launch', 'jump', 'shoot'）
   * @param {Object} [data={}] - 附加資料
   */
  sendAction(action, data = {}) {
    this._network.emit(SocketEvents.PLAYER_ACTION, {
      action,
      data,
      timestamp: Date.now()
    })
  }

  /**
   * 發送物件碰撞事件
   * @api
   * @param {string} objectId - 物件識別碼
   * @param {string} [objectType=''] - 物件類型（如 'brick', 'enemy'）
   */
  sendHit(objectId, objectType = '') {
    this._network.emit(SocketEvents.OBJECT_HIT, {
      objectId,
      objectType,
      timestamp: Date.now()
    })
  }

  /**
   * 發送遊戲狀態快照（僅房主可用）
   * @api
   * @param {Object} stateData - 狀態資料
   * @param {Object} [stateData.scores] - 分數 { playerId: score }
   * @param {Object} [stateData.customData] - 自訂資料
   * @returns {boolean} 是否成功發送
   */
  sendState(stateData) {
    if (!this._isHost) {
      console.warn('只有房主可以發送狀態快照')
      return false
    }

    this._network.emit(SocketEvents.GAME_STATE, {
      ...stateData,
      timestamp: Date.now()
    })
    return true
  }

  // ========== 監聽方法 ==========

  /**
   * 註冊同步事件監聽
   * @api
   * @param {string} eventType - 事件類型（SyncEventTypes 中的值）
   * @param {Function} callback - 回呼函式，參數為事件資料
   */
  onSync(eventType, callback) {
    const eventMap = {
      [SyncEventTypes.MOVE]: SocketEvents.PLAYER_MOVE,
      [SyncEventTypes.ACTION]: SocketEvents.PLAYER_ACTION,
      [SyncEventTypes.HIT]: SocketEvents.OBJECT_HIT,
      [SyncEventTypes.STATE]: SocketEvents.GAME_STATE
    }

    const socketEvent = eventMap[eventType]
    if (!socketEvent) {
      console.warn(`未知的同步事件類型: ${eventType}`)
      return
    }

    // 包裝 callback，過濾自己發出的事件
    const wrappedCallback = (data) => {
      if (data.playerId !== this._playerId) {
        callback(data)
      }
    }

    this._handlers.set(eventType, wrappedCallback)
    this._network.on(socketEvent, wrappedCallback)
  }

  /**
   * 移除同步事件監聽
   * @api
   * @param {string} eventType - 事件類型
   */
  offSync(eventType) {
    const handler = this._handlers.get(eventType)
    if (handler) {
      const eventMap = {
        [SyncEventTypes.MOVE]: SocketEvents.PLAYER_MOVE,
        [SyncEventTypes.ACTION]: SocketEvents.PLAYER_ACTION,
        [SyncEventTypes.HIT]: SocketEvents.OBJECT_HIT,
        [SyncEventTypes.STATE]: SocketEvents.GAME_STATE
      }
      this._network.off(eventMap[eventType], handler)
      this._handlers.delete(eventType)
    }
  }

  /**
   * 清理所有監聽
   * @api
   */
  destroy() {
    for (const eventType of this._handlers.keys()) {
      this.offSync(eventType)
    }
  }

  /**
   * 取得是否為房主
   * @api
   * @returns {boolean}
   */
  get isHost() {
    return this._isHost
  }

  /**
   * 取得玩家 ID
   * @api
   * @returns {string}
   */
  get playerId() {
    return this._playerId
  }
}

// ============================================
// 第四部分：LobbyScene 大廳場景
// ============================================

/**
 * localStorage 鍵名
 * @constant
 */
const STORAGE_KEY_PLAYER_NAME = 'aigame_lobby_playerName'

/**
 * 大廳場景 - 顯示房間列表與建立/加入房間
 * @class
 * @extends Phaser.Scene
 * @readonly 此類別由平台維護，請勿修改
 * @internal
 */
class LobbyScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LobbyScene' })

    // 大廳狀態
    /** @type {string} */
    this.playerName = ''
    /** @type {Array} */
    this.rooms = []
    /** @type {boolean} */
    this.isInputtingName = false
    /** @type {boolean} */
    this.isInputtingRoomName = false
    /** @type {string} */
    this.roomNameInput = ''

    // 網路管理器
    /** @type {NetworkManager|null} */
    this.networkManager = null

    // UI 元素
    /** @type {Phaser.GameObjects.Text|null} */
    this.nameInputText = null
    /** @type {Phaser.GameObjects.Text|null} */
    this.roomListText = null
    /** @type {Phaser.GameObjects.Text|null} */
    this.createButton = null
    /** @type {Phaser.GameObjects.Text|null} */
    this.refreshButton = null
    /** @type {Array} */
    this.roomButtons = []
  }

  create() {
    // 初始化網路管理器
    this.networkManager = new NetworkManager(this)

    // 從 localStorage 讀取儲存的玩家名稱
    this.loadPlayerName()

    // 背景 - 漸層效果
    this.add.rectangle(400, 300, 800, 600, 0x1a1a2e)

    // 裝飾性背景圖案
    this.createBackgroundPattern()

    // 標題區塊
    this.createTitleSection()

    // 玩家暱稱輸入區域
    this.createNameInputSection()

    // 房間列表區域
    this.createRoomListSection()

    // 按鈕區域
    this.createButtonSection()
  }

  /**
   * 從 localStorage 載入玩家名稱
   */
  loadPlayerName() {
    try {
      const savedName = localStorage.getItem(STORAGE_KEY_PLAYER_NAME)
      if (savedName) {
        this.playerName = savedName
      }
    } catch (e) {
      console.warn('無法讀取 localStorage:', e)
    }
  }

  /**
   * 儲存玩家名稱到 localStorage
   */
  savePlayerName() {
    try {
      if (this.playerName.trim()) {
        localStorage.setItem(STORAGE_KEY_PLAYER_NAME, this.playerName)
      }
    } catch (e) {
      console.warn('無法儲存到 localStorage:', e)
    }
  }

  /**
   * 建立背景裝飾圖案
   */
  createBackgroundPattern() {
    const graphics = this.add.graphics()

    // 繪製裝飾性格線
    graphics.lineStyle(1, 0x2a2a4e, 0.3)
    for (let i = 0; i < 800; i += 40) {
      graphics.lineBetween(i, 0, i, 600)
    }
    for (let i = 0; i < 600; i += 40) {
      graphics.lineBetween(0, i, 800, i)
    }

    // 四角裝飾
    graphics.lineStyle(2, 0x4da6ff, 0.5)
    // 左上角
    graphics.lineBetween(20, 20, 80, 20)
    graphics.lineBetween(20, 20, 20, 80)
    // 右上角
    graphics.lineBetween(720, 20, 780, 20)
    graphics.lineBetween(780, 20, 780, 80)
    // 左下角
    graphics.lineBetween(20, 580, 80, 580)
    graphics.lineBetween(20, 520, 20, 580)
    // 右下角
    graphics.lineBetween(720, 580, 780, 580)
    graphics.lineBetween(780, 520, 780, 580)
  }

  /**
   * 建立標題區塊
   */
  createTitleSection() {
    // 標題背景（無框線）
    this.add.rectangle(400, 50, 300, 50, 0x2a2a4e, 0.8)

    // 遊戲圖示 (使用文字模擬)
    this.add.text(280, 50, '🎮', {
      fontSize: '28px'
    }).setOrigin(0.5)

    // 標題文字
    this.add.text(400, 50, '遊戲大廳', {
      fontSize: '28px',
      color: '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold'
    }).setOrigin(0.5)
  }

  /**
   * 建立暱稱輸入區塊
   */
  createNameInputSection() {
    // 輸入區塊背景（無框線）
    const inputBg = this.add.rectangle(400, 130, 350, 80, 0x16213e, 0.9)

    // 玩家圖示
    this.add.text(250, 110, '👤', {
      fontSize: '24px'
    }).setOrigin(0.5)

    // 標籤
    this.add.text(400, 105, '輸入您的暱稱', {
      fontSize: '14px',
      color: '#8899aa',
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 輸入框背景
    this.nameInputBg = this.add.rectangle(400, 140, 280, 36, 0x0d1117)
      .setStrokeStyle(2, 0x30363d)
      .setInteractive()

    // 輸入文字
    const displayText = this.playerName || '點擊此處輸入...'
    const textColor = this.playerName ? '#ffffff' : '#6e7681'

    this.nameInputText = this.add.text(400, 140, displayText, {
      fontSize: '16px',
      color: textColor,
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 輸入框點擊事件
    this.nameInputBg.on('pointerdown', () => {
      this.startNameInput()
    })

    this.nameInputBg.on('pointerover', () => {
      this.nameInputBg.setStrokeStyle(2, 0x4da6ff)
    })

    this.nameInputBg.on('pointerout', () => {
      if (!this.isInputtingName) {
        this.nameInputBg.setStrokeStyle(2, 0x30363d)
      }
    })

    // 游標閃爍動畫（輸入時使用）
    this.cursorVisible = true
  }

  /**
   * 建立房間列表區塊
   */
  createRoomListSection() {
    // 房間列表標題背景（無框線）
    this.add.rectangle(400, 200, 200, 32, 0x2a2a4e, 0.8)

    this.add.text(400, 200, '📋 可用房間', {
      fontSize: '18px',
      color: '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold'
    }).setOrigin(0.5)

    // 房間列表容器背景
    this.add.rectangle(400, 340, 600, 220, 0x16213e, 0.6)
      .setStrokeStyle(1, 0x30363d)

    // 表頭
    this.createRoomListHeader()

    this.roomListText = this.add.text(400, 340, '載入中...', {
      fontSize: '16px',
      color: '#8899aa',
      fontFamily: 'Arial'
    }).setOrigin(0.5)
  }

  /**
   * 建立房間列表表頭
   */
  createRoomListHeader() {
    const headerY = 240
    const headerBg = this.add.rectangle(400, headerY, 580, 28, 0x2a2a4e)

    // 表頭文字
    this.add.text(150, headerY, '房間名稱', {
      fontSize: '14px',
      color: '#8899aa',
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    this.add.text(380, headerY, '人數', {
      fontSize: '14px',
      color: '#8899aa',
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    this.add.text(500, headerY, '狀態', {
      fontSize: '14px',
      color: '#8899aa',
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    this.add.text(620, headerY, '操作', {
      fontSize: '14px',
      color: '#8899aa',
      fontFamily: 'Arial'
    }).setOrigin(0.5)
  }

  /**
   * 建立按鈕區塊
   */
  createButtonSection() {
    // 建立新房間按鈕
    const createBtnBg = this.add.rectangle(200, 490, 160, 44, 0x238636)
      .setStrokeStyle(2, 0x2ea043)
      .setInteractive()

    this.add.text(200, 490, '➕ 建立房間', {
      fontSize: '16px',
      color: '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold'
    }).setOrigin(0.5)

    createBtnBg.on('pointerdown', () => {
      this.createRoom()
    })

    createBtnBg.on('pointerover', () => {
      createBtnBg.setFillStyle(0x2ea043)
    })

    createBtnBg.on('pointerout', () => {
      createBtnBg.setFillStyle(0x238636)
    })

    this.createButton = createBtnBg

    // 重新整理按鈕
    const refreshBtnBg = this.add.rectangle(600, 490, 160, 44, 0x1f6feb)
      .setStrokeStyle(2, 0x388bfd)
      .setInteractive()

    this.add.text(600, 490, '🔄 重新整理', {
      fontSize: '16px',
      color: '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold'
    }).setOrigin(0.5)

    refreshBtnBg.on('pointerdown', () => {
      this.requestRooms()
    })

    refreshBtnBg.on('pointerover', () => {
      refreshBtnBg.setFillStyle(0x388bfd)
    })

    refreshBtnBg.on('pointerout', () => {
      refreshBtnBg.setFillStyle(0x1f6feb)
    })

    this.refreshButton = refreshBtnBg

    // 鍵盤事件
    this.input.keyboard.on('keydown', (event) => {
      if (this.isInputtingName) {
        this.handleNameInput(event)
      } else if (this.isInputtingRoomName) {
        this.handleRoomNameInput(event)
      }
    })

    // Socket 事件監聽
    this.networkManager.on(SocketEvents.ROOM_LIST, (rooms) => {
      this.updateRoomList(rooms)
    })

    this.networkManager.on(SocketEvents.ROOM_CREATED, (data) => {
      if (data.success) {
        console.log('房間建立成功:', data.data?.id)
        this.showMessage('房間建立成功！', '#4caf50')
      } else {
        console.error('房間建立失敗:', data.message)
        this.showMessage('房間建立失敗: ' + (data.message || '未知錯誤'), '#ff6b6b')
      }
    })

    this.networkManager.on(SocketEvents.ROOM_JOINED, (data) => {
      if (data.success && data.data) {
        console.log('加入房間成功:', data.data.id)
        this.scene.start('RoomScene', {
          roomId: data.data.id,
          playerName: this.playerName,
          roomData: data.data
        })
      } else {
        console.error('加入房間失敗:', data.message)
        this.showMessage('加入房間失敗: ' + (data.message || '未知錯誤'), '#ff6b6b')
      }
    })

    this.networkManager.on(SocketEvents.ERROR, (data) => {
      console.error('伺服器錯誤:', data.message)
      this.showMessage('錯誤: ' + data.message, '#ff6b6b')
    })

    // 監聯連線成功事件
    this.events.on('socketConnected', () => {
      console.log('連線成功，請求房間列表')
      this.requestRooms()
    })

    // 如果已經連線，直接請求房間列表
    if (this.networkManager.isConnected) {
      this.requestRooms()
    }

    // 設定定時器每5秒更新房間列表
    this.roomUpdateTimer = this.time.addEvent({
      delay: 5000,
      callback: () => {
        if (this.networkManager.isConnected) {
          this.requestRooms()
        }
      },
      loop: true
    })
  }

  startNameInput() {
    this.isInputtingName = true
    this.nameInputText.setText(this.playerName || '')
    this.nameInputText.setColor('#ffffff')
    // 輸入狀態時，強調輸入框邊框
    if (this.nameInputBg) {
      this.nameInputBg.setStrokeStyle(2, 0x4da6ff)
    }
  }

  handleNameInput(event) {
    if (event.key === 'Enter') {
      this.finishNameInput()
    } else if (event.key === 'Escape') {
      this.finishNameInput()
    } else if (event.key === 'Backspace') {
      this.playerName = this.playerName.slice(0, -1)
      this.nameInputText.setText(this.playerName || '')
    } else if (event.key.length === 1 && this.playerName.length < 20) {
      this.playerName += event.key
      this.nameInputText.setText(this.playerName)
    }
  }

  /**
   * 完成名稱輸入
   */
  finishNameInput() {
    this.isInputtingName = false

    // 儲存到 localStorage
    this.savePlayerName()

    // 更新輸入框顯示
    if (this.playerName.trim() === '') {
      this.nameInputText.setText('點擊此處輸入...')
      this.nameInputText.setColor('#6e7681')
    } else {
      this.nameInputText.setColor('#ffffff')
    }

    // 恢復輸入框邊框
    if (this.nameInputBg) {
      this.nameInputBg.setStrokeStyle(2, 0x30363d)
    }
  }

  handleRoomNameInput(event) {
    if (event.key === 'Enter') {
      if (this.roomNameInput.trim()) {
        this.createRoom()
      }
    } else if (event.key === 'Escape') {
      this.isInputtingRoomName = false
      this.roomNameInput = ''
      this.updateRoomNamePrompt()
    } else if (event.key === 'Backspace') {
      this.roomNameInput = this.roomNameInput.slice(0, -1)
      this.updateRoomNamePrompt()
    } else if (event.key.length === 1 && this.roomNameInput.length < 20) {
      this.roomNameInput += event.key
      this.updateRoomNamePrompt()
    }
  }

  requestRooms() {
    this.networkManager.emit(SocketEvents.GET_ROOMS, {})
  }

  updateRoomList(rooms) {
    this.rooms = rooms || []

    // 清除舊的房間按鈕和元素
    this.roomButtons.forEach(item => {
      if (item.destroy) item.destroy()
    })
    this.roomButtons = []

    if (this.rooms.length === 0) {
      this.roomListText.setText('目前沒有可用房間，請建立新房間')
      this.roomListText.setPosition(400, 340)
      return
    }

    this.roomListText.setText('')

    // 最多顯示 5 個房間
    const displayRooms = this.rooms.slice(0, 5)

    displayRooms.forEach((room, index) => {
      const y = 275 + index * 38
      const playerCount = room.playerCount !== undefined ? room.playerCount : room.players
      const isJoinable = room.status === 'waiting'

      // 行背景（斑馬紋效果）
      const rowBg = this.add.rectangle(400, y, 580, 34, index % 2 === 0 ? 0x1e2833 : 0x16213e, 0.8)
      this.roomButtons.push(rowBg)

      // 房間名稱
      const nameText = this.add.text(150, y, room.name, {
        fontSize: '14px',
        color: '#ffffff',
        fontFamily: 'Arial'
      }).setOrigin(0.5)
      this.roomButtons.push(nameText)

      // 人數
      const countText = this.add.text(380, y, `${playerCount}/${room.maxPlayers}`, {
        fontSize: '14px',
        color: '#8899aa',
        fontFamily: 'Arial'
      }).setOrigin(0.5)
      this.roomButtons.push(countText)

      // 狀態標籤
      const statusColor = isJoinable ? 0x238636 : 0xda3633
      const statusLabel = isJoinable ? '等待中' : '遊戲中'

      const statusBg = this.add.rectangle(500, y, 60, 22, statusColor, 0.8)
        .setStrokeStyle(1, isJoinable ? 0x2ea043 : 0xf85149)
      this.roomButtons.push(statusBg)

      const statusText = this.add.text(500, y, statusLabel, {
        fontSize: '12px',
        color: '#ffffff',
        fontFamily: 'Arial'
      }).setOrigin(0.5)
      this.roomButtons.push(statusText)

      // 加入按鈕
      if (isJoinable) {
        const joinBtnBg = this.add.rectangle(620, y, 60, 26, 0x1f6feb)
          .setStrokeStyle(1, 0x388bfd)
          .setInteractive()

        const joinBtnText = this.add.text(620, y, '加入', {
          fontSize: '13px',
          color: '#ffffff',
          fontFamily: 'Arial',
          fontStyle: 'bold'
        }).setOrigin(0.5)

        joinBtnBg.on('pointerdown', () => {
          this.joinRoom(room.id)
        })

        joinBtnBg.on('pointerover', () => {
          joinBtnBg.setFillStyle(0x388bfd)
        })

        joinBtnBg.on('pointerout', () => {
          joinBtnBg.setFillStyle(0x1f6feb)
        })

        this.roomButtons.push(joinBtnBg)
        this.roomButtons.push(joinBtnText)
      } else {
        const disabledBtn = this.add.text(620, y, '-', {
          fontSize: '13px',
          color: '#6e7681',
          fontFamily: 'Arial'
        }).setOrigin(0.5)
        this.roomButtons.push(disabledBtn)
      }
    })

    // 如果房間數超過 5 個，顯示提示
    if (this.rooms.length > 5) {
      const moreText = this.add.text(400, 460, `還有 ${this.rooms.length - 5} 個房間...`, {
        fontSize: '12px',
        color: '#6e7681',
        fontFamily: 'Arial'
      }).setOrigin(0.5)
      this.roomButtons.push(moreText)
    }
  }

  createRoom() {
    if (!this.playerName.trim()) {
      this.showMessage('請先輸入暱稱！', '#ff6b6b')
      return
    }

    // 確保暱稱已儲存到 localStorage
    this.savePlayerName()

    if (this.isInputtingRoomName && this.roomNameInput.trim()) {
      this.networkManager.emit(SocketEvents.CREATE_ROOM, {
        roomName: this.roomNameInput.trim(),
        nickname: this.playerName
      })
      this.isInputtingRoomName = false
      this.roomNameInput = ''
      this.updateRoomNamePrompt()
      return
    }

    this.isInputtingRoomName = true
    this.isInputtingName = false
    this.roomNameInput = ''
    this.updateRoomNamePrompt()
  }

  showMessage(text, color) {
    // 清除舊訊息
    if (this.messageText) {
      this.messageText.destroy()
    }
    if (this.messageBg) {
      this.messageBg.destroy()
    }

    // 訊息背景
    const bgColor = color === '#4caf50' ? 0x238636 : (color === '#ff6b6b' ? 0xda3633 : 0x1f6feb)
    this.messageBg = this.add.rectangle(400, 550, 400, 36, bgColor, 0.9)
      .setStrokeStyle(1, color === '#4caf50' ? 0x2ea043 : (color === '#ff6b6b' ? 0xf85149 : 0x388bfd))

    this.messageText = this.add.text(400, 550, text, {
      fontSize: '14px',
      color: '#ffffff',
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    this.time.delayedCall(3000, () => {
      if (this.messageText) {
        this.messageText.destroy()
        this.messageText = null
      }
      if (this.messageBg) {
        this.messageBg.destroy()
        this.messageBg = null
      }
    })
  }

  updateRoomNamePrompt() {
    // 清除舊的提示元素
    if (this.roomNamePromptBg) {
      this.roomNamePromptBg.destroy()
      this.roomNamePromptBg = null
    }
    if (this.roomNamePromptText) {
      this.roomNamePromptText.destroy()
      this.roomNamePromptText = null
    }
    if (this.roomNameInputBg) {
      this.roomNameInputBg.destroy()
      this.roomNameInputBg = null
    }
    if (this.roomNameInputText) {
      this.roomNameInputText.destroy()
      this.roomNameInputText = null
    }
    if (this.roomNameHintText) {
      this.roomNameHintText.destroy()
      this.roomNameHintText = null
    }

    if (this.isInputtingRoomName) {
      // 對話框背景
      this.roomNamePromptBg = this.add.rectangle(400, 380, 320, 120, 0x16213e, 0.95)
        .setStrokeStyle(2, 0x4da6ff)
        .setDepth(100)

      // 標題
      this.roomNamePromptText = this.add.text(400, 340, '🏠 輸入房間名稱', {
        fontSize: '16px',
        color: '#ffffff',
        fontFamily: 'Arial',
        fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(101)

      // 輸入框背景
      this.roomNameInputBg = this.add.rectangle(400, 375, 260, 32, 0x0d1117)
        .setStrokeStyle(2, 0x4da6ff)
        .setDepth(101)

      // 輸入文字
      const displayText = this.roomNameInput || ''
      this.roomNameInputText = this.add.text(400, 375, displayText, {
        fontSize: '14px',
        color: '#ffffff',
        fontFamily: 'Arial'
      }).setOrigin(0.5).setDepth(102)

      // 提示文字
      this.roomNameHintText = this.add.text(400, 410, '按 Enter 確認，Esc 取消', {
        fontSize: '12px',
        color: '#6e7681',
        fontFamily: 'Arial'
      }).setOrigin(0.5).setDepth(101)
    }
  }

  joinRoom(roomId) {
    if (!this.playerName.trim()) {
      this.showMessage('請先輸入暱稱！', '#ff6b6b')
      return
    }

    // 確保暱稱已儲存到 localStorage
    this.savePlayerName()

    this.networkManager.emit(SocketEvents.JOIN_ROOM, {
      roomId: roomId,
      nickname: this.playerName
    })
  }

  update() {
    // 大廳場景不需要特別的更新邏輯
  }

  destroy() {
    if (this.roomUpdateTimer) {
      this.roomUpdateTimer.destroy()
    }
    this.input.keyboard.off('keydown')
  }
}

// ============================================
// 第五部分：RoomScene 房間等待室
// ============================================

/**
 * 房間等待室場景 - 顯示房間玩家與準備狀態
 * @class
 * @extends Phaser.Scene
 * @readonly 此類別由平台維護，請勿修改
 * @internal
 */
class RoomScene extends Phaser.Scene {
  constructor() {
    super({ key: 'RoomScene' })

    // 房間狀態
    /** @type {string|null} */
    this.roomId = null
    /** @type {string|null} */
    this.playerName = null
    /** @type {string} */
    this.roomName = ''
    /** @type {Array} */
    this.players = []
    /** @type {string} */
    this.hostName = ''
    /** @type {string} */
    this.hostId = ''
    /** @type {boolean} */
    this.isHost = false
    /** @type {boolean} */
    this.isReady = false

    // 網路管理器
    /** @type {NetworkManager|null} */
    this.networkManager = null
  }

  init(data) {
    this.roomId = data.roomId || null
    this.playerName = data.playerName || '玩家'
    this.initialRoomData = data.roomData || null
  }

  create() {
    // 初始化網路管理器
    this.networkManager = new NetworkManager(this)

    // 背景
    this.add.rectangle(400, 300, 800, 600, 0x1a1a2e)

    // 標題
    this.add.text(400, 50, '房間等待室', {
      fontSize: '32px',
      color: '#ffffff',
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 房間名稱
    this.roomNameText = this.add.text(400, 100, '載入中...', {
      fontSize: '24px',
      color: '#4da6ff',
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 玩家列表區域
    this.add.text(400, 160, '房間玩家:', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    this.playersListText = this.add.text(100, 190, '', {
      fontSize: '18px',
      color: '#ffffff',
      fontFamily: 'Arial',
      wordWrap: { width: 600 }
    })

    // 按鈕區域
    this.readyButton = this.add.text(200, 450, '準備', {
      fontSize: '24px',
      color: '#4caf50',
      fontFamily: 'Arial'
    }).setOrigin(0.5).setInteractive()

    this.readyButton.on('pointerdown', () => {
      this.toggleReady()
    })

    this.startButton = this.add.text(400, 450, '開始遊戲', {
      fontSize: '24px',
      color: '#ff9800',
      fontFamily: 'Arial'
    }).setOrigin(0.5).setInteractive()

    this.startButton.on('pointerdown', () => {
      this.startGame()
    })
    this.startButton.setVisible(false)

    this.leaveButton = this.add.text(600, 450, '離開房間', {
      fontSize: '24px',
      color: '#f44336',
      fontFamily: 'Arial'
    }).setOrigin(0.5).setInteractive()

    this.leaveButton.on('pointerdown', () => {
      this.leaveRoom()
    })

    // Socket 事件監聽
    this.networkManager.on(SocketEvents.ROOM_UPDATE, (roomDetail) => {
      this.updateRoomData({ room: roomDetail })
    })

    this.networkManager.on(SocketEvents.PLAYER_JOINED, (data) => {
      console.log('玩家加入:', data.player?.nickname)
      if (data.room) {
        this.updateRoomData({ room: data.room })
      }
    })

    this.networkManager.on(SocketEvents.PLAYER_LEFT, (data) => {
      console.log('玩家離開:', data.playerId)
      // 當有人離開房間時，所有人都回到大廳
      this.showMessage('玩家已離開，返回大廳...', '#ff9800')
      this.time.delayedCall(1000, () => {
        this.scene.start('LobbyScene')
      })
    })

    this.networkManager.on(SocketEvents.GAME_STARTED, (data) => {
      this.onGameStart(data)
    })

    this.networkManager.on(SocketEvents.ERROR, (data) => {
      console.error('房間錯誤:', data.message)
      this.showMessage('錯誤: ' + data.message, '#ff6b6b')
    })

    // 如果有初始房間資料，直接使用
    if (this.initialRoomData) {
      this.updateRoomData({ room: this.initialRoomData })
    }
  }

  updateRoomData(data) {
    if (data.room) {
      this.roomName = data.room.name
      this.players = data.room.players || []
      this.hostId = data.room.hostId || ''
      this.maxPlayers = data.room.maxPlayers || 4

      // 找到房主的暱稱
      const hostPlayer = this.players.find(p => p.id === this.hostId)
      this.hostName = hostPlayer?.nickname || ''

      // 判斷自己是否為房主
      const myPlayer = this.players.find(p => p.nickname === this.playerName)
      this.isHost = myPlayer ? (myPlayer.id === this.hostId) : false
      this.isReady = myPlayer?.isReady || false

      // 更新房間名稱
      this.roomNameText.setText(`${this.roomName} (${this.players.length}/${this.maxPlayers})`)

      // 更新玩家列表
      this.updatePlayersList()

      // 更新按鈕狀態
      this.updateButtons()
    }
  }

  updatePlayersList() {
    let playersText = ''
    this.players.forEach((player, index) => {
      const isPlayerHost = player.id === this.hostId
      const readyStatus = isPlayerHost ? '👑' : (player.isReady ? '✓' : '○')
      const playerName = player.nickname || player.name
      playersText += `${index + 1}. ${playerName} ${readyStatus}\n`
    })
    this.playersListText.setText(playersText)
  }

  updateButtons() {
    // 房主不需要準備按鈕
    if (this.isHost) {
      this.readyButton.setText('房主')
      this.readyButton.setColor('#ffa726')
      this.readyButton.disableInteractive()
    } else {
      this.readyButton.setInteractive()
      if (this.isReady) {
        this.readyButton.setText('取消準備')
        this.readyButton.setColor('#ff9800')
      } else {
        this.readyButton.setText('準備')
        this.readyButton.setColor('#4caf50')
      }
    }

    // 開始遊戲按鈕
    if (this.isHost) {
      this.startButton.setVisible(true)
      const nonHostPlayers = this.players.filter(p => p.id !== this.hostId)
      const allReady = this.players.length >= 2 && nonHostPlayers.every(player => player.isReady)
      this.startButton.setColor(allReady ? '#4caf50' : '#666666')
    } else {
      this.startButton.setVisible(false)
    }
  }

  toggleReady() {
    this.networkManager.emit(SocketEvents.PLAYER_READY, {})
  }

  startGame() {
    if (this.isHost) {
      this.networkManager.emit(SocketEvents.START_GAME, {})
    }
  }

  onGameStart(data) {
    console.log('遊戲開始:', data)
    // 取得遊戲場景的 key（從 config 中讀取第一個非 Lobby/Room 的場景）
    const gameSceneKey = this.getGameSceneKey()
    this.scene.start(gameSceneKey, {
      roomId: this.roomId,
      playerName: this.playerName,
      isHost: this.isHost,
      hostId: data.hostId,
      players: this.players
    })
  }

  /**
   * 取得遊戲場景的 key
   * @returns {string}
   */
  getGameSceneKey() {
    const scenes = this.scene.manager.keys
    for (const key in scenes) {
      if (key !== 'LobbyScene' && key !== 'RoomScene') {
        return key
      }
    }
    return 'GameScene' // 預設值
  }

  leaveRoom() {
    this.networkManager.emit(SocketEvents.LEAVE_ROOM, {})
    this.scene.start('LobbyScene')
  }

  showMessage(text, color) {
    if (this.messageText) {
      this.messageText.destroy()
    }
    this.messageText = this.add.text(400, 550, text, {
      fontSize: '18px',
      color: color || '#ffffff',
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    this.time.delayedCall(3000, () => {
      if (this.messageText) {
        this.messageText.destroy()
        this.messageText = null
      }
    })
  }

  update() {
    // 房間場景不需要特別的更新邏輯
  }
}

// ============================================
// 第六部分：NetworkGameScene 基礎類別
// ============================================

/**
 * 網路遊戲場景基礎類別
 * @class
 * @extends Phaser.Scene
 * @api 遊戲場景可繼承此類別以獲得多人遊戲支援
 * @readonly
 * @description 提供多人遊戲場景的基礎功能，遊戲場景應繼承此類別
 */
class NetworkGameScene extends Phaser.Scene {
  constructor(config) {
    super(config)

    /** @type {NetworkManager|null} */
    this.networkManager = null

    /** @type {SyncAdapter|null} */
    this.sync = null

    /** @type {boolean} */
    this.isMultiplayer = false

    /** @type {boolean} */
    this.isHost = false

    /** @type {string|null} */
    this.roomId = null

    /** @type {string|null} */
    this.playerId = null

    /** @type {string|null} */
    this.playerName = null

    /** @type {string|null} */
    this.hostId = null

    /** @type {Array} */
    this.players = []

    /** @type {number} */
    this.snapshotInterval = 1500

    /** @type {Phaser.Time.TimerEvent|null} */
    this.snapshotTimer = null
  }

  /**
   * 初始化網路連線
   * @protected
   * @param {Object} data - 場景資料
   * @param {string} [data.roomId] - 房間 ID
   * @param {string} [data.playerName] - 玩家名稱
   * @param {boolean} [data.isHost] - 是否為房主
   * @param {string} [data.hostId] - 房主 ID
   * @param {Array} [data.players] - 玩家列表
   */
  initNetwork(data) {
    this.roomId = data.roomId || null
    this.playerName = data.playerName || '玩家'
    this.isHost = data.isHost || false
    this.hostId = data.hostId || null
    this.players = data.players || []

    // 判斷是否為多人模式
    this.isMultiplayer = !!this.roomId

    if (this.isMultiplayer) {
      // 初始化網路管理器
      this.networkManager = new NetworkManager(this)

      // 取得玩家 ID（從 socket 連線）
      this.playerId = this.networkManager.socket?.id || this.playerName

      // 建立同步適配器
      this.sync = new SyncAdapter(this.networkManager, this, {
        isHost: this.isHost,
        playerId: this.playerId
      })

      console.log(`多人模式啟動 - 房間: ${this.roomId}, 房主: ${this.isHost}`)
    } else {
      console.log('單人模式啟動')
    }
  }

  /**
   * 設定同步事件處理
   * @protected
   * @abstract
   * @description 子類別應覆寫此方法以設定同步事件處理
   */
  setupSyncHandlers() {
    // 子類別應覆寫此方法
    console.warn('setupSyncHandlers 未被覆寫')
  }

  // ============================================
  // 子類別需要實作的抽象方法（Hooks）
  // ============================================

  /**
   * 取得需要同步的物件列表
   * @abstract
   * @api
   * @returns {Array<{name: string, object: any, type: string}>}
   * @description 子類別應覆寫此方法，返回需要同步的遊戲物件
   * @example
   * getSyncableObjects() {
   *   return [
   *     { name: 'player', object: this.paddle, type: 'controlled' },
   *     { name: 'ball', object: this.ball, type: 'shared' },
   *     { name: 'bricks', object: this.bricks, type: 'destructible' }
   *   ]
   * }
   */
  getSyncableObjects() {
    return []
  }

  /**
   * 取得玩家控制的主要物件
   * @abstract
   * @api
   * @returns {Phaser.GameObjects.GameObject|null}
   * @description 子類別應覆寫此方法，返回玩家控制的遊戲物件（用於自動同步位置）
   * @example
   * getPlayerObject() {
   *   return this.paddle
   * }
   */
  getPlayerObject() {
    return null
  }

  /**
   * 處理遠端玩家的動作
   * @abstract
   * @api
   * @param {string} action - 動作名稱（如 'launch', 'jump', 'shoot'）
   * @param {Object} data - 動作資料
   * @param {string} playerId - 發送者 ID
   * @description 子類別應覆寫此方法，處理來自其他玩家的動作事件
   * @example
   * onRemoteAction(action, data, playerId) {
   *   if (action === 'launch') {
   *     this.ball.body.setVelocity(data.velocityX, data.velocityY)
   *   }
   * }
   */
  onRemoteAction(action, data, playerId) {
    // 子類別覆寫
  }

  /**
   * 處理遠端物件狀態更新
   * @abstract
   * @api
   * @param {string} objectName - 物件名稱
   * @param {Object} state - 新狀態（包含 x, y, velocity 等）
   * @param {string} playerId - 發送者 ID
   * @description 子類別應覆寫此方法，處理來自其他玩家的物件狀態更新
   * @example
   * onRemoteObjectUpdate(objectName, state, playerId) {
   *   if (objectName === 'player' && this.otherPaddle) {
   *     this.otherPaddle.x = state.x
   *   }
   * }
   */
  onRemoteObjectUpdate(objectName, state, playerId) {
    // 子類別覆寫
  }

  /**
   * 產生遊戲狀態快照
   * @abstract
   * @api
   * @returns {Object} 狀態資料
   * @description 子類別應覆寫此方法，產生完整的遊戲狀態快照（僅房主呼叫）
   * @example
   * createSnapshot() {
   *   return {
   *     ball: { x: this.ball.x, y: this.ball.y, vx: this.ball.body.velocity.x, vy: this.ball.body.velocity.y },
   *     score: this.score,
   *     lives: this.lives,
   *     bricks: this.bricks.getChildren().map(b => ({ x: b.x, y: b.y, active: b.active }))
   *   }
   * }
   */
  createSnapshot() {
    return {}
  }

  /**
   * 套用遊戲狀態快照
   * @abstract
   * @api
   * @param {Object} snapshot - 快照資料
   * @description 子類別應覆寫此方法，套用來自房主的狀態快照以校正本地狀態
   * @example
   * applySnapshot(snapshot) {
   *   if (snapshot.ball) {
   *     this.ball.x = snapshot.ball.x
   *     this.ball.y = snapshot.ball.y
   *   }
   *   if (snapshot.score !== undefined) {
   *     this.score = snapshot.score
   *   }
   * }
   */
  applySnapshot(snapshot) {
    // 子類別覆寫
  }

  // ============================================
  // 預設行為（可覆寫）
  // ============================================

  /**
   * 自動同步玩家物件位置
   * @protected
   * @description 在 update() 中呼叫此方法以自動同步玩家控制的物件位置
   */
  autoSyncPlayerPosition() {
    if (!this.isMultiplayer || !this.sync) return

    const player = this.getPlayerObject()
    if (player) {
      this.sync.sendMove(player.x, player.y)
    }
  }

  /**
   * 自動設定預設的同步事件監聽
   * @protected
   * @description 呼叫此方法以自動設定 onRemoteAction、onRemoteObjectUpdate、applySnapshot 的監聽
   */
  autoSetupSyncListeners() {
    if (!this.isMultiplayer || !this.sync) return

    // 監聽動作事件
    this.sync.onSync(SyncEventTypes.ACTION, (data) => {
      this.onRemoteAction(data.action, data.data || {}, data.playerId)
    })

    // 監聽移動事件（物件狀態更新）
    this.sync.onSync(SyncEventTypes.MOVE, (data) => {
      this.onRemoteObjectUpdate('player', data, data.playerId)
    })

    // 監聽碰撞事件
    this.sync.onSync(SyncEventTypes.HIT, (data) => {
      this.onRemoteObjectUpdate(data.objectType || 'object', data, data.playerId)
    })

    // 監聽狀態快照
    this.sync.onSync(SyncEventTypes.STATE, (data) => {
      // 直接傳入 data，因為 sendState() 是直接展開 stateData
      this.applySnapshot(data)
    })

    // 監聽玩家離開事件 - 遊戲進行中有人離開時回到大廳
    this.networkManager.on(SocketEvents.PLAYER_LEFT, (data) => {
      console.log('遊戲中玩家離開:', data.playerId)
      this.onPlayerLeft(data)
    })
  }

  /**
   * 當玩家離開時的處理（可被子類覆寫）
   * @protected
   * @param {Object} data - 離開事件資料
   */
  onPlayerLeft(data) {
    // 預設行為：顯示訊息並返回大廳
    const text = this.add.text(400, 300, '對方已離開遊戲，返回大廳...', {
      fontSize: '24px',
      color: '#ff9800',
      fontFamily: 'Arial',
      backgroundColor: '#000000',
      padding: { x: 20, y: 10 }
    }).setOrigin(0.5).setDepth(1000)

    this.time.delayedCall(2000, () => {
      this.scene.start('LobbyScene')
    })
  }

  /**
   * 開始定期發送狀態快照（僅房主）
   * @protected
   * @param {Function} snapshotCallback - 產生快照資料的回呼函式
   */
  startSnapshotSync(snapshotCallback) {
    if (!this.isMultiplayer || !this.isHost) {
      return
    }

    this.snapshotTimer = this.time.addEvent({
      delay: this.snapshotInterval,
      callback: () => {
        const stateData = snapshotCallback()
        if (stateData) {
          this.sync.sendState(stateData)
        }
      },
      loop: true
    })
  }

  /**
   * 停止狀態快照同步
   * @protected
   */
  stopSnapshotSync() {
    if (this.snapshotTimer) {
      this.snapshotTimer.destroy()
      this.snapshotTimer = null
    }
  }

  /**
   * 清理網路資源
   * @protected
   */
  cleanupNetwork() {
    this.stopSnapshotSync()

    if (this.sync) {
      this.sync.destroy()
      this.sync = null
    }
  }
}
