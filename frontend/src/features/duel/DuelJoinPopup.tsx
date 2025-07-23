import { Popup } from "../../components/organisms/Popup";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CustomMatchJoinPopup } from "../../features/game-common/CustomMatchJoinPopup"; 

type DuelJoinPopupProps = {
	onClose: () => void;
};

export function DuelJoinPopup({ onClose }: DuelJoinPopupProps) {
	const navigate = useNavigate();
    const [duelPopupType, setDuelPopupType] = useState<
            "initial" | "randomMatch" | "customMatch" | "customMatchJoin" | null >("initial");

    const handleDuelRandomMatchingView = () => {
		setDuelPopupType("randomMatch");
		// TODO: ランダムマッチの処理を実装
        // マッチメイキング
        // ここでWebSocket接続を開始し、マッチングを要求する
		console.log("Starting random duel match...");
        setTimeout(() => {
            // マッチが見つかった場合の処理
            navigate("/duel");
        }, 3000); // 3秒後にマッチが見つかったと仮定
	};

	const handleDuelCustomView = () => {
		setDuelPopupType("customMatch");
	};

    const handleDuelCustomMatchJoin = () => {
        //TODO: カスタムマッチ参加のポップアップ
        // ハンドリング ws接続
        console.log("Joining custom match...");
        setDuelPopupType("customMatchJoin");
		// navigate("/duel");
	};

    const handleDuelCustomMatchCreate = () => {
        //TODO: ws接続 ownerとしてマッチ参加
        // ハンドリング
        console.log("Creating custom match...");
        navigate("/duel");
    };

    const duelJoinPopupRender = () => {
        switch (duelPopupType) {
            case "initial":
                return (
                    <Popup
                        title="Duel"
                        message="ランダムマッチかカスタムマッチを選択してください"
                        onClose={onClose}
                        buttons={[
                            { label: "ランダムマッチ", onClick: handleDuelRandomMatchingView },
                            { label: "カスタムマッチ", onClick: handleDuelCustomView },
				]}
                    />
                );
            case "randomMatch":
                return (
                    <Popup
                        title="ランダムマッチ検索中..."
                        message="マッチが見つかるまでお待ちください。"
                        onClose={onClose}
                        buttons={[]}
                    />
                );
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
                    // こんな感じでpopupをまとめても良いかも
                    <CustomMatchJoinPopup onClose={onClose} />
                );
            default:
                return null;
        };
    };

    return (
        <>
            {duelJoinPopupRender()}
        </>
	);
};
