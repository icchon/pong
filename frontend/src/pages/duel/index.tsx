import { GamePage, GameLobby, GameRender } from "../../shared/game";
import { useDuelLobby } from "../../features/duel-game/model/useDuelLobby";

// DuelLobbyコンポーネントをGameLobbyでラップ
const DuelLobbyWrapper = (
	props: Omit<React.ComponentProps<typeof GameLobby>, "gameType" | "useLobbyHook">
) => <GameLobby {...props} gameType="duel" useLobbyHook={useDuelLobby} />;

// DuelRenderコンポーネントをGameRenderでラップ
const DuelRenderWrapper = (props: React.ComponentProps<typeof GameRender>) => {
	return <GameRender {...props} gameType="duel" />;
};

const Duel = () => {
	return (
		<GamePage
			gameType="duel"
			title="DUEL GAME"
			LobbyComponent={DuelLobbyWrapper}
			RenderComponent={DuelRenderWrapper}
		/>
	);
};

export default Duel;
