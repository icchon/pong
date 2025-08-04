import { CustomMatchPopup } from"../../../shared/ui/CustomMatchPopup";

type TournamentJoinPopupProps = {
    onJoinMatch: () => void;
    onCreateMatch: () => void;
    onClose: () => void;
};

export const TournamentJoinPopup = ({ onJoinMatch, onCreateMatch, onClose }: TournamentJoinPopupProps) => {
    return (
        <CustomMatchPopup
            onClose={onClose}
            onJoin={onJoinMatch}
            onCreate={onCreateMatch}
        />
    );
};
