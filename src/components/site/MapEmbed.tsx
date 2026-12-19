"use client";
import { useState } from "react";
export default function MapEmbed({ query, title, loadLabel }: { query: string; title: string; loadLabel: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="map-wrap">
      {show ? (
        <iframe title={title} src={`https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      ) : (
        <button onClick={() => setShow(true)} className="btn btn-ghost" style={{ width: "100%", height: "100%", borderRadius: 0 }}>🗺️ {loadLabel}</button>
      )}
    </div>
  );
}
