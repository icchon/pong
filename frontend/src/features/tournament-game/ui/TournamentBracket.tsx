import type { TournamentStatusData, TournamentBracketData } from "@pong/shared/types/tournament";

interface TournamentBracketProps {
	bracketData: TournamentBracketData | null;
	statusData: TournamentStatusData | null;
	currentUserId?: number;
	send?: (message: any) => boolean;
	isConnected?: boolean;
	onLeaveRoom?: () => void;
}

interface MatchCardProps {
	match: any;
	isActive?: boolean;
	isCompleted?: boolean;
	roundIndex: number;
	matchIndex: number;
	currentUserId?: number;
}

const MatchCard = ({ match, isActive, isCompleted, roundIndex, matchIndex, currentUserId }: MatchCardProps) => {
	const isCurrentUserInMatch = currentUserId && (
		match.player1?.id === currentUserId.toString() || 
		match.player2?.id === currentUserId.toString()
	);

	return (
		<div 
			className={`
				relative p-4 border-2 rounded-xl min-w-[220px] h-[120px] 
				transition-all duration-500 ease-in-out transform
				${isActive ? 'border-[var(--accent)] bg-gradient-to-br from-[var(--accent)]/20 to-[var(--accent)]/5 scale-105 shadow-lg shadow-[var(--accent)]/30' :
				  isCompleted ? 'border-[var(--secondary)] bg-gradient-to-br from-[var(--secondary)]/15 to-[var(--secondary)]/5' :
				  'border-[var(--primary)]/50 bg-gradient-to-br from-[var(--surface)]/80 to-[var(--background)]/80'}
				${isCurrentUserInMatch ? 'ring-2 ring-[var(--accent)] ring-opacity-50' : ''}
				hover:scale-[1.02] hover:shadow-xl
			`}
			style={{
				animationDelay: `${(roundIndex * 2 + matchIndex) * 100}ms`,
				animation: `fadeInUp 0.6s ease-out both`
			}}
		>
			{/* Active match pulse animation */}
			{isActive && (
				<div className="absolute inset-0 rounded-xl bg-[var(--accent)]/10 animate-pulse"></div>
			)}

			{/* Match content */}
			<div className="relative z-10 h-full flex flex-col justify-between">
				{/* Round info */}
				<div className="text-xs text-[var(--secondary)] font-medium text-center mb-2">
					R{roundIndex + 1} - M{matchIndex + 1}
				</div>

				{/* Players */}
				<div className="flex-1 flex flex-col justify-center space-y-2">
					{/* Player 1 */}
					<div className={`
						flex items-center justify-between p-2 rounded-lg
						${match.winner_id === match.player1?.id ? 
							'bg-gradient-to-r from-[var(--accent)]/30 to-[var(--accent)]/10 border border-[var(--accent)]/50' : 
							'bg-[var(--background)]/50'}
						${match.player1?.id === currentUserId?.toString() ? 'ring-1 ring-[var(--accent)]' : ''}
					`}>
						<span className={`
							text-sm font-semibold orbitron-400
							${match.winner_id === match.player1?.id ? 'text-[var(--accent)]' : 'text-[var(--primary)]'}
						`}>
							{match.player1?.name || "TBD"}
						</span>
						{match.winner_id === match.player1?.id && (
							<div className="text-[var(--accent)] text-xs font-bold animate-bounce">WINNER</div>
						)}
						{match.player1?.id === currentUserId?.toString() && !match.winner_id && (
							<div className="text-[var(--accent)] text-xs font-bold">YOU</div>
						)}
					</div>

					{/* VS divider */}
					<div className="text-center">
						<span className="text-[var(--secondary)] text-xs font-bold px-2 py-1 rounded bg-[var(--background)]/30">
							VS
						</span>
					</div>

					{/* Player 2 */}
					<div className={`
						flex items-center justify-between p-2 rounded-lg
						${match.winner_id === match.player2?.id ? 
							'bg-gradient-to-r from-[var(--accent)]/30 to-[var(--accent)]/10 border border-[var(--accent)]/50' : 
							'bg-[var(--background)]/50'}
						${match.player2?.id === currentUserId?.toString() ? 'ring-1 ring-[var(--accent)]' : ''}
					`}>
						<span className={`
							text-sm font-semibold orbitron-400
							${match.winner_id === match.player2?.id ? 'text-[var(--accent)]' : 'text-[var(--primary)]'}
						`}>
							{match.player2?.name || "TBD"}
						</span>
						{match.winner_id === match.player2?.id && (
							<div className="text-[var(--accent)] text-xs font-bold animate-bounce">WINNER</div>
						)}
						{match.player2?.id === currentUserId?.toString() && !match.winner_id && (
							<div className="text-[var(--accent)] text-xs font-bold">YOU</div>
						)}
					</div>
				</div>

				{/* Status indicator */}
				<div className="text-center mt-2">
					{isActive && (
						<div className="text-[var(--accent)] text-xs font-bold animate-pulse">
							LIVE
						</div>
					)}
					{isCompleted && (
						<div className="text-[var(--secondary)] text-xs font-medium">
							COMPLETED
						</div>
					)}
					{!isActive && !isCompleted && (
						<div className="text-[var(--primary)]/60 text-xs">
							PENDING
						</div>
					)}
				</div>
			</div>
		</div>
	);
};


export const TournamentBracket = ({ bracketData, statusData, currentUserId, send, isConnected, onLeaveRoom }: TournamentBracketProps) => {

	if (!bracketData || !statusData) {
		return (
			<div className="flex flex-col items-center justify-center min-h-screen bg-[var(--background)] px-4">
				<div className="text-xl text-[var(--primary)] orbitron-400 animate-pulse">
					Loading Tournament Bracket...
				</div>
			</div>
		);
	}

	const currentMatch = statusData.current_match;

	return (
		<div className="min-h-screen bg-gradient-to-br from-[var(--background)] via-[var(--surface)]/30 to-[var(--background)] px-4 py-8">
			<style>{`
				@keyframes fadeInUp {
					from {
						opacity: 0;
						transform: translateY(30px);
					}
					to {
						opacity: 1;
						transform: translateY(0);
					}
				}
				@keyframes titleGlow {
					0%, 100% { text-shadow: 0 0 20px var(--primary); }
					50% { text-shadow: 0 0 30px var(--primary), 0 0 40px var(--accent); }
				}
				@keyframes bracketReveal {
					from {
						opacity: 0;
						transform: scale(0.95);
					}
					to {
						opacity: 1;
						transform: scale(1);
					}
				}
			`}</style>

			<div className="max-w-full overflow-x-auto">
				{/* Enhanced Tournament Title */}
				<div className="text-center mb-12">
					<div className="relative inline-block">
						<h1 className="text-6xl font-bold text-[var(--primary)] orbitron-400 mb-4" 
							style={{ animation: 'titleGlow 3s ease-in-out infinite' }}>
							TOURNAMENT BRACKET
						</h1>
						<div className="absolute -inset-2 bg-gradient-to-r from-[var(--accent)]/20 via-transparent to-[var(--accent)]/20 rounded-lg blur-xl"></div>
					</div>
					<div className="text-2xl text-[var(--secondary)] orbitron-400 mb-2">
						{statusData.status === "finished" && statusData.winner ? (
							<span className="text-[var(--accent)] animate-pulse">
								Champion: {statusData.winner.name}
							</span>
						) : (
							<span>
								Round {statusData.current_round} of {statusData.total_rounds}
							</span>
						)}
					</div>
					{statusData.max_participants && (
						<div className="text-lg text-[var(--primary)] orbitron-400">
							{statusData.max_participants} Players Competing
						</div>
					)}
				</div>

				{/* Enhanced Tournament Bracket Tree */}
				<div 
					className="relative mx-auto p-8 rounded-2xl border border-[var(--primary)]/30"
					style={{ 
						background: 'linear-gradient(135deg, var(--surface)/40 0%, var(--background)/60 100%)',
						backdropFilter: 'blur(10px)',
						animation: 'bracketReveal 0.8s ease-out both',
						animationDelay: '0.3s'
					}}
				>
					{/* Tournament rounds */}
					<div className="flex items-start justify-center gap-20 min-h-[600px]">
						{bracketData.rounds.map((round, roundIndex) => (
							<div key={roundIndex} className="flex flex-col items-center min-w-[220px]">
								{/* Round header */}
								<div className="mb-8 text-center">
									<h3 className="text-2xl font-bold text-[var(--primary)] orbitron-400 mb-2">
										{roundIndex === bracketData.rounds.length - 1 ? "FINAL" : 
										 roundIndex === bracketData.rounds.length - 2 ? "SEMI-FINAL" :
										 `Round ${roundIndex + 1}`}
									</h3>
									<div className="h-1 w-16 bg-gradient-to-r from-[var(--accent)] to-[var(--primary)] rounded-full mx-auto"></div>
								</div>

								{/* Matches in this round */}
								<div className="flex flex-col gap-8">
									{round.matches.map((match, matchIndex) => {
										const isActive = currentMatch && 
											currentMatch.match_id === match.match_id && 
											currentMatch.status === 'in_progress';
										const isCompleted = match.status === 'finished';

										return (
											<MatchCard
												key={`${roundIndex}-${matchIndex}`}
												match={match}
												isActive={isActive || false}
												isCompleted={isCompleted}
												roundIndex={roundIndex}
												matchIndex={matchIndex}
												currentUserId={currentUserId}
											/>
										);
									})}
								</div>
							</div>
						))}
					</div>

					{/* Bracket connection lines (would need more complex logic for proper connections) */}
				</div>

				{/* Current Match Highlight */}
				{currentMatch && (
					<div className="mt-12 mx-auto max-w-4xl">
						<div className="text-center p-8 rounded-2xl border-2 border-[var(--accent)] bg-gradient-to-br from-[var(--accent)]/10 to-[var(--accent)]/5 backdrop-blur-sm">
							<h2 className="text-3xl font-bold text-[var(--accent)] orbitron-400 mb-6">
								CURRENT MATCH
							</h2>
							<div className="text-5xl font-bold text-[var(--primary)] orbitron-400 mb-4">
								{currentMatch.player1?.name}
								<span className="text-[var(--secondary)] mx-8 animate-pulse">VS</span>
								{currentMatch.player2?.name}
							</div>
							<div className="text-xl text-[var(--secondary)] orbitron-400 mb-6">
								Round {currentMatch.round_number} • Match {currentMatch.match_order_in_round}
							</div>
							
							{/* Enhanced Ready States */}
							<div className="flex gap-12 justify-center">
								{[currentMatch.player1, currentMatch.player2].map((player, index) => (
									<div key={index} className={`
										p-6 rounded-2xl border-2 min-w-[200px] transition-all duration-300
										${player?.ready 
											? 'border-[var(--accent)] bg-gradient-to-br from-[var(--accent)]/30 to-[var(--accent)]/10 transform scale-105' 
											: 'border-[var(--primary)]/50 bg-[var(--background)]/50'
										}
										${player?.id === currentUserId?.toString() ? 'ring-2 ring-[var(--accent)] ring-opacity-70' : ''}
									`}>
										<div className="text-2xl font-bold text-[var(--primary)] orbitron-400 mb-3">
											{player?.name}
										</div>
										<div className={`
											text-lg font-bold orbitron-400 flex items-center justify-center gap-2
											${player?.ready ? 'text-[var(--accent)]' : 'text-[var(--secondary)]'}
										`}>
											{player?.ready ? (
												<span className="animate-bounce">READY!</span>
											) : (
												<span className="animate-pulse">Waiting...</span>
											)}
										</div>
										{player?.id === currentUserId?.toString() && (
											<div className="text-[var(--accent)] text-sm font-bold mt-2 animate-pulse">
												YOU
											</div>
										)}
									</div>
								))}
							</div>

							{/* Ready Button for Current Match Players */}
							{currentUserId && 
							 (currentMatch.player1?.id === currentUserId.toString() || 
							  currentMatch.player2?.id === currentUserId.toString()) && (
								<div className="mt-8">
									{(() => {
										const currentPlayer = currentMatch.player1?.id === currentUserId.toString() 
											? currentMatch.player1 
											: currentMatch.player2;
										const isCurrentPlayerReady = currentPlayer?.ready || false;
										
										return isCurrentPlayerReady ? (
											<div className="text-[var(--accent)] text-xl font-bold animate-pulse orbitron-400">
												Waiting for opponent...
											</div>
										) : (
											<button
												onClick={() => {
													console.log("[TournamentBracket] Ready button clicked for current match");
													if (send && isConnected) {
														const sent = send({
															type: "game.ready",
															data: {},
														});
														console.log("game.ready message sent status:", sent);
													} else {
														console.warn("Cannot send ready message: send function or connection not available");
													}
												}}
												disabled={!isConnected}
												className={`
													px-8 py-4 text-2xl font-bold rounded-xl transition-all duration-200 orbitron-400
													${!isConnected
														? "bg-gray-600 text-gray-400 cursor-not-allowed"
														: "bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white hover:scale-105 hover:shadow-xl shadow-lg"
													}
												`}
											>
												READY FOR MATCH
											</button>
										);
									})()}
								</div>
							)}

							{/* Leave Tournament Button */}
							<div className="mt-6">
								<button
									onClick={onLeaveRoom}
									className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-colors duration-200 orbitron-400"
								>
									LEAVE TOURNAMENT
								</button>
							</div>
						</div>
					</div>
				)}
			</div>
		</div>
	);
};