// wuxing-weight.js（五行权重计算）
// 基于完整的八字信息和五行分析计算精确的五行权重

import { calcWuXingBalance, calcWuXingShengKe } from './wuxing.js'

/**
 * 计算完整的五行权重（基于八字结构）
 */
export function calcWuxingWeight(bazi) {
  // 计算五行分布
  const wuxingCount = calcWuXingBalance(bazi)
  const wuxingAnalysis = calcWuXingShengKe(bazi)
  
  const weight = {
    wood: 0,
    fire: 0,
    earth: 0,
    metal: 0,
    water: 0
  }
  
  // 基础权重：每个五行元素的数量权重
  Object.keys(wuxingCount).forEach(element => {
    const englishElement = mapChineseToElement(element)
    if (englishElement) {
      weight[englishElement] = wuxingCount[element] * 1.0
    }
  })
  
  // 调整权重：考虑日主五行的重要性
  const dayMasterWuxing = bazi.dayMaster.wuxing
  const dayMasterElement = mapChineseToElement(dayMasterWuxing)
  if (dayMasterElement) {
    weight[dayMasterElement] *= 1.2  // 日主五行增加20%权重
  }
  
  // 考虑五行生克关系对权重的影响
  const { sheng, ke } = wuxingAnalysis.relationship
  
  // 生我者助，我生者减
  sheng.forEach(relation => {
    const targetElement = mapChineseToElement(relation.to)
    if (targetElement) {
      weight[targetElement] *= (1 + relation.strength * 0.1)
    }
  })
  
  // 克我者减，我克者加
  ke.forEach(relation => {
    const fromElement = mapChineseToElement(relation.from)
    const toElement = mapChineseToElement(relation.to)
    if (fromElement && toElement) {
      weight[fromElement] *= (1 - relation.strength * 0.05)  // 被克者减重
      weight[toElement] *= (1 + relation.strength * 0.05)    // 克他者加重
    }
  })
  
  // 标准化权重（确保总和为1）
  const total = Object.values(weight).reduce((a, b) => a + b, 0)
  Object.keys(weight).forEach(k => {
    weight[k] = total > 0 ? weight[k] / total : 0
  })
  
  return {
    ...weight,
    analysis: {
      count: wuxingCount,
      ratios: wuxingAnalysis.relationship.ratios,
      balance: wuxingAnalysis.relationship.balance,
      sheng: sheng,
      ke: ke
    }
  }
}

/**
 * 将中文五行名称转换为英文
 */
export function mapChineseToElement(chineseName) {
  const mapping = {
    '木': 'wood',
    '火': 'fire',
    '土': 'earth',
    '金': 'metal',
    '水': 'water'
  }
  return mapping[chineseName]
}

/**
 * 简化的五行权重计算（保持向后兼容）
 */
export function calcWuxingWeightLegacy(wuxing) {
  const weight = {
    wood: 0,
    fire: 0,
    earth: 0,
    metal: 0,
    water: 0
  }

  // 使用中文五行名称（保持兼容性）
  const ganElement = mapChineseToElement(wuxing.gan)
  const zhiElement = mapChineseToElement(wuxing.zhi)
  
  if (ganElement) weight[ganElement] += 1.2
  if (zhiElement) weight[zhiElement] += 1.0

  const total = Object.values(weight).reduce((a, b) => a + b, 0)

  Object.keys(weight).forEach(k => {
    weight[k] = total > 0 ? weight[k] / total : 0
  })

  return weight
}

/**
 * 获取五行权重分析报告
 */
export function analyzeWuxingWeight(weight) {
  const elements = ['wood', 'fire', 'earth', 'metal', 'water']
  const elementNames = {
    wood: '木',
    fire: '火',
    earth: '土',
    metal: '金',
    water: '水'
  }
  
  // 找出最旺和最弱的五行
  let strongest = null
  let weakest = null
  let maxValue = -1
  let minValue = 2
  
  elements.forEach(element => {
    const value = weight[element]
    if (value > maxValue) {
      maxValue = value
      strongest = element
    }
    if (value < minValue) {
      minValue = value
      weakest = element
    }
  })
  
  // 计算平衡度
  const variance = elements.reduce((sum, element) => {
    const avg = (maxValue + minValue) / 2
    return sum + Math.pow(weight[element] - avg, 2)
  }, 0) / elements.length
  
  const balance = 1 - Math.sqrt(variance)
  
  return {
    strongest: {
      element: strongest,
      name: elementNames[strongest],
      value: maxValue,
      description: getStrengthDescription(maxValue)
    },
    weakest: {
      element: weakest,
      name: elementNames[weakest],
      value: minValue,
      description: getWeaknessDescription(minValue)
    },
    balance: Math.max(0, Math.min(1, balance)),
    balanceDescription: getBalanceDescription(balance),
    details: elements.map(element => ({
      element,
      name: elementNames[element],
      value: weight[element],
      percentage: (weight[element] * 100).toFixed(1) + '%'
    }))
  }
}

/**
 * 获取五行强度描述
 */
function getStrengthDescription(value) {
  if (value > 0.3) return '过旺'
  if (value > 0.25) return '偏旺'
  if (value > 0.2) return '中等'
  if (value > 0.15) return '偏弱'
  return '过弱'
}

/**
 * 获取五行弱点描述
 */
function getWeaknessDescription(value) {
  if (value < 0.05) return '严重不足'
  if (value < 0.1) return '明显不足'
  if (value < 0.15) return '略有不足'
  if (value < 0.2) return '基本平衡'
  return '相对充足'
}

/**
 * 获取五行平衡度描述
 */
function getBalanceDescription(balance) {
  if (balance > 0.8) return '五行平衡'
  if (balance > 0.6) return '五行较为平衡'
  if (balance > 0.4) return '五行基本平衡'
  if (balance > 0.2) return '五行不太平衡'
  return '五行严重失衡'
}
