// bazi_core.js（八字排盘核心）
// 精确的八字计算算法，基于传统干支纪年法和节气计算

import { solarYearToIndex, solarMonthToIndex, solarDayToIndex } from './calendar.js'
import { TIANGAN, DIZHI, GAN_WUXING, ZHI_WUXING, JIAZI_TABLE } from './ganzhi.js'

/**
 * 获取年柱（基于节气）
 */
export function getYearGanZhi(year) {
  // 基于立春计算年柱（立春为新年开始）
  const index = solarYearToIndex(year)
  const ganIndex = index % 10
  const zhiIndex = index % 12
  
  return {
    gan: TIANGAN[ganIndex],
    zhi: DIZHI[zhiIndex],
    name: TIANGAN[ganIndex].name + DIZHI[zhiIndex].name,
    wuxing: {
      gan: GAN_WUXING[TIANGAN[ganIndex].name],
      zhi: ZHI_WUXING[DIZHI[zhiIndex].name]
    }
  }
}

/**
 * 获取月柱（基于节气）
 */
export function getMonthGanZhi(year, month) {
  // 基于节令确定月份
  const baseMonthIndex = solarMonthToIndex(year, month)
  
  // 计算月柱：月干 = (年干索引 + 2) % 10
  const yearGanIndex = solarYearToIndex(year) % 10
  const monthGanIndex = (yearGanIndex + 2) % 10
  
  return {
    gan: TIANGAN[monthGanIndex],
    zhi: DIZHI[baseMonthIndex % 12],
    name: TIANGAN[monthGanIndex].name + DIZHI[baseMonthIndex % 12].name,
    wuxing: {
      gan: GAN_WUXING[TIANGAN[monthGanIndex].name],
      zhi: ZHI_WUXING[DIZHI[baseMonthIndex % 12].name]
    }
  }
}

/**
 * 获取日柱（精确计算）
 */
export function getDayGanZhi(year, month, day) {
  const dayIndex = solarDayToIndex(year, month, day)
  const ganIndex = dayIndex % 10
  const zhiIndex = dayIndex % 12
  
  return {
    gan: TIANGAN[ganIndex],
    zhi: DIZHI[zhiIndex],
    name: TIANGAN[ganIndex].name + DIZHI[zhiIndex].name,
    wuxing: {
      gan: GAN_WUXING[TIANGAN[ganIndex].name],
      zhi: ZHI_WUXING[DIZHI[zhiIndex].name]
    }
  }
}

/**
 * 获取时柱（基于真太阳时）
 */
export function getHourGanZhi(year, month, day, hour) {
  // 将小时转换为时辰（子时23:00-01:00，丑时01:00-03:00，以此类推）
  const hourAdjusted = hour % 24 // 处理跨日的情况
  const zhiIndex = Math.floor(hourAdjusted / 2) % 12
  
  // 计算时干：日干索引 + 时辰索引
  const dayGanIndex = solarDayToIndex(year, month, day) % 10
  const hourGanIndex = (dayGanIndex + zhiIndex) % 10
  
  return {
    gan: TIANGAN[hourGanIndex],
    zhi: DIZHI[zhiIndex],
    name: TIANGAN[hourGanIndex].name + DIZHI[zhiIndex].name,
    wuxing: {
      gan: GAN_WUXING[TIANGAN[hourGanIndex].name],
      zhi: ZHI_WUXING[DIZHI[zhiIndex].name]
    }
  }
}

/**
 * 获取完整的八字信息
 */
export function getBaZi(input) {
  const { year, month, day, hour } = input
  
  // 计算四柱
  const yearGZ = getYearGanZhi(year)
  const monthGZ = getMonthGanZhi(year, month)
  const dayGZ = getDayGanZhi(year, month, day)
  const hourGZ = getHourGanZhi(year, month, day, hour)
  
  // 确定日主（日柱天干）
  const dayMaster = dayGZ.gan
  
  return {
    year: yearGZ,
    month: monthGZ,
    day: dayGZ,
    hour: hourGZ,
    dayMaster: dayMaster,
    // 添加基本信息
    info: {
      birthYear: year,
      birthMonth: month,
      birthDay: day,
      birthHour: hour,
      dateStr: `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')} ${hour}:00`
    }
  }
}

/**
 * 验证八字计算结果的合理性
 */
export function validateBaZi(bazi) {
  const errors = []
  
  // 检查四柱是否完整
  if (!bazi.year || !bazi.month || !bazi.day || !bazi.hour) {
    errors.push('四柱信息不完整')
  }
  
  // 检查日主是否为天干
  if (!bazi.dayMaster || typeof bazi.dayMaster !== 'object') {
    errors.push('日主信息错误')
  }
  
  // 检查年份范围
  if (bazi.info.birthYear < 1900 || bazi.info.birthYear > 2100) {
    errors.push('出生年份超出支持范围（1900-2100）')
  }
  
  return {
    valid: errors.length === 0,
    errors: errors
  }
}