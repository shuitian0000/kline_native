// wuxing.js（五行分析系统 - 修复版）
// 提供完整的五行平衡、生克关系分析

/**
 * 计算四柱八字的五行分布
 */
export function calcWuXingBalance(bazi) {
  const count = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }
  
  try {
    // 遍历四柱
    const pillars = ['year', 'month', 'day', 'hour']
    
    pillars.forEach(pillar => {
      const pillarData = bazi[pillar]
      
      if (!pillarData) {
        console.warn(`警告: ${pillar} 柱数据不存在`)
        return
      }
      
      // 添加天干五行
      if (pillarData.gan && pillarData.gan.wuxing) {
        const ganElement = mapElementToChinese(pillarData.gan.wuxing)
        if (ganElement) count[ganElement]++
      }
      
      // 添加地支五行（包括藏干）
      if (pillarData.zhi && pillarData.zhi.wuxing) {
        // 添加地支本身的五行
        const zhiElement = mapElementToChinese(pillarData.zhi.wuxing)
        if (zhiElement) count[zhiElement]++
      }
    })
    
    return count
    
  } catch (error) {
    console.error('calcWuXingBalance 错误:', error)
    throw error
  }
}

/**
 * 分析五行生克关系
 * 新增核心功能：计算八字中五行之间的生克关系强度
 */
export function calcWuXingShengKe(bazi) {
  try {
    // 五行生克基本规则
    const SHENG_RELATIONS = {
      '木': '火',  // 木生火
      '火': '土',  // 火生土
      '土': '金',  // 土生金
      '金': '水',  // 金生水
      '水': '木'   // 水生木
    };
    
    const KE_RELATIONS = {
      '木': '土',  // 木克土
      '土': '水',  // 土克水
      '水': '火',  // 水克火
      '火': '金',  // 火克金
      '金': '木'   // 金克木
    };
    
    // 获取八字中各五行的数量分布
    const wuxingCount = calcWuXingBalance(bazi);
    
    // 初始化生克关系数组
    const shengRelations = [];
    const keRelations = [];
    
    // 分析生关系
    Object.keys(SHENG_RELATIONS).forEach(fromElement => {
      const toElement = SHENG_RELATIONS[fromElement];
      const fromCount = wuxingCount[fromElement] || 0;
      const toCount = wuxingCount[toElement] || 0;
      
      // 只有当两个元素都存在时才建立关系
      if (fromCount > 0 && toCount > 0) {
        // 计算关系强度：基于两个元素的数量比例
        const strength = Math.min(fromCount, toCount) / (fromCount + toCount);
        shengRelations.push({
          from: fromElement,
          to: toElement,
          strength: Math.round(strength * 100) / 100,
          description: `${fromElement}生${toElement}`
        });
      }
    });
    
    // 分析克关系
    Object.keys(KE_RELATIONS).forEach(fromElement => {
      const toElement = KE_RELATIONS[fromElement];
      const fromCount = wuxingCount[fromElement] || 0;
      const toCount = wuxingCount[toElement] || 0;
      
      // 只有当两个元素都存在时才建立关系
      if (fromCount > 0 && toCount > 0) {
        // 计算关系强度：基于两个元素的数量比例
        const strength = Math.min(fromCount, toCount) / (fromCount + toCount);
        keRelations.push({
          from: fromElement,
          to: toElement,
          strength: Math.round(strength * 100) / 100,
          description: `${fromElement}克${toElement}`
        });
      }
    });
    
    // 计算整体平衡度
    const totalCount = Object.values(wuxingCount).reduce((sum, count) => sum + count, 0);
    const ratios = {};
    Object.keys(wuxingCount).forEach(element => {
      ratios[element] = totalCount > 0 ? wuxingCount[element] / totalCount : 0;
    });
    
    // 计算五行平衡度（标准差越小越平衡）
    const avgRatio = totalCount > 0 ? 1 / 5 : 0; // 理想状态下每行占比20%
    const variance = Object.values(ratios).reduce((sum, ratio) => {
      return sum + Math.pow(ratio - avgRatio, 2);
    }, 0) / 5;
    const balance = totalCount > 0 ? Math.max(0, 1 - Math.sqrt(variance * 5)) : 0;
    
    // 找出主导和缺乏的五行
    let dominant = null;
    let deficient = null;
    let maxCount = -1;
    let minCount = Infinity;
    
    Object.keys(wuxingCount).forEach(element => {
      if (wuxingCount[element] > maxCount) {
        maxCount = wuxingCount[element];
        dominant = element;
      }
      if (wuxingCount[element] < minCount) {
        minCount = wuxingCount[element];
        deficient = element;
      }
    });
    
    return {
      relationship: {
        sheng: shengRelations,
        ke: keRelations,
        ratios: ratios,
        balance: Math.round(balance * 100) / 100,
        total: totalCount,
        dominant: dominant,
        deficient: deficient
      },
      summary: {
        dominant: dominant,
        deficient: deficient,
        harmony: calculateHarmonyScore(shengRelations, keRelations)
      }
    };
    
  } catch (error) {
    console.error('calcWuXingShengKe 错误:', error);
    // 返回安全的默认值以防程序崩溃
    return {
      relationship: {
        sheng: [],
        ke: [],
        ratios: { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 },
        balance: 0,
        total: 0,
        dominant: null,
        deficient: null
      },
      summary: {
        dominant: null,
        deficient: null,
        harmony: 0
      }
    };
  }
}

/**
 * 获取主导五行
 */
function getDominantElement(wuxingCount) {
  let maxCount = -1;
  let dominant = null;
  
  Object.keys(wuxingCount).forEach(element => {
    if (wuxingCount[element] > maxCount) {
      maxCount = wuxingCount[element];
      dominant = element;
    }
  });
  
  return dominant;
}

/**
 * 获取最弱五行
 */
function getDeficientElement(wuxingCount) {
  let minCount = Infinity;
  let deficient = null;
  
  Object.keys(wuxingCount).forEach(element => {
    if (wuxingCount[element] < minCount) {
      minCount = wuxingCount[element];
      deficient = element;
    }
  });
  
  return deficient;
}

/**
 * 计算五行和谐度评分
 */
function calculateHarmonyScore(shengRelations, keRelations) {
  // 生关系增加和谐度，克关系减少和谐度
  const shengStrength = shengRelations.reduce((sum, rel) => sum + rel.strength, 0);
  const keStrength = keRelations.reduce((sum, rel) => sum + rel.strength, 0);
  
  // 和谐度 = (生关系强度 - 克关系强度*0.5) / 总关系数
  const totalRelations = shengRelations.length + keRelations.length;
  if (totalRelations === 0) return 0.5; // 默认中等和谐度
  
  const harmony = (shengStrength - keStrength * 0.5) / totalRelations;
  return Math.max(0, Math.min(1, (harmony + 0.5))); // 归一化到0-1之间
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

/**
 * 获取日柱五行信息（保持向后兼容）
 */
export function calcWuxing(dayPillar) {
  return {
    gan: dayPillar.gan.wuxing,
    zhi: dayPillar.zhi.wuxing,
    chinese: {
      gan: mapElementToChinese(dayPillar.gan.wuxing),
      zhi: mapElementToChinese(dayPillar.zhi.wuxing)
    }
  }
}

/**
 * 分析五行关系
 */
export function analyzeWuXingRelationship(wuxingCount) {
  const elements = Object.keys(wuxingCount)
  const total = Object.values(wuxingCount).reduce((a, b) => a + b, 0)
  
  // 计算每个五行的占比
  const ratios = {}
  elements.forEach(element => {
    ratios[element] = wuxingCount[element] / total
  })
  
  // 找出主导和缺乏的五行
  let dominant = null
  let deficient = null
  let maxRatio = -1
  let minRatio = 2
  
  elements.forEach(element => {
    if (ratios[element] > maxRatio) {
      maxRatio = ratios[element]
      dominant = element
    }
    if (ratios[element] < minRatio) {
      minRatio = ratios[element]
      deficient = element
    }
  })
  
  return {
    ratios,
    dominant,
    deficient,
    balance: 1 - (maxRatio - minRatio), // 平衡度评分
    total
  }
}

// 五行常量定义（保持向后兼容）
export const FIVE_ELEMENTS = {
  WOOD: { name: '木', color: 'green', nature: 'growth' },
  FIRE: { name: '火', color: 'red', nature: 'energy' },
  EARTH: { name: '土', color: 'yellow', nature: 'stability' },
  METAL: { name: '金', color: 'white', nature: 'contraction' },
  WATER: { name: '水', color: 'blue', nature: 'flow' }
}