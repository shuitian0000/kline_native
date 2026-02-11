// direct-test.js（直接测试五行函数）

// 直接导入测试
import { calcWuXingBalance } from './wuxing.js'

console.log('=== 直接测试 calcWuXingBalance ===\n')

// 创建测试数据
const testBazi = {
  year: { gan: { wuxing: 'wood' }, zhi: { wuxing: 'earth' } },
  month: { gan: { wuxing: 'fire' }, zhi: { wuxing: 'water' } },
  day: { gan: { wuxing: 'wood' }, zhi: { wuxing: 'wood' } },
  hour: { gan: { wuxing: 'metal' }, zhi: { wuxing: 'fire' } }
}

console.log('测试数据:', JSON.stringify(testBazi, null, 2))

try {
  const result = calcWuXingBalance(testBazi)
  console.log('✅ 函数调用成功')
  console.log('结果:', result)
} catch (error) {
  console.error('❌ 错误:', error.message)
  console.error('位置:', error.stack.split('\n')[1])
}