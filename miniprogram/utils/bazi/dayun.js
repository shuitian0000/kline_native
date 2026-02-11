// dayun.js（人生阶段趋势，冻结）
import { TIANGAN, DIZHI } from './ganzhi.js'

/**
 * 计算大运
 * @param {Object} dayPillar - 日柱信息 {gan: {name, index}, zhi: {name, index}}
 * @param {Object} score - 格局评分 {stability, volatility}
 * @param {Object} options - 额外选项 {gender, yearGan} 
 * @returns {Array} 大运数组，包含 name(大运名称), fromAge, toAge, trend, gan, zhi, wuxing
 */
export function calcDayun(dayPillar, score, options = {}) {
  const result = []

  try {
    const baseStability = score.stability || 0.5
    
    // 获取日干索引
    const dayGanIndex = dayPillar?.gan?.index ?? 0
    const dayZhiIndex = dayPillar?.zhi?.index ?? 0
    
    // 确定顺排还是逆排
    // 规则：阳年男顺排、阴年男逆排、阳年女逆排、阴年女顺排
    // 简化处理：默认顺排，根据性别和年柱阴阳性调整
    const gender = options.gender || 'male'
    const yearGanYinYang = options.yearGanYinYang || 'yang'
    
    // 阳年(甲丙戊庚壬) vs 阴年(乙丁己辛癸)
    const isYangYear = yearGanYinYang === 'yang'
    const isMale = gender === 'male'
    
    // 阳男阴女顺排，阴男阳女逆排
    const isForward = (isYangYear && isMale) || (!isYangYear && !isMale)
    
    for (let i = 0; i < 8; i++) {
      const trend = Math.max(0.1, Math.min(0.9, baseStability + (i - 3) * 0.05))
      
      // 计算大运干支
      let newGanIndex, newZhiIndex
      if (isForward) {
        // 顺排：日干+1、日支+1，依次递进
        newGanIndex = (dayGanIndex + i + 1) % 10
        newZhiIndex = (dayZhiIndex + i + 1) % 12
      } else {
        // 逆排：日干-1、日支-1，依次递减
        newGanIndex = (dayGanIndex - i - 1 + 10) % 10
        newZhiIndex = (dayZhiIndex - i - 1 + 12) % 12
      }
      
      const dayunGan = TIANGAN[newGanIndex]?.name || ''
      const dayunZhi = DIZHI[newZhiIndex]?.name || ''
      const dayunName = dayunGan + dayunZhi
      
      // 获取五行属性
      const ganWuxing = TIANGAN[newGanIndex]?.wuxing || ''
      const zhiWuxing = DIZHI[newZhiIndex]?.wuxing || ''
      
      result.push({
        fromAge: 10 + i * 10,
        toAge: 10 + i * 10 + 9,
        trend: Math.round(trend * 1000) / 1000,
        name: dayunName,           // 大运名称（如"甲寅"）
        gan: dayunGan,             // 天干
        zhi: dayunZhi,             // 地支
        wuxing: {                  // 五行属性
          gan: ganWuxing,
          zhi: zhiWuxing
        },
        displayName: `${dayunName}大运`  // 显示名称（如"甲寅大运"）
      })
    }
  } catch (error) {
    console.error('大运计算错误:', error)
    // 提供默认值
    for (let i = 0; i < 8; i++) {
      result.push({
        fromAge: 10 + i * 10,
        toAge: 10 + i * 10 + 9,
        trend: 0.5,
        name: `大运${i + 1}`,
        gan: '',
        zhi: '',
        wuxing: { gan: '', zhi: '' },
        displayName: `大运${i + 1}`
      })
    }
  }

  return result
}
