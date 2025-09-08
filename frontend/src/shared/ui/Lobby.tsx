import type { PlayersStatusData } from "../../../../shared/types/room";
import { NameDisplay } from "../../entities/user/ui/NameDisplay";
import { Title } from "../../shared/ui/Title";
import { GameConfig } from "./GameConfig";

type LobbyProps = {
    playersInfo: PlayersStatusData;
    handleStartGameClick: () => void;
}

export const Lobby = ({ playersInfo, handleStartGameClick }: LobbyProps) => {
    return (
        <>
            <Title text="Pong" />
            <div className="flex flex-col border-1 rounded-md md:flex-row justify-center items-center p-4">
                {/* 左側: 対戦カード */}
                <div className="flex-1 flex flex-col items-center justify-center p-4 rounded-lg shadow-lg m-2">
                    {playersInfo.players.map((player) => (
                        <div className="player-item" key={player.id}>
                            <NameDisplay name={player.name} />
                        </div>
                    ))}
                </div>

                {/* 右側: ボール速度選択とゲーム開始ボタン */}
                <div className="flex-1 flex flex-col items-center justify-center p-4  m-2">
                    <GameConfig />
                    <button
                        className="mt-8 px-8 py-4 border-1 rounded-lg shadow-md hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)] text-xl font-bold"
                        onClick={handleStartGameClick}
                    >
                        ゲーム開始
                    </button>
                </div>
            </div>
        </>
    )
}