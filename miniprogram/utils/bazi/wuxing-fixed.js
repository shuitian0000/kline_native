// wuxing-fixed.js（修复版五行分析）
// 基于简化版工作的改进版本

/**
 * 计算四柱八字的五行分布
 */
export function calcWuXingBalance(bazi) {
  const count = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }
  
  try {
    // 遍历四柱
    const pillars = ['year', 'month', 'day', 'hour']
    
    pillars.forEach(pillar => {
      const pillarData = bazi[pillar]
      
      if (!pillarData) {
        console.warn(`警告: ${pillar} 柱数据不存在`)
        return
      }
      
      // 添加天干五行
      if (pillarData.gan && pillarData.gan.wuxing) {
        const ganElement = mapElementToChinese(pillarData.gan.wuxing)
        if (ganElement) count[ganElement]++
      }
      
      // 添加地支五行（包括藏干）
      if (pillarData.zhi && pillarData.zhi.wuxing) {
        // 添加地支本身的五行
        const zhiElement = mapElementToChinese(pillarData.zhi.wuxing)
        if (zhiElement) count[zhiElement]++
      }
    })
    
    return count
    
  } catch (error) {
    console.error('calcWuXingBalance 错误:', error)
    throw error
  }
}

/**
 * 将英文五行名称转换为中文
 */
export function mapElementToChinese(elementName) {
  const mapping = {
    'wood': '木',
    'fire': '火',
    'earth': '土',
    'metal': '金',
    'water': '水'
  }
  return mapping[elementName] || elementName
}

/**
 * 获取日柱五行信息（保持向后兼容）
 */
export function calcWuxing(dayPillar) {
  return {
    gan: dayPillar.gan.wuxing,
    zhi: dayPillar.zhi.wuxing,
    chinese: {
      gan: mapElementToChinese(dayPillar.gan.wuxing),
      zhi: mapElementToChinese(dayPillar.zhi.wuxing)
    }
  }
}

/**
 * 分析五行关系
 */
export function analyzeWuXingRelationship(wuxingCount) {
  const elements = Object.keys(wuxingCount)
  const total = Object.values(wuxingCount).reduce((a, b) => a + b, 0)
  
  // 计算每个五行的占比
  const ratios = {}
  elements.forEach(element => {
    ratios[element] = wuxingCount[element] / total
  })
  
  // 找出主导和缺乏的五行
  let dominant = null
  let deficient = null
  let maxRatio = -1
  let minRatio = 2
  
  elements.forEach(element => {
    if (ratios[element] > maxRatio) {
      maxRatio = ratios[element]
      dominant = element
    }
    if (ratios[element] < minRatio) {
      minRatio = ratios[element]
      deficient = element
    }
  })
  
  return {
    ratios,
    dominant,
    deficient,
    balance: 1 - (maxRatio - minRatio), // 平衡度评分
    total
  }
}

