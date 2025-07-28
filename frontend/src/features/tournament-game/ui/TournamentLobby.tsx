import React from "react";
import { GameConfig } from "../../../shared/ui/GameConfig";
import { AuthContext } from "../../../app/index";
import { Title } from "../../../shared/ui/Title";

interface TournamentLobbyProps {
    setRenderState: (state: "lobby" | "playing") => void; // 親コンポーネントの状態を更新する関数
}

export const TournamentLobby: React.FC<TournamentLobbyProps> = ({ setRenderState }) => {
    const auth = React.useContext(AuthContext);
    const handleStartGameClick = () => {
        // wsでゲーム開始の通知
        console.log("ゲーム開始ボタンがクリックされました");
        // 例: 親コンポーネントのレンダリング状態を更新
        setRenderState("playing"); // ここで適切な状態を渡してください
    };

    // wsで受け取ったプレイヤーリストを表示する関数
    const playerList = () => {
        const players = Array.from({ length: 8 }, (_, i) => {
            // 最初のプレイヤーはログインユーザーのニックネーム、それ以外は空欄
            const dummyUsers = ["いっちょん", "ゆった", "きたごうです", "oshuhei", "シュッ"];
            const nickname = i === 0 ? auth?.user?.nickname : dummyUsers[i - 1] || "";
            
            return (
                <div className="player-item bg-gray-200 m-2" key={i}>
                    <input type="text" value={nickname} readOnly />
                </div>
            );
        });
        return <>{players}</>;
    };


    return (
        <>
            <Title text="超越Pong" />
            <div className="bg-green-200 flex flex-col md:flex-row justify-center items-center h-full p-4">
                {/* 左側: 対戦カード */}
                <div className="flex-1 flex flex-col items-center justify-center p-4 rounded-lg shadow-lg m-2">
                    { playerList() }
                </div>

                {/* 右側: ボール速度選択とゲーム開始ボタン */}
                <div className="flex-1 flex flex-col items-center justify-center p-4  m-2">
                    <GameConfig />
                    <button
                        className="mt-8 px-8 py-4 bg-green-600 text-white text-xl font-bold rounded-lg shadow-md hover:bg-green-700 transition duration-300"
                        onClick={handleStartGameClick}
                    >
                        ゲーム開始
                    </button>
                </div>
            </div>
        </>
    );
};
