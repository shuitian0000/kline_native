Page({
  data: {
    kline: [],
    user: null,
    currentAge: 30,
    selectedPoint: null,
    // 坐标轴相关（优化为动态范围）
    axisConfig: {
      left: 80,    // 左边距
      right: 40,   // 右边距
      top: 60,     // 顶部边距
      bottom: 60,  // 底部边距（用于紧凑控制栏）
      yMin: 0,     // Y轴最小值
      yMax: 1,     // Y轴最大值
      xMin: 10,    // X轴最小年龄
      xMax: 80     // X轴最大年龄
    },
    // 解释弹窗相关
    showExplanation: false,
    explanationData: null,
    // 缩放和拖动相关
    scale: 1.0,           // 缩放比例
    xScale: 1.0,          // X轴缩放比例
    yScale: 1.0,          // Y轴缩放比例
    offsetX: 0,          // X轴偏移量（年龄偏移）
    offsetY: 0,          // Y轴偏移量（数值偏移）
    startX: 0,           // 触摸开始X坐标
    startY: 0,           // 触摸开始Y坐标
    isTouching: false,   // 是否正在触摸
    isScaling: false,    // 是否正在缩放
    lastDistance: 0,     // 上次双指距离
    // 动态数轴范围
    currentXMin: 10,     // 当前显示的X轴最小值
    currentXMax: 80,     // 当前显示的X轴最大值
    currentYMin: 0,      // 当前显示的Y轴最小值
    currentYMax: 1,      // 当前显示的Y轴最大值
    // 屏幕信息
    screenWidth: 0,
    screenHeight: 0,
    canvasWidth: 0,
    canvasHeight: 0,
    isLandscape: false,  // 是否横屏
    // 控制区域拖动相关
    controlPosition: 'bottom',  // 位置: 'top' | 'middle' | 'bottom'
    isDragging: false,          // 是否正在拖动
    isControlHover: false,       // 是否悬停
    tempPosition: 10,           // 拖动时的临时位置（负数=从顶部计算，正数=从底部计算）
    touchStartY: 0,             // 触摸起始Y坐标
    touchStartX: 0,              // 触摸起始X坐标
    touchStartTime: 0,           // 触摸起始时间
    dragStartY: 0,              // 拖动起始Y坐标
    lastControlBottom: 10,       // 上次底部位置（rpx）
    controlHeight: 0,           // 控制区域高度
    showControlBar: true,        // 是否显示控制栏
  },

  // 强制设置横屏模式
  setLandscapeMode() {
    try {
      // 检查API是否存在
      if (typeof wx.setScreenOrientation === 'function') {
        wx.setScreenOrientation({
          orientation: 'landscape',
          success: () => {
            console.log('强制横屏模式成功')
          },
          fail: (err) => {
            console.warn('强制横屏失败，使用布局适配:', err)
          }
        })
      } else {
        console.log('wx.setScreenOrientation API不可用，仅使用布局适配')
      }
    } catch (error) {
      console.error('设置横屏模式出错:', error)
    }
  },

  onLoad(options) {
    // 从本地缓存读取K线数据
    let kline = []
    
    if (options.cacheKey) {
      try {
        const cacheKey = decodeURIComponent(options.cacheKey)
        console.log('Loading kline from cache:', cacheKey)
        kline = wx.getStorageSync(cacheKey) || []
        console.log('Loaded kline points:', kline.length)
      } catch (e) {
        console.error('Error loading from cache:', e)
      }
    } else if (options.klineData) {
      // 兼容旧版本：仍然使用URL传递
      try {
        kline = JSON.parse(decodeURIComponent(options.klineData))
      } catch (e) {
        console.error('Error parsing klineData:', e)
      }
    }
    
    // 解析用户信息
    let user = null
    if (options.user) {
      try {
        user = JSON.parse(decodeURIComponent(options.user))
      } catch (e) {
        console.error('Error parsing user:', e)
      }
    }
    
    // 验证kline数据格式
    if (Array.isArray(kline)) {
      kline = kline.map(item => {
        if (typeof item === 'object' && item !== null) {
          return {
            age: typeof item.age === 'number' ? item.age : 0,
            year: typeof item.year === 'number' ? item.year : 0,
            open: typeof item.open === 'number' ? item.open : 0,
            close: typeof item.close === 'number' ? item.close : 0,
            high: typeof item.high === 'number' ? item.high : 0,
            low: typeof item.low === 'number' ? item.low : 0,
            analysis: item.analysis || null,
            dayun: item.dayun || []
          }
        }
        return item
      })
    }
    
    // 尝试强制横屏
    this.setLandscapeMode()
    
    // 检查当前屏幕方向
    const systemInfo = wx.getSystemInfoSync()
    const isLandscape = systemInfo.windowWidth > systemInfo.windowHeight
    const config = this.data.axisConfig
    
    // 恢复控制区域位置（默认底部）
    const savedPosition = wx.getStorageSync('controlPosition')
    const controlPosition = (savedPosition === 'top' || savedPosition === 'middle' || savedPosition === 'bottom')
      ? savedPosition
      : 'bottom'
    const lastControlBottom = controlPosition === 'top' ? -20 : (controlPosition === 'middle' ? 0 : 10)
    
    this.setData({
      kline,
      user,
      isLandscape: true, // 强制设置为横屏
      controlPosition,
      lastControlBottom,
      currentXMin: config.xMin,
      currentXMax: config.xMax,
      currentYMin: config.yMin,
      currentYMax: config.yMax
    })
    
    // 延迟调整布局，确保横屏模式生效
    var self = this
    setTimeout(function() {
      self.adjustLayoutForOrientation()
      self.draw()
    }, 100)
  },

  onReady() {
    // 确保横屏模式
    this.setData({ isLandscape: true })
    
    // 获取canvas实际尺寸
    const query = wx.createSelectorQuery().in(this)
    query.select('#fullCanvas').fields({ node: true, size: true }).exec((res) => {
      if (res[0]) {
        console.log('onReady: 获取到canvas尺寸:', res[0])
        this.setData({
          canvasWidth: res[0].width,
          canvasHeight: res[0].height
        })
      }
    })
    
    // 重新调整布局以适应横屏
    var self = this
    setTimeout(function() {
      self.adjustLayoutForOrientation()
      self.draw()
    }, 200)
    
    // 监听屏幕方向变化
    this.onOrientationChange()
    
    // 再次延迟绘制，确保所有布局调整完成
    setTimeout(function() {
      self.draw()
    }, 300)
  },

  onShow() {
    // 页面重新显示时，重新获取canvas尺寸
    const query = wx.createSelectorQuery().in(this)
    query.select('#fullCanvas').fields({ node: true, size: true }).exec((res) => {
      if (res[0]) {
        console.log('onShow: 获取到canvas尺寸:', res[0])
        this.setData({
          canvasWidth: res[0].width,
          canvasHeight: res[0].height
        })
        this.draw()
      }
    })
  },


  // 简化的全屏绘制函数
  draw() {
    console.log('🖥️  Fullscreen drawing started');
    try {
      // Use Canvas 2D interface for better performance
      const query = wx.createSelectorQuery().in(this)
      query.select('#fullCanvas')
        .fields({ node: true, size: true })
        .exec((res) => {
          console.log('Canvas query result:', res)
          if (res && res[0] && res[0].node) {
            const canvas = res[0].node
            console.log('Using Canvas 2D interface')
            const ctx = canvas.getContext('2d')
            
            // Set canvas resolution
            const dpr = wx.getSystemInfoSync().pixelRatio
            canvas.width = res[0].width * dpr
            canvas.height = res[0].height * dpr
            ctx.scale(dpr, dpr)
            
            const data = this.data.kline
            const systemInfo = wx.getSystemInfoSync()
            const canvasWidth = systemInfo.windowWidth
            const canvasHeight = systemInfo.windowHeight
            
            console.log('draw: isLandscape:', this.data.isLandscape, 'canvasWidth:', canvasWidth, 'canvasHeight:', canvasHeight)
            
            this.drawCanvas2D(ctx, data, canvasWidth, canvasHeight)
          } else {
            // Fallback to old interface
            console.log('Falling back to legacy canvas interface')
            const ctx = wx.createCanvasContext('fullCanvas', this)
            const data = this.data.kline
            const systemInfo = wx.getSystemInfoSync()
            const canvasWidth = systemInfo.windowWidth
            const canvasHeight = systemInfo.windowHeight
            
            this.drawLegacyCanvas(ctx, data, canvasWidth, canvasHeight)
          }
        })
      return
    } catch (error) {
      console.error('Fullscreen draw error:', error)
    }
  },
  
  // Draw using Canvas 2D interface
  // Draw using Canvas 2D interface
  drawCanvas2D(ctx, data, canvasWidth, canvasHeight) {
    try {
      console.log('Drawing with Canvas 2D interface')
      if (!data || !Array.isArray(data) || data.length === 0) {
        console.warn('No K-line data to draw in fullscreen')
        return
      }
        
      // 清空画布
      ctx.clearRect(0, 0, canvasWidth, canvasHeight)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvasWidth, canvasHeight)
      
      // 绘制真正的K线蜡烛图
      const xRange = this.data.currentXMax - this.data.currentXMin
      const yRange = this.data.currentYMax - this.data.currentYMin
      
      // 过滤可见数据并验证数据类型
      const visibleData = data.filter(d => {
        // 确保数据项是对象且包含必要的属性
        if (!d || typeof d !== 'object') return false;
        // 确保age是数字
        if (typeof d.age !== 'number' || isNaN(d.age)) return false;
        // 确保其他必要属性也是数字
        if (typeof d.open !== 'number' || isNaN(d.open)) return false;
        if (typeof d.close !== 'number' || isNaN(d.close)) return false;
        if (typeof d.high !== 'number' || isNaN(d.high)) return false;
        if (typeof d.low !== 'number' || isNaN(d.low)) return false;
        return d.age >= this.data.currentXMin && d.age <= this.data.currentXMax
      })
      
      if (visibleData.length > 0) {
        const chartLeft = 50
        const chartTop = 50
        const chartWidth = canvasWidth - 100
        const chartHeight = canvasHeight - 100
        
        // 清空色块矩形数组
        this.candleRects = []
        
        visibleData.forEach((d, i) => {
          try {
            const x = chartLeft + ((d.age - this.data.currentXMin) / xRange) * chartWidth
            const openY = chartTop + chartHeight - ((d.open - this.data.currentYMin) / yRange) * chartHeight
            const closeY = chartTop + chartHeight - ((d.close - this.data.currentYMin) / yRange) * chartHeight
            const highY = chartTop + chartHeight - ((d.high - this.data.currentYMin) / yRange) * chartHeight
            const lowY = chartTop + chartHeight - ((d.low - this.data.currentYMin) / yRange) * chartHeight
            
            const scaleFactor = this.data.isLandscape ? 0.8 : 0.6
            const barWidth = Math.max(2, Math.floor(chartWidth / visibleData.length * scaleFactor))
            const color = d.close >= d.open ? '#ef4444' : '#22c55e'
            
            // 确保颜色是有效字符串
            const safeColor = typeof color === 'string' ? color : '#000000'
            ctx.strokeStyle = safeColor
            ctx.fillStyle = safeColor
            
            // 绘制高低线
            ctx.beginPath()
            ctx.moveTo(x, highY)
            ctx.lineTo(x, lowY)
            ctx.stroke()
            
            // 绘制矩形蜡烛实体
            const rectY = Math.min(openY, closeY)
            const rectHeight = Math.abs(openY - closeY) || 1
            ctx.fillRect(x - barWidth / 2, rectY, barWidth, rectHeight)
            
            // 记录色块矩形（用于点击检测）
            const candleRect = {
              age: d.age,
              x: x - barWidth / 2 - 10, // 扩大一点点击区域
              y: Math.min(highY, rectY) - 10,
              width: barWidth + 20,
              height: Math.abs(highY - lowY) + 20
            }
            this.candleRects.push(candleRect)
            
            // 每10个点输出一次日志
            if (i % 10 === 0) {
              console.log(`Fullscreen K-line ${i}: age=${d.age}, close=${(d.close * 100).toFixed(1)}%, x=${x.toFixed(2)}`);
            }
            
          } catch (error) {
            console.error('Error drawing fullscreen K-line point:', error, 'data:', d);
          }
        })
        
        console.log(`✅ Drew ${visibleData.length} fullscreen K-line candles`);
      }
       
        // 绘制简化的当前年龄指示器
        this.drawCurrentAgeIndicator(ctx, 50, 50, canvasWidth - 100, canvasHeight - 100)

        // 绘制坐标轴
        this.drawAxes(ctx, 50, 50, canvasWidth - 100, canvasHeight - 100)

       // Canvas 2D interface doesn't need ctx.draw()
       console.log('Fullscreen drawing completed');
    } catch (error) {
      console.error('Fullscreen drawing error:', error)
    }
  },
  // Legacy canvas drawing for fallback
  drawLegacyCanvas(ctx, data, canvasWidth, canvasHeight) {
    console.log('Drawing with legacy canvas interface')
    if (!data || !Array.isArray(data) || data.length === 0) {
      console.warn('No K-line data to draw in fullscreen')
      return
    }
      
    // 清空画布
    ctx.clearRect(0, 0, canvasWidth, canvasHeight)
    ctx.setFillStyle('#ffffff')
    ctx.fillRect(0, 0, canvasWidth, canvasHeight)
    
    // 绘制真正的K线蜡烛图
    const xRange = this.data.currentXMax - this.data.currentXMin
    const yRange = this.data.currentYMax - this.data.currentYMin
    
    // 过滤可见数据并验证数据类型
    const visibleData = data.filter(d => {
      if (!d || typeof d !== 'object') return false;
      if (typeof d.age !== 'number' || isNaN(d.age)) return false;
      if (typeof d.open !== 'number' || isNaN(d.open)) return false;
      if (typeof d.close !== 'number' || isNaN(d.close)) return false;
      if (typeof d.high !== 'number' || isNaN(d.high)) return false;
      if (typeof d.low !== 'number' || isNaN(d.low)) return false;
      return d.age >= this.data.currentXMin && d.age <= this.data.currentXMax
    })
    
    if (visibleData.length > 0) {
      const chartLeft = 50
      const chartTop = 50
      const chartWidth = canvasWidth - 100
      const chartHeight = canvasHeight - 100
      
      // 清空色块矩形数组
      this.candleRects = []
      
      visibleData.forEach((d, i) => {
        try {
          const x = chartLeft + ((d.age - this.data.currentXMin) / xRange) * chartWidth
          const openY = chartTop + chartHeight - ((d.open - this.data.currentYMin) / yRange) * chartHeight
          const closeY = chartTop + chartHeight - ((d.close - this.data.currentYMin) / yRange) * chartHeight
          const highY = chartTop + chartHeight - ((d.high - this.data.currentYMin) / yRange) * chartHeight
          const lowY = chartTop + chartHeight - ((d.low - this.data.currentYMin) / yRange) * chartHeight
          
          const barWidth = Math.max(2, Math.floor(chartWidth / visibleData.length * 0.6))
          const color = d.close >= d.open ? '#ef4444' : '#22c55e'
          
          ctx.strokeStyle = color
          ctx.fillStyle = color
          
          // 绘制高低线
          ctx.beginPath()
          ctx.moveTo(x, highY)
          ctx.lineTo(x, lowY)
          ctx.stroke()
          
          // 绘制矩形蜡烛实体
          const rectY = Math.min(openY, closeY)
          const rectHeight = Math.abs(openY - closeY) || 1
          ctx.fillRect(x - barWidth / 2, rectY, barWidth, rectHeight)
          
          // 记录色块矩形（用于点击检测）
          const candleRect = {
            age: d.age,
            x: x - barWidth / 2 - 10,
            y: Math.min(highY, rectY) - 10,
            width: barWidth + 20,
            height: Math.abs(highY - lowY) + 20
          }
          this.candleRects.push(candleRect)
          
        } catch (error) {
          console.error('Error drawing legacy K-line point:', error, 'data:', d);
        }
        })
         
        // 绘制坐标轴
        this.drawAxes(ctx, 50, 50, canvasWidth - 100, canvasHeight - 100)

       ctx.draw()
       console.log('🖥️  Legacy fullscreen drawing completed');
    }
  },

  // 绘制坐标轴（兼容Canvas 2D）
  drawAxes(ctx, left, top, width, height) {
    try {
      const xMin = this.data.currentXMin
      const xMax = this.data.currentXMax
      const yMin = this.data.currentYMin
      const yMax = this.data.currentYMax
      const isLandscape = this.data.isLandscape

      // 设置样式（兼容Canvas 2D）
      ctx.strokeStyle = '#333'
      ctx.fillStyle = '#333'
      ctx.font = `${isLandscape ? 18 : 16}px sans-serif`

      // 绘制X轴
      ctx.beginPath()
      ctx.moveTo(left, top + height)
      ctx.lineTo(left + width, top + height)
      ctx.stroke()

      // 绘制Y轴
      ctx.beginPath()
      ctx.moveTo(left, top)
      ctx.lineTo(left, top + height)
      ctx.stroke()

      // 绘制Y轴刻度和标签
      const ySteps = 6
      for (let i = 0; i <= ySteps; i++) {
        const value = yMin + (yMax - yMin) * (i / ySteps)
        const y = top + height - (i / ySteps) * height

        ctx.beginPath()
        ctx.moveTo(left - 8, y)
        ctx.lineTo(left, y)
        ctx.stroke()

        const label = (value * 100).toFixed(0) + '%'
        ctx.fillText(String(label), left - 50, y + 6)
      }

      // 绘制X轴刻度和标签
      const xRange = xMax - xMin
      const xStep = Math.max(1, Math.floor(xRange / (isLandscape ? 12 : 10)))

      const startAge = Math.ceil(xMin / xStep) * xStep
      for (let age = startAge; age <= xMax; age += xStep) {
        const x = left + ((age - xMin) / xRange) * width

        if (x >= left && x <= left + width) {
          ctx.beginPath()
          ctx.moveTo(x, top + height)
          ctx.lineTo(x, top + height + 8)
          ctx.stroke()

          const labelY = top + height + (isLandscape ? 25 : 30)
          ctx.fillText(String(age) + '岁', x - 18, labelY)
        }
      }

      // Y轴标题
      ctx.save()
      ctx.translate(30, top + height / 2)
      ctx.rotate(-Math.PI / 2)
      ctx.fillText('人生趋势值', -40, 0)
      ctx.restore()

      // X轴标题
      const titleY = top + height + (isLandscape ? 50 : 65)
      ctx.fillText('年龄', left + width / 2 - 20, titleY)
    } catch (error) {
      console.error('绘制坐标轴时出错:', error)
    }
  },

  // 精确点击检测（动态范围版本）
  onCanvasTap(e) {
    console.log('=== onCanvasTap called ===')
    console.log('e.detail:', e.detail)
    
    try {
      // 安全获取触摸坐标
      let touchX = 0, touchY = 0
      if (e && e.detail) {
        touchX = e.detail.x || 0
        touchY = e.detail.y || 0
      }
      if (isNaN(touchX) || isNaN(touchY)) {
        touchX = 0
        touchY = 0
      }
      
      console.log('touchX:', touchX, 'touchY:', touchY)
      console.log('candleRects数量:', this.candleRects ? this.candleRects.length : 0)
      
      if (this.candleRects && this.candleRects.length > 0) {
        console.log('第一个色块:', this.candleRects[0])
      }
      
      // 检查是否点击在K线色块上
      const candleRects = this.candleRects || []
      let hitPoint = null
      
      for (const rect of candleRects) {
        console.log('检查矩形:', rect.x, rect.y, rect.width, rect.height)
        if (touchX >= rect.x && touchX <= rect.x + rect.width &&
            touchY >= rect.y && touchY <= rect.y + rect.height) {
          hitPoint = rect
          break
        }
      }
      
      if (hitPoint) {
        console.log('✅ 点击命中K线色块, age:', hitPoint.age)
        // 查找对应的数据点
        const data = this.data.kline
        console.log('data.length:', data.length)
        console.log('hitPoint.age:', hitPoint.age)

        const closestPoint = data.find(d => Math.abs(d.age - hitPoint.age) < 0.1)
        console.log('closestPoint:', closestPoint)

        if (closestPoint) {
          console.log('✅ closestPoint found, age:', closestPoint.age)
          console.log('closestPoint.analysis:', closestPoint.analysis)
          // === 调试模式：默认已付费 ===
          // const hasAccess = ensureAccess(this.data.user, 'evolveDetail')
          const hasAccess = true
          // ==============================
          console.log('hasAccess:', hasAccess)

          this.setData({ selectedPoint: closestPoint })
          this.showDetailModal(closestPoint)
        } else {
          console.log('❌ closestPoint NOT found for hitPoint.age:', hitPoint.age)
          // 尝试查找最接近的点
          let minDiff = Infinity
          let nearestPoint = null
          data.forEach(d => {
            const diff = Math.abs(d.age - hitPoint.age)
            if (diff < minDiff) {
              minDiff = diff
              nearestPoint = d
            }
          })
          console.log('Nearest point:', nearestPoint, 'diff:', minDiff)
        }
      } else {
        console.log('点击不在K线色块上，不触发弹窗')
      }
    } catch (error) {
      console.error('点击检测出错:', error)
    }
  },
 
   // 双指缩放
  onTouchStart(e) {
    if (e.touches.length === 2) {
      // 双指缩放
      const distance = Math.sqrt(
        Math.pow(e.touches[0].clientX - e.touches[1].clientX, 2) +
        Math.pow(e.touches[0].clientY - e.touches[1].clientY, 2)
      )
      this.setData({
        lastDistance: distance,
        isScaling: true,
        lastXMin: this.data.currentXMin,
        lastXMax: this.data.currentXMax
      })
    } else {
      // 单指拖动
      this.setData({
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        isTouching: true,
        isScaling: false,
        lastXMin: this.data.currentXMin,
        lastXMax: this.data.currentXMax,
        lastYMin: this.data.currentYMin,
        lastYMax: this.data.currentYMax
      })
    }
  },

  onTouchMove(e) {
    try {
      if (e.touches.length === 2 && this.data.isScaling) {
        // 双指缩放 - 主要缩放X轴（时间轴）
        const distance = Math.sqrt(
          Math.pow(e.touches[0].clientX - e.touches[1].clientX, 2) +
          Math.pow(e.touches[0].clientY - e.touches[1].clientY, 2)
        )
        
        // 确保distance是有效数字
        if (isNaN(distance) || distance <= 0) {
          return
        }
        
        const scale = distance / this.data.lastDistance
        const config = this.data.axisConfig
        
        // 计算新的X轴范围
        const lastRange = this.data.lastXMax - this.data.lastXMin
        const newRange = Math.max(5, Math.min(70, lastRange / scale))
        
        // 以触摸中心为基准进行缩放
        const touchCenterX = (e.touches[0].clientX + e.touches[1].clientX) / 2
        const canvasWidth = this.data.canvasWidth
        const chartLeft = config.left
        const chartWidth = canvasWidth - config.left - config.right
        
        // 计算触摸中心对应的年龄
        const centerRatio = (touchCenterX - chartLeft) / chartWidth
        const centerAge = this.data.lastXMin + centerRatio * lastRange
        
        const newXMin = centerAge - centerRatio * newRange
        const newXMax = centerAge + (1 - centerRatio) * newRange
        
        // 确保不超出原始范围
        this.setData({
          currentXMin: Math.max(config.xMin, newXMin),
          currentXMax: Math.min(config.xMax, newXMax)
        })
        
        this.draw()
      } else if (this.data.isTouching && e.touches.length === 1) {
        // 单指拖动 - 区分X轴和Y轴拖动
        const deltaX = e.touches[0].clientX - this.data.startX
        const deltaY = e.touches[0].clientY - this.data.startY
        const config = this.data.axisConfig
        
        // 确保delta值是有效数字
        if (isNaN(deltaX) || isNaN(deltaY)) {
          return
        }
        
        // 计算拖动灵敏度（基于当前显示范围）
        const xRange = this.data.currentXMax - this.data.currentXMin
        const yRange = this.data.currentYMax - this.data.currentYMin
        
        const canvasWidth = this.data.canvasWidth
        const canvasHeight = this.data.canvasHeight
        const chartWidth = canvasWidth - config.left - config.right
        const chartHeight = canvasHeight - config.top - config.bottom
        
        // X轴拖动（左右）- 转换为年龄偏移
        if (Math.abs(deltaX) > Math.abs(deltaY)) {
          const ageOffset = -(deltaX / chartWidth) * xRange
          const newXMin = this.data.lastXMin + ageOffset
          const newXMax = this.data.lastXMax + ageOffset
          
          // 确保不超出原始范围
          this.setData({
            currentXMin: Math.max(config.xMin, newXMin),
            currentXMax: Math.min(config.xMax, newXMax)
          })
        }
        
        // Y轴拖动（上下）- 转换为数值偏移（受开关控制）
        if (this.data.enableYAxisDrag && Math.abs(deltaY) > Math.abs(deltaX)) {
          const valueOffset = (deltaY / chartHeight) * yRange
          const newYMin = this.data.lastYMin + valueOffset
          const newYMax = this.data.lastYMax + valueOffset

          // 确保不超出原始范围
          this.setData({
            currentYMin: Math.max(config.yMin, newYMin),
            currentYMax: Math.min(config.yMax, newYMax)
          })
        }
        
        this.draw()
      }
    } catch (error) {
      console.error('触摸移动出错:', error)
    }
  },

  onTouchEnd() {
    this.setData({
      isTouching: false,
      isScaling: false
    })
  },

  // 横屏切换（简化版本）
  toggleOrientation() {
    console.log('切换显示模式...')
    
    // 检查 this 和 this.data 的存在性
    if (!this || !this.data) {
      console.error('this or this.data is undefined in toggleOrientation')
      return
    }
    
    try {
      // 全屏页面默认横屏，切换的是布局模式而不是屏幕方向
      const newLandscapeState = !this.data.isLandscape
      
      // 如果切换到竖屏模式，尝试设置屏幕方向
      if (!newLandscapeState && typeof wx.setScreenOrientation === 'function') {
        wx.setScreenOrientation({
          orientation: 'portrait',
          success: () => console.log('切换到竖屏模式'),
          fail: () => console.log('屏幕方向切换失败，仅调整布局')
        })
      } else if (newLandscapeState && typeof wx.setScreenOrientation === 'function') {
        wx.setScreenOrientation({
          orientation: 'landscape',
          success: () => console.log('切换到横屏模式'),
          fail: () => console.log('屏幕方向切换失败，仅调整布局')
        })
      }
      
      // 更新显示模式
      this.setData({ 
        isLandscape: newLandscapeState
      })
      
      // 直接在这里重新计算布局，避免函数调用中的this问题
      const systemInfo = wx.getSystemInfoSync()
      const baseConfig = {
        left: 80, right: 40, top: 60, bottom: 100,
        yMin: 0, yMax: 1, xMin: 10, xMax: 80
      }
      
      let adjustedConfig = { ...baseConfig }
      if (newLandscapeState) {
        adjustedConfig.left = 100
        adjustedConfig.right = 80
        adjustedConfig.top = 50
        adjustedConfig.bottom = 60
      }
      
      this.setData({
        screenWidth: systemInfo.windowWidth,
        screenHeight: systemInfo.windowHeight,
        canvasWidth: systemInfo.windowWidth,
        canvasHeight: systemInfo.windowHeight,
        axisConfig: adjustedConfig
      })
      
      // 延迟重绘
      var self = this
      setTimeout(function() {
        self.draw()
      }, 100)
      
      wx.showToast({
        title: newLandscapeState ? '横屏模式' : '竖屏模式',
        icon: 'success',
        duration: 1000
      })
    } catch (error) {
      console.error('toggleOrientation函数执行错误:', error)
      wx.showToast({
        title: '切换失败',
        icon: 'none'
      })
    }
  },

  // 监听屏幕方向变化
  onOrientationChange() {
    try {
      const that = this // 保存 this 引用
      
      if (typeof wx.onDeviceOrientationChange === 'function') {
        wx.onDeviceOrientationChange(function(res) {
          const isLandscape = res.value === 'landscape' || res.value === 'landscape-secondary'
          that.setData({ isLandscape })
          that.adjustLayoutForOrientation()
          setTimeout(function() { that.draw() }, 100)
        })
      } else {
        // Fallback: poll system info every 500ms
        if (!that._orientationFallbackInterval) {
          that._orientationFallbackInterval = setInterval(function() {
            try {
              // Use new APIs instead of deprecated wx.getSystemInfoSync
              const windowInfo = wx.getWindowInfo()
              const isLandscapeNow = windowInfo.windowWidth > windowInfo.windowHeight
              
              // 安全检查
              if (!that.data || that.data.isLandscape === undefined) {
                console.error('that.data or isLandscape is undefined in polling')
                return
              }
              
              if (isLandscapeNow !== that.data.isLandscape) {
                that.setData({ isLandscape: isLandscapeNow })
                that.adjustLayoutForOrientation()
                that.draw()
              }
            } catch (e) {
              console.error('Fallback polling error:', e)
            }
          }, 500)
        }
      }
    } catch (e) {
      console.error('onOrientationChange error:', e)
    }
  },

  // 根据屏幕方向调整布局（简化版本）
  adjustLayoutForOrientation() {
    console.log('adjustLayoutForOrientation called')
    
    try {
      // 安全获取数据
      const currentData = this.data || {}
      const isLandscape = currentData.isLandscape !== undefined ? currentData.isLandscape : false
      console.log('Using isLandscape:', isLandscape)
      
      const systemInfo = wx.getSystemInfoSync()
      
      // 基础配置
      const baseConfig = {
        left: 80,    // 默认左边距
        right: 40,   // 默认右边距
        top: 60,     // 默认顶部边距
        bottom: 100, // 默认底部边距
        yMin: 0,     // Y轴最小值
        yMax: 1,     // Y轴最大值
        xMin: 10,    // X轴最小年龄
        xMax: 80     // X轴最大年龄
      }
      
      let adjustedConfig = { ...baseConfig }
      if (isLandscape) {
        // 横屏模式：左右空间更多，上下空间较少
        adjustedConfig.left = 100
        adjustedConfig.right = 80
        adjustedConfig.top = 50
        adjustedConfig.bottom = 60
      }
      
      this.setData({
        screenWidth: systemInfo.windowWidth,
        screenHeight: systemInfo.windowHeight,
        canvasWidth: systemInfo.windowWidth,
        canvasHeight: systemInfo.windowHeight,
        axisConfig: adjustedConfig
      })
      
      console.log('Layout updated successfully')
    } catch (error) {
      console.error('调整布局时出错:', error)
    }
  },


  // 显示详情弹窗（替代原来的页面跳转）
  showDetailModal(point) {
    console.log('=== showDetailModal called ===')
    console.log('point:', point)

    const analysis = point.analysis || {}
    const dayun = point.dayun || []
    const currentDayun = dayun.find(d => point.age >= d.fromAge && point.age <= d.toAge)

    const detailData = {
      age: point.age,
      year: point.year,
      valuePercent: (point.close * 100).toFixed(1),
      dayPillar: analysis.dayPillar || '',
      dayMaster: analysis.dayMaster || '',
      wuxingStrongest: analysis.wuxing?.strongest || '',
      wuxingWeakest: analysis.wuxing?.weakest || '',
      structureStability: analysis.structure?.stability ? (analysis.structure.stability * 100).toFixed(0) : '',
      yongshenUse: analysis.yongshen?.use || '',
      yongshenAvoid: analysis.yongshen?.avoid || '',
      dayunName: currentDayun?.name || '',
      dayunTrend: currentDayun?.trend ? (currentDayun.trend * 100).toFixed(0) : '',
      evolveScore: analysis.evolve?.score ? (analysis.evolve.score * 100).toFixed(0) : '',
      evolveTrend: analysis.evolve?.trend || '',
      positive: point.explanation?.text || '',
      negative: point.explanation?.risk || '',
      advice: point.explanation?.advice || ''
    }

    this.setData({
      showDetailModal: true,
      detailData: detailData
    })

    console.log('✅ 弹窗已显示，数据:', detailData)
  },

  // 关闭详情弹窗
  closeDetailModal() {
    console.log('=== closeDetailModal called ===')
    this.setData({
      showDetailModal: false,
      detailData: null
    })
  },

  // 点击弹窗遮罩层关闭弹窗
  onModalOverlayTap() {
    console.log('=== onModalOverlayTap called ===')
    this.closeDetailModal()
  },

  // 点击弹窗内容区不关闭弹窗（阻止冒泡）
  onModalContentTap() {
    console.log('=== onModalContentTap called === 不关闭弹窗')
    // 什么都不做，只是阻止事件冒泡
  },

  // 缩放功能
  onScale(e) {
    try {
      // 安全获取缩放因子
      let factor = 1.0
      try {
        if (e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.factor) {
          factor = parseFloat(e.currentTarget.dataset.factor)
        }
        // 确保factor是有效数字
        if (isNaN(factor) || factor <= 0) {
          factor = 1.0
        }
      } catch (error) {
        console.error('Error getting scale factor:', error)
        factor = 1.0
      }
      
      const config = this.data.axisConfig
      
      // 计算新的X轴范围（以当前中心为基准进行缩放）
      const currentCenter = (this.data.currentXMin + this.data.currentXMax) / 2
      const currentRange = this.data.currentXMax - this.data.currentXMin
      const newRange = Math.max(5, Math.min(70, currentRange / factor)) // 限制最小显示5年，最大显示70年
      
      const newXMin = currentCenter - newRange / 2
      const newXMax = currentCenter + newRange / 2
      
      // 确保不超出原始范围
      this.setData({
        currentXMin: Math.max(config.xMin, newXMin),
        currentXMax: Math.min(config.xMax, newXMax)
      })
      
      this.draw()
    } catch (error) {
      console.error('缩放出错:', error)
    }
  },

  // 重置视图
  resetView() {
    const config = this.data.axisConfig
    this.setData({
      currentXMin: config.xMin,
      currentXMax: config.xMax,
      currentYMin: config.yMin,
      currentYMax: config.yMax,
      xScale: 1.0,
      yScale: 1.0,
      offsetX: 0,
      offsetY: 0
    })
    this.draw()
  },

  /*
   * 根据滑块位置更新年龄 - 已注释，2026-02-09（滑块已移除）
   * updateAgeFromSlider(touchX, canvasWidth) {
   *   const sliderLeft = canvasWidth * 0.15
   *   const sliderRight = canvasWidth * 0.85
   *   const sliderWidth = sliderRight - sliderLeft
   *   
   *   let ratio = (touchX - sliderLeft) / sliderWidth
   *   ratio = Math.max(0, Math.min(1, ratio))
   *   
   *   const newAge = Math.round(10 + ratio * 70)
   *   
   *   if (newAge >= 10 && newAge <= 80 && newAge !== this.data.currentAge) {
   *     this.setData({ currentAge: newAge })
   *     this.draw()
   *     this.scrollToCurrentAge()
   *   }
   * },
   */

  /*
   * 原生slider变更，2026-事件 - 已注释02-09（滑块已移除）
   * onSliderChange(e) {
   *   const newAge = parseInt(e.detail.value, 10)
   *   if (newAge >= 10 && newAge <= 80 && newAge !== this.data.currentAge) {
   *     this.setData({ currentAge: newAge })
   *     this.draw()
   *     this.scrollToCurrentAge()
   *   }
   * },
   */

  /*
   * onAgeChange - 已注释，2026-02-09（滑块已移除）
   * onAgeChange(e) {
   *   try {
   *     if (e && e.detail && e.detail.value !== undefined) {
   *       const newAge = parseInt(e.detail.value, 10)
   *       if (newAge >= 10 && newAge <= 80) {
   *         this.setData({
   *           currentAge: newAge
   *         })
   *         this.draw()
   *         this.scrollToCurrentAge()
   *       }
   *     }
   *   } catch (error) {
   *     console.error('年龄变更出错:', error)
   *   }
   * },
   */

  /*
   * 绘制当前年龄指示器（横屏适配版）- 已注释，2026-02-09
   * drawCurrentAgeIndicator(ctx, chartLeft, chartTop, chartWidth, chartHeight) {
   *   try {
   *     const currentAge = this.data.currentAge
   *     const xRange = this.data.currentXMax - this.data.currentXMin
   *     
   *     // 确保currentAge是有效数字
   *     if (typeof currentAge !== 'number' || isNaN(currentAge)) {
   *       console.warn('Invalid currentAge value:', currentAge)
   *       return
   *     }
   *     
   *     if (currentAge < this.data.currentXMin || currentAge > this.data.currentXMax) {
   *       return
   *     }
   *     
   *     const currentX = chartLeft + ((currentAge - this.data.currentXMin) / xRange) * chartWidth
   *     
   *     // 根据横屏模式调整样式
   *     const isLandscape = this.data.isLandscape
   *     const indicatorColor = '#667eea'
   *     const lineWidth = isLandscape ? 3 : 2
   *     
   *     // 绘制垂直指示线
   *     ctx.strokeStyle = indicatorColor
   *     ctx.lineWidth = lineWidth
   *     ctx.setLineDash([8, 4])
   *     
   *     ctx.beginPath()
   *     ctx.moveTo(currentX, chartTop)
   *     ctx.lineTo(currentX, chartTop + chartHeight)
   *     ctx.stroke()
   *     
   *     ctx.setLineDash([])
   *     
   *     // 横屏模式的标签样式调整
   *     const fontSize = isLandscape ? 14 : 12
   *     ctx.font = `${fontSize}px sans-serif`
   *     
   *     const labelText = `当前: ${currentAge}岁`
   *     const safeLabelText = String(labelText)
   *     const textWidth = ctx.measureText(safeLabelText).width + 20
   *     const labelHeight = isLandscape ? 28 : 24
   *     const labelY = chartTop - 35
   *     
   *     // 绘制标签背景（圆角更大）
   *     this.drawRoundRect(ctx, currentX - textWidth / 2, labelY, textWidth, labelHeight, isLandscape ? 6 : 4)
   *     ctx.fillStyle = 'rgba(102, 126, 234, 0.15)'
   *     ctx.fill()
   *     
   *     // 绘制文字
   *     ctx.fillStyle = indicatorColor
   *     ctx.textAlign = 'center'
   *     ctx.textBaseline = 'middle'
   *     ctx.fillText(safeLabelText, currentX, labelY + (isLandscape ? 18 : 16))
   *     
   *     // 高亮当前年龄对应的K线数据点
   *     this.highlightCurrentAgeKLine(ctx, currentAge, chartLeft, chartTop, chartWidth, chartHeight)
   *   } catch (error) {
   *     console.error('绘制当前年龄指示器时出错:', error)
   *   }
   * },
   */

  /*
   * 高亮当前年龄K线数据点（横屏适配版）- 已注释，2026-02-09
   * highlightCurrentAgeKLine(ctx, currentAge, chartLeft, chartTop, chartWidth, chartHeight) {
   *   try {
   *     const kline = this.data.kline
   *     const xRange = this.data.currentXMax - this.data.currentXMin
   *     const yRange = this.data.currentYMax - this.data.currentYMin
   *     
   *     // 查找当前年龄的数据点
   *     const currentData = kline.find(d => Math.abs(Number(d.age) - currentAge) < 0.5)
   *     
   *     if (!currentData) {
   *       return
   *     }
   *     
   *     const x = chartLeft + ((currentData.age - this.data.currentXMin) / xRange) * chartWidth
   *     const openY = chartTop + chartHeight - ((currentData.open - this.data.currentYMin) / yRange) * chartHeight
   *     const closeY = chartTop + chartHeight - ((currentData.close - this.data.currentYMin) / yRange) * chartHeight
   *     
   *     const isLandscape = this.data.isLandscape
   *     const glowColor = '#667eea'
   *     const glowSize = isLandscape ? 10 : 8
   *     const borderSize = isLandscape ? 4 : 3
   *     
   *     ctx.shadowColor = glowColor
   *     ctx.shadowBlur = glowSize
   *     ctx.strokeStyle = glowColor
   *     ctx.lineWidth = borderSize
   *     
   *     const visibleData = kline.filter(d => d.age >= this.data.currentXMin && d.age <= this.data.currentXMax)
   *     const baseBarWidth = Math.max(4, Math.floor(chartWidth / visibleData.length * 0.6))
   *     const barWidth = baseBarWidth
   *     
   *     const rectY = Math.min(openY, closeY)
   *     const rectHeight = Math.abs(openY - closeY) || 1
   *     
   *     ctx.strokeRect(x - barWidth / 2 - 2, rectY - 2, barWidth + 4, rectHeight + 4)
   *     
   *     ctx.shadowColor = 'rgba(0, 0, 0, 0)'
   *     ctx.shadowBlur = 0
   *   } catch (error) {
   *     console.error('高亮当前年龄K线时出错:', error)
   *   }
    * },
    */

  // 绘制圆角矩形
  drawRoundRect(ctx, x, y, width, height, radius) {
    try {
      // 确保所有参数都是有效数字
      const safeX = typeof x === 'number' && !isNaN(x) ? x : 0
      const safeY = typeof y === 'number' && !isNaN(y) ? y : 0
      const safeWidth = typeof width === 'number' && !isNaN(width) && width > 0 ? width : 1
      const safeHeight = typeof height === 'number' && !isNaN(height) && height > 0 ? height : 1
      const safeRadius = typeof radius === 'number' && !isNaN(radius) && radius >= 0 ? radius : 0
      
      ctx.beginPath()
      ctx.moveTo(safeX + safeRadius, safeY)
      ctx.lineTo(safeX + safeWidth - safeRadius, safeY)
      ctx.arc(safeX + safeWidth - safeRadius, safeY + safeRadius, safeRadius, -Math.PI / 2, 0)
      ctx.lineTo(safeX + safeWidth, safeY + safeHeight - safeRadius)
      ctx.arc(safeX + safeWidth - safeRadius, safeY + safeHeight - safeRadius, safeRadius, 0, Math.PI / 2)
      ctx.lineTo(safeX + safeRadius, safeY + safeHeight)
      ctx.arc(safeX + safeRadius, safeY + safeHeight - safeRadius, safeRadius, Math.PI / 2, Math.PI)
      ctx.lineTo(safeX, safeY + safeRadius)
      ctx.arc(safeX + safeRadius, safeY + safeRadius, safeRadius, Math.PI, -Math.PI / 2)
      ctx.closePath()
    } catch (error) {
      console.error('绘制圆角矩形时出错:', error)
    }
  },

  /*
   * 自动滚动到当前年龄位置 - 已注释，2026-02-09（滑块已移除）
   * scrollToCurrentAge() {
   *   const currentAge = this.data.currentAge
   *   const xRange = this.data.currentXMax - this.data.currentXMin
   *   
   *   // 如果当前年龄不在视野内，调整显示范围
   *   if (currentAge < this.data.currentXMin || currentAge > this.data.currentXMax) {
   *     const config = this.data.axisConfig
   *     const newRange = Math.min(30, config.xMax - config.xMin)
   *     const newXMin = Math.max(config.xMin, currentAge - newRange / 2)
   *     const newXMax = Math.min(config.xMax, currentAge + newRange / 2)
   *     
   *     this.setData({
   *       currentXMin: newXMin,
   *       currentXMax: newXMax
   *     })
   *   }
   *   this.draw()
   * },
   */

  // 返回上一页
  goBack() {
    wx.navigateBack()
  },

  // 控制区域鼠标进入
  onControlEnter() {
    this.setData({ isControlHover: true })
  },

  // 控制区域鼠标离开
  onControlLeave() {
    this.setData({ isControlHover: false })
  },

  // 控制区域触摸开始
  onControlTouchStart(e) {
    const touch = e.touches[0] || e.changedTouches[0]
    this.setData({
      touchStartY: touch.clientY,
      touchStartX: touch.clientX,
      touchStartTime: Date.now(),
      isDragging: false,
      dragStartY: touch.clientY
    })
  },

  // 控制区域触摸结束
  onControlTouchEnd(e) {
    const touch = e.changedTouches[0] || {}
    const deltaY = touch.clientY - this.data.touchStartY
    const deltaX = touch.clientX - this.data.touchStartX

    // 判断是否为点击（移动距离 < 10px）
    const isTap = Math.abs(deltaY) < 10 && Math.abs(deltaX) < 10

    if (isTap && !this.data.isDragging) {
      this.setData({ isDragging: false })
      return
    }

    // 如果没有开始拖动，直接返回
    if (!this.data.isDragging) {
      this.setData({ isDragging: false })
      return
    }

    const screenHeight = wx.getSystemInfoSync().windowHeight
    const currentY = this.data.dragStartY + deltaY
    const topThreshold = screenHeight * 0.3
    const bottomThreshold = screenHeight * 0.7
    let newPosition

    if (currentY <= topThreshold) {
      newPosition = 'top'
    } else if (currentY >= bottomThreshold) {
      newPosition = 'bottom'
    } else {
      newPosition = 'middle'
    }

    // 保存到 Storage
    wx.setStorageSync('controlPosition', newPosition)

    // 更新基准位置（用于下次拖动计算）
    const lastBottom = newPosition === 'top' ? -20 : (newPosition === 'middle' ? 0 : 10)

    this.setData({
      controlPosition: newPosition,
      lastControlBottom: lastBottom,
      tempPosition: 10,
      isDragging: false
    })

    this.draw()
  },

  // 控制区域触摸移动
  onControlTouchMove(e) {
    const touch = e.touches[0] || e.changedTouches[0]
    const deltaY = touch.clientY - this.data.touchStartY
    const deltaX = touch.clientX - this.data.touchStartX

    // 判断是否开始拖动（移动距离 >= 10px）
    if (!this.data.isDragging && (Math.abs(deltaY) >= 10 || Math.abs(deltaX) >= 10)) {
      this.setData({ isDragging: true })
    }

    // 如果正在拖动，计算临时位置
    if (this.data.isDragging) {
      const screenHeight = wx.getSystemInfoSync().windowHeight
      const deltaRpx = (deltaY / screenHeight) * wx.getSystemInfoSync().windowHeight * 2

      let newPosition
      if (this.data.controlPosition === 'top') {
        newPosition = deltaRpx
      } else if (this.data.controlPosition === 'middle') {
        newPosition = deltaRpx
      } else {
        newPosition = this.data.lastControlBottom + deltaRpx
      }

      // 限制范围（负数=从顶部，正数=从底部）
      newPosition = Math.max(-100, Math.min(100, newPosition))
      this.setData({ tempPosition: newPosition })
    }
  },

  // 控制区域触摸结束
  onControlTouchEnd(e) {
    console.log('=== onControlTouchEnd called ===')
    const touch = e.changedTouches[0] || {}
    const deltaY = touch.clientY - this.data.touchStartY
    const deltaX = touch.clientX - this.data.touchStartX
    const deltaTime = Date.now() - this.data.touchStartTime

    console.log('deltaY:', deltaY, 'deltaX:', deltaX, 'isDragging:', this.data.isDragging)

    // 判断是否为点击（移动距离 < 10px）
    if (!this.data.isDragging && (Math.abs(deltaY) < 10 && Math.abs(deltaX) < 10)) {
      // 点击处理
      console.log('Processing as tap, calling handleControlTap...')
      this.handleControlTap(e)
      return
    }

    // 如果没有开始拖动，直接返回
    if (!this.data.isDragging) {
      console.log('Not dragging, resetting state...')
      this.setData({ isDragging: false })
      return
    }

    const screenHeight = wx.getSystemInfoSync().windowHeight
    const currentY = this.data.dragStartY + deltaY
    const topThreshold = screenHeight * 0.3
    const bottomThreshold = screenHeight * 0.7
    let newPosition

    if (currentY <= topThreshold) {
      newPosition = 'top'
    } else if (currentY >= bottomThreshold) {
      newPosition = 'bottom'
    } else {
      newPosition = 'middle'
    }

    // 保存到 Storage
    wx.setStorageSync('controlPosition', newPosition)

    // 更新基准位置（用于下次拖动计算）
    const lastBottom = newPosition === 'top' ? -20 : (newPosition === 'middle' ? 0 : 10)

    this.setData({
      controlPosition: newPosition,
      lastControlBottom: lastBottom,
      tempPosition: 10,
      isDragging: false
    })

    this.draw()
  },

  // 处理控制区域点击
  handleControlTap(e) {
    console.log('=== handleControlTap called ===')
    console.log('isDragging:', this.data.isDragging)
    if (this.data.isDragging) return

    const action = e.target.dataset.action || e.currentTarget.dataset.action
    const factor = e.target.dataset.factor || e.currentTarget.dataset.factor

    console.log('action:', action, 'factor:', factor)

    switch (action) {
      case 'scale':
        if (factor) {
          this.onScale({ currentTarget: { dataset: { factor } } })
        }
        break
      case 'reset':
        this.resetView()
        break
      case 'back':
        this.goBack()
        break
    }
  },

  // 清除拖动状态
  clearDragState() {
    if (this.data.isDragging) {
      this.setData({ isDragging: false })
    }
  },

  onUnload() {
    if (this._orientationFallbackInterval) {
      clearInterval(this._orientationFallbackInterval)
      this._orientationFallbackInterval = null
    }
  }
})
