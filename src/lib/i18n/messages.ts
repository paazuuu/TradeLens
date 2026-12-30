/**
 * UI 表示文言の辞書（日本語 / 中国語）。
 *
 * 画面のクロム（見出し・ラベル・ボタン等）を 2 言語で提供する。商品名・ブランド等の
 * 実データ（外部ソース由来）は翻訳対象外とし、データそのものを表示する（原則: セクション 94）。
 *
 * 型 Messages を単一の真実とし、各ロケールが同じ構造を満たすことをコンパイル時に保証する。
 */

import type {
  BuyVerdict,
  ConcernCode,
  CsvErrorCode,
  ExchangeRateInfo,
  MatchType,
  ReasonCode,
  RiskLevel,
  Season,
  TradeCause,
  TradeDirection,
  TradeStatus,
} from "@/lib/api/types";
import type { CsvColumn } from "@/lib/csv-import";
import type { Locale } from "@/lib/preferences/locale";
import type { TradeField } from "@/lib/trades";
import type { NavItemId } from "@/navigation/sidebar/sidebar-items";
import type { ActionError } from "@/server/actions";

export interface Messages {
  common: {
    all: string;
    high: string;
    medium: string;
    low: string;
    saved: string;
  };
  nav: {
    groups: Record<"research" | "workspace", string>;
    items: Record<NavItemId, string>;
    newResearch: string;
    search: string;
    searchPlaceholder: string;
    searchEmpty: string;
  };
  account: {
    guest: string;
    guestHint: string;
    login: string;
    logout: string;
    register: string;
    loginTitle: string;
    loginDescription: string;
    registerTitle: string;
    registerDescription: string;
    email: string;
    password: string;
    confirmPassword: string;
    invalidEmail: string;
    passwordTooShort: string;
    passwordMismatch: string;
    wrongCredentials: string;
    privateLoginDescription: string;
    privateRegisterDescription: string;
    operatorToken: string;
    operatorTokenRequired: string;
    httpsRequired: string;
    httpsRequiredDescription: string;
    noAccount: string;
    haveAccount: string;
    demoNotice: string;
    openDemo: string;
    signInRequired: string;
    signInRequiredDescription: string;
  };
  demo: {
    partial: string;
    title: string;
    description: (date: string) => string;
    badge: string;
    syntheticSeries: string;
  };
  statusBar: {
    demo: string;
    connected: string;
    disconnected: string;
    products: (count: number) => string;
  };
  preferences: {
    title: string;
    description: string;
    preset: string;
    font: string;
    themeMode: string;
    light: string;
    dark: string;
    system: string;
    pageLayout: string;
    centered: string;
    fullWidth: string;
    navbar: string;
    sticky: string;
    scroll: string;
    sidebar: string;
    inset: string;
    standard: string;
    floating: string;
    collapse: string;
    icon: string;
    offcanvas: string;
    reset: string;
    switchTheme: (current: string) => string;
  };
  errors: Record<ActionError, string> & {
    pageTitle: string;
    pageDescription: string;
    retry: string;
    notFoundTitle: string;
    notFoundDescription: string;
    goHome: string;
  };
  language: {
    label: string;
    ja: string;
    zh: string;
  };
  pageHeaders: {
    dashboard: { title: string; description: string };
    opportunities: { title: string; description: string };
    research: { title: string; description: string };
    products: { title: string; description: string };
    markets: { title: string; description: string };
    seasonal: { title: string; description: string };
    analytics: { title: string; description: string };
    trades: { title: string; description: string };
    watchlists: { title: string; description: string };
    alerts: { title: string; description: string };
    import: { title: string; description: string };
    settings: { title: string; description: string };
  };
  trades: {
    add: string;
    edit: string;
    remove: string;
    actions: string;
    addTitle: string;
    editTitle: string;
    addDescription: string;
    editDescription: string;
    purchaseGroup: string;
    salesGroup: string;
    product: string;
    selectProduct: string;
    direction: string;
    purchasedOn: string;
    quantity: string;
    unitCost: (currency: string) => string;
    exchangeRate: string;
    exchangeRateHint: string;
    soldQuantity: string;
    salesTotal: (currency: string) => string;
    salesTotalHint: string;
    costsTotal: string;
    costsTotalHint: string;
    plannedCosts: (value: string) => string;
    closed: string;
    note: string;
    save: string;
    cancel: string;
    invalid: Record<TradeField, string>;
    currency: { JPY: string; CNY: string };
    status: Record<TradeStatus, string>;
    causes: Record<TradeCause, string>;
    listTitle: string;
    columns: {
      purchasedOn: string;
      product: string;
      status: string;
      sold: string;
      unitCost: string;
      sales: string;
      costs: string;
      profit: string;
      planned: string;
      difference: string;
    };
    soFar: string;
    beforeCosts: string;
    plannedHint: (score: number, verdict: string) => string;
    notEntered: string;
    summary: {
      profit: string;
      planned: string;
      difference: string;
      unrecovered: string;
      finishedCount: (count: number) => string;
      sellingCount: (count: number) => string;
    };
    costsMissingNotice: (count: number) => string;
    gapTitle: string;
    gapDescription: string;
    gapColumns: { item: string; gap: string; meaning: string };
    /** above / below は、予測より大きい・小さいときの説明。 */
    gapMeanings: Record<Exclude<TradeCause, "unsold">, { above: string; below: string }> & {
      asPlanned: string;
      unsold: string;
    };
    fewRecords: (count: number, enough: number) => string;
    openSettings: string;
    verdictTitle: string;
    verdictColumns: { verdict: string; trades: string; profitable: string; planned: string; profit: string };
    empty: string;
    emptyDescription: string;
    removeTitle: string;
    removeDescription: (product: string, date: string) => string;
    demoNotice: string;
  };
  watchlists: {
    categoriesTitle: string;
    productsTitle: string;
    categoryLabel: string;
    productLabel: string;
    add: string;
    addPlaceholder: string;
    selectProduct: string;
    remove: string;
    emptyCategories: string;
    emptyProducts: string;
  };
  alerts: {
    newOpportunity: string;
    scoreImproved: string;
    seasonApproaching: string;
    markRead: string;
    unread: string;
    empty: string;
    emptyDescription: string;
    notified: (date: string) => string;
  };
  dataImport: {
    fileTitle: string;
    fileDescription: (maxRows: number) => string;
    file: string;
    token: string;
    tokenHint: string;
    template: string;
    check: string;
    checking: string;
    fileTooLarge: string;
    foundErrors: (count: number) => string;
    foundErrorsDescription: string;
    moreErrors: (count: number) => string;
    line: string;
    column: string;
    problem: string;
    problems: Record<CsvErrorCode, string>;
    ready: (count: number) => string;
    readyDescription: string;
    previewLimited: (count: number) => string;
    removeDemo: string;
    removeDemoHint: string;
    import: (count: number) => string;
    done: (count: number) => string;
    demoRemoved: (count: number) => string;
    viewProducts: string;
    columnsTitle: string;
    columnsDescription: string;
    required: string;
    optional: string;
    description: string;
    columns: Record<CsvColumn, string>;
    unavailableInDemo: string;
    unavailableInDemoDescription: string;
  };
  fx: {
    title: string;
    current: string;
    oneYuan: string;
    unitYen: string;
    unitYuan: string;
    yen: (rate: number) => string;
    source: Record<ExchangeRateInfo["source"], string>;
    convertedOnly: string;
    change: string;
    changeLabel: (percent: number) => string;
    lossAbove: (rate: string) => string;
    lossBelow: (rate: string) => string;
    profitAbove: (rate: string) => string;
    profitBelow: (rate: string) => string;
    neverFlips: string;
  };
  settings: {
    fxTitle: string;
    costTitle: string;
    costDescription: string;
    thresholdTitle: string;
    thresholdDescription: string;
    exchangeRate: string;
    exchangeRateHint: string;
    intlShipping: string;
    domesticShipping: string;
    importTaxRate: string;
    platformFeeRate: string;
    minMargin: string;
    minScore: string;
    standardValue: (value: string) => string;
    standardBySize: (small: string, medium: string, large: string) => string;
    invalidValue: string;
    save: string;
    clear: string;
    unavailableInDemo: string;
    unavailableInDemoDescription: string;
  };
  dashboard: {
    kpi: {
      totalProducts: string;
      promising: string;
      toVerify: (count: number) => string;
      jpToCn: string;
      cnToJp: string;
      seasonal: string;
      avgMargin: string;
    };
    topOpportunities: string;
    topPriceGap: string;
    topMargin: string;
    topDemand: string;
    topSeasonal: string;
    viewAll: string;
    topReason: string;
    demandIndex: string;
  };
  buyCheck: {
    title: string;
    column: string;
    verdict: Record<BuyVerdict, string>;
    concerns: Record<ConcernCode, { label: string; action: string }>;
    more: (count: number) => string;
    noConcerns: string;
    currentPrice: string;
    breakEvenLimit: string;
    safeLimit: string;
    stressedProfit: string;
    note: string;
  };
  opportunities: {
    rankingTitle: string;
    previousPage: string;
    nextPage: string;
    showingCount: (count: number) => string;
    empty: string;
    summary: {
      total: string;
      totalHint: (exportN: number, importN: number) => string;
      avgScore: string;
      avgScoreHint: string;
      avgMargin: string;
      avgProfit: string;
    };
    columns: {
      product: string;
      direction: string;
      japanPrice: string;
      chinaPrice: string;
      priceGap: string;
      profit: string;
      margin: string;
      season: string;
      risk: string;
      match: string;
      confidence: (value: number) => string;
      score: string;
    };
  };
  research: {
    formTitle: string;
    categoryLabel: string;
    categoryPlaceholder: string;
    directionLegend: string;
    includeLegend: string;
    includeSeasonal: string;
    includeOem: string;
    includeSimilar: string;
    minMargin: string;
    minScore: string;
    start: string;
    running: string;
    directionBoth: string;
    resultTitle: (category: string) => string;
    resultDescription: (analyzed: number, found: number) => string;
    noDataTitle: string;
    noDataDescription: (category: string) => string;
    noMatchTitle: string;
    noMatchDescription: string;
    matchesTitle: string;
    statsAnalyzed: string;
    statsFound: string;
    reset: string;
    decompositionTitle: string;
    decompositionDescription: string;
    sourceAi: string;
    sourceRule: string;
  };
  productDetail: {
    notFound: string;
    backToRanking: string;
    model: string;
    matchScore: string;
    opportunityScore: string;
    japanMarket: string;
    chinaMarket: string;
    marketsTitle: string;
    item: string;
    salesPrice: string;
    priceSource: string;
    competitors: string;
    demand: string;
    reviews: string;
    sellSide: string;
    buySide: string;
    purchasePrice: string;
    intlShipping: string;
    domesticShipping: string;
    importTaxRate: string;
    platformFeeRate: string;
    packaging: string;
    otherRate: string;
    sellPrice: string;
    estimatedProfit: string;
    margin: string;
    roi: string;
    breakEven: string;
    reasonsTitle: string;
    reasonsDescription: string;
    noReasons: string;
    dataTitle: string;
    dataSource: string;
    demoSource: string;
    dataRetrieved: string;
  };
  forecast: {
    historyTitle: string;
    historyDescription: (months: number) => string;
    historyEmpty: string;
    priceForecast: string;
    demandForecast: string;
    marketLabel: Record<"JP" | "CN", string>;
    method: string;
    japanPrice: string;
    chinaPrice: string;
    actual: string;
    forecastLabel: string;
    fit: (value: number) => string;
    trendUp: string;
    trendDown: string;
    trendFlat: string;
    notEnough: string;
    notEnoughDescription: (available: number, required: number) => string;
  };
  oem: {
    title: string;
    description: string;
    likelihood: string;
    supplyStability: string;
    verdict: { likely: string; possible: string; unlikely: string };
    signals: {
      noBrand: string;
      oemMatchType: string;
      largePriceGap: string;
      massProduction: string;
      weakBrandSignal: string;
    };
  };
  similar: {
    title: string;
    description: string;
    similarity: string;
    empty: string;
  };
  reviews: {
    title: string;
    description: string;
    notConnected: string;
    notConnectedDescription: string;
    overall: string;
    positive: string;
    neutral: string;
    negative: string;
    sampleSize: string;
    mentions: string;
    aspects: Record<"quality" | "price" | "delivery" | "durability" | "design" | "usability", string>;
  };
  keywords: {
    title: string;
    description: string;
    keyword: string;
    products: string;
    jpStrength: string;
    cnStrength: string;
    gap: string;
    advantage: string;
    bias: { jp: string; cn: string; balanced: string };
  };
  simulator: {
    title: string;
    reset: string;
  };
  markets: {
    japanAvgPrice: string;
    chinaAvgPrice: string;
    avgPrice: string;
    avgCompetitors: string;
    avgDemand: string;
    japanSlashChina: string;
    comparisonTitle: string;
    subCategory: string;
    products: string;
    bidirectional: string;
  };
  seasonal: {
    peak: string;
    listTitle: string;
    untilPeak: string;
    days: (days: number) => string;
    recommendedBuy: string;
    daysToPeak: (days: number) => string;
    monthLabel: (month: number) => string;
    empty: string;
  };
  analytics: {
    directionSplitTitle: string;
    subCategoryScoreTitle: string;
    marginDistributionTitle: string;
    profitByProductTitle: string;
    count: string;
    avgScore: string;
    profit: string;
    brandTitle: string;
    brandColumn: string;
    products: string;
    avgMargin: string;
    totalProfit: string;
    competition: string;
    oemShare: string;
    direction: string;
  };
  labels: {
    market: Record<"JP" | "CN", string>;
    directionShort: Record<TradeDirection, string>;
    direction: Record<TradeDirection, string>;
    season: Record<Season, string>;
    risk: Record<RiskLevel, string>;
    matchType: Record<MatchType, string>;
  };
  reasons: Record<ReasonCode, string>;
}

const ja: Messages = {
  common: {
    all: "すべて",
    high: "高",
    medium: "中",
    low: "低",
    saved: "保存しました。",
  },
  nav: {
    groups: { research: "リサーチ", workspace: "ワークスペース" },
    items: {
      dashboard: "ダッシュボード",
      research: "商品リサーチ",
      opportunities: "商機ランキング",
      products: "商品一覧",
      seasonal: "季節商機",
      markets: "市場比較",
      analytics: "分析",
      trades: "実績",
      watchlists: "ウォッチリスト",
      alerts: "アラート",
      import: "データ取り込み",
      settings: "計算条件",
    },
    newResearch: "新しいリサーチ",
    search: "画面を検索",
    searchPlaceholder: "画面名を入力",
    searchEmpty: "該当する画面がありません。",
  },
  account: {
    guest: "未ログイン",
    guestHint: "ログインすると保存できます",
    login: "ログイン",
    logout: "ログアウト",
    register: "アカウント登録",
    loginTitle: "ログイン",
    loginDescription: "ウォッチリスト・アラート・計算条件を使うにはログインしてください。",
    registerTitle: "アカウント登録",
    registerDescription: "メールアドレスとパスワードで登録します。",
    email: "メールアドレス",
    password: "パスワード",
    confirmPassword: "パスワード（確認）",
    invalidEmail: "メールアドレスの形式が正しくありません。",
    passwordTooShort: "8文字以上で入力してください。",
    passwordMismatch: "パスワードが一致しません。",
    wrongCredentials: "メールアドレスまたはパスワードが正しくありません。",
    privateLoginDescription: "この TradeLens は所有者だけが使えます。",
    privateRegisterDescription:
      "サーバーに所有者として設定したメールアドレスで登録します。登録できるのは 1 人だけです。",
    operatorToken: "運用トークン（サーバーの OPS_TOKEN）",
    operatorTokenRequired: "運用トークンを入力してください。",
    httpsRequired: "HTTPS で開いてください",
    httpsRequiredDescription:
      "この接続は暗号化されていないため、ログインできません。https:// で始まるアドレスで開いてください。画面を動かしているパソコンでは、http://localhost でも使えます。",
    noAccount: "アカウントをお持ちでない場合は",
    haveAccount: "登録済みの場合は",
    demoNotice: "デモ版にはログイン機能がありません。そのままお使いいただけます。",
    openDemo: "デモを開く",
    signInRequired: "ログインが必要です",
    signInRequiredDescription: "この画面の内容はアカウントごとに保存されます。",
  },
  demo: {
    partial: "「架空のデータ」と付いた商品は、動作確認用の見本です。集計にも含まれています。",
    title: "デモ表示中",
    description: (date) => `商品・価格・レビューはすべて架空のデータです（${date} 時点の計算）。`,
    badge: "架空のデータ",
    syntheticSeries: "実績ではなく、デモ用に生成した系列です。",
  },
  statusBar: {
    demo: "デモ版",
    connected: "サーバーに接続済み",
    disconnected: "商品データを取得できません",
    products: (count) => `商品 ${count} 件`,
  },
  preferences: {
    title: "表示設定",
    description: "このブラウザでの見た目を変更します。",
    preset: "配色",
    font: "フォント",
    themeMode: "明るさ",
    light: "ライト",
    dark: "ダーク",
    system: "自動",
    pageLayout: "ページの幅",
    centered: "中央寄せ",
    fullWidth: "全幅",
    navbar: "ヘッダー",
    sticky: "固定",
    scroll: "スクロール",
    sidebar: "サイドバー",
    inset: "内側",
    standard: "標準",
    floating: "浮動",
    collapse: "サイドバーを閉じたとき",
    icon: "アイコン",
    offcanvas: "隠す",
    reset: "初期設定に戻す",
    switchTheme: (current) => `明るさを切り替える（現在: ${current}）`,
  },
  errors: {
    unauthorized: "ログインの有効期限が切れました。もう一度ログインしてください。",
    conflict: "このメールアドレスは登録済みです。",
    notFound: "対象が見つかりませんでした。",
    rateLimited: "操作が多すぎます。しばらく待ってからお試しください。",
    invalid: "入力内容を確認してください。",
    operatorToken: "運用トークンが正しくありません。",
    operatorDisabled: "サーバーで運用トークン（OPS_TOKEN）が設定されていません。",
    ownerOnly: "所有者として設定されたメールアドレスではありません。",
    unavailable: "サーバーに接続できませんでした。時間をおいてお試しください。",
    pageTitle: "データを取得できませんでした",
    pageDescription: "サーバーに接続できないか、処理に失敗しました。",
    retry: "再読み込み",
    notFoundTitle: "ページが見つかりません",
    notFoundDescription: "URL が変わったか、削除された可能性があります。",
    goHome: "ダッシュボードへ",
  },
  language: { label: "言語", ja: "日本語", zh: "中文" },
  pageHeaders: {
    dashboard: {
      title: "ダッシュボード",
      description: "いま有望な商品と、日中どちらへ売るのが有利かをまとめて確認できます。",
    },
    opportunities: {
      title: "商機ランキング",
      description: "送料・税・手数料まで差し引いた推定利益と、需要・競合などから計算したスコアの順に並べています。",
    },
    research: { title: "商品リサーチ", description: "カテゴリーと条件を指定して、登録済みの商品から商機を探します。" },
    products: {
      title: "商品一覧",
      description: "登録済みの商品です。商品を選ぶと、詳細と利益シミュレーションを確認できます。",
    },
    markets: { title: "市場比較", description: "日本と中国の価格・競合・需要をカテゴリーごとに比べます。" },
    seasonal: { title: "季節商機", description: "季節商品の需要ピークと、仕入れを始める目安の月です。" },
    analytics: { title: "分析", description: "売買の方向・カテゴリー・利益率・ブランドごとの傾向です。" },
    trades: { title: "実績", description: "仕入れと販売の結果を記録し、予測がどれだけ当たったかを確かめます。" },
    watchlists: {
      title: "ウォッチリスト",
      description: "登録したカテゴリーと商品を定期的に評価し、条件に合えばアラートで知らせます。",
    },
    alerts: {
      title: "アラート",
      description: "ウォッチリストの商品が条件を満たしたとき、または季節のピークが近づいたときのお知らせです。",
    },
    import: {
      title: "データ取り込み",
      description: "自分で調べた価格や仕入先の見積もりを、CSV でまとめて登録します。",
    },
    settings: {
      title: "計算条件",
      description: "為替・送料・手数料などの前提です。あなたの画面のすべての利益とスコアに反映されます。",
    },
  },
  trades: {
    add: "仕入れを記録",
    edit: "編集",
    remove: "削除",
    actions: "操作",
    addTitle: "仕入れを記録",
    editTitle: "記録を編集",
    addDescription: "保存した時点の予測も一緒に残し、売り終えたあとで実際の損益と比べます。",
    editDescription: "売れた数と金額、かかった費用を書き足してください。",
    purchaseGroup: "仕入れ",
    salesGroup: "販売（売れてから入力）",
    product: "商品",
    selectProduct: "商品を選択",
    direction: "方向",
    purchasedOn: "仕入れ日",
    quantity: "仕入れた数",
    unitCost: (currency) => `1 個の仕入単価（${currency}）`,
    exchangeRate: "為替レート（1 元あたりの円）",
    exchangeRateHint: "カードの明細などで実際のレートがわかれば、直してください。",
    soldQuantity: "売れた数（返品を除く）",
    salesTotal: (currency) => `売上の合計（${currency}）`,
    salesTotalHint: "手数料を引かれる前の金額です。返金した分は除きます。",
    costsTotal: "費用の合計（円）",
    costsTotalHint: "送料・関税・販売手数料・梱包など、仕入れ代金以外のすべてです。まだわからなければ空欄にします。",
    plannedCosts: (value) => `予測では ${value} です。`,
    closed: "販売を終えた（売れ残りはもう売らない）",
    note: "メモ",
    save: "保存",
    cancel: "キャンセル",
    invalid: {
      productId: "商品を選んでください。",
      direction: "方向を選んでください。",
      purchasedOn: "日付を入力してください。",
      quantity: "1 以上の整数を入力してください。",
      unitCost: "0 より大きい金額を入力してください。",
      exchangeRate: "0 より大きい数値を入力してください。",
      soldQuantity: "0 から仕入れた数までの整数を入力してください。",
      salesTotal: "売れた数と売上は、両方とも入力してください。",
      costsTotal: "0 以上の整数か、空欄にしてください。",
      closed: "入力内容を確認してください。",
      note: "500 文字以内で入力してください。",
    },
    currency: { JPY: "円", CNY: "元" },
    status: { selling: "販売中", costsMissing: "費用が未入力", finished: "販売終了" },
    causes: { purchasePrice: "仕入値", sellPrice: "売値", costs: "費用", unsold: "売れ残り" },
    listTitle: "仕入れの記録",
    columns: {
      purchasedOn: "仕入れ日",
      product: "商品",
      status: "状態",
      sold: "販売 / 仕入",
      unitCost: "仕入単価",
      sales: "売上",
      costs: "費用",
      profit: "損益",
      planned: "予測",
      difference: "予測との差",
    },
    soFar: "途中",
    beforeCosts: "費用を引く前",
    plannedHint: (score, verdict) => `${score}点・${verdict}`,
    notEntered: "未入力",
    summary: {
      profit: "実際の損益",
      planned: "予測の損益",
      difference: "予測との差",
      unrecovered: "未回収の仕入れ",
      finishedCount: (count) => `販売終了 ${count} 件`,
      sellingCount: (count) => `販売中 ${count} 件`,
    },
    costsMissingNotice: (count) => `費用が未入力の ${count} 件は、損益の集計に入れていません。`,
    gapTitle: "予測とのずれ",
    gapDescription: "売り終えた仕入れの合計を、記録した時点の予測と比べています。",
    gapColumns: { item: "項目", gap: "ずれ", meaning: "内容" },
    gapMeanings: {
      sellPrice: { above: "予測より高く売れた", below: "予測より安く売れた" },
      purchasePrice: { above: "予測より高く仕入れた", below: "予測より安く仕入れた" },
      costs: { above: "予測より費用がかかった", below: "予測より費用がかからなかった" },
      asPlanned: "予測どおり",
      unsold: "仕入れた数のうち売れなかった割合",
    },
    fewRecords: (count, enough) =>
      `まだ ${count} 件なので、傾向とは言えません。${enough} 件ほど集まってから判断してください。`,
    openSettings: "計算条件を見直す",
    verdictTitle: "仕入れ判定ごとの結果",
    verdictColumns: { verdict: "判定", trades: "件数", profitable: "黒字", planned: "予測", profit: "実際" },
    empty: "まだ記録がありません",
    emptyDescription: "仕入れたら記録しておくと、売り終えたあとに予測が当たっていたかを確認できます。",
    removeTitle: "この記録を削除しますか？",
    removeDescription: (product, date) =>
      `${date} に仕入れた「${product}」の記録です。残していた予測も消え、元に戻せません。`,
    demoNotice: "架空の見本です。デモ版では記録を追加できません。",
  },
  watchlists: {
    categoriesTitle: "監視カテゴリー",
    productsTitle: "監視商品",
    categoryLabel: "カテゴリー名",
    productLabel: "商品",
    add: "追加",
    addPlaceholder: "例: キャンプ用品",
    selectProduct: "商品を選択",
    remove: "削除",
    emptyCategories: "監視中のカテゴリーはありません。",
    emptyProducts: "監視中の商品はありません。",
  },
  alerts: {
    newOpportunity: "条件を満たした商品",
    scoreImproved: "スコアが上昇",
    seasonApproaching: "季節のピークが接近",
    markRead: "既読にする",
    unread: "未読",
    empty: "アラートはありません",
    emptyDescription: "ウォッチリストの商品が条件を満たすと、ここに表示されます。",
    notified: (date) => `${date} に通知`,
  },
  dataImport: {
    fileTitle: "CSV を選ぶ",
    fileDescription: (maxRows) =>
      `1 行に 1 商品、一度に ${maxRows} 件まで。まず内容を確認し、問題がなければ取り込みます。`,
    file: "CSV ファイル",
    token: "運用トークン",
    tokenHint: "サーバーに設定した OPS_TOKEN の値です。この画面を閉じると消えます。",
    template: "ひな形をダウンロード",
    check: "内容を確認",
    checking: "確認しています",
    fileTooLarge: "ファイルが大きすぎます。500 KB 以下に分けてください。",
    foundErrors: (count) => `直すところが ${count} 件あります`,
    foundErrorsDescription: "まだ何も取り込んでいません。CSV を直して、選び直してください。",
    moreErrors: (count) => `ほかに ${count} 件あります。`,
    line: "行",
    column: "列",
    problem: "内容",
    problems: {
      notUtf8: "文字コードが UTF-8 ではありません。Excel では「CSV UTF-8」形式で保存してください。",
      tooLarge: "ファイルが大きすぎます。500 KB 以下に分けてください。",
      tooManyRows: "件数が多すぎます。1000 件以下に分けてください。",
      malformed: 'CSV として読めません。引用符（"）の閉じ忘れがないか確認してください。',
      empty: "商品が 1 件もありません。",
      missingColumn: "必須の列がありません。",
      unknownColumn: "この名前の列は使えません。",
      duplicateColumn: "同じ名前の列が 2 つ以上あります。",
      extraCells: '見出しより列が多い行です。カンマを含む値は引用符（"）で囲んでください。',
      missingValue: "値が入っていません。",
      invalidValue: "値の形式が正しくありません。",
      duplicateProduct: "同じ商品がほかの行にもあります。",
    },
    ready: (count) => `${count} 件を取り込めます`,
    readyDescription: "登録済みの商品と同じものは、新しい内容に置き換わります。",
    previewLimited: (count) => `先頭の ${count} 件を表示しています。`,
    removeDemo: "架空のデモ商品を削除する",
    removeDemoHint:
      "デモ商品のアラート、ウォッチリスト登録、実績の記録も消えます。全員の画面に反映され、元に戻せません。",
    import: (count) => `${count} 件を取り込む`,
    done: (count) => `${count} 件を取り込みました`,
    demoRemoved: (count) => `架空のデモ商品 ${count} 件を削除しました。`,
    viewProducts: "商品一覧を見る",
    columnsTitle: "CSV の列",
    columnsDescription: "1 行目に列の名前を書きます。順番は自由で、任意の列は省略できます。",
    required: "必須",
    optional: "任意",
    description: "説明",
    columns: {
      name: "商品名",
      brand: "ブランド名。ノーブランドなら OEM",
      category: "カテゴリー",
      japan_price: "日本での価格（円）",
      china_price: "中国での価格（元）",
      japan_source: "日本の価格の出典（店舗名など）",
      japan_url: "日本の価格を確認したページ",
      china_source: "中国の価格の出典（仕入先名など）",
      china_url: "中国の価格を確認したページ",
      sub_category: "小分類。空欄ならカテゴリーと同じ",
      model: "型番",
      size: "送料のサイズ帯。空欄なら M",
      season: "よく売れる季節。空欄なら通年",
      risk: "規制・輸送などのリスク。空欄なら中",
      match_type: "日中の商品がどこまで同じか。空欄なら類似品",
      japan_competitors: "日本の競合出品数",
      china_competitors: "中国の競合出品数",
      japan_reviews: "日本のレビュー数",
      china_reviews: "中国のレビュー数",
      id: "商品を見分ける番号。空欄なら商品名・ブランド・カテゴリー・型番で見分ける",
    },
    unavailableInDemo: "デモでは取り込めません",
    unavailableInDemoDescription: "データの取り込みには、バックエンドの接続が必要です。",
  },
  fx: {
    title: "為替の影響",
    current: "今の 1 元",
    oneYuan: "1 元",
    unitYen: "円",
    unitYuan: "元",
    yen: (rate) => `${rate} 円`,
    source: {
      ecb: "欧州中央銀行の参考レート",
      manual: "手動登録",
      user: "あなたの計算条件",
      default: "仮の値。レートは未取得",
    },
    convertedOnly: "円でしか価格がわからない商品を含むため、円で表示しています。",
    change: "為替の変化",
    changeLabel: (percent) => {
      if (percent === 0) return "今のまま";
      return percent > 0 ? `元が ${percent}% 高い（円安）` : `元が ${-percent}% 安い（円高）`;
    },
    lossAbove: (rate) => `1 元が ${rate}より高くなると赤字になります。`,
    lossBelow: (rate) => `1 元が ${rate}より安くなると赤字になります。`,
    profitAbove: (rate) => `1 元が ${rate}より高くなれば黒字になります。`,
    profitBelow: (rate) => `1 元が ${rate}より安くなれば黒字になります。`,
    neverFlips: "為替がどう動いても、黒字と赤字は入れ替わりません。",
  },
  settings: {
    fxTitle: "為替",
    costTitle: "コスト",
    costDescription: "空欄の項目には標準値を使います。",
    thresholdTitle: "アラートとリサーチの基準",
    thresholdDescription: "アラートを出す下限と、リサーチの初期条件になります。",
    exchangeRate: "為替レート（1元あたりの円）",
    exchangeRateHint: "中国側の価格の円換算に使います。",
    intlShipping: "国際送料（円）",
    domesticShipping: "国内送料（円）",
    importTaxRate: "関税・税率（%）",
    platformFeeRate: "販売手数料率（%）",
    minMargin: "最低利益率（%）",
    minScore: "最低スコア",
    standardValue: (value) => `標準: ${value}`,
    standardBySize: (small, medium, large) => `標準: 小 ${small}・中 ${medium}・大 ${large}`,
    invalidValue: "範囲内の数値を入力してください。",
    save: "保存",
    clear: "標準値に戻す",
    unavailableInDemo: "デモでは変更できません",
    unavailableInDemoDescription: "計算条件の変更には、バックエンドの接続とログインが必要です。",
  },
  dashboard: {
    kpi: {
      totalProducts: "登録商品数",
      promising: "有望商品数",
      toVerify: (count) => `うち要確認 ${count}`,
      jpToCn: "日本 → 中国",
      cnToJp: "中国 → 日本",
      seasonal: "季節商品",
      avgMargin: "有望商品の利益率",
    },
    topOpportunities: "スコアの高い商品",
    topPriceGap: "価格差の大きい商品",
    topMargin: "利益率の高い商品",
    topDemand: "需要指数の高い商品",
    topSeasonal: "ピークが近い季節商品",
    viewAll: "すべて見る",
    topReason: "主な理由",
    demandIndex: "需要指数",
  },
  buyCheck: {
    title: "仕入れ前の確認",
    column: "仕入れ判定",
    verdict: { skip: "見送り", verify: "要確認", clear: "懸念なし" },
    concerns: {
      loss: {
        label: "利益が出ない",
        action: "今の条件では赤字です。仕入価格を上限より下げられなければ見送ってください。",
      },
      highRisk: {
        label: "規制・輸送",
        action: "輸入と販売の許可、安全基準、輸送の可否を確かめるまで仕入れないでください。",
      },
      notSameProduct: {
        label: "同じ商品か未確認",
        action: "別の商品どうしの価格を比べている可能性があります。型番・仕様・写真を見比べてください。",
      },
      thinBuffer: {
        label: "値下がりに弱い",
        action: "売価が 10% 下がり、為替が 5% 不利に動くと赤字です。余裕を見た上限まで値下げを交渉してください。",
      },
      demandUnknown: {
        label: "売れるか不明",
        action: "販売先の需要もレビュー数もわかりません。実際に売れているかを調べてください。",
      },
      stalePrice: {
        label: "価格が古い",
        action: "登録から 30 日を過ぎた価格です。今の価格を調べて取り込み直してください。",
      },
    },
    more: (count) => `ほか ${count}`,
    noConcerns: "登録されたデータからは、見送る理由が見つかりませんでした。",
    currentPrice: "今の仕入価格",
    breakEvenLimit: "赤字にならない上限",
    safeLimit: "余裕を見た上限",
    stressedProfit: "条件が悪化したときの利益",
    note: "「余裕を見た上限」と「悪化したとき」は、売価が 10% 下がり、為替が 5% 不利に動いた場合の計算です。返品・売れ残り・仕入れの最低数量は含みません。",
  },
  opportunities: {
    rankingTitle: "商機ランキング",
    previousPage: "前へ",
    nextPage: "次へ",
    showingCount: (count) => `${count} 件の商機を表示中`,
    empty: "該当する商機がありません。",
    summary: {
      total: "登録商品数",
      totalHint: (exportN, importN) => `日→中 ${exportN} ・ 中→日 ${importN}`,
      avgScore: "平均商機スコア",
      avgScoreHint: "有望方向側の平均",
      avgMargin: "平均利益率",
      avgProfit: "平均推定利益",
    },
    columns: {
      product: "商品",
      direction: "方向",
      japanPrice: "日本価格",
      chinaPrice: "中国価格",
      priceGap: "価格差",
      profit: "推定利益",
      margin: "利益率",
      season: "季節",
      risk: "リスク",
      match: "マッチ",
      confidence: (value) => `信頼度 ${value}%`,
      score: "スコア",
    },
  },
  research: {
    formTitle: "条件を指定",
    categoryLabel: "カテゴリー",
    categoryPlaceholder: "例: キャンプ用品、ランタン",
    directionLegend: "売買の方向",
    includeLegend: "対象に含める商品",
    includeSeasonal: "季節商品",
    includeOem: "OEM候補",
    includeSimilar: "類似商品どうしの比較",
    minMargin: "最低利益率",
    minScore: "最低スコア",
    start: "リサーチを開始",
    running: "調べています",
    directionBoth: "両方向",
    resultTitle: (category) => `「${category}」の結果`,
    resultDescription: (analyzed, found) => `登録済みの ${analyzed} 商品のうち、${found} 件が条件に合いました。`,
    noDataTitle: "このカテゴリーの商品データがまだありません",
    noDataDescription: (category) =>
      `「${category}」に該当する商品は未登録です。データを取り込むと調べられるようになります。`,
    noMatchTitle: "条件に合う商品がありません",
    noMatchDescription: "最低利益率や最低スコアを下げると見つかる場合があります。",
    matchesTitle: "条件に合った商品",
    statsAnalyzed: "調べた商品",
    statsFound: "条件に合った商品",
    reset: "条件を変えて調べ直す",
    decompositionTitle: "カテゴリーの内訳",
    decompositionDescription: "調査の対象になりうる商品タイプです。",
    sourceAi: "AI が作成",
    sourceRule: "固定リスト",
  },
  productDetail: {
    notFound: "商品が見つかりませんでした。",
    backToRanking: "ランキングに戻る",
    model: "型番",
    matchScore: "一致度",
    opportunityScore: "商機スコア",
    japanMarket: "日本市場",
    chinaMarket: "中国市場",
    marketsTitle: "日中の市場",
    item: "項目",
    salesPrice: "販売価格",
    priceSource: "価格の出典",
    competitors: "競合数",
    demand: "需要指数",
    reviews: "レビュー数",
    sellSide: "販売先",
    buySide: "仕入先",
    purchasePrice: "仕入価格",
    intlShipping: "国際送料",
    domesticShipping: "国内送料",
    importTaxRate: "関税・税率（%）",
    platformFeeRate: "販売手数料率（%）",
    packaging: "梱包費",
    otherRate: "その他（売価の%）",
    sellPrice: "販売価格",
    estimatedProfit: "推定利益",
    margin: "利益率",
    roi: "ROI",
    breakEven: "損益分岐価格",
    reasonsTitle: "有望と判定した理由",
    reasonsDescription:
      "価格・競合・需要・季節の数値にルールを当てはめた結果です。販売の可否は各国の法令・規約で確認してください。",
    noReasons: "目立った強みは見つかりませんでした。",
    dataTitle: "データの出どころ",
    dataSource: "取得元",
    demoSource: "デモ用の見本",
    dataRetrieved: "取得日",
  },
  forecast: {
    historyTitle: "価格の推移",
    historyDescription: (months) =>
      `過去 ${months} か月の日中の価格。中国の価格は、全期間を今の為替で円に換算しています。`,
    historyEmpty: "価格の履歴はまだありません。",
    priceForecast: "価格の見通し",
    demandForecast: "需要指数の見通し",
    marketLabel: { JP: "日本市場", CN: "中国市場" },
    method: "過去の傾向と季節変動をそのまま先へ延ばした参考値です。",
    japanPrice: "日本",
    chinaPrice: "中国",
    actual: "これまで",
    forecastLabel: "見通し",
    fit: (value) => `過去への当てはまり ${value}%`,
    trendUp: "上昇傾向",
    trendDown: "下降傾向",
    trendFlat: "横ばい",
    notEnough: "見通しを出すには履歴が足りません",
    notEnoughDescription: (available, required) => `${required} か月分が必要です（現在 ${available} か月分）。`,
  },
  oem: {
    title: "OEM 分析",
    description: "ブランド有無・マッチ・価格差・供給規模から OEM/ノーブランド由来の可能性を推定します。",
    likelihood: "OEM 可能性",
    supplyStability: "供給安定性",
    verdict: { likely: "可能性高", possible: "可能性あり", unlikely: "可能性低" },
    signals: {
      noBrand: "ノーブランド/OEM 表記",
      oemMatchType: "OEM・類似マッチ",
      largePriceGap: "大きな価格差",
      massProduction: "中国側の多数出品（量産）",
      weakBrandSignal: "弱いブランド信号",
    },
  },
  similar: {
    title: "類似・代替候補",
    description: "サブカテゴリー・名称・ブランド・価格帯の近さから、横断で類似商品を探索します。",
    similarity: "類似度",
    empty: "類似候補は見つかりませんでした。",
  },
  reviews: {
    title: "レビュー分析",
    description: "画面の見本です。実際のレビューを分析した結果ではありません。",
    notConnected: "レビュー本文が未接続です",
    notConnectedDescription: "レビューの取得元を接続すると、観点ごとの評価を表示できます。",
    overall: "総合評価",
    positive: "肯定的",
    neutral: "中立",
    negative: "否定的",
    sampleSize: "レビュー",
    mentions: "言及",
    aspects: {
      quality: "品質",
      price: "価格",
      delivery: "配送",
      durability: "耐久性",
      design: "デザイン",
      usability: "使いやすさ",
    },
  },
  keywords: {
    title: "キーワード差分析",
    description:
      "商品名に共通する語ごとに、登録商品の需要・レビュー・競合から日中市場の強さを比べます。検索ボリュームではありません。",
    keyword: "キーワード",
    products: "商品数",
    jpStrength: "日本強度",
    cnStrength: "中国強度",
    gap: "差",
    advantage: "優勢な市場",
    bias: { jp: "日本優勢", cn: "中国優勢", balanced: "拮抗" },
  },
  simulator: {
    title: "利益シミュレーター",
    reset: "初期値に戻す",
  },
  markets: {
    japanAvgPrice: "日本 平均価格",
    chinaAvgPrice: "中国 平均価格",
    avgPrice: "平均価格",
    avgCompetitors: "平均競合数",
    avgDemand: "平均需要指数",
    japanSlashChina: "日本 / 中国",
    comparisonTitle: "カテゴリー別 日中比較",
    subCategory: "カテゴリー",
    products: "商品数",
    bidirectional: "双方向",
  },
  seasonal: {
    peak: "ピーク時期",
    listTitle: "ピークが近い順",
    untilPeak: "ピークまで",
    days: (days) => `${days}日`,
    recommendedBuy: "推奨仕入れ時期",
    daysToPeak: (days) => `ピークまで ${days}日`,
    monthLabel: (month) => `${month}月`,
    empty: "季節商品はありません。",
  },
  analytics: {
    directionSplitTitle: "商流方向の構成",
    subCategoryScoreTitle: "カテゴリー別 平均スコア",
    marginDistributionTitle: "利益率の分布",
    profitByProductTitle: "商品別 推定利益",
    count: "件数",
    avgScore: "平均スコア",
    profit: "推定利益",
    brandTitle: "ブランド・競合分析",
    brandColumn: "ブランド",
    products: "商品数",
    avgMargin: "平均利益率",
    totalProfit: "推定利益合計",
    competition: "競合水準",
    oemShare: "OEM 比率",
    direction: "優勢方向",
  },
  labels: {
    market: { JP: "日本", CN: "中国" },
    directionShort: { JP_TO_CN: "日→中", CN_TO_JP: "中→日" },
    direction: { JP_TO_CN: "日本 → 中国", CN_TO_JP: "中国 → 日本" },
    season: { Spring: "春", Summer: "夏", Autumn: "秋", Winter: "冬", AllYear: "通年" },
    risk: { Low: "低", Medium: "中", High: "高" },
    matchType: {
      EXACT: "完全一致",
      BRAND_MATCH: "ブランド一致",
      MODEL_MATCH: "モデル一致",
      SIMILAR: "高類似",
      OEM_CANDIDATE: "OEM候補",
      UNMATCHED: "比較対象なし",
    },
  },
  reasons: {
    highMargin: "総コスト控除後でも利益率が高い",
    priceGap: "日中の価格差が大きい",
    lowCompetition: "販売先市場の競合が少ない",
    highDemand: "販売先市場の需要指数が高い",
    seasonalPeak: "季節需要のピークが近い",
    stableSupply: "仕入れが安定しており調達しやすい",
  },
};

const zh: Messages = {
  common: { all: "全部", high: "高", medium: "中", low: "低", saved: "已保存。" },
  nav: {
    groups: { research: "调研", workspace: "工作区" },
    items: {
      dashboard: "仪表盘",
      research: "商品调研",
      opportunities: "商机排行",
      products: "商品列表",
      seasonal: "季节商机",
      markets: "市场对比",
      analytics: "数据分析",
      trades: "实际业绩",
      watchlists: "关注列表",
      alerts: "提醒",
      import: "数据导入",
      settings: "计算条件",
    },
    newResearch: "新建调研",
    search: "搜索页面",
    searchPlaceholder: "输入页面名称",
    searchEmpty: "没有匹配的页面。",
  },
  account: {
    guest: "未登录",
    guestHint: "登录后即可保存",
    login: "登录",
    logout: "退出登录",
    register: "注册账号",
    loginTitle: "登录",
    loginDescription: "使用关注列表、提醒和计算条件需要登录。",
    registerTitle: "注册账号",
    registerDescription: "使用邮箱和密码注册。",
    email: "邮箱",
    password: "密码",
    confirmPassword: "确认密码",
    invalidEmail: "邮箱格式不正确。",
    passwordTooShort: "请输入至少 8 个字符。",
    passwordMismatch: "两次输入的密码不一致。",
    wrongCredentials: "邮箱或密码不正确。",
    privateLoginDescription: "此 TradeLens 仅限所有者使用。",
    privateRegisterDescription: "请使用服务器上设置的所有者邮箱注册，仅限一人。",
    operatorToken: "运维令牌（服务器的 OPS_TOKEN）",
    operatorTokenRequired: "请输入运维令牌。",
    httpsRequired: "请使用 HTTPS 打开",
    httpsRequiredDescription:
      "当前连接未加密，无法登录。请使用以 https:// 开头的地址。在运行此页面的电脑上，也可以使用 http://localhost。",
    noAccount: "还没有账号？",
    haveAccount: "已有账号？",
    demoNotice: "演示版没有登录功能，可直接使用。",
    openDemo: "打开演示",
    signInRequired: "需要登录",
    signInRequiredDescription: "此页面的内容按账号保存。",
  },
  demo: {
    partial: "标有「虚构数据」的商品为示例数据，也计入汇总。",
    title: "演示模式",
    description: (date) => `商品、价格与评价均为虚构数据（计算日期 ${date}）。`,
    badge: "虚构数据",
    syntheticSeries: "并非实际记录，而是为演示生成的数据。",
  },
  statusBar: {
    demo: "演示版",
    connected: "已连接服务器",
    disconnected: "无法获取商品数据",
    products: (count) => `商品 ${count} 件`,
  },
  preferences: {
    title: "显示设置",
    description: "更改在此浏览器中的外观。",
    preset: "配色",
    font: "字体",
    themeMode: "明暗",
    light: "浅色",
    dark: "深色",
    system: "自动",
    pageLayout: "页面宽度",
    centered: "居中",
    fullWidth: "全宽",
    navbar: "页眉",
    sticky: "固定",
    scroll: "滚动",
    sidebar: "侧边栏",
    inset: "内嵌",
    standard: "标准",
    floating: "悬浮",
    collapse: "侧边栏收起时",
    icon: "图标",
    offcanvas: "隐藏",
    reset: "恢复默认",
    switchTheme: (current) => `切换明暗（当前：${current}）`,
  },
  errors: {
    unauthorized: "登录已过期，请重新登录。",
    conflict: "该邮箱已注册。",
    notFound: "未找到对象。",
    rateLimited: "操作过于频繁，请稍后再试。",
    invalid: "请检查输入内容。",
    operatorToken: "运维令牌不正确。",
    operatorDisabled: "服务器未设置运维令牌（OPS_TOKEN）。",
    ownerOnly: "该邮箱不是所设置的所有者邮箱。",
    unavailable: "无法连接服务器，请稍后再试。",
    pageTitle: "无法获取数据",
    pageDescription: "无法连接服务器，或处理失败。",
    retry: "重新加载",
    notFoundTitle: "页面不存在",
    notFoundDescription: "网址可能已变更或被删除。",
    goHome: "返回仪表盘",
  },
  language: { label: "语言", ja: "日语", zh: "中文" },
  pageHeaders: {
    dashboard: { title: "仪表盘", description: "汇总当前的优质商品，以及往日本还是中国销售更有利。" },
    opportunities: {
      title: "商机排行",
      description: "按得分排序。得分综合了扣除运费、税费与手续费后的预估利润，以及需求和竞争等因素。",
    },
    research: { title: "商品调研", description: "指定品类与条件，从已登记的商品中寻找商机。" },
    products: { title: "商品列表", description: "已登记的商品。选择商品即可查看详情与利润模拟。" },
    markets: { title: "市场对比", description: "按品类比较日本与中国的价格、竞争与需求。" },
    seasonal: { title: "季节商机", description: "季节商品的需求高峰，以及建议开始采购的月份。" },
    analytics: { title: "数据分析", description: "按贸易方向、品类、利润率与品牌查看趋势。" },
    trades: { title: "实际业绩", description: "记录采购和销售的结果，确认预测的准确程度。" },
    watchlists: { title: "关注列表", description: "定期评估已登记的品类与商品，符合条件时通过提醒通知。" },
    alerts: { title: "提醒", description: "关注的商品满足条件，或季节高峰临近时的通知。" },
    import: { title: "数据导入", description: "通过 CSV 批量登记您自行调查的价格和供应商报价。" },
    settings: { title: "计算条件", description: "汇率、运费与手续费等前提，会应用到您页面上的所有利润与得分。" },
  },
  trades: {
    add: "登记采购",
    edit: "编辑",
    remove: "删除",
    actions: "操作",
    addTitle: "登记采购",
    editTitle: "编辑记录",
    addDescription: "保存时会一并留存当时的预测，售完后可与实际盈亏对比。",
    editDescription: "请补充售出数量、销售额和实际费用。",
    purchaseGroup: "采购",
    salesGroup: "销售（售出后填写）",
    product: "商品",
    selectProduct: "选择商品",
    direction: "方向",
    purchasedOn: "采购日期",
    quantity: "采购数量",
    unitCost: (currency) => `采购单价（${currency}）`,
    exchangeRate: "汇率（1 元兑日元）",
    exchangeRateHint: "如果从信用卡账单等知道实际汇率，请修改。",
    soldQuantity: "售出数量（不含退货）",
    salesTotal: (currency) => `销售总额（${currency}）`,
    salesTotalHint: "扣除手续费之前的金额，不含已退款部分。",
    costsTotal: "费用合计（日元）",
    costsTotalHint: "运费、关税、销售手续费、包装等货款以外的全部费用。尚不清楚时请留空。",
    plannedCosts: (value) => `预测为 ${value}。`,
    closed: "已结束销售（剩余库存不再出售）",
    note: "备注",
    save: "保存",
    cancel: "取消",
    invalid: {
      productId: "请选择商品。",
      direction: "请选择方向。",
      purchasedOn: "请输入日期。",
      quantity: "请输入 1 以上的整数。",
      unitCost: "请输入大于 0 的金额。",
      exchangeRate: "请输入大于 0 的数值。",
      soldQuantity: "请输入 0 到采购数量之间的整数。",
      salesTotal: "售出数量和销售额需要同时填写。",
      costsTotal: "请输入 0 以上的整数，或留空。",
      closed: "请检查输入内容。",
      note: "请控制在 500 字以内。",
    },
    currency: { JPY: "日元", CNY: "元" },
    status: { selling: "销售中", costsMissing: "费用未填写", finished: "已结束" },
    causes: { purchasePrice: "采购价", sellPrice: "售价", costs: "费用", unsold: "未售出" },
    listTitle: "采购记录",
    columns: {
      purchasedOn: "采购日期",
      product: "商品",
      status: "状态",
      sold: "售出 / 采购",
      unitCost: "采购单价",
      sales: "销售额",
      costs: "费用",
      profit: "盈亏",
      planned: "预测",
      difference: "与预测之差",
    },
    soFar: "进行中",
    beforeCosts: "未扣费用",
    plannedHint: (score, verdict) => `${score}分・${verdict}`,
    notEntered: "未填写",
    summary: {
      profit: "实际盈亏",
      planned: "预测盈亏",
      difference: "与预测之差",
      unrecovered: "尚未收回的采购款",
      finishedCount: (count) => `已结束 ${count} 笔`,
      sellingCount: (count) => `销售中 ${count} 笔`,
    },
    costsMissingNotice: (count) => `有 ${count} 笔尚未填写费用，未计入盈亏汇总。`,
    gapTitle: "与预测的偏差",
    gapDescription: "将已结束的采购合计，与登记时的预测对比。",
    gapColumns: { item: "项目", gap: "偏差", meaning: "说明" },
    gapMeanings: {
      sellPrice: { above: "售价高于预测", below: "售价低于预测" },
      purchasePrice: { above: "采购价高于预测", below: "采购价低于预测" },
      costs: { above: "费用高于预测", below: "费用低于预测" },
      asPlanned: "与预测一致",
      unsold: "采购数量中未售出的比例",
    },
    fewRecords: (count, enough) => `目前只有 ${count} 笔，还不能视为趋势。建议积累到 ${enough} 笔左右再判断。`,
    openSettings: "调整计算条件",
    verdictTitle: "各采购判定的结果",
    verdictColumns: { verdict: "判定", trades: "笔数", profitable: "盈利", planned: "预测", profit: "实际" },
    empty: "还没有记录",
    emptyDescription: "采购后登记下来，售完后就能确认预测是否准确。",
    removeTitle: "要删除这条记录吗？",
    removeDescription: (product, date) => `这是 ${date} 采购「${product}」的记录。留存的预测也会一并删除，且无法恢复。`,
    demoNotice: "这是虚构的示例。演示版无法添加记录。",
  },
  watchlists: {
    categoriesTitle: "监控品类",
    productsTitle: "监控商品",
    categoryLabel: "品类名称",
    productLabel: "商品",
    add: "添加",
    addPlaceholder: "例如：キャンプ用品",
    selectProduct: "选择商品",
    remove: "移除",
    emptyCategories: "暂无监控中的品类。",
    emptyProducts: "暂无监控中的商品。",
  },
  alerts: {
    newOpportunity: "满足条件的商品",
    scoreImproved: "得分上升",
    seasonApproaching: "季节高峰临近",
    markRead: "标为已读",
    unread: "未读",
    empty: "暂无提醒",
    emptyDescription: "关注的商品满足条件时会显示在这里。",
    notified: (date) => `${date} 通知`,
  },
  dataImport: {
    fileTitle: "选择 CSV",
    fileDescription: (maxRows) => `每行一个商品，每次最多 ${maxRows} 件。请先检查内容，确认无误后再导入。`,
    file: "CSV 文件",
    token: "运维令牌",
    tokenHint: "服务器上设置的 OPS_TOKEN 的值。关闭此页面后即清除。",
    template: "下载模板",
    check: "检查内容",
    checking: "正在检查",
    fileTooLarge: "文件过大，请拆分为 500 KB 以内。",
    foundErrors: (count) => `有 ${count} 处需要修改`,
    foundErrorsDescription: "尚未导入任何内容。请修改 CSV 后重新选择。",
    moreErrors: (count) => `另有 ${count} 处。`,
    line: "行",
    column: "列",
    problem: "问题",
    problems: {
      notUtf8: "文件编码不是 UTF-8。请在 Excel 中保存为“CSV UTF-8”格式。",
      tooLarge: "文件过大，请拆分为 500 KB 以内。",
      tooManyRows: "件数过多，请拆分为 1000 件以内。",
      malformed: '无法作为 CSV 读取。请检查引号（"）是否成对。',
      empty: "没有任何商品。",
      missingColumn: "缺少必填列。",
      unknownColumn: "不能使用此列名。",
      duplicateColumn: "存在重复的列名。",
      extraCells: '此行的列数多于表头。包含逗号的值请用引号（"）括起来。',
      missingValue: "未填写。",
      invalidValue: "格式不正确。",
      duplicateProduct: "其他行已有相同的商品。",
    },
    ready: (count) => `可以导入 ${count} 件`,
    readyDescription: "与已登记商品相同的，将替换为新内容。",
    previewLimited: (count) => `仅显示前 ${count} 件。`,
    removeDemo: "删除虚构的演示商品",
    removeDemoHint: "演示商品的提醒、关注登记和业绩记录也会一并删除。对所有用户生效，且无法恢复。",
    import: (count) => `导入 ${count} 件`,
    done: (count) => `已导入 ${count} 件`,
    demoRemoved: (count) => `已删除 ${count} 件虚构的演示商品。`,
    viewProducts: "查看商品列表",
    columnsTitle: "CSV 的列",
    columnsDescription: "第一行填写列名。顺序不限，可选列可以省略。",
    required: "必填",
    optional: "可选",
    description: "说明",
    columns: {
      name: "商品名称",
      brand: "品牌名称。无品牌请填 OEM",
      category: "类别",
      japan_price: "日本价格（日元）",
      china_price: "中国价格（元）",
      japan_source: "日本价格的来源（店铺名称等）",
      japan_url: "查到日本价格的网页",
      china_source: "中国价格的来源（供应商名称等）",
      china_url: "查到中国价格的网页",
      sub_category: "子类别。留空则与类别相同",
      model: "型号",
      size: "运费的尺寸档。留空则为 M",
      season: "热销季节。留空则为全年",
      risk: "法规、运输等风险。留空则为中",
      match_type: "两国商品的一致程度。留空则为类似品",
      japan_competitors: "日本的竞争卖家数",
      china_competitors: "中国的竞争卖家数",
      japan_reviews: "日本的评价数",
      china_reviews: "中国的评价数",
      id: "用于识别商品的编号。留空则按名称、品牌、类别和型号识别",
    },
    unavailableInDemo: "演示模式下无法导入",
    unavailableInDemoDescription: "导入数据需要连接后端。",
  },
  fx: {
    title: "汇率的影响",
    current: "当前 1 元",
    oneYuan: "1 元",
    unitYen: "日元",
    unitYuan: "元",
    yen: (rate) => `${rate} 日元`,
    source: {
      ecb: "欧洲央行参考汇率",
      manual: "手动登记",
      user: "您的计算条件",
      default: "临时值，尚未获取汇率",
    },
    convertedOnly: "包含只有日元价格的商品，因此以日元显示。",
    change: "汇率变化",
    changeLabel: (percent) => {
      if (percent === 0) return "维持当前";
      return percent > 0 ? `人民币升值 ${percent}%` : `人民币贬值 ${-percent}%`;
    },
    lossAbove: (rate) => `1 元高于 ${rate}时将出现亏损。`,
    lossBelow: (rate) => `1 元低于 ${rate}时将出现亏损。`,
    profitAbove: (rate) => `1 元高于 ${rate}时将转为盈利。`,
    profitBelow: (rate) => `1 元低于 ${rate}时将转为盈利。`,
    neverFlips: "无论汇率如何变动，盈亏都不会反转。",
  },
  settings: {
    fxTitle: "汇率",
    costTitle: "成本",
    costDescription: "留空的项目使用标准值。",
    thresholdTitle: "提醒与调研的标准",
    thresholdDescription: "用作发出提醒的下限，以及调研的初始条件。",
    exchangeRate: "汇率（1 元兑日元）",
    exchangeRateHint: "用于将中国价格换算为日元。",
    intlShipping: "国际运费（日元）",
    domesticShipping: "国内运费（日元）",
    importTaxRate: "关税与税率（%）",
    platformFeeRate: "平台手续费率（%）",
    minMargin: "最低利润率（%）",
    minScore: "最低得分",
    standardValue: (value) => `标准：${value}`,
    standardBySize: (small, medium, large) => `标准：小 ${small}・中 ${medium}・大 ${large}`,
    invalidValue: "请输入范围内的数值。",
    save: "保存",
    clear: "恢复标准值",
    unavailableInDemo: "演示模式下无法修改",
    unavailableInDemoDescription: "修改计算条件需要连接后端并登录。",
  },
  dashboard: {
    kpi: {
      totalProducts: "登记商品数",
      promising: "优质商品数",
      toVerify: (count) => `其中 ${count} 个待确认`,
      jpToCn: "日本 → 中国",
      cnToJp: "中国 → 日本",
      seasonal: "季节商品",
      avgMargin: "优质商品利润率",
    },
    topOpportunities: "得分较高的商品",
    topPriceGap: "价差较大的商品",
    topMargin: "利润率较高的商品",
    topDemand: "需求指数较高的商品",
    topSeasonal: "临近高峰的季节商品",
    viewAll: "查看全部",
    topReason: "主要理由",
    demandIndex: "需求指数",
  },
  buyCheck: {
    title: "采购前确认",
    column: "采购判断",
    verdict: { skip: "放弃", verify: "待确认", clear: "无疑虑" },
    concerns: {
      loss: { label: "没有利润", action: "按当前条件会亏损。采购价若无法降到上限以下，请放弃。" },
      highRisk: {
        label: "监管与运输",
        action: "在确认进口与销售许可、安全标准和运输条件之前，请不要采购。",
      },
      notSameProduct: {
        label: "是否同款未确认",
        action: "可能是在比较不同商品的价格。请核对型号、规格和图片。",
      },
      thinBuffer: {
        label: "难以承受降价",
        action: "售价下跌 10% 且汇率不利变动 5% 时会亏损。请争取把采购价谈到留有余地的上限以内。",
      },
      demandUnknown: { label: "销量不明", action: "销售市场的需求和评论数都未知。请调查实际是否卖得出去。" },
      stalePrice: { label: "价格过旧", action: "价格登记已超过 30 天。请查询最新价格后重新导入。" },
    },
    more: (count) => `另 ${count} 项`,
    noConcerns: "从已登记的数据中，没有发现应当放弃的理由。",
    currentPrice: "当前采购价",
    breakEvenLimit: "不亏损的上限",
    safeLimit: "留有余地的上限",
    stressedProfit: "条件恶化时的利润",
    note: "“留有余地的上限”和“条件恶化时”按售价下跌 10%、汇率不利变动 5% 计算，不含退货、滞销和最低采购量。",
  },
  opportunities: {
    rankingTitle: "商机排行",
    previousPage: "上一页",
    nextPage: "下一页",
    showingCount: (count) => `正在显示 ${count} 条商机`,
    empty: "没有符合条件的商机。",
    summary: {
      total: "登记商品数",
      totalHint: (exportN, importN) => `日→中 ${exportN} ・ 中→日 ${importN}`,
      avgScore: "平均商机得分",
      avgScoreHint: "优势方向的平均值",
      avgMargin: "平均利润率",
      avgProfit: "平均预估利润",
    },
    columns: {
      product: "商品",
      direction: "方向",
      japanPrice: "日本价格",
      chinaPrice: "中国价格",
      priceGap: "价差",
      profit: "预估利润",
      margin: "利润率",
      season: "季节",
      risk: "风险",
      match: "匹配",
      confidence: (value) => `可信度 ${value}%`,
      score: "得分",
    },
  },
  research: {
    formTitle: "指定条件",
    categoryLabel: "品类",
    categoryPlaceholder: "例如：キャンプ用品、ランタン",
    directionLegend: "贸易方向",
    includeLegend: "包含的商品",
    includeSeasonal: "季节商品",
    includeOem: "OEM 候选",
    includeSimilar: "相似商品之间的比较",
    minMargin: "最低利润率",
    minScore: "最低得分",
    start: "开始调研",
    running: "调研中",
    directionBoth: "双向",
    resultTitle: (category) => `「${category}」的结果`,
    resultDescription: (analyzed, found) => `在已登记的 ${analyzed} 个商品中，有 ${found} 个符合条件。`,
    noDataTitle: "该品类暂无商品数据",
    noDataDescription: (category) => `尚未登记属于「${category}」的商品。导入数据后即可调研。`,
    noMatchTitle: "没有符合条件的商品",
    noMatchDescription: "降低最低利润率或最低得分后可能会有结果。",
    matchesTitle: "符合条件的商品",
    statsAnalyzed: "调研商品",
    statsFound: "符合条件",
    reset: "修改条件重新调研",
    decompositionTitle: "品类细分",
    decompositionDescription: "可作为调研对象的商品类型。",
    sourceAi: "AI 生成",
    sourceRule: "固定列表",
  },
  productDetail: {
    notFound: "未找到该商品。",
    backToRanking: "返回排行",
    model: "型号",
    matchScore: "匹配度",
    opportunityScore: "商机得分",
    japanMarket: "日本市场",
    chinaMarket: "中国市场",
    marketsTitle: "日中市场",
    item: "项目",
    salesPrice: "销售价格",
    priceSource: "价格来源",
    competitors: "竞争卖家",
    demand: "需求指数",
    reviews: "评价数",
    sellSide: "销售地",
    buySide: "采购地",
    purchasePrice: "进货价格",
    intlShipping: "国际运费",
    domesticShipping: "国内运费",
    importTaxRate: "关税与税率（%）",
    platformFeeRate: "平台手续费率（%）",
    packaging: "包装费",
    otherRate: "其他（售价的%）",
    sellPrice: "销售价格",
    estimatedProfit: "预估利润",
    margin: "利润率",
    roi: "ROI",
    breakEven: "盈亏平衡价",
    reasonsTitle: "判定为优质商品的理由",
    reasonsDescription: "根据价格、竞争、需求与季节数据按规则判定。能否销售请确认各国法规与平台规则。",
    noReasons: "未发现明显优势。",
    dataTitle: "数据来源",
    dataSource: "来源",
    demoSource: "演示用示例",
    dataRetrieved: "获取日期",
  },
  forecast: {
    historyTitle: "价格走势",
    historyDescription: (months) => `过去 ${months} 个月的中日价格。中国价格统一按当前汇率换算为日元。`,
    historyEmpty: "暂无价格记录。",
    priceForecast: "价格展望",
    demandForecast: "需求指数展望",
    marketLabel: { JP: "日本市场", CN: "中国市场" },
    method: "将过去的趋势与季节波动直接向后延伸的参考值。",
    japanPrice: "日本",
    chinaPrice: "中国",
    actual: "迄今",
    forecastLabel: "展望",
    fit: (value) => `对过去的拟合度 ${value}%`,
    trendUp: "上升趋势",
    trendDown: "下降趋势",
    trendFlat: "持平",
    notEnough: "历史数据不足，无法给出展望",
    notEnoughDescription: (available, required) => `需要 ${required} 个月的数据（目前 ${available} 个月）。`,
  },
  oem: {
    title: "OEM 分析",
    description: "根据品牌有无、匹配、价格差与供应规模，推断商品来自 OEM/无品牌的可能性。",
    likelihood: "OEM 可能性",
    supplyStability: "供应稳定性",
    verdict: { likely: "可能性高", possible: "有可能", unlikely: "可能性低" },
    signals: {
      noBrand: "无品牌/OEM 标注",
      oemMatchType: "OEM・相似匹配",
      largePriceGap: "较大价格差",
      massProduction: "中国侧大量在售（量产）",
      weakBrandSignal: "品牌信号弱",
    },
  },
  similar: {
    title: "相似・替代候选",
    description: "根据子类目、名称、品牌与价格区间的接近度，跨类目探索相似商品。",
    similarity: "相似度",
    empty: "未找到相似候选。",
  },
  reviews: {
    title: "评价分析",
    description: "仅为界面示例，并非对真实评价的分析结果。",
    notConnected: "尚未连接评价内容",
    notConnectedDescription: "连接评价来源后，即可显示各维度的评分。",
    overall: "综合评分",
    positive: "正面",
    neutral: "中立",
    negative: "负面",
    sampleSize: "评价",
    mentions: "提及",
    aspects: {
      quality: "品质",
      price: "价格",
      delivery: "配送",
      durability: "耐久性",
      design: "设计",
      usability: "易用性",
    },
  },
  keywords: {
    title: "关键词差异分析",
    description: "按商品名称中的共同词语，根据已登记商品的需求、评价与竞争比较中日市场的强弱，并非搜索量。",
    keyword: "关键词",
    products: "商品数",
    jpStrength: "日本强度",
    cnStrength: "中国强度",
    gap: "差值",
    advantage: "优势市场",
    bias: { jp: "日本占优", cn: "中国占优", balanced: "相当" },
  },
  simulator: {
    title: "利润模拟器",
    reset: "恢复初始值",
  },
  markets: {
    japanAvgPrice: "日本 平均价格",
    chinaAvgPrice: "中国 平均价格",
    avgPrice: "平均价格",
    avgCompetitors: "平均竞争数",
    avgDemand: "平均需求指数",
    japanSlashChina: "日本 / 中国",
    comparisonTitle: "分品类 日中对比",
    subCategory: "品类",
    products: "商品数",
    bidirectional: "双向",
  },
  seasonal: {
    peak: "需求高峰",
    listTitle: "按高峰临近排序",
    untilPeak: "距高峰",
    days: (days) => `${days}天`,
    recommendedBuy: "建议采购时期",
    daysToPeak: (days) => `距高峰 ${days}天`,
    monthLabel: (month) => `${month}月`,
    empty: "暂无季节商品。",
  },
  analytics: {
    directionSplitTitle: "贸易方向构成",
    subCategoryScoreTitle: "各品类平均得分",
    marginDistributionTitle: "利润率分布",
    profitByProductTitle: "分商品 预估利润",
    count: "数量",
    avgScore: "平均得分",
    profit: "预估利润",
    brandTitle: "品牌・竞争分析",
    brandColumn: "品牌",
    products: "商品数",
    avgMargin: "平均利润率",
    totalProfit: "预估利润合计",
    competition: "竞争水平",
    oemShare: "OEM 比例",
    direction: "优势方向",
  },
  labels: {
    market: { JP: "日本", CN: "中国" },
    directionShort: { JP_TO_CN: "日→中", CN_TO_JP: "中→日" },
    direction: { JP_TO_CN: "日本 → 中国", CN_TO_JP: "中国 → 日本" },
    season: { Spring: "春", Summer: "夏", Autumn: "秋", Winter: "冬", AllYear: "全年" },
    risk: { Low: "低", Medium: "中", High: "高" },
    matchType: {
      EXACT: "完全一致",
      BRAND_MATCH: "品牌一致",
      MODEL_MATCH: "型号一致",
      SIMILAR: "高相似",
      OEM_CANDIDATE: "OEM 候选",
      UNMATCHED: "无可比对象",
    },
  },
  reasons: {
    highMargin: "扣除全成本后利润率依然较高",
    priceGap: "日中之间价差较大",
    lowCompetition: "销售市场竞争较少",
    highDemand: "销售市场的需求指数较高",
    seasonalPeak: "季节性需求高峰临近",
    stableSupply: "货源稳定，便于采购",
  },
};

export const messages: Record<Locale, Messages> = { ja, zh };
