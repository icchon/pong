import { Popup } from "../../../shared/ui/Popup";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CustomMatchPopup } from "../../../shared/ui/CustomMatchPopup";

type TournamentJoinPopupProps = {
	onClose: () => void;
};

export function TournamentJoinPopup({ onClose }: TournamentJoinPopupProps) {
	const navigate = useNavigate();
    const [duelPopupType, setDuelPopupType] = useState<
            "customMatch" | "customMatchJoin" | null >("customMatch");

    const handleDuelCustomMatchJoin = () => {
        //TODO: カスタムマッチ参加のポップアップ
        // ハンドリング ws接続
        console.log("Joining tournament custom match...");
        setDuelPopupType("customMatchJoin");
		// navigate("/duel");
	};

    const handleDuelCustomMatchCreate = () => {
        //TODO: ws接続 ownerとしてマッチ参加
        // ハンドリング
        console.log("Creating tournament custom match...");
        navigate("/tournament");
    };

    const tournamentJoinPopupRender = () => {
        switch (duelPopupType) {
            case "customMatch":
                return (
                    <Popup
                        title="カスタムマッチ"
                        message="マッチに参加するか、新しく作成する"
                        onClose={onClose}
                        buttons={[
                            { label: "マッチ参加", onClick: handleDuelCustomMatchJoin },
                            { label: "マッチ作成", onClick: handleDuelCustomMatchCreate },
                        ]}
                    />
                );
            case "customMatchJoin":
                return (
                    <CustomMatchPopup onClose={onClose} onJoin={handleDuelCustomMatchJoin} onCreate={handleDuelCustomMatchCreate} />
                );
            default:
                return null;
        };
    };

    return (
        <>
            {tournamentJoinPopupRender()}
        </>
	);
};
