// =============================================
// 観光地を地図に表示する部品
// 地図ライブラリ「Leaflet」と、地図画像「OpenStreetMap」を使う（どちらも無料）。
// =============================================

"use client";

import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { RankedSpot } from "@/lib/recommend";

type Props = {
  results: RankedSpot[]; // 地図に表示する結果（点数の高い順）
  selectedId: string | null; // 選ばれている観光地の id
  onSelect: (id: string) => void; // ピンがクリックされたときに呼ぶ関数
};

// 順位の数字が入った丸いピンを作る
function createRankIcon(rank: number): L.DivIcon {
  let color = "#047857"; // 緑
  if (rank === 1) {
    color = "#b45309"; // 1位だけオレンジ
  }

  return L.divIcon({
    className: "",
    html: `<div style="
      display: flex; align-items: center; justify-content: center;
      width: 32px; height: 32px; border-radius: 9999px;
      background: ${color}; color: #fff; font-weight: 700; font-size: 14px;
      border: 3px solid #fff; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
    ">${rank}</div>`,
    iconSize: [32, 32], // ピンの大きさ
    iconAnchor: [16, 16], // ピンのどこを地図上の位置に合わせるか（中心）
  });
}

export default function SpotMap({ results, selectedId, onSelect }: Props) {
  // 地図を描く <div> 要素
  const containerRef = useRef<HTMLDivElement>(null);
  // 作った地図
  const mapRef = useRef<L.Map | null>(null);
  // 作ったピン。{ "kyoto": 京都のピン, ... } のように id で探せるようにする
  const markersRef = useRef<Record<string, L.Marker>>({});

  // ---------- ① 地図とピンを作る ----------
  useEffect(() => {
    const container = containerRef.current;
    if (container === null) {
      return;
    }

    // 地図を作り、OpenStreetMap の地図画像を敷く
    // scrollWheelZoom: false … マウスのホイールで地図を拡大・縮小しない。
    //   ページを下へ読み進めようとしてホイールを回したとき、地図の上だと地図が縮んでしまうため。
    //   拡大・縮小は、左上の ＋ − ボタンか、スマホの2本指の操作でできる。
    const map = L.map(container, { scrollWheelZoom: false });
    // 地図画像の住所は、OpenStreetMap がいまおすすめしている tile.openstreetmap.org を使う
    // （以前の a. b. c. で始まる住所は、使わないように案内されている）
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map);

    // 観光地ごとにピンを立てる
    const markers: Record<string, L.Marker> = {};

    for (let i = 0; i < results.length; i++) {
      const spot = results[i].spot;
      const rank = i + 1;

      const marker = L.marker([spot.lat, spot.lng], { icon: createRankIcon(rank) });
      marker.bindPopup(`<strong>${rank}位：${spot.name}</strong><br>${spot.area}`);
      marker.on("click", () => onSelect(spot.id));
      marker.addTo(map);

      markers[spot.id] = marker;
    }

    // すべてのピンが入るように、地図の表示範囲を合わせる
    const positions: [number, number][] = results.map((r) => [r.spot.lat, r.spot.lng]);
    map.fitBounds(positions, { padding: [40, 40] });

    mapRef.current = map;
    markersRef.current = markers;

    // 後片付け：この部品が画面から消えるときに地図を削除する
    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = {};
    };
  }, [results, onSelect]);

  // ---------- ② 選ばれた観光地へ地図を動かす ----------
  useEffect(() => {
    if (selectedId === null) {
      return;
    }

    const map = mapRef.current;
    const marker = markersRef.current[selectedId];
    if (map === null || marker === undefined) {
      return;
    }

    map.flyTo(marker.getLatLng(), 14, { duration: 0.8 }); // なめらかに移動（神奈川県内の近い場所どうしなので大きめに拡大）
    marker.openPopup(); // 吹き出しを開く
  }, [selectedId]);

  return <div ref={containerRef} className="h-full w-full" />;
}
