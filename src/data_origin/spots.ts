// =============================================
// 観光地のデータ
// =============================================

// ---------- 型（データの形）の定義 ----------

// 観光地の特徴の強さ（0〜3）。
// 名前の後ろの「?」は「書かなくてもいい」という意味。
// 書いていない特徴は、点数計算のときに 0 として扱う。
export type Traits = {
  history?: number;
  nature?: number;
  food?: number;
  onsen?: number;
  city?: number;
  sea?: number;
  art?: number;
  activity?: number;
  quiet?: number;
  warm?: number;
};

// 観光地1か所分の形
export type Spot = {
  id: string; // 観光地を見分けるための名前
  name: string; // 表示名
  prefecture: string; // 都道府県
  description: string; // 説明文
  lat: number; // 緯度（地図の縦の位置）
  lng: number; // 経度（地図の横の位置）
  traits: Traits; // 特徴の強さ
  keywords: string[]; // 自由入力と照らし合わせるキーワード
};

// ---------- データ ----------

export const spots: Spot[] = [
  {
    id: "kyoto",
    name: "京都・東山",
    prefecture: "京都府",
    description: "清水寺や八坂神社、石畳の町並みが続く日本を代表する古都。",
    lat: 35.0037,
    lng: 135.7788,
    traits: { history: 3, nature: 1, food: 2, city: 2, art: 2, activity: 2, quiet: 1, warm: 1 },
    keywords: ["寺", "神社", "町並み", "着物", "抹茶", "和菓子", "紅葉"],
  },
  {
    id: "nara",
    name: "奈良公園",
    prefecture: "奈良県",
    description: "東大寺の大仏と、公園を自由に歩く鹿が名物。",
    lat: 34.6851,
    lng: 135.843,
    traits: { history: 3, nature: 2, food: 1, art: 2, activity: 2, quiet: 2, warm: 1 },
    keywords: ["鹿", "大仏", "寺", "動物", "公園"],
  },
  {
    id: "kamakura",
    name: "鎌倉",
    prefecture: "神奈川県",
    description: "鶴岡八幡宮や大仏、湘南の海を一度に楽しめる古都。",
    lat: 35.3192,
    lng: 139.5467,
    traits: { history: 3, nature: 1, food: 2, city: 1, sea: 2, art: 1, activity: 2, quiet: 1, warm: 2 },
    keywords: ["大仏", "寺", "神社", "海", "江ノ電", "日帰り", "あじさい"],
  },
  {
    id: "nikko",
    name: "日光",
    prefecture: "栃木県",
    description: "豪華絢爛な日光東照宮と、華厳の滝・中禅寺湖の大自然。",
    lat: 36.7581,
    lng: 139.5988,
    traits: { history: 3, nature: 3, food: 1, onsen: 2, art: 1, activity: 2, quiet: 2 },
    keywords: ["神社", "滝", "湖", "紅葉", "世界遺産"],
  },
  {
    id: "kanazawa",
    name: "金沢",
    prefecture: "石川県",
    description: "兼六園や茶屋街、21世紀美術館。海鮮も絶品。",
    lat: 36.5613,
    lng: 136.6562,
    traits: { history: 2, food: 3, onsen: 1, city: 1, sea: 1, art: 3, activity: 1, quiet: 1 },
    keywords: ["庭園", "美術館", "海鮮", "寿司", "金箔", "茶屋", "町並み"],
  },
  {
    id: "hakone",
    name: "箱根",
    prefecture: "神奈川県",
    description: "首都圏から近い温泉地。芦ノ湖や美術館めぐりも。",
    lat: 35.2324,
    lng: 139.1069,
    traits: { history: 1, nature: 2, food: 1, onsen: 3, art: 2, activity: 1, quiet: 2, warm: 1 },
    keywords: ["温泉", "富士山", "湖", "美術館", "近場", "日帰り"],
  },
  {
    id: "kusatsu",
    name: "草津温泉",
    prefecture: "群馬県",
    description: "湯畑から湧き出る豊富な湯量を誇る日本屈指の名湯。",
    lat: 36.6206,
    lng: 138.5961,
    traits: { history: 1, nature: 2, food: 1, onsen: 3, quiet: 3 },
    keywords: ["温泉", "湯畑", "スキー", "雪", "のんびり"],
  },
  {
    id: "beppu",
    name: "別府温泉",
    prefecture: "大分県",
    description: "湯けむりの街。「地獄めぐり」や砂湯など温泉の種類が豊富。",
    lat: 33.2846,
    lng: 131.4914,
    traits: { nature: 1, food: 2, onsen: 3, city: 1, sea: 1, quiet: 1, warm: 2 },
    keywords: ["温泉", "地獄めぐり", "砂湯", "とり天"],
  },
  {
    id: "tokyo",
    name: "東京（浅草・銀座）",
    prefecture: "東京都",
    description: "下町情緒の浅草から最先端の銀座まで、何でもそろう大都会。",
    lat: 35.7148,
    lng: 139.7967,
    traits: { history: 1, food: 3, city: 3, art: 2, activity: 2, warm: 1 },
    keywords: ["買い物", "ショッピング", "スカイツリー", "テーマパーク", "流行", "雨"],
  },
  {
    id: "osaka",
    name: "大阪（道頓堀）",
    prefecture: "大阪府",
    description: "たこ焼き・お好み焼きの食い倒れの街。テーマパークも人気。",
    lat: 34.6687,
    lng: 135.5013,
    traits: { history: 1, food: 3, city: 3, art: 1, activity: 2, warm: 1 },
    keywords: ["たこ焼き", "お好み焼き", "食べ歩き", "テーマパーク", "買い物", "お笑い"],
  },
  {
    id: "yokohama",
    name: "横浜",
    prefecture: "神奈川県",
    description: "みなとみらいの夜景と中華街。港町の雰囲気を楽しめる。",
    lat: 35.4437,
    lng: 139.638,
    traits: { history: 1, food: 2, city: 2, sea: 2, art: 1, activity: 1, quiet: 1, warm: 1 },
    keywords: ["夜景", "中華街", "港", "デート", "日帰り"],
  },
  {
    id: "sapporo",
    name: "札幌・小樽",
    prefecture: "北海道",
    description: "ラーメン・海鮮・ジンギスカン。小樽運河の街並みも魅力。",
    lat: 43.0618,
    lng: 141.3545,
    traits: { history: 1, nature: 1, food: 3, onsen: 1, city: 2, sea: 1, quiet: 1 },
    keywords: ["ラーメン", "海鮮", "雪", "運河", "ビール", "スキー", "涼しい"],
  },
  {
    id: "furano",
    name: "富良野・美瑛",
    prefecture: "北海道",
    description: "ラベンダー畑と丘の絶景。どこまでも広がる北海道らしい景色。",
    lat: 43.342,
    lng: 142.3832,
    traits: { nature: 3, food: 1, art: 1, activity: 2, quiet: 3 },
    keywords: ["花", "ラベンダー", "絶景", "ドライブ", "涼しい", "写真"],
  },
  {
    id: "yakushima",
    name: "屋久島",
    prefecture: "鹿児島県",
    description: "樹齢数千年の縄文杉が眠る、苔むした神秘の森。",
    lat: 30.34,
    lng: 130.53,
    traits: { nature: 3, sea: 2, activity: 3, quiet: 3, warm: 2 },
    keywords: ["森", "登山", "トレッキング", "世界遺産", "屋久杉", "島"],
  },
  {
    id: "ishigaki",
    name: "石垣島",
    prefecture: "沖縄県",
    description: "エメラルドグリーンの海と珊瑚礁。離島めぐりの拠点にも。",
    lat: 24.3448,
    lng: 124.1572,
    traits: { nature: 3, food: 1, sea: 3, activity: 2, quiet: 2, warm: 3 },
    keywords: ["海", "ビーチ", "シュノーケリング", "ダイビング", "島", "星空"],
  },
  {
    id: "okinawa",
    name: "沖縄本島（美ら海）",
    prefecture: "沖縄県",
    description: "美ら海水族館や国際通り。ビーチと沖縄料理を満喫。",
    lat: 26.6943,
    lng: 127.8779,
    traits: { history: 1, nature: 2, food: 2, city: 1, sea: 3, art: 1, activity: 1, quiet: 1, warm: 3 },
    keywords: ["海", "ビーチ", "水族館", "ジンベエザメ", "リゾート", "家族"],
  },
  {
    id: "miyajima",
    name: "広島・宮島",
    prefecture: "広島県",
    description: "海に浮かぶ厳島神社の大鳥居と、平和記念公園。",
    lat: 34.296,
    lng: 132.3198,
    traits: { history: 3, nature: 2, food: 2, sea: 2, art: 1, activity: 2, quiet: 1, warm: 1 },
    keywords: ["鳥居", "神社", "世界遺産", "牡蠣", "お好み焼き", "鹿"],
  },
  {
    id: "shirakawago",
    name: "白川郷",
    prefecture: "岐阜県",
    description: "合掌造りの集落が残る、昔話のような山里。",
    lat: 36.2578,
    lng: 136.906,
    traits: { history: 3, nature: 2, art: 1, activity: 1, quiet: 3 },
    keywords: ["合掌造り", "世界遺産", "雪", "ライトアップ", "田舎"],
  },
  {
    id: "ise",
    name: "伊勢",
    prefecture: "三重県",
    description: "伊勢神宮への参拝と、おかげ横丁の食べ歩き。",
    lat: 34.455,
    lng: 136.7256,
    traits: { history: 3, nature: 2, food: 2, sea: 1, activity: 1, quiet: 2, warm: 1 },
    keywords: ["神社", "参拝", "食べ歩き", "伊勢えび", "パワースポット"],
  },
  {
    id: "naoshima",
    name: "直島",
    prefecture: "香川県",
    description: "瀬戸内海に浮かぶアートの島。草間彌生のかぼちゃが有名。",
    lat: 34.46,
    lng: 133.995,
    traits: { nature: 1, sea: 2, art: 3, activity: 1, quiet: 3, warm: 2 },
    keywords: ["アート", "美術館", "島", "サイクリング", "瀬戸内"],
  },
  {
    id: "kamikochi",
    name: "上高地",
    prefecture: "長野県",
    description: "北アルプスに囲まれた清流の山岳リゾート。ハイキングに最適。",
    lat: 36.249,
    lng: 137.6377,
    traits: { nature: 3, onsen: 1, activity: 3, quiet: 3 },
    keywords: ["山", "登山", "ハイキング", "川", "涼しい", "絶景"],
  },
  {
    id: "fukuoka",
    name: "福岡・博多",
    prefecture: "福岡県",
    description: "屋台と豚骨ラーメン、もつ鍋。コンパクトで回りやすい街。",
    lat: 33.5904,
    lng: 130.4017,
    traits: { history: 1, food: 3, city: 2, sea: 1, activity: 1, warm: 2 },
    keywords: ["屋台", "ラーメン", "もつ鍋", "明太子", "買い物"],
  },
];
