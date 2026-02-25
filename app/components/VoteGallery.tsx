"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const AuthButton = dynamic(() => import("./AuthButton"), { ssr: false });

type Vote = {
  id: string;
  animal: string;
  name: string;
  surname?: string;
  comment: string;
  ts: number;
};

type Animal = { key: string; title: string; img: string };

const FALLBACK_ANIMALS: Animal[] = [
  { key: "cat", title: "Cat", img: "https://picsum.photos/seed/cat/800/600" },
  { key: "dog", title: "Dog", img: "https://picsum.photos/seed/dog/800/600" },
  { key: "pet", title: "Pet", img: "https://picsum.photos/seed/pet/800/600" },
];

const STORAGE_KEY = "votes";

function loadVotes(): Vote[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Vote[];
  } catch (e) {
    return [];
  }
}

function saveVotes(votes: Vote[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(votes));
  } catch (e) {
    // noop
  }
}

export default function VoteGallery() {
  const [votes, setVotes] = useState<Vote[]>([]);
  const [animals, setAnimals] = useState<Animal[]>(FALLBACK_ANIMALS);
  const [imgLoaded, setImgLoaded] = useState<Record<string, boolean>>({});
  const [openFormFor, setOpenFormFor] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [comment, setComment] = useState("");

  useEffect(() => {
    setVotes(loadVotes());
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch("/api/animals");
        if (!res.ok) throw new Error("failed");
        const data = await res.json();
        if (mounted && Array.isArray(data)) setAnimals(data);
      } catch (e) {
        // keep fallback
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  function handleSubmit(animal: string) {
    if (!name.trim()) {
      alert("Please enter your name.");
      return;
    }
    // allow optional surname
    const v: Vote = {
      id: Date.now().toString(),
      animal,
      name: name.trim(),
      surname: surname.trim() || undefined,
      comment: comment.trim(),
      ts: Date.now(),
    };

    const next = [v, ...votes];
    setVotes(next);
    saveVotes(next);
    setName("");
    setSurname("");
    setComment("");
    setOpenFormFor(null);
  }

  function hashStringToHue(s: string) {
    let h = 0;
    for (let i = 0; i < s.length; i++) {
      h = (h << 5) - h + s.charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h) % 360;
  }

  function initialsForVote(v: Vote) {
    const n = v.name || "";
    const s = v.surname || "";
    if (n && s) return `${n[0] || ""}${s[0] || ""}`.toUpperCase();
    const parts = n.split(" ").filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    if (n.length >= 2) return n.slice(0, 2).toUpperCase();
    return (n[0] || "?").toUpperCase();
  }

  function colorForVote(v: Vote) {
    const nameKey = `${v.name || ""} ${v.surname || ""}`.trim();
    const hue = hashStringToHue(nameKey || v.id || "user");
    return `hsl(${hue} 65% 45%)`;
  }

  return (
    <div className="w-full site-container">
      <div className="mb-4 flex justify-end">
        <AuthButton />
      </div>
      <h2 className="mb-4 text-2xl font-semibold">Vote for your favorite</h2>

      <div className="flex w-full gap-4">
        {animals.map((a, i) => {
          const itemKey = a.key ?? `${a.title ?? a.img ?? i}`;
          return (
            <div key={itemKey} className="w-1/3 flex flex-col items-center">
              <div className="card w-full">
                {a.img ? (
                  // image with reserved height to avoid layout shift
                  <img
                    src={a.img}
                    alt={a.title}
                    className={`card-img ${imgLoaded[itemKey] ? "loaded" : ""}`}
                    loading="lazy"
                    onLoad={() => setImgLoaded(s => ({ ...s, [itemKey]: true }))}
                  />
                ) : (
                  <div className="img-placeholder">No image</div>
                )}
                <div className="p-4">
                  <div className="mt-2 w-full flex items-center justify-between">
                    <span className="font-medium">{a.title}</span>
                    <button
                      className="ml-2 btn btn-primary"
                      onClick={() => setOpenFormFor(itemKey)}
                    >
                      Vote
                    </button>
                  </div>

                  {openFormFor === itemKey && (
                    <div className="mt-3 w-full rounded p-3">
                      <div className="flex gap-2">
                        <input
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="First name"
                          className="w-1/2 rounded border px-2 py-1"
                        />
                        <input
                          value={surname}
                          onChange={(e) => setSurname(e.target.value)}
                          placeholder="Surname"
                          className="w-1/2 rounded border px-2 py-1"
                        />
                      </div>
                      <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="A short comment"
                        className="mt-2 w-full rounded border px-2 py-1"
                        rows={2}
                      />
                      <div className="mt-2 flex gap-2">
                        <button
                          className="btn btn-primary"
                          onClick={() => handleSubmit(itemKey)}
                        >
                          Submit
                        </button>
                        <button
                          className="btn btn-secondary"
                          onClick={() => setOpenFormFor(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 w-full">
        <h3 className="mb-2 text-lg font-semibold">Recent votes</h3>
        {votes.length === 0 && <p className="text-sm text-zinc-600">No votes yet.</p>}
        <ul className="mt-2 space-y-3 votes-list">
          {votes.map((v) => {
            const initials = initialsForVote(v);
            const color = colorForVote(v);
            const fullname = `${v.name || ""}${v.surname ? ` ${v.surname}` : ""}`.trim();
            return (
              <li key={v.id} className="vote-item rounded p-3 bg-white/60 backdrop-blur-sm">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="vote-avatar" style={{ background: color }}>{initials}</div>
                    <div>
                      <div className="vote-name">{fullname || v.name}</div>
                      <div className="vote-meta">Voted: {v.animal}</div>
                    </div>
                  </div>
                  <div className="text-xs vote-meta">{new Date(v.ts).toLocaleString()}</div>
                </div>
                <p className="vote-comment">{v.comment}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
