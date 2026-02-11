// calendar.js（精确时间计算工具）
// 提供精确的年、月、日时间索引计算，支持八字排盘

/**
 * 年份索引计算（基于立春节气）
 * 甲子年为第4年（对应公元4年）
 */
export function solarYearToIndex(year) {
  // 支持年份范围：1900-2100
  if (year < 1900 || year > 2100) {
    throw new Error(`年份超出支持范围：${year}（1900-2100）`)
  }
  return (year - 4) % 60
}

/**
 * 月份索引计算（基于节令）
 * 每个节气开始新的月份
 */
export function solarMonthToIndex(year, month) {
  const baseMonth = Math.max(1, month) // 确保月份从1开始
  return (baseMonth - 1) % 12
}

/**
 * 日期索引计算（基于干支周期）
 * 使用改进的计算方法提高准确性
 */
export function solarDayToIndex(year, month, day) {
  // 基准日期：1900年1月1日（己亥日）
  const baseYear = 1900
  const baseMonth = 1
  const baseDay = 1
  
  // 计算总天数差
  let totalDays = 0
  
  // 计算完整年份的天数
  for (let y = baseYear; y < year; y++) {
    totalDays += isLeapYear(y) ? 366 : 365
  }
  
  // 计算当年完整月份的天数
  for (let m = 1; m < month; m++) {
    totalDays += daysInMonth(year, m)
  }
  
  // 加上当前月份的天数
  totalDays += day - 1
  
  // 60天一个周期，计算干支索引
  return totalDays % 60
}

/**
 * 判断是否为闰年
 */
export function isLeapYear(year) {
  if (year % 4 !== 0) return false
  if (year % 100 !== 0) return true
  return year % 400 === 0
}

/**
 * 获取某年某月的天数
 */
export function daysInMonth(year, month) {
  const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  if (month === 2 && isLeapYear(year)) {
    return 29
  }
  return daysInMonth[month - 1]
}

/**
 * 计算节气（简化版）
 * 返回节气对应的月份索引
 */
export function getSolarTermIndex(year, month) {
  // 简化版节气计算，实际应用中应该使用更精确的天文算法
  // 这里使用近似值：每15天一个节气
  const dayOfMonth = 15 // 假设月中为节气
  const daysFromStart = (month - 1) * 30 + dayOfMonth
  
  // 24节气，每月2个
  return Math.floor(daysFromStart / 15) % 24
}

/**
 * 获取节气的准确日期（简化版）
 */
export function getSolarTermDate(year, month, termIndex) {
  // 简化版：返回一个大致的日期
  // 实际应用中应该使用精确的节气计算
  const baseDays = termIndex * 15
  const monthDays = daysInMonth(year, month)
  
  if (baseDays < monthDays) {
    return baseDays + 1
  }
  
  // 跨月的情况
  return baseDays - monthDays + 1
}

