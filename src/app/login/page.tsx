// =============================================
// ログインページ（URL: /login?next=...）
// =============================================

import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import PageContainer from "@/components/PageContainer";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { toSafeRedirectPath } from "@/lib/auth/redirectPath";

export default async function LoginPage(props: PageProps<"/login">) {
  const searchParams = await props.searchParams;
  // ログインしたあとに戻るページ（なければトップ）
  const nextPath = toSafeRedirectPath(searchParams.next);

  // すでにログインしていれば、ここにいる必要はない
  const user = await getCurrentUser();
  if (user !== null) {
    redirect(nextPath);
  }

  // 新規登録ページにも、戻るページを引き継ぐ
  const signupUrl = `/signup?${new URLSearchParams({ next: nextPath }).toString()}`;

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold text-slate-900">ログイン</h1>
      <p className="mt-2 text-sm text-slate-600">診断や投稿をするには、ログインしてください。</p>

      <LoginForm nextPath={nextPath} />

      <p className="mt-6 text-sm text-slate-600">
        アカウントがない人は{" "}
        <Link href={signupUrl} className="font-bold text-emerald-700 underline">
          新規登録
        </Link>
      </p>
    </PageContainer>
  );
}
