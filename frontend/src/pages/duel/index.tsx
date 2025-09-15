import { GamePage, GameLobby, GameRender } from "../../shared/game";
import { useDuelLobby } from "../../features/duel-game/model/useDuelLobby";

// DuelLobbyコンポーネントをGameLobbyでラップ
const DuelLobbyWrapper = (props: React.ComponentProps<typeof GameLobby>) => (
	<GameLobby {...props} gameType="duel" useLobbyHook={useDuelLobby} />
);

// DuelRenderコンポーネントをGameRenderでラップ
const DuelRenderWrapper = (props: React.ComponentProps<typeof GameRender>) => (
	<GameRender {...props} gameType="duel" />
);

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
