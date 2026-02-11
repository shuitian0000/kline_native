// day-pillar.js（日柱 / 日主）
// 提供统一的日柱计算方法，与 bazi_core.js 保持一致

import { getDayGanZhi } from './bazi_core.js'
import { validateBaZi } from './bazi_core.js'

/**
 * 计算日柱（基于完整的年月日信息）
 * 这是与 bazi_core.js 统一的日柱计算方法
 */
export function calcDayPillar({ year, month, day }) {
  // 验证输入参数
  if (!year) {
    throw new Error('计算日柱需要完整的年、月、日信息')
  }
  
  // 如果只有年份，提供默认的月份和日期
  const actualMonth = month || 1; // 默认1月
  const actualDay = day || 1;     // 默认1日
  
  if (year < 1900 || year > 2100) {
    throw new Error('年份超出支持范围：1900-2100')
  }
  
  try {
    const dayPillar = getDayGanZhi(year, actualMonth, actualDay)
    return dayPillar
  } catch (error) {
    console.error('日柱计算错误:', error)
    throw error
  }
}

/**
 * 旧的日柱计算方法（仅基于年份）
 * 保持向后兼容，但不推荐使用
 * @deprecated
 */
export function calcDayPillarLegacy({ year }) {
  const index = (year - 4) % 60 // 使用简单的索引计算
  return {
    gan: { name: ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'][index % 10], wuxing: '' },
    zhi: { name: ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'][index % 12], wuxing: '' }
  }
}

/**
 * 验证日柱计算结果
 */
export function validateDayPillar(dayPillar, year, month, day) {
  if (!dayPillar || !dayPillar.gan || !dayPillar.zhi) {
    return { valid: false, errors: ['日柱信息不完整'] }
  }
  
  const expectedPillar = calcDayPillar({ year, month, day })
  
  const errors = []
  if (dayPillar.gan.name !== expectedPillar.gan.name) {
    errors.push('日柱天干计算错误')
  }
  if (dayPillar.zhi.name !== expectedPillar.zhi.name) {
    errors.push('日柱地支计算错误')
  }
  
  return {
    valid: errors.length === 0,
    errors,
    expected: expectedPillar,
    actual: dayPillar
  }
}

/**
 * 批量验证日柱计算
 */
export function validateBatchDayPillar(calculations) {
  const results = []
  
  calculations.forEach(calc => {
    try {
      const result = validateDayPillar(
        calc.result,
        calc.year,
        calc.month,
        calc.day
      )
      results.push({
        ...result,
        input: { year: calc.year, month: calc.month, day: calc.day }
      })
    } catch (error) {
      results.push({
        valid: false,
        errors: [error.message],
        input: { year: calc.year, month: calc.month, day: calc.day }
      })
    }
  })
  
  const validCount = results.filter(r => r.valid).length
  const totalCount = results.length
  
  return {
    results,
    summary: {
      total: totalCount,
      valid: validCount,
      invalid: totalCount - validCount,
      accuracy: totalCount > 0 ? (validCount / totalCount * 100).toFixed(1) + '%' : '0%'
    }
  }
}
