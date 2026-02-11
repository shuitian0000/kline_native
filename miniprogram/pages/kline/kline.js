import { buildBaziProfile } from '../../utils/bazi/index'
import { generateLifeKline } from '../../utils/kline/index'
import { calcSocietyFactor } from '../../utils/society/index'

// 新增导入,for evolve
import { evolvePoint, generateEvolutionExplanation } from '../../utils/evolve/index'
// 新增导入,for payment
import { ensureAccess } from '../../utils/payment/index'
// 新增导入,for report
import { generateAnnualReport } from '../../utils/report/index'
// 新增导入,for decision
import { generateDecisions } from '../../utils/decision/index'
// 新增导入,for explain
import { generateExplanation } from '../../utils/explain/index'

// 新增导入,for fullscreen analysis
import { analyzeWuxingWeight } from '../../utils/bazi/wuxing-weight'
import { calcYongshen } from '../../utils/bazi/yongshen'
import { calcStructureScore } from '../../utils/bazi/structure-score'
import { calcDayun } from '../../utils/bazi/dayun'


Page({
  data: {
    kline: [],
    currentAge: 30,
    selectedPoint: null,
    // 坐标轴相关
    axisConfig: {
      left: 60,    // 左边距，用于Y轴标签
      right: 20,   // 右边距
      top: 30,     // 顶部边距，用于标题
      bottom: 120, // 底部边距，用于X轴标签（增加以确保完整显示）
      yMin: 0,     // Y轴最小值
      yMax: 1,     // Y轴最大值
      xMin: 10,    // X轴最小年龄
      xMax: 80     // X轴最大年龄
    },
    // 当前显示范围（初始为完整范围，确保全图可见）
    currentXMin: 10,     // 当前显示的X轴最小值（完整范围）
    currentXMax: 80,     // 当前显示的X轴最大值（完整范围）
    currentYMin: 0,      // 当前显示的Y轴最小值（完整范围）
    currentYMax: 1,      // 当前显示的Y轴最大值（完整范围）
    // 视图偏移
    viewOffsetX: 0,      // 视图X轴偏移量（像素）
    viewOffsetY: 0,      // 视图Y轴偏移量（像素）
    // 解释弹窗相关
    showExplanation: false,
    explanationData: null,
    // 年龄提示相关
    showAgeTooltip: false,
    ageTooltipData: null,
    ageDataValue: '0.0', // 当前年龄数据的显示值
    // 报告相关
    reportSummary: null,
    fullReport: null,
    // 缩放和拖动相关
    scale: 1.0,           // 缩放比例
    startX: 0,           // 触摸开始X坐标
    startY: 0,           // 触摸开始Y坐标
    isTouching: false,   // 是否正在触摸
    isScaling: false,    // 是否正在缩放
    lastDistance: 0,      // 上次双指距离
    startXMin: 0,        // 拖动开始时的X轴最小值
    startXMax: 0         // 拖动开始时的X轴最大值
  },

  //for report
  generateReport() {
  const report = generateAnnualReport(this.data.kline, this.data.user)
  wx.setStorageSync('annualReport', report)
  wx.showToast({ title: '年度报告生成成功', icon: 'success' })
  this.setData({ report })
},
  //for decision
  generateDecisionTool() {
  const decisions = generateDecisions(this.data.kline, this.data.user)
  wx.setStorageSync('decisionTool', decisions)
  wx.showToast({ title: '决策工具生成成功', icon: 'success' })
  this.setData({ decisions })
},



  onLoad(query) {
    console.log('K-line page loaded with query:', query)

    // 判断来源：如果是返回（没有params参数），则使用已缓存的数据
    const isFromFullscreen = !query.params
    console.log('Is from fullscreen:', isFromFullscreen)

    // 解析主页面传递的参数
    let params = {}
    if (query.params) {
      try {
        params = JSON.parse(decodeURIComponent(query.params))
        console.log('Parsed params:', params)
      } catch (e) {
        console.error('参数解析失败:', e)
      }
    }
    
    // 从出生日期计算年份
    const birthDateObj = params.birthDate ? new Date(params.birthDate) : new Date()
    const year = birthDateObj.getFullYear()
    const month = birthDateObj.getMonth() + 1 // getMonth() returns 0-11, so add 1
    const day = birthDateObj.getDate()
    const hour = params.birthTime ? parseInt(params.birthTime.split(':')[0]) : 12 // 默认为午时
    console.log('Birth date:', year, month, day, hour)

    // 生成缓存key（使用完整出生信息区分用户）
    const cacheKey = `kline_${year}_${month}_${day}_${hour}`

    // 如果是从fullscreen返回，直接使用缓存数据
    if (isFromFullscreen) {
      const cached = wx.getStorageSync(cacheKey)
      if (cached && cached.length > 0) {
        const config = this.data.axisConfig
        console.log('Using cached data (returned from fullscreen)')
        
        const currentAgeData = cached.find(d => d.age === this.data.currentAge)
        const initialAgeValue = currentAgeData ? (currentAgeData.close * 100).toFixed(1) : '0.0'
        
        this.setData({
          kline: cached,
          user: params,
          currentXMin: config.xMin,
          currentXMax: config.xMax,
          currentYMin: config.yMin,
          currentYMax: config.yMax,
          viewOffsetX: 0,
          viewOffsetY: 0,
          ageDataValue: initialAgeValue
        })
        
        setTimeout(() => {
          this.draw()
        }, 200)
        return
      }
    }

    // 从首页进入，需要检查缓存或重新生成
    let profile
    try {
      profile = buildBaziProfile({ year, month, day, hour })
      console.log('BaZi profile:', profile)
    } catch (e) {
      console.error('Error building BaZi profile:', e)
    }

    // 尝试从本地缓存读取
    let cached = wx.getStorageSync(cacheKey)
    console.log('Cached data:', cached ? cached.length : 'No cached data')
    
    if (cached && cached.length > 0) {
      const config = this.data.axisConfig
      console.log('Using cached data')
      
      // 检查缓存数据是否包含analysis字段（兼容旧缓存）
      const firstPoint = cached[0]
      if (!firstPoint.analysis) {
        console.log('Cache missing analysis, regenerating...')
        // 重新生成以获取analysis字段
      } else {
        // 缓存有效，直接使用
        const currentAgeData = cached.find(d => d.age === this.data.currentAge)
        const initialAgeValue = currentAgeData ? (currentAgeData.close * 100).toFixed(1) : '0.0'
        
        this.setData({
          kline: cached,
          user: params,
          currentXMin: config.xMin,
          currentXMax: config.xMax,
          currentYMin: config.yMin,
          currentYMax: config.yMax,
          viewOffsetX: 0,
          viewOffsetY: 0,
          ageDataValue: initialAgeValue
        })
        
        setTimeout(() => {
          this.draw()
        }, 200)
        return
      }
    }

    // 如果没有缓存，生成
    let kline
    try {
      console.log('Generating new K-line data...')

      // 检查 profile 是否有效
      if (!profile) {
        console.error('Profile is undefined, using fallback data')
        throw new Error('BaZi profile generation failed')
      }

      kline = generateLifeKline(profile, {
        birthYear: year,
        startAge: 10,
        endAge: 80
      })
      
      console.log('Generated K-line data:', kline.length, 'points')
      console.log('First data point:', kline[0])

      // 预计算八字、五行、用神、格局分析
      const wuxingAnalysis = analyzeWuxingWeight(profile.wuxingWeight)
      const yongshenResult = calcYongshen(profile.wuxingWeight)
      const structureResult = calcStructureScore(profile.wuxingWeight, yongshenResult)
      
      // 计算大运，传递性别和年柱阴阳属性
      const gender = params.gender || 'male'
      const yearGanYinYang = profile.yearPillar?.gan?.yinYang || 'yang'
      const dayunData = calcDayun(profile.dayPillar, structureResult, { 
        gender, 
        yearGanYinYang 
      })

      // 为每个点生成解释文本和个性化分析
      kline = kline.map(point => {
        try {
          const society = calcSocietyFactor(point.year)
          let text = ''
          let risk = ''
          let advice = ''

          // 简单逻辑示例
          if (point.close > 0.7) {
            text = '结构偏稳定，适合长期规划'
            risk = '高期望年份，注意计划过紧'
            advice = '保持健康生活与持续投入'
          } else if (point.close < 0.3) {
            text = '结构波动较大，需灵活应对'
            risk = '高波动年份，注意财务风险'
            advice = '减少长期承诺，保守投资'
          } else {
            text = '结构均衡，稳中求变'
            risk = '普通年份，注意保持节奏'
            advice = '持续规划，但灵活调整'
          }

          // 进化模块
          const evolveResult = evolvePoint(point, { birthYear: profile.birthYear }, { societyScore: society })
          const evolveExplanation = generateEvolutionExplanation(evolveResult)

          // 查找当前年份对应的大运
          const currentDayun = dayunData.find(d => point.age >= d.fromAge && point.age <= d.toAge)

          return {
            ...point,
            explanation: { text, risk, advice },
            evolve: evolveResult,
            evolveExplanation,
            // 新增：预计算分析结果（用于fullscreen弹窗）
            analysis: {
              // 八字特征
              dayPillar: profile.dayPillar.name,
              dayMaster: profile.wuxing.gan,
              wuxing: {
                strongest: wuxingAnalysis.strongest.name,
                weakest: wuxingAnalysis.weakest.name,
                balance: wuxingAnalysis.balanceDescription
              },
              // 用神
              yongshen: {
                use: yongshenResult.deficient,
                avoid: yongshenResult.dominant
              },
              // 格局
              structure: {
                stability: structureResult.stability,
                volatility: structureResult.volatility
              },
              // 运势
              evolve: {
                score: evolveResult.score,
                trend: evolveResult.trend
              }
            },
            // 存储大运数据
            dayun: dayunData
          }
        } catch (error) {
          console.error('Error processing point:', point, error)
          return {
            ...point,
            explanation: { text: '数据加载中...', risk: '', advice: '' },
            analysis: null,
            dayun: []
          }
        }
      })
      
      console.log('K-line data processed successfully')
      
    } catch (error) {
      console.error('Error generating K-line data:', error)
      // 创建一个简单的测试数据
      kline = this.generateTestKline(year)
    }


    // 设置内存数据和初始数轴范围（确保显示完整范围）
    const config = this.data.axisConfig
    
    // 获取当前年龄的数据点来初始化显示值
    const currentAgeData = kline.find(d => d.age === this.data.currentAge)
    const initialAgeValue = currentAgeData ? (currentAgeData.close * 100).toFixed(1) : '0.0'
    
    this.setData({
      kline,
      user: params,
      currentXMin: config.xMin,  // 10岁
      currentXMax: config.xMax,  // 80岁
      currentYMin: config.yMin,  // 0
      currentYMax: config.yMax,  // 1
      viewOffsetX: 0,
      viewOffsetY: 0,
      ageDataValue: initialAgeValue // 设置正确的初始值
    })

    console.log('Initial view range set to:', {
      xMin: config.xMin,
      xMax: config.xMax,
      yMin: config.yMin,
      yMax: config.yMax
    })

    // 生成报告概要
    this.generateReportSummary()

    // 写入本地缓存
    wx.setStorageSync(cacheKey, kline)

    // 延迟绘制，确保页面完全渲染
    setTimeout(() => {
      console.log('Drawing K-line chart with data:', kline.length, 'points')
      this.draw()
    }, 200)  // 增加延迟以确保Canvas尺寸正确获取
  },

  onReady() {
    // 页面首次渲染完成，绘制初始图表
    if (this.data.kline && this.data.kline.length > 0) {
      this.draw()
    }
  },

  draw() {
    console.log('=== draw() function called ===')
    console.log('Data length:', this.data.kline ? this.data.kline.length : 0)
    console.log('Axis config:', this.data.axisConfig)
    
    // 首先检查Canvas是否可用
    try {
      // Use Canvas 2D interface for better performance
      const query = wx.createSelectorQuery().in(this)
      query.select('#klineCanvas')
        .fields({ node: true, size: true })
        .exec((res) => {
          if (res && res[0]) {
            const canvas = res[0].node
            const ctx = canvas.getContext('2d')
            
            // Set canvas resolution
            const dpr = wx.getSystemInfoSync().pixelRatio
            canvas.width = res[0].width * dpr
            canvas.height = res[0].height * dpr
            ctx.scale(dpr, dpr)
            
            const data = this.data.kline
            const config = this.data.axisConfig
            const canvasWidth = res[0].width
            const canvasHeight = res[0].height

            console.log('Canvas 2D context created successfully')
            console.log('Canvas actual size:', {
              width: canvasWidth,
              height: canvasHeight,
              pixelRatio: dpr
            })
            
            console.log('About to call drawFullKline...')
            this.drawFullKline(ctx, data, config, canvasWidth, canvasHeight)
          } else {
            // 降级处理：使用旧的Canvas接口
            console.log('Canvas 2D not available, falling back to old interface')
            const ctx = wx.createCanvasContext('klineCanvas', this)
            const data = this.data.kline
            const config = this.data.axisConfig
            const canvasWidth = 360
            const canvasHeight = 650

            console.log('Using fallback canvas size:', {
              width: canvasWidth,
              height: canvasHeight
            })

            this.drawFullKline(ctx, data, config, canvasWidth, canvasHeight)
          }
        })
      } catch (error) {
      console.error('Error in draw function:', error)
      wx.showToast({
        title: '绘制失败，请重试',
        icon: 'none'
      })
    }
  },

  // 绘制坐标轴（优化版）
  drawAxes(ctx, left, top, width, height) {
    // 使用动态数轴范围
    const xMin = this.data.currentXMin
    const xMax = this.data.currentXMax
    const yMin = this.data.currentYMin
    const yMax = this.data.currentYMax

    // 设置坐标轴样式
    ctx.strokeStyle = '#666666'
    ctx.fillStyle = '#333333'
    ctx.font = '12px sans-serif'

    // 绘制X轴（加粗显示）
    ctx.beginPath()
    ctx.moveTo(left, top + height)
    ctx.lineTo(left + width, top + height)
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.lineWidth = 1

    // 绘制Y轴（加粗显示）
    ctx.beginPath()
    ctx.moveTo(left, top)
    ctx.lineTo(left, top + height)
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.lineWidth = 1

    // 绘制Y轴刻度和标签（优化）
    const ySteps = 4 // 减少刻度数量，更清晰
    for (let i = 0; i <= ySteps; i++) {
      const value = yMin + (yMax - yMin) * (i / ySteps)
      const y = top + height - (i / ySteps) * height

      // 刻度线
      ctx.beginPath()
      ctx.moveTo(left - 8, y)
      ctx.lineTo(left, y)
      ctx.stroke()

      // 标签
      const label = (value * 100).toFixed(0) + '%'
      ctx.textAlign = 'right'
      ctx.fillText(label, left - 12, y + 4)
    }

    // 绘制X轴刻度和标签（优化）
    const xRange = xMax - xMin
    if (xRange <= 0) return

    const xStep = Math.max(5, Math.floor(xRange / 6)) // 减少刻度密度

    // 对齐刻度到整数年龄
    const startAge = Math.ceil(xMin / xStep) * xStep
    for (let age = startAge; age <= xMax; age += xStep) {
      const x = left + ((age - xMin) / xRange) * width

      // 确保刻度在可见范围内
      if (x >= left && x <= left + width) {
        // 刻度线
        ctx.beginPath()
        ctx.moveTo(x, top + height)
        ctx.lineTo(x, top + height + 8)
        ctx.stroke()

        // 标签
        ctx.textAlign = 'center'
        ctx.font = '12px sans-serif'
        ctx.fillText(age + '岁', x, top + height + 25)
      }
    }

    // 网格线（可选，提升可读性）
    ctx.strokeStyle = '#e0e0e0'
    ctx.lineWidth = 0.5
    
    // 水平网格线
    for (let i = 1; i < ySteps; i++) {
      const y = top + height - (i / ySteps) * height
      ctx.beginPath()
      ctx.moveTo(left, y)
      ctx.lineTo(left + width, y)
      ctx.stroke()
    }

    // 垂直网格线
    for (let age = startAge; age <= xMax; age += xStep * 2) { // 每隔一个刻度画网格线
      const x = left + ((age - xMin) / xRange) * width
      if (x >= left && x <= left + width) {
        ctx.beginPath()
        ctx.moveTo(x, top)
        ctx.lineTo(x, top + height)
        ctx.stroke()
      }
    }

    // 恢复线条样式
    ctx.strokeStyle = '#666666'
    ctx.lineWidth = 1

    // Y轴标题
    ctx.save()
    ctx.translate(15, top + height / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.font = '14px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('人生趋势值', 0, 0)
    ctx.restore()

    // X轴标题
    ctx.font = '14px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('年龄', left + width / 2, top + height + 50)
  },

  // onCanvasTap(e) {
  //   const x = e.detail.x    
  //   const barWidth = 4
  //   const spacing = 2
  //   const index = Math.floor((x - 10) / 5)
  //   if (index >= 0 && index < this.data.kline.length) {
  //     const point = this.data.kline[index]
  //     this.setData({ selectedPoint: point })
  //   }
  // },
// 精确点击检测
onCanvasTap(e) {
  const touchX = e.detail.x
  const touchY = e.detail.y
  const config = this.data.axisConfig

  // 获取Canvas实际尺寸
  const query = wx.createSelectorQuery().in(this)
  query.select('#klineCanvas').boundingClientRect()
  query.exec(res => {
    if (!res || !res[0]) return

    const canvasWidth = res[0].width
    const canvasHeight = res[0].height
    const chartLeft = config.left
    const chartTop = config.top
    const chartWidth = canvasWidth - config.left - config.right
    const chartHeight = canvasHeight - config.top - config.bottom

    // 检查点击是否在图表区域内
    if (touchX < chartLeft || touchX > chartLeft + chartWidth ||
        touchY < chartTop || touchY > chartTop + chartHeight) {
      return
    }

    // 使用当前数轴范围计算点击的年龄
    const xRange = this.data.currentXMax - this.data.currentXMin
    const yRange = this.data.currentYMax - this.data.currentYMin

    // 计算点击的年龄和数值
    const clickedAge = this.data.currentXMin + ((touchX - chartLeft) / chartWidth) * xRange
    const clickedValue = this.data.currentYMax - ((touchY - chartTop) / chartHeight) * yRange

    // 查找最接近的K线数据点
    const data = this.data.kline
    const visibleData = data.filter(d => d.age >= this.data.currentXMin && d.age <= this.data.currentXMax)

    if (visibleData.length === 0) return

    // 找到最接近点击位置的点
    let closestPoint = null
    let minDistance = Infinity

    visibleData.forEach(point => {
      // 计算点击位置与数据点的距离
      const pointX = chartLeft + ((point.age - this.data.currentXMin) / xRange) * chartWidth
      const pointY = chartTop + chartHeight - ((point.close - this.data.currentYMin) / yRange) * chartHeight

      const distance = Math.sqrt(Math.pow(touchX - pointX, 2) + Math.pow(touchY - pointY, 2))

      if (distance < minDistance) {
        minDistance = distance
        closestPoint = point
      }
    })

    // 如果找到足够近的点（容差范围内）
    const maxDistance = 20 // 最大点击距离
    if (closestPoint && minDistance <= maxDistance) {
      // 检查是否付费访问 evolve 详情
      const hasAccess = ensureAccess(this.data.user, 'evolveDetail')
      if (hasAccess) {
        this.setData({ selectedPoint: closestPoint })
        this.showExplanation(closestPoint)
      } else {
        wx.showToast({ title: '需要付费访问', icon: 'none' })
      }
    }
  })
},


  onAgeChange(e) {
    const newAge = parseInt(e.detail.value)
    this.setData({ currentAge: newAge })
    
    // 重绘图表以更新指示器
    setTimeout(() => {
      this.draw()
    }, 50)
    
    // 自动滚动到当前年龄位置（如果不在视野内）
    this.scrollToCurrentAge()
    
    // 显示当前年龄数据提示
    this.showCurrentAgeTooltip(newAge)
  },

  // 滚动到当前年龄位置
  scrollToCurrentAge() {
    const currentAge = this.data.currentAge
    const config = this.data.axisConfig
    const range = this.data.currentXMax - this.data.currentXMin
    const centerAge = currentAge

    let newXMin = centerAge - range / 2
    let newXMax = centerAge + range / 2

    newXMin = Math.max(config.xMin, newXMin)
    newXMax = Math.min(config.xMax, newXMax)

    if (newXMax - newXMin < 5) {
      const centerX = (newXMin + newXMax) / 2
      newXMin = centerX - 2.5
      newXMax = centerX + 2.5
    }

    this.setData({
      currentXMin: newXMin,
      currentXMax: newXMax
    })

    setTimeout(() => {
      this.draw()
    }, 50)
  },

  // 显示当前年龄数据提示
  showCurrentAgeTooltip(age) {
    const kLineData = this.data.kLineData
    if (!kLineData || kLineData.length === 0) return

    const point = kLineData.find(p => p.age === age)
    if (point) {
      const year = point.year
      const value = point.close.toFixed(2)
      const percent = ((point.close - 100) / 100 * 100).toFixed(1)
      const trend = point.close >= 100 ? '上涨' : '下跌'

      wx.showToast({
        title: `${year}年 | ${value}% | ${trend}`,
        icon: 'none',
        duration: 2000
      })
    }
  },

  // 显示解释弹窗
  showExplanation(point) {
    const explanation = generateExplanation(point)
    this.setData({
      showExplanation: true,
      explanationData: {
        age: point.age,
        year: point.year,
        value: point.close,
        valuePercent: (point.close * 100).toFixed(1),  // 预计算百分比
        positive: explanation.text,      // 正向解释
        negative: explanation.risk,      // 负向风险
        advice: explanation.advice       // 建议措施
      }
    })
  },

  // 关闭解释弹窗
  hideExplanation() {
    this.setData({
      showExplanation: false,
      explanationData: null
    })
  },

  // 缩放功能（只缩放X轴年龄方向）
onScale(e) {
  const factor = parseFloat(e.currentTarget.dataset.factor)
  const config = this.data.axisConfig
  
  // 计算当前显示范围
  const currentXRange = this.data.currentXMax - this.data.currentXMin
  
  // 修复缩放逻辑：factor > 1 表示放大（缩小范围），factor < 1 表示缩小（增大范围）
  // 只缩放X轴，Y轴保持原始范围不变
  let newXRange = Math.max(5, Math.min(70, currentXRange / factor))
  
  // 保持中心点不变
  const xCenter = (this.data.currentXMin + this.data.currentXMax) / 2
  
  let newXMin = xCenter - newXRange / 2
  let newXMax = xCenter + newXRange / 2
  
  // 限制在原始范围内
  newXMin = Math.max(config.xMin, newXMin)
  newXMax = Math.min(config.xMax, newXMax)
  
  // Y轴保持原始范围不变
  const newYMin = config.yMin
  const newYMax = config.yMax
  
  // 确保X轴范围有效
  if (newXMax - newXMin < 5) {
    const centerX = (newXMin + newXMax) / 2
    newXMin = centerX - 2.5
    newXMax = centerX + 2.5
  }
  
  console.log(`X-axis Zoom: ${factor}x, New X range: ${newXMin.toFixed(1)}-${newXMax.toFixed(1)}`)
  
  // 重置视图偏移
  this.setData({
    currentXMin: newXMin,
    currentXMax: newXMax,
    currentYMin: newYMin,
    currentYMax: newYMax,
    viewOffsetX: 0,
    viewOffsetY: 0
  })
  
  setTimeout(() => {
    this.draw()
  }, 50)
},

// 重置视图
resetView() {
  const config = this.data.axisConfig
  console.log('Resetting view to full range')
  this.setData({
    currentXMin: config.xMin,  // 重置到完整范围 (10岁)
    currentXMax: config.xMax,  // 重置到完整范围 (80岁)
    currentYMin: config.yMin,  // 重置到完整范围 (0)
    currentYMax: config.yMax,  // 重置到完整范围 (1)
    viewOffsetX: 0,
    viewOffsetY: 0
  })
  setTimeout(() => {
    this.draw()
  }, 50)
},

// 触摸开始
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
      lastXMax: this.data.currentXMax,
      lastYMin: this.data.currentYMin,
      lastYMax: this.data.currentYMax
    })
  } else if (e.touches.length === 1) {
    // 单指拖动
    this.setData({
      startX: e.touches[0].clientX,
      startY: e.touches[0].clientY,
      isTouching: true,
      isScaling: false,
      // 记录拖动开始时的坐标范围
      startXMin: this.data.currentXMin,
      startXMax: this.data.currentXMax
    })
  }
},

// 触摸移动
onTouchMove(e) {
  if (e.touches.length === 2 && this.data.isScaling) {
    // 双指缩放 - 居中缩放
    const distance = Math.sqrt(
      Math.pow(e.touches[0].clientX - e.touches[1].clientX, 2) +
      Math.pow(e.touches[0].clientY - e.touches[1].clientY, 2)
    )
    
    const scale = distance / this.data.lastDistance
    const config = this.data.axisConfig
    
    // 计算新的显示范围，只缩放X轴
    const lastXRange = this.data.lastXMax - this.data.lastXMin
    
    let newXRange = Math.max(5, Math.min(70, lastXRange / scale))
    
    // 保持中心点不变
    const xCenter = (this.data.lastXMin + this.data.lastXMax) / 2
    
    let newXMin = xCenter - newXRange / 2
    let newXMax = xCenter + newXRange / 2
    
    // 限制在原始范围内
    newXMin = Math.max(config.xMin, newXMin)
    newXMax = Math.min(config.xMax, newXMax)
    
    // Y轴保持原始范围不变
    const newYMin = config.yMin
    const newYMax = config.yMax
    
    // 确保X轴范围有效
    if (newXMax - newXMin < 5) {
      const centerX = (newXMin + newXMax) / 2
      newXMin = centerX - 2.5
      newXMax = centerX + 2.5
    }
    
    // 重置视图偏移
    this.setData({
      currentXMin: newXMin,
      currentXMax: newXMax,
      currentYMin: newYMin,
      currentYMax: newYMax,
      viewOffsetX: 0,
      viewOffsetY: 0
    })
    
    this.draw()
  } else if (this.data.isTouching && e.touches.length === 1) {
    // 单指拖动 - 移动视图
    const deltaX = e.touches[0].clientX - this.data.startX
    
    // 计算当前显示范围和图表区域
    const currentXRange = this.data.currentXMax - this.data.currentXMin
    const config = this.data.axisConfig
    const chartWidth = 300 // 图表区域宽度，应该根据实际画布计算
    // 计算方式：canvasWidth - config.left - config.right，这里使用估算值
    
    // 将像素偏移转换为数据范围偏移
    const dataRangePerPixel = currentXRange / chartWidth
    const dataDelta = deltaX * dataRangePerPixel
    
    // 计算新的X轴范围
    let newXMin = this.data.startXMin - dataDelta
    let newXMax = this.data.startXMax - dataDelta
    
    // 限制在原始范围内
    newXMin = Math.max(config.xMin, newXMin)
    newXMax = Math.min(config.xMax, newXMax)
    
    // 确保范围有效
    if (newXMax - newXMin < 5) {
      const centerX = (newXMin + newXMax) / 2
      newXMin = centerX - 2.5
      newXMax = centerX + 2.5
    }
    
    // Y轴保持不变
    const newYMin = this.data.currentYMin
    const newYMax = this.data.currentYMax
    
    this.setData({
      currentXMin: newXMin,
      currentXMax: newXMax,
      currentYMin: newYMin,
      currentYMax: newYMax,
      viewOffsetX: 0,
      viewOffsetY: 0
    })
    
    this.draw()
  }
},

// 触摸结束
onTouchEnd() {
  this.setData({
    isTouching: false,
    isScaling: false
  })
},

// 生成报告概要
  generateReportSummary() {
    if (!this.data.kline || this.data.kline.length === 0) return
    
    const report = generateAnnualReport(this.data.kline, this.data.user)
    const summary = report.summary
    
    const summaryText = `高成长期: ${summary.highGrowthYears.join(', ')}岁\n低成长期: ${summary.lowGrowthYears.join(', ')}岁\n建议: ${summary.advice}`
    
    this.setData({
      reportSummary: summaryText,
      fullReport: report
    })
  },

  // 显示完整报告
  showFullReport() {
    if (!this.data.fullReport) {
      wx.showToast({ title: '报告生成中...', icon: 'loading' })
      return
    }
    
    // 显示详细报告弹窗
    const report = this.data.fullReport
    let content = this.data.reportSummary + '\n\n'
    
    // 添加部分年度详情
    content += '部分年度详情:\n'
    report.yearlyReport.slice(0, 5).forEach(item => {
      content += `${item.year}年: ${item.originalExplanation.text}\n`
    })
    
    wx.showModal({
      title: '人生分析报告',
      content: content,
      showCancel: false,
      confirmText: '知道了'
    })
  },

  // 下载PDF报告
  downloadReport() {
    if (!this.data.fullReport) {
      wx.showToast({ title: '请先生成报告', icon: 'none' })
      return
    }
    
    wx.showLoading({ title: '生成报告中...' })
    
    // 生成报告文本内容
    const report = this.data.fullReport
    let reportContent = this.generateReportText(report)
    
    // 保存为文本文件（微信小程序暂不支持直接生成PDF）
    const fileName = `人生分析报告_${new Date().getTime()}.txt`
    const filePath = `${wx.env.USER_DATA_PATH}/${fileName}`
    
    wx.getFileSystemManager().writeFile({
      filePath: filePath,
      data: reportContent,
      encoding: 'utf8',
      success: () => {
        wx.hideLoading()
        wx.showModal({
          title: '报告生成成功',
          content: `报告已保存为文本文件，可在文件管理中查看`,
          showCancel: false,
          confirmText: '查看文件',
          success: () => {
            // 尝试打开文件
            wx.openDocument({
              filePath: filePath,
              fileType: 'txt',
              success: () => {
                console.log('打开文件成功')
              },
              fail: () => {
                wx.showToast({ title: '无法打开文件', icon: 'none' })
              }
            })
          }
        })
      },
      fail: () => {
        wx.hideLoading()
        wx.showToast({ title: '报告生成失败', icon: 'none' })
      }
    })
  },

  // 生成报告文本内容
  generateReportText(report) {
    let content = '=' .repeat(50) + '\n'
    content += '                    人生分析报告\n'
    content += '=' .repeat(50) + '\n\n'
    
    content += `生成时间: ${new Date().toLocaleString()}\n`
    content += `用户信息: ${report.user.name || '未知'} (出生年份: ${report.user.birthYear || '未知'})\n\n`
    
    content += '-' .repeat(30) + '\n'
    content += '                    总体分析\n'
    content += '-' .repeat(30) + '\n\n'
    
    content += `高成长期年份: ${report.summary.highGrowthYears.join(', ')}岁\n`
    content += `低成长期年份: ${report.summary.lowGrowthYears.join(', ')}岁\n`
    content += `总体建议: ${report.summary.advice}\n\n`
    
    content += '-' .repeat(30) + '\n'
    content += '                    年度详情\n'
    content += '-' .repeat(30) + '\n\n'
    
    report.yearlyReport.forEach(item => {
      content += `${item.year}年:\n`
      content += `  正向趋势: ${item.originalExplanation.text}\n`
      content += `  潜在风险: ${item.originalExplanation.risk}\n`
      content += `  建议措施: ${item.originalExplanation.advice}\n`
      content += `  社会环境: ${item.societyTrend}\n`
      content += '\n'
    })
    
    content += '=' .repeat(50) + '\n'
    content += '                    报告结束\n'
    content += '=' .repeat(50) + '\n'
    content += '注: 本报告仅供参考，祝你稳步成长，健康幸福\n'
    
    return content
  },

  openFullscreen() {
    console.log('=== openFullscreen() called ===')
    console.log('this.data.user:', this.data.user)
    console.log('this.data.kline:', this.data.kline ? this.data.kline.length : 0)

    // 生成缓存key（与onLoad中保持一致）
    const user = this.data.user
    console.log('user:', user)
    console.log('user exists:', !!user)
    console.log('user.birthDate:', user ? user.birthDate : 'N/A')

    let cacheKey = ''  // 用于日志

    if (user && user.birthDate) {
      const birthDateObj = new Date(user.birthDate)
      const year = birthDateObj.getFullYear()
      const month = birthDateObj.getMonth() + 1
      const day = birthDateObj.getDate()
      const hour = user.birthTime ? parseInt(user.birthTime.split(':')[0]) : 12
      cacheKey = `kline_${year}_${month}_${day}_${hour}`

      // 写入本地缓存
      wx.setStorageSync(cacheKey, this.data.kline)
      console.log('✅ K-line data cached with key:', cacheKey)
    } else {
      console.log('❌ user or user.birthDate is missing!')
      console.log('Will attempt to generate cacheKey from this.data.user')
    }

    // 跳转时只传递cacheKey
    wx.navigateTo({
      url: `/pages/fullscreen/fullscreen?cacheKey=${encodeURIComponent(cacheKey)}`
    })
  },


  // 简化的drawFullKline函数 - 用于调试
  drawFullKline(ctx, data, config, canvasWidth, canvasHeight) {
    console.log('🎨 Simplified drawing started');
    console.log('- Canvas size:', canvasWidth, 'x', canvasHeight);
    console.log('- Data points:', data ? data.length : 0);
    
    // 计算图表绘制区域
    const chartLeft = config.left
    const chartTop = config.top
    const chartWidth = canvasWidth - config.left - config.right
    const chartHeight = canvasHeight - config.top - config.bottom

    console.log('Chart area:', {chartLeft, chartTop, chartWidth, chartHeight});

    // 清空画布 - 使用白色背景
    ctx.clearRect(0, 0, canvasWidth, canvasHeight)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvasWidth, canvasHeight)

    // 绘制坐标轴
    this.drawAxes(ctx, chartLeft, chartTop, chartWidth, chartHeight)
    console.log('✅ Axes drawn');

    // 如果有数据，绘制真正的K线
    if (data && data.length > 0) {
      console.log('📈 Drawing K-line data...');
      
      const xRange = this.data.currentXMax - this.data.currentXMin
      const yRange = this.data.currentYMax - this.data.currentYMin
      
      // 过滤可见数据
      const visibleData = data.filter(d => d.age >= this.data.currentXMin && d.age <= this.data.currentXMax)
      
      if (visibleData.length === 0) {
        console.log('❌ No visible data in current range');
        return;
      }
      
      // 计算K线宽度和间距
      const availableWidth = chartWidth - (visibleData.length - 1) * 1
      const barWidth = Math.max(2, Math.floor(availableWidth / visibleData.length))
      const spacing = 1
      
      console.log(`Drawing ${visibleData.length} K-lines with barWidth=${barWidth}`);
      
      // 绘制每个K线
      visibleData.forEach((d, i) => {
        try {
          const x = chartLeft + ((d.age - this.data.currentXMin) / xRange) * chartWidth
          
          // 计算Y坐标
          const openY = chartTop + chartHeight - ((d.open - this.data.currentYMin) / yRange) * chartHeight
          const closeY = chartTop + chartHeight - ((d.close - this.data.currentYMin) / yRange) * chartHeight
          const highY = chartTop + chartHeight - ((d.high - this.data.currentYMin) / yRange) * chartHeight
          const lowY = chartTop + chartHeight - ((d.low - this.data.currentYMin) / yRange) * chartHeight
          
          // 颜色判断：上涨为红，下跌为绿
          const color = d.close >= d.open ? '#ff4d4f' : '#4caf50'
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
          
          // 每10个点输出一次日志，避免控制台信息过多
          if (i % 10 === 0) {
            console.log(`K-line ${i}: age=${d.age}, close=${(d.close * 100).toFixed(1)}%, x=${x.toFixed(2)}`);
          }
          
        } catch (error) {
          console.error('Error drawing K-line point:', error, 'data:', d);
        }
      })
      
      console.log(`✅ Drew ${visibleData.length} K-line candles`);
    } else {
      console.log('❌ No data available');
    }

    // 绘制当前年龄指示器
    this.drawCurrentAgeIndicator(ctx, chartLeft, chartTop, chartWidth, chartHeight)
    
    // 绘制简化的当前年龄指示器
    this.drawCurrentAgeIndicator(ctx, chartLeft, chartTop, chartWidth, chartHeight)
    
    // Canvas 2D interface doesn't need ctx.draw()
    console.log('Simplified drawing completed');
  },

  // 简化的当前年龄指示器
  drawCurrentAgeIndicator(ctx, chartLeft, chartTop, chartWidth, chartHeight) {
    console.log('📍 Drawing current age indicator...');
    
    const currentAge = this.data.currentAge
    const xRange = this.data.currentXMax - this.data.currentXMin
    
    // 检查当前年龄是否在显示范围内
    if (currentAge < this.data.currentXMin || currentAge > this.data.currentXMax) {
      console.log('Current age not in display range');
      return
    }
    
    // 计算当前年龄对应的X坐标
    const currentX = chartLeft + ((currentAge - this.data.currentXMin) / xRange) * chartWidth
    console.log(`Current age indicator: age=${currentAge}, x=${currentX.toFixed(2)}`);
    
    // 绘制简单的垂直指示线（实线，非虚线）
    ctx.strokeStyle = '#ff6b35'
    ctx.lineWidth = 2
    
    ctx.beginPath()
    ctx.moveTo(currentX, chartTop)
    ctx.lineTo(currentX, chartTop + chartHeight)
    ctx.stroke()
    
    // 绘制简单的年龄标签
    const labelText = `当前: ${currentAge}岁`
    ctx.font = '12px sans-serif'
    ctx.fillStyle = '#ff6b35'
    ctx.textAlign = 'center'
    ctx.fillText(labelText, currentX, chartTop - 10)
    
    console.log('✅ Current age indicator drawn');
  },


  // 生成测试数据作为后备
  generateTestKline(birthYear) {
    console.log('Generating test K-line data...')
    const testKline = []
    const startAge = 10
    const endAge = 80
    
    for (let age = startAge; age <= endAge; age++) {
      const year = birthYear + age
      const baseValue = 0.5 + Math.sin(age * 0.1) * 0.3
      const noise = (Math.random() - 0.5) * 0.2
      const value = Math.max(0, Math.min(1, baseValue + noise))
      
      // 生成OHLC数据
      const open = value
      const close = value + (Math.random() - 0.5) * 0.1
      const high = Math.max(open, close) * (1 + Math.random() * 0.05)
      const low = Math.min(open, close) * (1 - Math.random() * 0.05)
      
      testKline.push({
        year,
        age,
        open: Math.max(0, Math.min(1, open)),
        high: Math.max(0, Math.min(1, high)),
        low: Math.max(0, Math.min(1, low)),
        close: Math.max(0, Math.min(1, close)),
        explanation: {
          text: '测试数据：人生趋势分析',
          risk: '这是一个测试年份',
          advice: '保持稳定发展'
        }
      })
    }
    
    console.log('Generated test data:', testKline.length, 'points')
    return testKline
  }
})



// 二、具体实现思路

// 在 pages/kline/kline.js 内增加 内存缓存和本地缓存

// 缓存 key 规则：kline_<birthYear>

// 打开页面时先检查缓存，如果存在直接使用，否则生成

// 三、pages/kline/kline.js 优化示例
// import { buildBaziProfile } from '../../utils/bazi'
// import { generateLifeKline } from '../../utils/kline'
// import { calcSocietyFactor } from '../../utils/society'

// Page({
//   data: {
//     kline: [],
//     currentAge: 30,
//     selectedPoint: null
//   },

//   onLoad(query) {
//     const year = Number(query.year)
//     const cacheKey = `kline_${year}`

//     // 尝试从本地缓存读取
//     let cached = wx.getStorageSync(cacheKey)
//     if (cached && cached.length) {
//       this.setData({ kline: cached })
//       this.draw()
//       return
//     }

//     // 如果没有缓存，生成
//     const profile = buildBaziProfile({ year })
//     let kline = generateLifeKline(profile, {
//       birthYear: year,
//       startAge: 10,
//       endAge: 80
//     })

//     // 增加解释文本
//     kline = kline.map(point => {
//       const society = calcSocietyFactor(point.year)
//       let text = '', risk = '', advice = ''

//       if (point.close > 0.7) {
//         text = '结构偏稳定，适合长期规划'
//         risk = '高期望年份，注意计划过紧'
//         advice = '保持健康生活与持续投入'
//       } else if (point.close < 0.3) {
//         text = '结构波动较大，需灵活应对'
//         risk = '高波动年份，注意财务风险'
//         advice = '减少长期承诺，保守投资'
//       } else {
//         text = '结构均衡，稳中求变'
//         risk = '普通年份，注意保持节奏'
//         advice = '持续规划，但灵活调整'
//       }

//       return {
//         ...point,
//         explanation: { text, risk, advice }
//       }
//     })

//     // 设置内存数据
//     this.setData({ kline })

//     // 写入本地缓存
//     wx.setStorageSync(cacheKey, kline)

//     // 绘制
//     this.draw()
//   },

//   draw() {
//     const ctx = wx.createCanvasContext('klineCanvas', this)
//     const data = this.data.kline
//     const canvasHeight = 400
//     const barWidth = 4
//     const spacing = 2

//     ctx.clearRect(0, 0, 360, canvasHeight)

//     data.forEach((d, i) => {
//       const x = i * (barWidth + spacing) + 10
//       const openY = canvasHeight - d.open * canvasHeight
//       const closeY = canvasHeight - d.close * canvasHeight
//       const highY = canvasHeight - d.high * canvasHeight
//       const lowY = canvasHeight - d.low * canvasHeight

//       const color = d.close >= d.open ? '#ff4d4f' : '#4caf50'
//       ctx.setStrokeStyle(color)
//       ctx.setFillStyle(color)

//       // 高低线
//       ctx.beginPath()
//       ctx.moveTo(x + barWidth / 2, highY)
//       ctx.lineTo(x + barWidth / 2, lowY)
//       ctx.stroke()

//       // 蜡烛矩形
//       const rectY = Math.min(openY, closeY)
//       const rectHeight = Math.abs(openY - closeY)
//       ctx.fillRect(x, rectY, barWidth, rectHeight || 1)
//     })

//     ctx.draw()
//   },

//   onCanvasTap(e) {
//     const x = e.detail.x
//     const barWidth = 4
//     const spacing = 2
//     const index = Math.floor((x - 10) / (barWidth + spacing))
//     if (index >= 0 && index < this.data.kline.length) {
//       this.setData({ selectedPoint: this.data.kline[index] })
//     }
//   },

//   onAgeChange(e) {
//     this.setData({ currentAge: e.detail.value })
//   },

//   openFullscreen() {
//     wx.navigateTo({
//       url: '/pages/fullscreen/fullscreen'
//     })
//   }
// })

// 四、优化效果

// 页面首次加载：

// 如果本地缓存存在，直接使用，不重复生成 K 线

// 滑块切换 / 全屏打开：

// 使用缓存数据，减少计算开销

// 缓存 key：

// 根据出生年份唯一标识

// 兼容前面优化：

// 点位点击解释文本

// 真 K 线蜡烛

// 不影响任何 utils 冻结版
