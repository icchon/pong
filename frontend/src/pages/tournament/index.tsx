import { GamePage, GameRender } from "../../shared/game";
import { TournamentLobby } from "../../features/tournament-game/ui/TournamentLobby";

// Tournament Lobby Wrapper - TournamentLobbyを使用
const TournamentLobbyWrapper = (props: any) => (
	<TournamentLobby {...props} />
);

// Tournament Render Wrapper - GameRenderでラップ  
const TournamentRenderWrapper = (props: any) => (
	<GameRender {...props} gameType="tournament" />
);

const Tournament = () => {
	return (
		<GamePage
			gameType="tournament"
			title="TOURNAMENT PONG"
			LobbyComponent={TournamentLobbyWrapper}
			RenderComponent={TournamentRenderWrapper}
		/>
	);
};

export default Tournament;