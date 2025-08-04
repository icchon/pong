import { useNavigate } from "react-router-dom";

type UseTournamentJoinPopupReturn = {
    handleJoinMatch: () => void;
    handleCreateMatch: () => void;
};

export const useTournamentJoinPopup = ({ onClose }: { onClose: () => void }): UseTournamentJoinPopupReturn => {
    const navigate = useNavigate();

    const handleJoinMatch = () => {
        console.log("Joining match...");
        // TODO: マッチ参加API呼び出し
        navigate("/tournament");
        onClose();
    }

    const handleCreateMatch = () => {
        console.log("Creating match...");
        // TODO: マッチ作成API呼び出し
        navigate("/tournament");
        onClose();
    }

    return {
        handleJoinMatch,
        handleCreateMatch
    };
};