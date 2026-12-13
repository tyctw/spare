// Shared by the analysis form, results and scoring rules without loading the picker UI.
export const REGIONS = [
  { id: 'taipei', name: '基北區', desc: '臺北市、新北市、基隆市', active: true, tone: 'north' },
  { id: 'taoyuan', name: '桃連區', desc: '桃園市、連江縣', active: true, tone: 'north' },
  { id: 'hsinchu', name: '竹苗區', desc: '新竹縣市、苗栗縣', active: true, tone: 'north' },
  { id: 'central', name: '中投區', desc: '臺中市、南投縣', active: true, tone: 'central' },
  { id: 'changhua', name: '彰化區', desc: '彰化縣', active: true, tone: 'central' },
  { id: 'tainan', name: '臺南區', desc: '臺南市', active: true, tone: 'south' },
  { id: 'kaohsiung', name: '高雄區', desc: '高雄市', active: true, tone: 'south' },
  { id: 'yunlin', name: '雲林區', desc: '雲林縣', active: false, tone: 'central' },
  { id: 'chiayi', name: '嘉義區', desc: '嘉義縣市', active: true, tone: 'south' },
  { id: 'pingtung', name: '屏東區', desc: '屏東縣', active: false, tone: 'south' },
  { id: 'yilan', name: '宜蘭區', desc: '宜蘭縣', active: false, tone: 'east' },
  { id: 'taitung', name: '臺東區', desc: '臺東縣', active: false, tone: 'east' },
] as const;
