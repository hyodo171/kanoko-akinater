// =============================================
// テーマキャラクターの立ち絵
// ホームと質問ページの両方で使うので、部品として1つにまとめている。
// 大きさや置く場所は、使う側から className で指定する。
// =============================================

import Image from "next/image";

// 画像を import で読み込むと、Next.js が画像の幅と高さを自動で調べてくれる。
// そのおかげで、画像の読み込みが終わる前から場所が確保され、画面がガタッとずれない。
import characterImage from "@/assets/character.png";

type Props = {
  className?: string; // 大きさや位置の指定（? は「渡さなくてもよい」という意味）
};

export default function Character({ className }: Props) {
  // alt="" は「飾りの画像です」という意味。
  // 画面の読み上げソフトは、この画像を読み飛ばしてくれる。
  //
  // sizes は「この画像が画面に何px くらいの幅で表示されるか」をブラウザに伝える指定。
  // これを書くと、Next.js が用意した何種類かの大きさの中から、ちょうどいいものを選んでくれる。
  // 書かないと、必要以上に大きな画像が送られて、表示が遅くなる。
  //   - 画面の幅が1024px以上: 画面の幅の24%（ホームの左下）
  //   - それより狭い: 240px くらい（質問ページの左、スマホのホーム）
  return (
    <Image
      src={characterImage}
      alt=""
      sizes="(min-width: 1024px) 24vw, 240px"
      className={className}
    />
  );
}
