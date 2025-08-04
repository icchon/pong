import { useTournamentJoinPopup } from "../model/useTournamentJoinPopup";
import { TournamentJoinPopup } from "./TournamentJoinPopup";


type TournamentJoinPopupFeatureProps = {
    onClose: () => void;
};

export const TournamentJoinPopupFeature = ({ onClose }: TournamentJoinPopupFeatureProps) => {
    const { handleJoinMatch, handleCreateMatch } = useTournamentJoinPopup({ onClose });

    return (
        console.log("TournamentJoinPopupFeature rendered"),
        <TournamentJoinPopup
            onJoinMatch={handleJoinMatch}
            onCreateMatch={handleCreateMatch}
            onClose={onClose}
        />
    );
};
