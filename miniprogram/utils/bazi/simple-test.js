// simple-test.js（简单的算法验证测试）
// 用于验证新算法的内部逻辑

import { solarYearToIndex, solarDayToIndex, isLeapYear, daysInMonth } from './calendar.js'
import { TIANGAN, DIZHI, JIAZI_TABLE } from './ganzhi.js'

console.log('=== 八字算法内部验证 ===\n')

// 测试年柱计算
console.log('1. 年柱计算测试:')
const testYear = 2024
const yearIndex = solarYearToIndex(testYear)
const yearGan = TIANGAN[yearIndex % 10]
const yearZhi = DIZHI[yearIndex % 12]
console.log(`年份: ${testYear}`)
console.log(`索引: ${yearIndex}`)
console.log(`年柱: ${yearGan.name}${yearZhi.name} (${yearGan.wuxing}-${yearZhi.wuxing})`)

// 测试日期索引计算
console.log('\n2. 日期索引计算测试:')
const testDate = { year: 2024, month: 1, day: 1 }
const dayIndex = solarDayToIndex(testDate.year, testDate.month, testDate.day)
const dayGan = TIANGAN[dayIndex % 10]
const dayZhi = DIZHI[dayIndex % 12]
console.log(`日期: ${testDate.year}-${testDate.month}-${testDate.day}`)
console.log(`索引: ${dayIndex}`)
console.log(`日柱: ${dayGan.name}${dayZhi.name}`)

// 测试六十甲子表
console.log('\n3. 六十甲子表验证:')
console.log('最近5年（2020-2024）:')
for (let year = 2020; year <= 2024; year++) {
  const index = solarYearToIndex(year)
  const ganzhi = JIAZI_TABLE.find(item => item.year === year)
  if (ganzhi) {
    console.log(`${year}: ${ganzhi.ganzhi} (索引:${ganzhi.ganIndex},${ganzhi.zhiIndex})`)
  }
}

// 测试闰年计算
console.log('\n4. 闰年验证:')
const leapYears = [2000, 2004, 2020, 2024]
leapYears.forEach(year => {
  console.log(`${year}: ${isLeapYear(year) ? '闰年' : '平年'} (${daysInMonth(year, 2)}天)`)
})

// 测试月份天数
console.log('\n5. 月份天数验证:')
const testMonth = 2
for (let year = 2020; year <= 2024; year++) {
  console.log(`${year}年${testMonth}月: ${daysInMonth(year, testMonth)}天`)
}

console.log('\n=== 验证完成 ===')