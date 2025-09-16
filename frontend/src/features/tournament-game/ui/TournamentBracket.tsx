import type {
	TournamentStatusData,
	TournamentBracketData,
	TournamentMatchInfo,
} from "@pong/shared/types/tournament";

interface TournamentBracketProps {
	bracketData: TournamentBracketData | null;
	statusData: TournamentStatusData | null;
	currentUserId?: number;
	send?: (message: unknown) => boolean;
	isConnected?: boolean;
	onLeaveRoom?: () => void;
}

interface MatchCardProps {
	match: TournamentMatchInfo;
	isActive?: boolean;
	isCompleted?: boolean;
	roundIndex: number;
	matchIndex: number;
	currentUserId?: number;
}

const MatchCard = ({
	match,
	isActive,
	isCompleted,
	roundIndex,
	matchIndex,
	currentUserId,
}: MatchCardProps) => {
	const player1Name = match.player1?.name || "TBD";
	const player2Name = match.player2?.name || "TBD";

	return (
		<div
			style={{
				backgroundColor: "#2d3748",
				border: "1px solid #4a5568",
				borderRadius: "8px",
				padding: "16px",
				margin: "8px",
				width: "250px",
				minHeight: "100px",
			}}
		>
			<div
				style={{
					textAlign: "center",
					fontSize: "12px",
					color: "#a0aec0",
					marginBottom: "8px",
				}}
			>
				Round {roundIndex + 1} - Match {matchIndex + 1}
			</div>
			<div
				style={{
					backgroundColor: "#4a5568",
					color: "white",
					fontSize: "14px",
					padding: "8px",
					marginBottom: "4px",
					borderRadius: "4px",
				}}
			>
				{player1Name}
			</div>
			<div style={{ textAlign: "center", fontSize: "12px", color: "#a0aec0" }}>vs</div>
			<div
				style={{
					backgroundColor: "#4a5568",
					color: "white",
					fontSize: "14px",
					padding: "8px",
					marginTop: "4px",
					borderRadius: "4px",
				}}
			>
				{player2Name}
			</div>
		</div>
	);
};

export const TournamentBracket = ({
	bracketData,
	statusData,
	currentUserId,
	send,
	isConnected,
	onLeaveRoom,
}: TournamentBracketProps) => {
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

			<div className="w-full">
				{/* Enhanced Tournament Title */}
				<div className="text-center mb-8 lg:mb-12 px-4">
					<div className="relative inline-block">
						<h1
							className="text-3xl md:text-4xl lg:text-6xl font-bold text-[var(--primary)] orbitron-400 mb-4"
							style={{ animation: "titleGlow 3s ease-in-out infinite" }}
						>
							TOURNAMENT BRACKET
						</h1>
						<div className="absolute -inset-2 bg-gradient-to-r from-[var(--accent)]/20 via-transparent to-[var(--accent)]/20 rounded-lg blur-xl"></div>
					</div>
					<div className="text-lg md:text-xl lg:text-2xl text-[var(--secondary)] orbitron-400 mb-2">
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
						<div className="text-sm md:text-base lg:text-lg text-[var(--primary)] orbitron-400">
							{statusData.max_participants} Players Competing
						</div>
					)}
				</div>

				{/* Enhanced Tournament Bracket Tree */}
				<div
					className="relative mx-auto p-8 rounded-2xl border border-[var(--primary)]/30"
					style={{
						background:
							"linear-gradient(135deg, var(--surface)/40 0%, var(--background)/60 100%)",
						backdropFilter: "blur(10px)",
						animation: "bracketReveal 0.8s ease-out both",
						animationDelay: "0.3s",
					}}
				>
					{/* Tournament rounds */}
					<div
						style={{
							display: "flex",
							justifyContent: "center",
							alignItems: "flex-start",
							gap: "40px",
							padding: "20px",
						}}
					>
						{bracketData.rounds.map((round, roundIndex) => (
							<div key={roundIndex} style={{ textAlign: "center" }}>
								<h3
									style={{
										color: "var(--primary)",
										fontSize: "20px",
										marginBottom: "20px",
									}}
								>
									{roundIndex === bracketData.rounds.length - 1
										? "FINAL"
										: roundIndex === bracketData.rounds.length - 2
											? "SEMI-FINAL"
											: `Round ${roundIndex + 1}`}
								</h3>
								{round.matches.map((match, matchIndex) => (
									<MatchCard
										key={`${roundIndex}-${matchIndex}`}
										match={match}
										isActive={false}
										isCompleted={match.status === "finished"}
										roundIndex={roundIndex}
										matchIndex={matchIndex}
										currentUserId={currentUserId}
									/>
								))}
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
								<span className="text-[var(--secondary)] mx-8 animate-pulse">
									VS
								</span>
								{currentMatch.player2?.name}
							</div>
							<div className="text-xl text-[var(--secondary)] orbitron-400 mb-6">
								Round {currentMatch.round_number} • Match{" "}
								{currentMatch.match_order_in_round}
							</div>

							{/* Enhanced Ready States */}
							<div className="flex gap-12 justify-center">
								{[currentMatch.player1, currentMatch.player2].map(
									(player, index) => (
										<div
											key={index}
											className={`
										p-6 rounded-2xl border-2 min-w-[200px] transition-all duration-300
										${
											player?.ready
												? "border-[var(--accent)] bg-gradient-to-br from-[var(--accent)]/30 to-[var(--accent)]/10 transform scale-105"
												: "border-[var(--primary)]/50 bg-[var(--background)]/50"
										}
										${player?.id === currentUserId?.toString() ? "ring-2 ring-[var(--accent)] ring-opacity-70" : ""}
									`}
										>
											<div className="text-2xl font-bold text-[var(--primary)] orbitron-400 mb-3">
												{player?.name}
											</div>
											<div
												className={`
											text-lg font-bold orbitron-400 flex items-center justify-center gap-2
											${player?.ready ? "text-[var(--accent)]" : "text-[var(--secondary)]"}
										`}
											>
												{player?.ready ? (
													<span className="animate-bounce">READY!</span>
												) : (
													<span className="animate-pulse">
														Waiting...
													</span>
												)}
											</div>
											{player?.id === currentUserId?.toString() && (
												<div className="text-[var(--accent)] text-sm font-bold mt-2 animate-pulse">
													YOU
												</div>
											)}
										</div>
									)
								)}
							</div>

							{/* Ready Button for Current Match Players */}
							{currentUserId &&
								(currentMatch.player1?.id === currentUserId.toString() ||
									currentMatch.player2?.id === currentUserId.toString()) && (
									<div className="mt-8">
										{(() => {
											const currentPlayer =
												currentMatch.player1?.id ===
												currentUserId.toString()
													? currentMatch.player1
													: currentMatch.player2;
											const isCurrentPlayerReady =
												currentPlayer?.ready || false;

											return isCurrentPlayerReady ? (
												<div className="text-[var(--accent)] text-xl font-bold animate-pulse orbitron-400">
													Waiting for opponent...
												</div>
											) : (
												<button
													onClick={() => {
														console.log(
															"[TournamentBracket] Ready button clicked for current match"
														);
														if (send && isConnected) {
															const sent = send({
																type: "game.ready",
																data: {},
															});
															console.log(
																"game.ready message sent status:",
																sent
															);
														} else {
															console.warn(
																"Cannot send ready message: send function or connection not available"
															);
														}
													}}
													disabled={!isConnected}
													className={`
													px-8 py-4 text-2xl font-bold rounded-xl transition-all duration-200 orbitron-400
													${
														!isConnected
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
