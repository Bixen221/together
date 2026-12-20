"use client";
/**
 * Version française de VideoConference / ControlBar / Chat de @livekit/components-react,
 * dont les libellés sont codés en anglais. Même structure que les composants d'origine.
 */
import * as React from "react";
import { Track } from "livekit-client";
import { isEqualTrackRef, isTrackReference, type TrackReferenceOrPlaceholder, type WidgetState } from "@livekit/components-core";
import {
  CarouselLayout,
  ChatCloseIcon,
  ChatEntry,
  ChatIcon,
  ChatToggle,
  ConnectionStateToast,
  DisconnectButton,
  FocusLayout,
  FocusLayoutContainer,
  GridLayout,
  LayoutContextProvider,
  LeaveIcon,
  MediaDeviceMenu,
  ParticipantTile,
  RoomAudioRenderer,
  StartMediaButton,
  TrackToggle,
  useChat,
  useCreateLayoutContext,
  useLayoutContext,
  useLocalParticipantPermissions,
  usePersistentUserChoices,
  usePinnedTracks,
  useTracks,
} from "@livekit/components-react";

function useEcranEtroit(largeur: number) {
  return React.useSyncExternalStore(
    (rappel) => {
      const mq = window.matchMedia(`(max-width: ${largeur}px)`);
      mq.addEventListener("change", rappel);
      return () => mq.removeEventListener("change", rappel);
    },
    () => window.matchMedia(`(max-width: ${largeur}px)`).matches,
    () => false,
  );
}

function BarreControles({ chatOuvert }: { chatOuvert: boolean }) {
  const etroit = useEcranEtroit(chatOuvert ? 1000 : 760);
  const texte = !etroit;
  const permissions = useLocalParticipantPermissions();
  const [partage, setPartage] = React.useState(false);
  const { saveAudioInputEnabled, saveVideoInputEnabled, saveAudioInputDeviceId, saveVideoInputDeviceId } =
    usePersistentUserChoices();
  const peutPublier = !!permissions?.canPublish;
  const partageEcranPossible = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia;

  return (
    <div className="lk-control-bar">
      {peutPublier && (
        <>
          <div className="lk-button-group">
            <TrackToggle
              source={Track.Source.Microphone}
              onChange={(actif, parUtilisateur) => parUtilisateur && saveAudioInputEnabled(actif)}
            >
              {texte && "Micro"}
            </TrackToggle>
            <div className="lk-button-group-menu">
              <MediaDeviceMenu kind="audioinput" onActiveDeviceChange={(_k, id) => saveAudioInputDeviceId(id ?? "default")} />
            </div>
          </div>
          <div className="lk-button-group">
            <TrackToggle
              source={Track.Source.Camera}
              onChange={(actif, parUtilisateur) => parUtilisateur && saveVideoInputEnabled(actif)}
            >
              {texte && "Caméra"}
            </TrackToggle>
            <div className="lk-button-group-menu">
              <MediaDeviceMenu kind="videoinput" onActiveDeviceChange={(_k, id) => saveVideoInputDeviceId(id ?? "default")} />
            </div>
          </div>
          {partageEcranPossible && (
            <TrackToggle
              source={Track.Source.ScreenShare}
              captureOptions={{ audio: true, selfBrowserSurface: "include" }}
              onChange={setPartage}
            >
              {texte && (partage ? "Arrêter le partage" : "Partager l'écran")}
            </TrackToggle>
          )}
        </>
      )}
      {permissions?.canPublishData && (
        <ChatToggle>
          <ChatIcon />
          {texte && "Discussion"}
        </ChatToggle>
      )}
      <DisconnectButton>
        <LeaveIcon />
        {texte && "Quitter"}
      </DisconnectButton>
      <StartMediaButton label="Cliquez pour activer le son" />
    </div>
  );
}

function Discussion({ visible }: { visible: boolean }) {
  const { chatMessages, send, isSending } = useChat();
  const liste = React.useRef<HTMLUListElement>(null);
  const champ = React.useRef<HTMLInputElement>(null);
  const { widget } = useLayoutContext();
  const dernierLu = React.useRef(0);

  React.useEffect(() => {
    liste.current?.scrollTo({ top: liste.current.scrollHeight });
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

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    const valeur = champ.current?.value.trim();
    if (!valeur || !champ.current) return;
    await send(valeur);
    champ.current.value = "";
    champ.current.focus();
  }

  return (
    <div className="lk-chat" style={{ display: visible ? "grid" : "none" }}>
      <div className="lk-chat-header">
        Discussion
        <ChatToggle className="lk-close-button" aria-label="Fermer la discussion">
          <ChatCloseIcon />
        </ChatToggle>
      </div>
      <ul className="lk-list lk-chat-messages" ref={liste}>
        {chatMessages.map((msg, i, tous) => {
          const memeAuteur = i >= 1 && tous[i - 1].from === msg.from;
          const procheDansLeTemps = i >= 1 && msg.timestamp - tous[i - 1].timestamp < 60_000;
          return (
            <ChatEntry
              key={msg.id ?? i}
              entry={msg}
              hideName={memeAuteur}
              hideTimestamp={memeAuteur ? procheDansLeTemps : false}
            />
          );
        })}
      </ul>
      <form className="lk-chat-form" onSubmit={envoyer}>
        <input
          ref={champ}
          className="lk-form-control lk-chat-form-input"
          type="text"
          placeholder="Écrire un message…"
          disabled={isSending}
          onKeyDown={(e) => e.stopPropagation()}
          onKeyUp={(e) => e.stopPropagation()}
        />
        <button type="submit" className="lk-button lk-chat-form-button" disabled={isSending}>
          Envoyer
        </button>
      </form>
    </div>
  );
}

/** Sur grand écran, la discussion est ouverte dès l'arrivée à côté des vidéos. */
function OuvrirDiscussionSurGrandEcran() {
  const { widget } = useLayoutContext();
  React.useEffect(() => {
    if (window.matchMedia("(min-width: 1000px)").matches) widget.dispatch?.({ msg: "show_chat" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

export function Conference() {
  const [etat, setEtat] = React.useState<WidgetState>({ showChat: false, unreadMessages: 0, showSettings: false });
  const dernierPartage = React.useRef<TrackReferenceOrPlaceholder | null>(null);
  const contexte = useCreateLayoutContext();

  const pistes = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { onlySubscribed: false },
  ).filter((p) => p.participant.attributes?.statut !== "attente"); // les personnes en salle d'attente restent invisibles
  const partages = pistes.filter(isTrackReference).filter((p) => p.publication.source === Track.Source.ScreenShare);
  const focus = usePinnedTracks(contexte)?.[0];
  const autres = pistes.filter((p) => !isEqualTrackRef(p, focus));
  const clePartages = partages.map((p) => `${p.publication.trackSid}_${p.publication.isSubscribed}`).join();

  // Un écran partagé passe automatiquement au premier plan, puis on revient à la grille quand il s'arrête.
  React.useEffect(() => {
    if (partages.some((p) => p.publication.isSubscribed) && dernierPartage.current === null) {
      contexte.pin.dispatch?.({ msg: "set_pin", trackReference: partages[0] });
      dernierPartage.current = partages[0];
    } else if (
      dernierPartage.current &&
      !partages.some((p) => p.publication.trackSid === dernierPartage.current?.publication?.trackSid)
    ) {
      contexte.pin.dispatch?.({ msg: "clear_pin" });
      dernierPartage.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clePartages]);

  return (
    <div className="lk-video-conference h-full">
      <LayoutContextProvider value={contexte} onWidgetChange={setEtat}>
        <div className="lk-video-conference-inner">
          {!focus ? (
            <div className="lk-grid-layout-wrapper">
              <GridLayout tracks={pistes}>
                <ParticipantTile />
              </GridLayout>
            </div>
          ) : (
            <div className="lk-focus-layout-wrapper">
              <FocusLayoutContainer>
                <CarouselLayout tracks={autres}>
                  <ParticipantTile />
                </CarouselLayout>
                <FocusLayout trackRef={focus} />
              </FocusLayoutContainer>
            </div>
          )}
          <BarreControles chatOuvert={etat.showChat} />
        </div>
        <Discussion visible={!!etat.showChat} />
        <OuvrirDiscussionSurGrandEcran />
      </LayoutContextProvider>
      <RoomAudioRenderer />
      <ConnectionStateToast />
    </div>
  );
}
