import { Popup } from "../../../shared/ui/Popup";
import { CustomMatchPopup } from"../../../shared/ui/CustomMatchPopup";

type DuelJoinPopupProps = {
    type: "initial" | "random" | "custom";
    onSetPopupType: (type: "initial" | "random" | "custom") => void;
    onJoinMatch: () => void;
    onCreateMatch: () => void;
    onClose: () => void;
};

export const DuelJoinPopup = ({ type, onSetPopupType, onJoinMatch, onCreateMatch, onClose }: DuelJoinPopupProps) => {

    switch (type) {
        case "initial":
                return (
                    <Popup
                        title="Duel"
                        message="ランダムマッチかカスタムマッチを選択してください"
                        onClose={onClose}
                        buttons={[
                            { label: "ランダムマッチ", onClick: () => onSetPopupType("random") },
                            { label: "カスタムマッチ", onClick: () => onSetPopupType("custom") },
                        ]}
                    />
                );
        case "random":
            return (
                <Popup
                    title="ランダムマッチ検索中..."
                    message="マッチが見つかるまでお待ちください。"
                    onClose={onClose}
                    buttons={[{ label: "キャンセル", onClick: onClose }]}
                />
            );
        case "custom":
            return (
                <CustomMatchPopup
                    onClose={onClose}
                    onJoin={onJoinMatch}
                    onCreate={onCreateMatch}
                />
            );
        default:
            return null;
    }
};