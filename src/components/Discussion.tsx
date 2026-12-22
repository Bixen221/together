"use client";
/**
 * Discussion du salon : messages, émojis, stickers et réponses à un message.
 * Chaque message voyage dans le chat LiveKit sous forme de JSON (voir `encoder` / `decoder`).
 */
import * as React from "react";
import { useChat, useLayoutContext, ChatToggle, ChatCloseIcon } from "@livekit/components-react";
import type { ReceivedChatMessage } from "@livekit/components-core";

type Reponse = { id: string; de: string; extrait: string };
type Contenu = { type: "texte" | "sticker"; texte: string; reponse?: Reponse };

const EMOJIS = [
  "😀", "😂", "🥲", "😊", "😍", "🤩", "😎", "🤔", "😅", "😮", "😢", "😡",
  "👍", "👎", "👏", "🙏", "🙌", "👋", "💪", "🤝", "✌️", "👌", "🫶", "❤️",
  "🔥", "🎉", "✨", "💯", "✅", "❌", "❓", "💡", "📚", "🗣️", "🌍", "☕",
];

// Stickers : de grands émojis et des petites phrases utiles quand on pratique une langue.
const STICKERS: { texte: string; fond?: string }[] = [
  { texte: "👋" }, { texte: "🎉" }, { texte: "😂" }, { texte: "👏" }, { texte: "🔥" }, { texte: "❤️" }, { texte: "🤯" }, { texte: "🙏" },
  { texte: "Bonjour !", fond: "#2f5bea" },
  { texte: "Hello!", fond: "#d93f3f" },
  { texte: "¡Hola!", fond: "#e8a317" },
  { texte: "Nanga def ?", fond: "#c2571a" },
  { texte: "Merci !", fond: "#1e8a4c" },
  { texte: "Bravo !", fond: "#7a4fd1" },
  { texte: "Tu peux répéter ?", fond: "#3c6e9f" },
  { texte: "Plus lentement 🙏", fond: "#8f2d56" },
  { texte: "Je n'ai pas compris", fond: "#3a3a3a" },
  { texte: "Comment on dit… ?", fond: "#0f9d8a" },
];

function encoder(c: Contenu) {
  return JSON.stringify({ together: 1, ...c });
}

function decoder(message: string): Contenu {
  try {
    const m = JSON.parse(message);
    if (m && m.together === 1 && typeof m.texte === "string") {
      return { type: m.type === "sticker" ? "sticker" : "texte", texte: m.texte, reponse: m.reponse };
    }
  } catch {
    /* message texte brut */
  }
  return { type: "texte", texte: message };
}

const estEmojiSeul = (t: string) => /^\p{Extended_Pictographic}(\uFE0F|\u200D\p{Extended_Pictographic})*$/u.test(t.trim());

function heure(ts: number) {
  return new Date(ts).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function IconeRepondre() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Sticker({ texte, grand }: { texte: string; grand?: boolean }) {
  const s = STICKERS.find((x) => x.texte === texte);
  if (!s?.fond) return <span className={grand ? "text-6xl leading-none" : "text-3xl leading-none"}>{texte}</span>;
  return (
    <span
      className={`inline-block -rotate-2 rounded-2xl font-titres font-bold text-white shadow-lg ${grand ? "px-4 py-3 text-xl" : "px-2 py-1.5 text-sm"}`}
      style={{ background: s.fond }}
    >
      {texte}
    </span>
  );
}

function Message({
  msg,
  contenu,
  suite,
  onRepondre,
  onAllerA,
}: {
  msg: ReceivedChatMessage;
  contenu: Contenu;
  suite: boolean;
  onRepondre: () => void;
  onAllerA: (id: string) => void;
}) {
  const moi = !!msg.from?.isLocal;
  const nom = msg.from?.name || "Invité";
  const grandEmoji = contenu.type === "texte" && estEmojiSeul(contenu.texte);
  return (
    <li id={`msg-${msg.id}`} className={`group flex flex-col ${moi ? "items-end" : "items-start"} ${suite ? "mt-0.5" : "mt-3"}`}>
      {!suite && (
        <span className="mb-1 px-1 text-xs text-white/50">
          {moi ? "Vous" : nom} · {heure(msg.timestamp)}
        </span>
      )}
      <div className={`flex max-w-[85%] items-end gap-1 ${moi ? "flex-row-reverse" : ""}`}>
        <div
          className={
            contenu.type === "sticker" || grandEmoji
              ? "py-1"
              : `rounded-2xl px-3 py-2 text-[15px] leading-snug ${moi ? "rounded-br-md bg-accent text-white" : "rounded-bl-md bg-white/10 text-white"}`
          }
        >
          {contenu.reponse && (
            <button
              type="button"
              onClick={() => onAllerA(contenu.reponse!.id)}
              className={`mb-1.5 block w-full rounded-lg border-l-2 px-2 py-1 text-left text-xs ${
                moi && contenu.type === "texte" && !grandEmoji ? "border-white/70 bg-black/15" : "border-accent-clair bg-white/10"
              }`}
            >
              <span className="block font-semibold">{contenu.reponse.de}</span>
              <span className="line-clamp-2 opacity-80">{contenu.reponse.extrait}</span>
            </button>
          )}
          {contenu.type === "sticker" ? (
            <Sticker texte={contenu.texte} grand />
          ) : grandEmoji ? (
            <span className="text-5xl leading-none">{contenu.texte}</span>
          ) : (
            <span className="whitespace-pre-wrap break-words">{contenu.texte}</span>
          )}
        </div>
        <button
          type="button"
          onClick={onRepondre}
          aria-label={`Répondre à ${nom}`}
          className="mb-1 grid size-7 shrink-0 place-items-center rounded-full text-white/40 transition hover:bg-white/10 hover:text-white sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
        >
          <IconeRepondre />
        </button>
      </div>
    </li>
  );
}

export function Discussion({ visible }: { visible: boolean }) {
  const { chatMessages, send, isSending } = useChat();
  const liste = React.useRef<HTMLUListElement>(null);
  const champ = React.useRef<HTMLInputElement>(null);
  const { widget } = useLayoutContext();
  const dernierLu = React.useRef(0);
  const [texte, setTexte] = React.useState("");
  const [reponse, setReponse] = React.useState<Reponse | null>(null);
  const [panneau, setPanneau] = React.useState<null | "emojis" | "stickers">(null);

  const messages = React.useMemo(() => chatMessages.map((m) => ({ msg: m, contenu: decoder(m.message) })), [chatMessages]);

  React.useEffect(() => {
    liste.current?.scrollTo({ top: liste.current.scrollHeight, behavior: "smooth" });
  }, [chatMessages]);

  // Compteur de messages non lus sur le bouton « Discussion ».
  React.useEffect(() => {
    if (chatMessages.length === 0) return;
    const dernier = chatMessages[chatMessages.length - 1].timestamp;
    if (widget.state?.showChat) {
      dernierLu.current = dernier;
      return;
    }
    const nonLus = chatMessages.filter((m) => m.timestamp > dernierLu.current).length;
    if (nonLus > 0 && widget.state?.unreadMessages !== nonLus) {
      widget.dispatch?.({ msg: "unread_msg", count: nonLus });
    }
  }, [chatMessages, widget]);

  async function envoyer(c: Omit<Contenu, "reponse">) {
    await send(encoder({ ...c, ...(reponse ? { reponse } : {}) }));
    setReponse(null);
  }

  async function surEnvoi(e: React.FormEvent) {
    e.preventDefault();
    const t = texte.trim();
    if (!t) return;
    setTexte("");
    setPanneau(null);
    await envoyer({ type: "texte", texte: t.slice(0, 1000) });
    champ.current?.focus();
  }

  function ajouterEmoji(emoji: string) {
    const el = champ.current;
    const debut = el?.selectionStart ?? texte.length;
    const fin = el?.selectionEnd ?? texte.length;
    setTexte(texte.slice(0, debut) + emoji + texte.slice(fin));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(debut + emoji.length, debut + emoji.length);
    });
  }

  function repondreA(msg: ReceivedChatMessage, contenu: Contenu) {
    setReponse({
      id: msg.id,
      de: msg.from?.isLocal ? "Vous" : msg.from?.name || "Invité",
      extrait: (contenu.type === "sticker" ? `Sticker ${contenu.texte}` : contenu.texte).slice(0, 120),
    });
    champ.current?.focus();
  }

  function allerA(id: string) {
    const el = document.getElementById(`msg-${id}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.animate([{ backgroundColor: "rgb(111 168 230 / 0.35)" }, { backgroundColor: "transparent" }], { duration: 1200 });
  }

  return (
    <div className="lk-chat discussion" style={{ display: visible ? "flex" : "none" }}>
      <div className="lk-chat-header">
        Discussion
        <ChatToggle className="lk-close-button" aria-label="Fermer la discussion">
          <ChatCloseIcon />
        </ChatToggle>
      </div>

      <ul ref={liste} className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {messages.length === 0 && (
          <li className="mt-6 px-4 text-center text-sm text-white/50">
            Dites bonjour 👋 Les messages sont visibles par tout le salon et disparaissent à la fermeture.
          </li>
        )}
        {messages.map(({ msg, contenu }, i) => {
          const prec = messages[i - 1]?.msg;
          const suite = !!prec && prec.from?.identity === msg.from?.identity && msg.timestamp - prec.timestamp < 60_000;
          return (
            <Message
              key={msg.id ?? i}
              msg={msg}
              contenu={contenu}
              suite={suite}
              onRepondre={() => repondreA(msg, contenu)}
              onAllerA={allerA}
            />
          );
        })}
      </ul>

      {panneau && (
        <div className="max-h-48 overflow-y-auto border-t border-white/10 bg-black/30 p-2">
          {panneau === "emojis" ? (
            <div className="grid grid-cols-8 gap-1">
              {EMOJIS.map((e) => (
                <button key={e} type="button" onClick={() => ajouterEmoji(e)} className="rounded-lg p-1.5 text-2xl hover:bg-white/10">
                  {e}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {STICKERS.map((s) => (
                <button
                  key={s.texte}
                  type="button"
                  disabled={isSending}
                  onClick={() => {
                    setPanneau(null);
                    envoyer({ type: "sticker", texte: s.texte });
                  }}
                  className="rounded-xl p-1.5 transition hover:scale-105 hover:bg-white/10"
                >
                  <Sticker texte={s.texte} />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {reponse && (
        <div className="flex items-center gap-2 border-t border-white/10 bg-black/30 px-3 py-2 text-xs text-white">
          <IconeRepondre />
          <div className="min-w-0 flex-1 border-l-2 border-accent-clair pl-2">
            <span className="font-semibold">Réponse à {reponse.de}</span>
            <span className="block truncate opacity-70">{reponse.extrait}</span>
          </div>
          <button type="button" onClick={() => setReponse(null)} aria-label="Annuler la réponse" className="rounded-full px-2 py-1 text-lg leading-none hover:bg-white/10">
            ×
          </button>
        </div>
      )}

      <form onSubmit={surEnvoi} className="flex items-center gap-1 border-t border-white/10 p-2">
        <button
          type="button"
          onClick={() => setPanneau(panneau === "emojis" ? null : "emojis")}
          aria-pressed={panneau === "emojis"}
          aria-label="Émojis"
          className={`grid size-10 shrink-0 place-items-center rounded-full text-xl hover:bg-white/10 ${panneau === "emojis" ? "bg-white/15" : ""}`}
        >
          😊
        </button>
        <button
          type="button"
          onClick={() => setPanneau(panneau === "stickers" ? null : "stickers")}
          aria-pressed={panneau === "stickers"}
          aria-label="Stickers"
          className={`grid size-10 shrink-0 place-items-center rounded-full hover:bg-white/10 ${panneau === "stickers" ? "bg-white/15" : ""}`}
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-5 text-white" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h9.5L21 14.5V5a2 2 0 0 0-2-2h-3.5ZM14 21v-5a2 2 0 0 1 2-2h5" strokeLinejoin="round" />
            <path d="M8 10h.01M14 10h.01M8.5 14.5a4 4 0 0 0 4 0" strokeLinecap="round" />
          </svg>
        </button>
        <input
          ref={champ}
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-2.5 text-[15px] text-white outline-none placeholder:text-white/40 focus:bg-white/15"
          placeholder={reponse ? `Répondre à ${reponse.de}…` : "Écrire un message…"}
          maxLength={1000}
          enterKeyHint="send"
          onKeyDown={(e) => e.stopPropagation()}
          onKeyUp={(e) => e.stopPropagation()}
        />
        <button
          type="submit"
          disabled={isSending || !texte.trim()}
          aria-label="Envoyer"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-white transition hover:bg-accent-fonce disabled:opacity-40"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </form>
    </div>
  );
}
