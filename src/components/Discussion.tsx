"use client";
/**
 * Discussion du salon : messages et réponses à un message.
 * On écrit avec le clavier de l'appareil, qui a déjà ses émojis. Pour répondre : toucher un message ou
 * le glisser vers la droite sur écran tactile, cliquer sur la flèche sur ordinateur.
 * Chaque message voyage dans le chat LiveKit sous forme de JSON (voir `encoder` / `decoder`).
 */
import * as React from "react";
import { useChat, useLayoutContext, ChatToggle, ChatCloseIcon } from "@livekit/components-react";
import type { ReceivedChatMessage } from "@livekit/components-core";

type Reponse = { id: string; de: string; extrait: string };
type Contenu = { texte: string; reponse?: Reponse };

// Glissement d'un message vers la droite, en pixels.
const GLISSE_SEUIL = 56; // au-delà, relâcher déclenche la réponse
const GLISSE_MAX = 72;

function encoder(c: Contenu) {
  return JSON.stringify({ together: 1, ...c });
}

function decoder(message: string): Contenu {
  try {
    const m = JSON.parse(message);
    if (m && m.together === 1 && typeof m.texte === "string") {
      return { texte: m.texte, reponse: m.reponse };
    }
  } catch {
    /* message texte brut */
  }
  return { texte: message };
}

// Un émoji seul s'affiche en grand, y compris les drapeaux et les teintes de peau du clavier.
const estEmojiSeul = (t: string) =>
  /^(\p{Regional_Indicator}{2}|\p{Extended_Pictographic}[\uFE0F\p{Emoji_Modifier}]*(\u200D\p{Extended_Pictographic}[\uFE0F\p{Emoji_Modifier}]*)*)$/u.test(t.trim());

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

/** Glisser un message vers la droite pour y répondre. Le défilement vertical reste au navigateur. */
function useGlisser(onGlisse: () => void) {
  const depart = React.useRef<{ x: number; y: number; actif: boolean } | null>(null);
  const [decalage, setDecalage] = React.useState(0);

  function finir() {
    depart.current = null;
    setDecalage(0);
  }

  return {
    decalage,
    gestes: {
      onTouchStart(e: React.TouchEvent) {
        const t = e.touches[0];
        if (e.touches.length > 1) finir();
        else depart.current = { x: t.clientX, y: t.clientY, actif: false };
      },
      onTouchMove(e: React.TouchEvent) {
        const d = depart.current;
        if (!d) return;
        const dx = e.touches[0].clientX - d.x;
        const dy = e.touches[0].clientY - d.y;
        if (!d.actif) {
          if (Math.hypot(dx, dy) < 8) return;
          if (dx <= Math.abs(dy)) {
            depart.current = null;
            return;
          }
          d.actif = true;
        }
        const suivant = Math.min(Math.max(dx, 0), GLISSE_MAX);
        if (decalage < GLISSE_SEUIL && suivant >= GLISSE_SEUIL) navigator.vibrate?.(10);
        setDecalage(suivant);
      },
      onTouchEnd(e: React.TouchEvent) {
        const d = depart.current;
        const atteint = !!d?.actif && e.changedTouches[0].clientX - d.x >= GLISSE_SEUIL;
        finir();
        if (atteint) onGlisse();
      },
      onTouchCancel: finir,
    },
  };
}

function Message({
  msg,
  contenu,
  suite,
  onRepondre,
  onGlisse,
  onAllerA,
}: {
  msg: ReceivedChatMessage;
  contenu: Contenu;
  suite: boolean;
  onRepondre: () => void;
  onGlisse: () => void;
  onAllerA: (id: string) => void;
}) {
  const moi = !!msg.from?.isLocal;
  const nom = msg.from?.name || "Invité";
  const grandEmoji = estEmojiSeul(contenu.texte);
  const { decalage, gestes } = useGlisser(onGlisse);

  // Sur écran tactile, toucher la bulle suffit pour répondre. À la souris, le clic reste libre pour sélectionner du texte.
  function toucher(e: React.MouseEvent) {
    if ((e.target as Element).closest("button")) return; // la citation mène au message d'origine
    if (!window.matchMedia("(pointer: coarse)").matches || !(getSelection()?.isCollapsed ?? true)) return;
    onRepondre();
  }
  return (
    <li
      id={`msg-${msg.id}`}
      {...gestes}
      className={`group relative flex touch-pan-y touch-pinch-zoom flex-col ${moi ? "items-end" : "items-start"} ${suite ? "mt-0.5" : "mt-3"}`}
    >
      {!suite && (
        <span className="mb-1 px-1 text-xs text-white/50">
          {moi ? "Vous" : nom} · {heure(msg.timestamp)}
        </span>
      )}
      {decalage > 0 && (
        <span
          aria-hidden
          className={`absolute bottom-1 left-0 grid size-8 place-items-center rounded-full text-white ${decalage >= GLISSE_SEUIL ? "bg-accent" : "bg-white/10"}`}
          style={{ opacity: decalage / GLISSE_SEUIL }}
        >
          <IconeRepondre />
        </span>
      )}
      <div
        className={`flex max-w-[85%] items-end gap-1 ${moi ? "flex-row-reverse" : ""} ${decalage ? "" : "transition-transform"}`}
        style={decalage ? { transform: `translateX(${decalage}px)` } : undefined}
      >
        <div
          onClick={toucher}
          className={
            grandEmoji
              ? "py-1"
              : `rounded-2xl px-3 py-2 text-[15px] leading-snug ${moi ? "rounded-br-md bg-accent text-white" : "rounded-bl-md bg-white/10 text-white"}`
          }
        >
          {contenu.reponse && (
            <button
              type="button"
              onClick={() => onAllerA(contenu.reponse!.id)}
              className={`mb-1.5 block w-full rounded-lg border-l-2 px-2 py-1 text-left text-xs ${
                moi && !grandEmoji ? "border-white/70 bg-black/15" : "border-accent-clair bg-white/10"
              }`}
            >
              <span className="block font-semibold">{contenu.reponse.de}</span>
              <span className="line-clamp-2 opacity-80">{contenu.reponse.extrait}</span>
            </button>
          )}
          {grandEmoji ? (
            <span className="text-5xl leading-none">{contenu.texte}</span>
          ) : (
            <span className="whitespace-pre-wrap break-words">{contenu.texte}</span>
          )}
        </div>
        <button
          type="button"
          onClick={onRepondre}
          aria-label={`Répondre à ${nom}`}
          title="Répondre"
          className="mb-1 grid size-7 shrink-0 place-items-center rounded-full text-white/40 transition hover:bg-white/10 hover:text-white pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-visible:opacity-100"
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

  async function surEnvoi(e: React.FormEvent) {
    e.preventDefault();
    const t = texte.trim();
    if (!t) return;
    setTexte("");
    setReponse(null);
    champ.current?.focus(); // le clavier reste ouvert pour le message suivant
    await send(encoder({ texte: t.slice(0, 1000), ...(reponse ? { reponse } : {}) }));
  }

  function repondreA(msg: ReceivedChatMessage, contenu: Contenu) {
    setReponse({
      id: msg.id,
      de: msg.from?.name || "Invité",
      extrait: contenu.texte.slice(0, 120),
    });
    champ.current?.focus();
  }

  /**
   * Safari sur iPhone n'ouvre le clavier que pour un focus donné pendant un vrai toucher (`click`), pas à la fin
   * d'un glissement. Si le clavier n'est pas venu, on retire le focus : toucher le champ l'ouvrira normalement.
   */
  function repondreParGlissement(msg: ReceivedChatMessage, contenu: Contenu) {
    const dejaActif = document.activeElement === champ.current;
    const hauteur = window.visualViewport?.height;
    repondreA(msg, contenu);
    if (dejaActif || !hauteur) return;
    setTimeout(() => {
      if ((window.visualViewport?.height ?? 0) > hauteur - 100) champ.current?.blur();
    }, 800);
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

      <ul ref={liste} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 pb-3">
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
              onGlisse={() => repondreParGlissement(msg, contenu)}
              onAllerA={allerA}
            />
          );
        })}
      </ul>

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
        <input
          ref={champ}
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-2 text-base text-white outline-none placeholder:text-white/40 focus:bg-white/15"
          placeholder={reponse ? `Répondre à ${reponse.de}…` : "Écrire un message…"}
          maxLength={1000}
          autoComplete="off"
          enterKeyHint="send"
          onKeyDown={(e) => e.stopPropagation()}
          onKeyUp={(e) => e.stopPropagation()}
        />
        <button
          type="submit"
          onMouseDown={(e) => e.preventDefault()} // sinon le champ perd le focus et le clavier se ferme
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
