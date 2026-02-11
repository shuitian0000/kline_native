// debug-function.js（单独调试 calcWuXingBalance 函数）

import { getBaZi } from './bazi_core.js'
import { calcWuXingBalance } from './wuxing.js'

const testCase = { year: 2024, month: 1, day: 1, hour: 12 }

console.log('=== 调试 calcWuXingBalance 函数 ===\n')

try {
  // 获取八字
  const bazi = getBaZi(testCase)
  console.log('八字对象创建成功')
  
  // 调试 calcWuXingBalance 函数
  console.log('调用 calcWuXingBalance...')
  
  // 检查函数是否存在
  console.log('calcWuXingBalance 类型:', typeof calcWuXingBalance)
  
  if (typeof calcWuXingBalance !== 'function') {
    throw new Error('calcWuXingBalance 不是函数')
  }
  
  // 检查 bazi 对象
  console.log('bazi 对键:', Object.keys(bazi))
  
  // 尝试调用函数
  const result = calcWuXingBalance(bazi)
  console.log('✅ 函数调用成功')
  console.log('结果:', result)
  
} catch (error) {
  console.error('❌ 错误:', error.message)
  console.error('堆栈:', error.stack)
}