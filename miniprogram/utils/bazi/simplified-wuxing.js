// simplified-wuxing.js（简化版五行分析）
// 临时版本用于测试核心功能

/**
 * 简化版五行计算函数
 */
export function calcWuXingBalance(bazi) {
  const count = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }
  
  try {
    // 遍历四柱
    const pillars = ['year', 'month', 'day', 'hour']
    console.log('遍历四柱:', pillars)
    
    pillars.forEach(pillar => {
      console.log(`处理柱子: ${pillar}`)
      const pillarData = bazi[pillar]
      
      if (!pillarData) {
        console.log(`警告: ${pillar} 柱数据不存在`)
        return
      }
      
      console.log(`柱数据: ${JSON.stringify(pillarData)}`)
      
      // 添加天干五行
      if (pillarData.gan && pillarData.gan.wuxing) {
        const ganElement = mapElementToChinese(pillarData.gan.wuxing)
        console.log(`天干五行: ${pillarData.gan.wuxing} -> ${ganElement}`)
        if (ganElement) {
          count[ganElement]++
          console.log(`增加计数: ${ganElement} = ${count[ganElement]}`)
        }
      }
      
      // 添加地支五行
      if (pillarData.zhi && pillarData.zhi.wuxing) {
        const zhiElement = mapElementToChinese(pillarData.zhi.wuxing)
        console.log(`地支五行: ${pillarData.zhi.wuxing} -> ${zhiElement}`)
        if (zhiElement) {
          count[zhiElement]++
          console.log(`增加计数: ${zhiElement} = ${count[zhiElement]}`)
        }
      }
    })
    
    console.log('最终五行计数:', count)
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