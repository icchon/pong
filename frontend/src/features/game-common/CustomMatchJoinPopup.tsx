import { useState } from "react";
import { Popup } from "../../components/organisms/Popup";

type CustomMatchJoinPopupProps = {
    onClose: () => void;
};

export function CustomMatchJoinPopup({ onClose }: CustomMatchJoinPopupProps) {
    const [matchId, setMatchId] = useState("");

    return (
        <Popup
            title="カスタムマッチ参加"
            message="マッチIDを入力してください。"
            onClose={onClose}
            buttons={[
                {
                    label: "参加",
                    onClick: () => {
                        console.log("Joining custom match with ID:", matchId);
                    },
                },
            ]}
        >
            <input
                type="text"
                value={matchId}
                onChange={(e) => setMatchId(e.target.value)}
                placeholder="マッチIDを入力"
                className="border p-2 rounded w-full mb-4"
            />
        </Popup>
    );
}
