import { useState } from "react";
import { Popup } from "./Popup";
import { TextInput } from "./TextInput";

type CustomMatchPopupProps = {
    onClose: () => void;
    onJoin: (matchId: string) => void;
    onCreate: () => void;
};

export const CustomMatchPopup = ({
    onClose,
    onJoin,
    onCreate,
}: CustomMatchPopupProps) => {
    const [popupType, setPopupType] = useState<"initial" | "inputPending">("initial");
    const [matchId, setMatchId] = useState("");

    const handleJoinClick = () => {
        if (matchId.trim() !== "") {
            onJoin(matchId);
        }
    };

    switch (popupType) {
        case "initial":
            return (
                <Popup
                    title="カスタムマッチ"
                    message="マッチに参加するか、新しく作成します"
                    onClose={onClose}
                    buttons={[
                        { label: "マッチ参加", onClick: () => setPopupType("inputPending") },
                        { label: "マッチ作成", onClick: onCreate }, // Propsで受け取った関数を呼ぶ
                    ]}
                />
            );

        case "inputPending":
            return (
                <Popup
                    title="カスタムマッチ参加"
                    message="マッチIDを入力してください。"
                    onClose={() => setPopupType("initial")}
                    buttons={[
                        { label: "参加", onClick: handleJoinClick },
                    ]}
                >
                    <TextInput
                        value={matchId}
                        onChange={(e) => setMatchId(e.target.value)}
                        placeholder="マッチIDを入力"
                    />
                </Popup>
            );

        default:
            return null;
    }
};