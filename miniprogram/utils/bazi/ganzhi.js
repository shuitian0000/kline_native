// ganzhi.js（干支常量定义）
// 包含干支的基本属性，包括五行、阴阳、地支藏干等信息

// 天干定义
export const TIANGAN = [
  { name: '甲', wuxing: 'wood', yinYang: 'yang', index: 0 },
  { name: '乙', wuxing: 'wood', yinYang: 'yin', index: 1 },
  { name: '丙', wuxing: 'fire', yinYang: 'yang', index: 2 },
  { name: '丁', wuxing: 'fire', yinYang: 'yin', index: 3 },
  { name: '戊', wuxing: 'earth', yinYang: 'yang', index: 4 },
  { name: '己', wuxing: 'earth', yinYang: 'yin', index: 5 },
  { name: '庚', wuxing: 'metal', yinYang: 'yang', index: 6 },
  { name: '辛', wuxing: 'metal', yinYang: 'yin', index: 7 },
  { name: '壬', wuxing: 'water', yinYang: 'yang', index: 8 },
  { name: '癸', wuxing: 'water', yinYang: 'yin', index: 9 }
]

// 地支定义
export const DIZHI = [
  { name: '子', wuxing: 'water', hiddenGan: ['癸'], index: 0 },
  { name: '丑', wuxing: 'earth', hiddenGan: ['己', '癸', '辛'], index: 1 },
  { name: '寅', wuxing: 'wood', hiddenGan: ['甲', '丙', '戊'], index: 2 },
  { name: '卯', wuxing: 'wood', hiddenGan: ['乙'], index: 3 },
  { name: '辰', wuxing: 'earth', hiddenGan: ['戊', '乙', '癸'], index: 4 },
  { name: '巳', wuxing: 'fire', hiddenGan: ['丙', '庚', '戊'], index: 5 },
  { name: '午', wuxing: 'fire', hiddenGan: ['丁', '己'], index: 6 },
  { name: '未', wuxing: 'earth', hiddenGan: ['己', '丁', '乙'], index: 7 },
  { name: '申', wuxing: 'metal', hiddenGan: ['庚', '壬', '戊'], index: 8 },
  { name: '酉', wuxing: 'metal', hiddenGan: ['辛'], index: 9 },
  { name: '戌', wuxing: 'earth', hiddenGan: ['戊', '辛', '丁'], index: 10 },
  { name: '亥', wuxing: 'water', hiddenGan: ['壬', '甲'], index: 11 }
]

// 干支五行映射（兼容旧版）
export const GAN_WUXING = {
  '甲': '木', '乙': '木', '丙': '火', '丁': '火',
  '戊': '土', '己': '土', '庚': '金', '辛': '金',
  '壬': '水', '癸': '水'
}

export const ZHI_WUXING = {
  '子': '水', '丑': '土', '寅': '木', '卯': '木',
  '辰': '土', '巳': '火', '午': '火', '未': '土',
  '申': '金', '酉': '金', '戌': '土', '亥': '水'
}

// 地支藏干映射
export const ZHI_HIDDEN_GAN = DIZHI.reduce((acc, zhi) => {
  acc[zhi.name] = zhi.hiddenGan
  return acc
}, {})

// 阴阳映射
export const GAN_YIN_YANG = TIANGAN.reduce((acc, gan) => {
  acc[gan.name] = gan.yinYang
  return acc
}, {})

// 六十甲子表
export const JIAZI_TABLE = []
for (let i = 0; i < 60; i++) {
  JIAZI_TABLE.push({
    ganIndex: i % 10,
    zhiIndex: i % 12,
    ganzhi: TIANGAN[i % 10].name + DIZHI[i % 12].name,
    year: 4 + i // 甲子年为第4年（对应公元4年）
  })
}

// 根据索引获取天干
export function getGanByIndex(index) {
  return TIANGAN[index % 10]
}

// 根据索引获取地支
export function getZhiByIndex(index) {
  return DIZHI[index % 12]
}

// 根据天干名称获取天干对象
export function getGanByName(name) {
  return TIANGAN.find(gan => gan.name === name)
}

// 根据地支名称获取地支对象
export function getZhiByName(name) {
  return DIZHI.find(zhi => zhi.name === name)
}