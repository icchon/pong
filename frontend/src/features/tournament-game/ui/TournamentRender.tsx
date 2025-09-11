import { useNavigate } from "react-router-dom";
import { Button } from "../../../shared/ui/Button";
import { useTournamentLobby } from "../model/useTournamentLobby";
import type { TournamentPlayer } from "@pong/shared/types/tournament";

interface TournamentRenderProps {
	roomId?: string;
}

export const TournamentRender = ({ roomId }: TournamentRenderProps = {}) => {
	const navigate = useNavigate();
	const { 
		tournamentPlayers, 
		currentDuel, 
		duelOngoing 
	} = useTournamentLobby(roomId);

	return (
		<div className="flex flex-col items-center justify-center h-screen bg-black text-white p-8">
			<h1 className="text-4xl font-bold mb-8">Tournament Progress</h1>
			
			{/* Current Match Display */}
			{duelOngoing && currentDuel.length === 2 && (
				<div className="mb-8 p-6 bg-gray-800 rounded-lg">
					<h2 className="text-2xl font-semibold mb-4">Current Match</h2>
					<div className="flex items-center justify-center space-x-8">
						<div className="text-center">
							<div className="text-xl font-bold text-blue-400">
								{currentDuel[0].name}
							</div>
							<div className="text-sm text-gray-400">Player 1</div>
						</div>
						<div className="text-3xl font-bold text-yellow-400">VS</div>
						<div className="text-center">
							<div className="text-xl font-bold text-red-400">
								{currentDuel[1].name}
							</div>
							<div className="text-sm text-gray-400">Player 2</div>
						</div>
					</div>
				</div>
			)}

			{/* Tournament Bracket/Players Status */}
			<div className="w-full max-w-4xl">
				<h2 className="text-2xl font-semibold mb-4">Players Status</h2>
				<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
					{tournamentPlayers.map((player: TournamentPlayer) => (
						<div 
							key={player.id} 
							className={`p-4 rounded-lg border-2 ${
								player.eliminated 
									? "bg-red-900 border-red-600 text-red-200" 
									: "bg-green-900 border-green-600 text-green-200"
							}`}
						>
							<div className="font-bold text-lg">{player.name}</div>
							<div className="text-sm">
								Status: {player.eliminated ? "Eliminated" : "Active"}
							</div>
							{player.index !== undefined && (
								<div className="text-xs text-gray-400">
									Position: {player.index + 1}
								</div>
							)}
							
							{/* Match History */}
							{player.history && player.history.length > 0 && (
								<div className="mt-2">
									<div className="text-xs font-semibold">Match History:</div>
									{player.history.slice(-2).map((match: any, matchIndex: number) => (
										<div key={matchIndex} className="text-xs text-gray-300">
											Round {match.round}: vs {match.opponent_name} 
											({match.score === 10 ? "Won" : "Lost"} {match.score}-{10 - match.score})
										</div>
									))}
								</div>
							)}
						</div>
					))}
				</div>
			</div>

			{/* Tournament Status */}
			<div className="mt-8 text-center">
				{!duelOngoing && tournamentPlayers.length > 0 && (
					<div className="text-xl">
						{tournamentPlayers.filter((p: TournamentPlayer) => !p.eliminated).length === 1 ? (
							<div className="text-green-400 font-bold">
								🏆 Tournament Winner: {tournamentPlayers.find((p: TournamentPlayer) => !p.eliminated)?.name}
							</div>
						) : (
							<div className="text-yellow-400">
								Preparing next match...
							</div>
						)}
					</div>
				)}
			</div>

			{/* Navigation */}
			<button 
				className="mt-8 px-8 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold" 
				onClick={() => navigate("/")}
			>
				戻る
			</button>
			<Button text="ホームに戻る" onClick={() => navigate("/home")} />
		</div>
	);
};
