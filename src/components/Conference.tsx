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
  useCreateLayoutContext,
  useLayoutContext,
  useLocalParticipantPermissions,
  usePersistentUserChoices,
  usePinnedTracks,
  useTracks,
} from "@livekit/components-react";
import { Discussion } from "@/components/Discussion";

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

function BarreControles({ chatOuvert, onQuitter }: { chatOuvert: boolean; onQuitter?: () => void }) {
  const etroit = useEcranEtroit(chatOuvert ? 1280 : 760);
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
      <DisconnectButton onClick={onQuitter}>
        <LeaveIcon />
        {texte && "Quitter"}
      </DisconnectButton>
      <StartMediaButton label="Cliquez pour activer le son" />
    </div>
  );
}

/** La discussion est ouverte dès l'arrivée : à droite des vidéos sur ordinateur, en dessous sur mobile. */
function OuvrirDiscussion() {
  const { widget } = useLayoutContext();
  React.useEffect(() => {
    widget.dispatch?.({ msg: "show_chat" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

/** `onQuitter` est appelé au clic sur « Quitter », pas quand la page se ferme ou se recharge. */
export function Conference({ onQuitter }: { onQuitter?: () => void }) {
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
          <BarreControles chatOuvert={etat.showChat} onQuitter={onQuitter} />
        </div>
        <Discussion visible={!!etat.showChat} />
        <OuvrirDiscussion />
      </LayoutContextProvider>
      <RoomAudioRenderer />
      <ConnectionStateToast />
    </div>
  );
}
