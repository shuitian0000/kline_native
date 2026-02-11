// fixed-test.js（使用修复版测试）

import { getBaZi } from './bazi_core.js'
import { calcWuXingBalance, analyzeWuXingRelationship } from './wuxing-fixed.js'

const testCase = { year: 2024, month: 1, day: 1, hour: 12 }

console.log('=== 使用修复版五行分析测试 ===\n')

try {
  // 1. 计算八字
  const bazi = getBaZi(testCase)
  console.log('✅ 八字计算成功')
  console.log(`年柱: ${bazi.year.name}`)
  console.log(`月柱: ${bazi.month.name}`)
  console.log(`日柱: ${bazi.day.name}`)
  console.log(`时柱: ${bazi.hour.name}\n`)
  
  // 2. 测试五行平衡
  const wuxingBalance = calcWuXingBalance(bazi)
  console.log('✅ 五行分析成功')
  console.log('五行分布:', wuxingBalance)
  
  // 3. 分析五行关系
  const relationship = analyzeWuXingRelationship(wuxingBalance)
  console.log('\n✅ 五行关系分析成功')
  console.log(`主导五行: ${relationship.dominant}`)
  console.log(`缺乏五行: ${relationship.deficient}`)
  console.log(`平衡度: ${relationship.balance.toFixed(3)}`)
  
  console.log('\n=== 🎉 修复版测试通过！ ===')
  
} catch (error) {
  console.error('❌ 测试过程中发生错误:', error.message)
  console.error('错误堆栈:', error.stack)
}