// =============================================
// すべてのページの上に出すヘッダー（サイト名・メニュー・ログイン状態）
//
// "use client" がないので、サーバーで動く。サーバーで cookie を見て、ログインしている人を調べる。
// =============================================

import Link from "next/link";
import { logout } from "@/app/login/actions";
import { getCurrentUser } from "@/lib/auth/currentUser";

const menuLink = "rounded-lg px-2 py-1 font-bold text-slate-700 hover:bg-slate-100";

export default async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="font-bold text-slate-900">
          観光地アキネイター
        </Link>

        {/* ログインしているときのメニュー */}
        {user !== null && (
          <nav className="flex flex-wrap items-center gap-1 text-sm">
            <Link href="/" className={menuLink}>
              ホーム
            </Link>
            <Link href="/diagnosis" className={menuLink}>
              診断する
            </Link>
            <Link href="/history" className={menuLink}>
              提案の履歴
            </Link>
            <Link href="/stamps" className={menuLink}>
              スタンプ帳
            </Link>
            <Link href="/posts" className={menuLink}>
              みんなの投稿
            </Link>
            <Link href="/posts/new" className={menuLink}>
              投稿する
            </Link>
          </nav>
        )}

        <div className="ml-auto flex items-center gap-3 text-sm">
          {user !== null && (
            <>
              <span className="text-slate-600">{user.username} さん</span>
              {/* フォームの action に Server Function を渡すと、ボタンを押したときにサーバーで動く */}
              <form action={logout}>
                <button type="submit" className="rounded-lg border border-slate-300 px-3 py-1 text-slate-700 hover:bg-slate-50">
                  ログアウト
                </button>
              </form>
            </>
          )}
          {user === null && (
            <>
              <Link href="/login" className={menuLink}>
                ログイン
              </Link>
              <Link href="/signup" className="rounded-lg bg-emerald-700 px-3 py-1 font-bold text-white hover:bg-emerald-800">
                新規登録
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
