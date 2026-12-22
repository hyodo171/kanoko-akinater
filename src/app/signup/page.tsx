// =============================================
// 新規登録ページ（URL: /signup?next=...）
// =============================================

import Link from "next/link";
import { redirect } from "next/navigation";
import PageContainer from "@/components/PageContainer";
import SignupForm from "@/components/SignupForm";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { toSafeRedirectPath } from "@/lib/auth/redirectPath";

export default async function SignupPage(props: PageProps<"/signup">) {
  const searchParams = await props.searchParams;
  const nextPath = toSafeRedirectPath(searchParams.next);

  const user = await getCurrentUser();
  if (user !== null) {
    redirect(nextPath);
  }

  const loginUrl = `/login?${new URLSearchParams({ next: nextPath }).toString()}`;

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold text-slate-900">新規登録</h1>
      <p className="mt-2 text-sm text-slate-600">ユーザー名とパスワードを決めてください。</p>

      <SignupForm nextPath={nextPath} />

      <p className="mt-6 text-sm text-slate-600">
        アカウントがある人は{" "}
        <Link href={loginUrl} className="font-bold text-emerald-700 underline">
          ログイン
        </Link>
      </p>
    </PageContainer>
  );
}
