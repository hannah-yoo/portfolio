import type { LanguageMode } from "./LanguageContext";

/**
 * Interface copy shown only in the Simplified Chinese (`cn`), Hong Kong
 * Traditional Chinese (`hk`), Taiwan Traditional Chinese (`tw`) and Japanese
 * (`jp`) modes. The bilingual default mode keeps its original English + Korean
 * markup, so it never reads from this table.
 */
const strings = {
  "nav.primary": { cn: "主导航", hk: "主導覽", tw: "主導覽", jp: "メインナビゲーション" },
  "nav.about": { cn: "关于", hk: "關於", tw: "關於", jp: "プロフィール" },
  "nav.design": { cn: "设计", hk: "設計", tw: "設計", jp: "デザイン" },
  "nav.fineArts": { cn: "纯艺术", hk: "純藝術", tw: "純藝術", jp: "ファインアート" },
  "nav.language": { cn: "语言", hk: "語言", tw: "語言", jp: "言語" },

  "about.dark": { cn: "深色", hk: "深色", tw: "深色", jp: "ダーク" },
  "about.light": { cn: "浅色", hk: "淺色", tw: "淺色", jp: "ライト" },
  "about.switchToDark": { cn: "切换到深色模式", hk: "切換至深色模式", tw: "切換至深色模式", jp: "ダークモードに切り替え" },
  "about.switchToLight": { cn: "切换到浅色模式", hk: "切換至淺色模式", tw: "切換至淺色模式", jp: "ライトモードに切り替え" },

  "about.support": { cn: "支持", hk: "支持", tw: "支持", jp: "サポート" },
  "about.supportTitle": { cn: "请我喝杯咖啡", hk: "請我飲杯咖啡", tw: "請我喝杯咖啡", jp: "コーヒーを一杯おごる" },
  "about.supportCopy": {
    cn: "我独自做着独立出版、插画和设计。如果喜欢我的作品，欢迎请我喝一杯冰咖啡，每一杯都会变成下一期杂志的纸和油墨。",
    hk: "我一個人做緊獨立出版、插畫同設計。如果喜歡我嘅作品，歡迎請我飲杯凍咖啡，每一杯都會變成下一期嘅紙同油墨。",
    tw: "我獨自做著獨立出版、插畫與設計。如果喜歡我的作品，歡迎請我喝一杯冰咖啡，每一杯都會成為下一期雜誌的紙張與油墨。",
    jp: "独立出版やイラスト、デザインを一人で続けています。作品を気に入っていただけたら、アイスコーヒーを一杯おごってください。一杯一杯が次の号の紙とインクになります。",
  },
  "about.supportCta": { cn: "请我喝杯冰咖啡", hk: "請我飲杯凍咖啡", tw: "請我喝杯冰咖啡", jp: "アイスコーヒーを一杯おごる" },
  "about.supportImageAlt": {
    cn: "插着吸管的冰咖啡玻璃杯插画",
    hk: "插住飲管的凍咖啡玻璃杯插畫",
    tw: "插著吸管的冰咖啡玻璃杯插畫",
    jp: "ストローを挿したアイスコーヒーのイラスト",
  },
  "about.portraitAlt": {
    cn: "Hannah Yoo 的肖像照",
    hk: "Hannah Yoo 的肖像照",
    tw: "Hannah Yoo 的肖像照",
    jp: "Hannah Yoo の肖像写真",
  },

  "cv.toggle.experienceOnly": { cn: "仅工作经历", hk: "只顯示工作經驗", tw: "僅顯示工作經驗", jp: "職務経歴のみ" },
  "cv.toggle.all": { cn: "全部", hk: "全部", tw: "全部", jp: "すべて" },
  "cv.toggle.showAll": { cn: "显示全部 CV", hk: "顯示全部 CV", tw: "顯示全部 CV", jp: "CV をすべて表示" },
  "cv.toggle.showExperienceOnly": { cn: "仅显示工作经历", hk: "只顯示工作經驗", tw: "僅顯示工作經驗", jp: "職務経歴のみ表示" },
  "cv.group.education": { cn: "学历", hk: "學歷", tw: "學歷", jp: "学歴" },
  "cv.group.experience": { cn: "工作经历", hk: "工作經驗", tw: "工作經驗", jp: "職務経歴" },
  "cv.group.exhibition": { cn: "展览", hk: "展覽", tw: "展覽", jp: "展覧会" },
  "cv.group.other": { cn: "其他", hk: "其他", tw: "其他", jp: "その他" },

  "footer.copied": { cn: "已复制 ✓", hk: "已複製 ✓", tw: "已複製 ✓", jp: "コピーしました ✓" },
  "footer.copyEmail": { cn: "复制邮箱地址", hk: "複製電郵地址", tw: "複製電子郵件地址", jp: "メールアドレスをコピー" },
  "footer.emailCopied": { cn: "已复制邮箱地址", hk: "已複製電郵地址", tw: "已複製電子郵件地址", jp: "メールアドレスをコピーしました" },
  "footer.social": { cn: "社交链接", hk: "社交連結", tw: "社群連結", jp: "ソーシャルリンク" },

  "keywords.label": { cn: "按关键词浏览作品", hk: "按關鍵字瀏覽作品", tw: "依關鍵字瀏覽作品", jp: "キーワードで作品を見る" },
  "keywords.all": { cn: "全部作品", hk: "全部作品", tw: "全部作品", jp: "すべての作品" },

  "collection.taggedWith": { cn: "带有此标签的作品", hk: "標有此標籤的作品", tw: "帶有此標籤的作品", jp: "このタグが付いた作品" },
  "collection.back": { cn: "返回", hk: "返回", tw: "返回", jp: "戻る" },
  "collection.emptyTagHeading": { cn: "还没有作品", hk: "未有作品", tw: "還沒有作品", jp: "まだ作品がありません" },
  "collection.emptyTagNote": { cn: "还没有使用此标签的作品。", hk: "暫時未有使用此標籤的作品。", tw: "還沒有使用此標籤的作品。", jp: "このタグが付いた作品はまだありません。" },
  "collection.emptyHeading": { cn: "准备中", hk: "準備中", tw: "準備中", jp: "準備中" },
  "collection.emptyNote": {
    cn: "正在筹备新的作品，敬请稍后再来。",
    hk: "新作品正在籌備中，請稍後再來看看。",
    tw: "新作品正在籌備中，敬請稍後再來看看。",
    jp: "新しい作品を準備しています。もうすぐ公開します。",
  },

  "project.loading": { cn: "正在加载作品…", hk: "正在載入作品…", tw: "正在載入作品…", jp: "作品を読み込み中…" },
  "project.clientPrefix": { cn: "客户：", hk: "客戶：", tw: "客戶：", jp: "クライアント：" },
  "project.openOriginal": { cn: "查看原页面", hk: "查看原網頁", tw: "查看原始頁面", jp: "元のページを見る" },
  "project.tagsAria": { cn: "作品标签", hk: "作品標籤", tw: "作品標籤", jp: "作品タグ" },
  "project.nextWork": { cn: "下一件作品", hk: "下一件作品", tw: "下一件作品", jp: "次の作品" },
  "project.backToWork": { cn: "返回作品列表", hk: "返回作品列表", tw: "返回作品列表", jp: "作品一覧に戻る" },
  "project.allWork": { cn: "全部作品", hk: "全部作品", tw: "全部作品", jp: "すべての作品" },
  "project.relatedWork": { cn: "相关作品", hk: "相關作品", tw: "相關作品", jp: "関連作品" },
  "project.openWebsite": { cn: "在新标签页打开网站", hk: "在新分頁開啟網站", tw: "在新分頁開啟網站", jp: "新しいタブでサイトを開く" },
  "project.openHero": { cn: "放大查看主图", hk: "放大查看主圖", tw: "放大檢視主圖", jp: "メイン画像を拡大表示" },
  "project.openImage": { cn: "放大查看图片", hk: "放大查看圖片", tw: "放大檢視圖片", jp: "画像を拡大表示" },
  "project.viewer": { cn: "图片查看器", hk: "圖片檢視器", tw: "圖片檢視器", jp: "画像ビューア" },
  "project.zoom": { cn: "放大", hk: "放大", tw: "放大", jp: "拡大" },
  "project.fit": { cn: "适应", hk: "全圖", tw: "符合畫面", jp: "全体" },
  "project.close": { cn: "关闭", hk: "關閉", tw: "關閉", jp: "閉じる" },
  "project.zoomInDetail": { cn: "放大查看原图细节", hk: "放大查看原圖細節", tw: "放大檢視原圖細節", jp: "元の解像度で拡大" },
  "project.zoomOut": { cn: "缩小", hk: "縮小", tw: "縮小", jp: "縮小" },
  "project.closeViewer": { cn: "关闭图片查看器", hk: "關閉圖片檢視器", tw: "關閉圖片檢視器", jp: "画像ビューアを閉じる" },
  "project.prevImage": { cn: "上一张", hk: "上一張", tw: "上一張", jp: "前の画像" },
  "project.nextImage": { cn: "下一张", hk: "下一張", tw: "下一張", jp: "次の画像" },
  "project.outlink.ebook": { cn: "电子书预览", hk: "電子書預覽", tw: "電子書預覽", jp: "電子ブックプレビュー" },
  "project.outlink.store": { cn: "Editor H 商店", hk: "Editor H 商店", tw: "Editor H 商店", jp: "Editor H ストア" },
} as const;

export type UiKey = keyof typeof strings;

/** Returns the localized interface string ("" for the bilingual default mode). */
export const t = (lang: LanguageMode, key: UiKey): string => {
  if (lang === "default") return "";
  return strings[key][lang];
};
