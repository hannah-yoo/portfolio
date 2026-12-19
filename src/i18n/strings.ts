import type { LanguageMode } from "./LanguageContext";

/**
 * Interface copy shown only in the Chinese (`zh`) and Japanese (`ja`) modes.
 * The bilingual default mode keeps its original English + Korean markup, so it
 * never reads from this table.
 */
const strings = {
  "nav.primary": { zh: "主导航", ja: "メインナビゲーション" },
  "nav.about": { zh: "关于", ja: "プロフィール" },
  "nav.design": { zh: "设计", ja: "デザイン" },
  "nav.fineArts": { zh: "纯艺术", ja: "ファインアート" },
  "nav.language": { zh: "语言", ja: "言語" },

  "about.dark": { zh: "深色", ja: "ダーク" },
  "about.light": { zh: "浅色", ja: "ライト" },
  "about.switchToDark": { zh: "切换到深色模式", ja: "ダークモードに切り替え" },
  "about.switchToLight": { zh: "切换到浅色模式", ja: "ライトモードに切り替え" },

  "cv.toggle.experienceOnly": { zh: "仅工作经历", ja: "職務経歴のみ" },
  "cv.toggle.all": { zh: "全部", ja: "すべて" },
  "cv.toggle.showAll": { zh: "显示全部 CV", ja: "CV をすべて表示" },
  "cv.toggle.showExperienceOnly": { zh: "仅显示工作经历", ja: "職務経歴のみ表示" },
  "cv.group.education": { zh: "学历", ja: "学歴" },
  "cv.group.experience": { zh: "工作经历", ja: "職務経歴" },
  "cv.group.exhibition": { zh: "展览", ja: "展覧会" },
  "cv.group.other": { zh: "其他", ja: "その他" },

  "footer.copied": { zh: "已复制 ✓", ja: "コピーしました ✓" },
  "footer.copyEmail": { zh: "复制邮箱地址", ja: "メールアドレスをコピー" },
  "footer.emailCopied": { zh: "已复制邮箱地址", ja: "メールアドレスをコピーしました" },
  "footer.social": { zh: "社交链接", ja: "ソーシャルリンク" },

  "collection.taggedWith": { zh: "带有此标签的作品", ja: "このタグが付いた作品" },
  "collection.emptyTagHeading": { zh: "还没有作品", ja: "まだ作品がありません" },
  "collection.emptyTagNote": { zh: "还没有使用此标签的作品。", ja: "このタグが付いた作品はまだありません。" },
  "collection.emptyHeading": { zh: "准备中", ja: "準備中" },
  "collection.emptyNote": {
    zh: "正在筹备新的作品，敬请稍后再来。",
    ja: "新しい作品を準備しています。もうすぐ公開します。",
  },

  "project.loading": { zh: "正在加载作品…", ja: "作品を読み込み中…" },
  "project.clientPrefix": { zh: "客户：", ja: "クライアント：" },
  "project.openOriginal": { zh: "查看原页面", ja: "元のページを見る" },
  "project.tagsAria": { zh: "作品标签", ja: "作品タグ" },
  "project.nextWork": { zh: "下一件作品", ja: "次の作品" },
  "project.backToWork": { zh: "返回作品列表", ja: "作品一覧に戻る" },
  "project.allWork": { zh: "全部作品", ja: "すべての作品" },
  "project.relatedWork": { zh: "相关作品", ja: "関連作品" },
  "project.openWebsite": { zh: "在新标签页打开网站", ja: "新しいタブでサイトを開く" },
  "project.openHero": { zh: "放大查看主图", ja: "メイン画像を拡大表示" },
  "project.openImage": { zh: "放大查看图片", ja: "画像を拡大表示" },
  "project.viewer": { zh: "图片查看器", ja: "画像ビューア" },
  "project.zoom": { zh: "放大", ja: "拡大" },
  "project.fit": { zh: "适应", ja: "全体" },
  "project.close": { zh: "关闭", ja: "閉じる" },
  "project.zoomInDetail": { zh: "放大查看原图细节", ja: "元の解像度で拡大" },
  "project.zoomOut": { zh: "缩小", ja: "縮小" },
  "project.closeViewer": { zh: "关闭图片查看器", ja: "画像ビューアを閉じる" },
  "project.prevImage": { zh: "上一张", ja: "前の画像" },
  "project.nextImage": { zh: "下一张", ja: "次の画像" },
  "project.outlink.ebook": { zh: "电子书预览", ja: "電子ブックプレビュー" },
  "project.outlink.store": { zh: "Editor H 商店", ja: "Editor H ストア" },
} as const;

export type UiKey = keyof typeof strings;

/** Returns the Chinese / Japanese interface string ("" for the bilingual default mode). */
export const t = (lang: LanguageMode, key: UiKey): string => {
  if (lang === "default") return "";
  return strings[key][lang];
};
