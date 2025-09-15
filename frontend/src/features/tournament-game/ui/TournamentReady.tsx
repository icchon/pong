import { useCallback, useEffect, useState } from "react";
import type { TournamentStatusData } from "@pong/shared/types/tournament";
import type { ClientMessage } from "@pong/shared/types/events";

interface TournamentReadyProps {
	statusData: TournamentStatusData | null;
	currentUserId?: number;
	send: (message: ClientMessage) => boolean;
	isConnected: boolean;
}

export const TournamentReady = ({
	statusData,
	currentUserId,
	send,
	isConnected,
}: TournamentReadyProps) => {
	const [pulseAnimation, setPulseAnimation] = useState(false);
	const [countdown, setCountdown] = useState<number | null>(null);

	const handleReady = useCallback(() => {
		if (!isConnected) {
			console.error("[TournamentReady] Cannot send ready - not connected");
			return;
		}

		console.log("=== TOURNAMENT READY BUTTON CLICKED ===");
		const message: ClientMessage = {
			type: "game.ready",
			data: {},
		};

		const success = send(message);
		console.log("[TournamentReady] Ready message sent:", success);

		// Button press animation
		setPulseAnimation(true);
		setTimeout(() => setPulseAnimation(false), 300);
	}, [send, isConnected]);

	// Start countdown when both players are ready
	useEffect(() => {
		const currentMatch = statusData?.current_match;
		if (currentMatch?.player1?.ready && currentMatch?.player2?.ready && !countdown) {
			setCountdown(3);
			const timer = setInterval(() => {
				setCountdown((prev) => {
					if (prev === null || prev <= 1) {
						clearInterval(timer);
						return null;
					}
					return prev - 1;
				});
			}, 1000);
		}
	}, [
		statusData?.current_match,
		statusData?.current_match?.player1?.ready,
		statusData?.current_match?.player2?.ready,
		countdown,
	]);

	if (!statusData || !statusData.current_match) {
		return (
			<div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-[var(--background)] via-[var(--surface)]/30 to-[var(--background)] px-4">
				<div className="text-2xl text-[var(--primary)] orbitron-400 animate-pulse">
					Waiting for tournament to start...
				</div>
			</div>
		);
	}

	const currentMatch = statusData.current_match;
	const isCurrentUserPlaying =
		currentMatch.player1?.id === currentUserId?.toString() ||
		currentMatch.player2?.id === currentUserId?.toString();

	// 現在のユーザーのReady状態を取得
	const currentUserReady =
		currentUserId?.toString() === currentMatch.player1?.id
			? currentMatch.player1?.ready
			: currentMatch.player2?.ready;

	const bothPlayersReady = currentMatch.player1?.ready && currentMatch.player2?.ready;

	return (
		<div className="min-h-screen bg-gradient-to-br from-[var(--background)] via-[var(--surface)]/20 to-[var(--background)] px-4 py-8">
			<style>{`
				@keyframes battleGlow {
					0%, 100% { 
						text-shadow: 0 0 20px var(--accent);
						transform: scale(1);
					}
					50% { 
						text-shadow: 0 0 40px var(--accent), 0 0 60px var(--primary);
						transform: scale(1.02);
					}
				}
				@keyframes readyPulse {
					0%, 100% { transform: scale(1); }
					50% { transform: scale(1.05); }
				}
				@keyframes vsGlow {
					0%, 100% { opacity: 0.7; }
					50% { opacity: 1; text-shadow: 0 0 20px currentColor; }
				}
				@keyframes countdownBounce {
					0%, 100% { transform: scale(1); }
					50% { transform: scale(1.5); }
				}
			`}</style>

			{/* Countdown Overlay */}
			{countdown && (
				<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
					<div
						className="text-9xl font-bold text-[var(--accent)] orbitron-400"
						style={{ animation: "countdownBounce 1s ease-in-out infinite" }}
					>
						{countdown}
					</div>
				</div>
			)}

			<div className="flex flex-col items-center justify-center min-h-full">
				<div className="w-full max-w-6xl text-center">
					{/* Enhanced Tournament Header */}
					<div className="mb-12">
						<div className="relative inline-block mb-6">
							<h1
								className="text-6xl font-bold text-[var(--primary)] orbitron-400"
								style={{
									animation: bothPlayersReady
										? "battleGlow 2s ease-in-out infinite"
										: "none",
								}}
							>
								BATTLE PREPARATION
							</h1>
							<div className="absolute -inset-4 bg-gradient-to-r from-[var(--accent)]/10 via-transparent to-[var(--accent)]/10 rounded-lg blur-2xl"></div>
						</div>
						<div className="text-2xl text-[var(--secondary)] orbitron-400 mb-2">
							Round {currentMatch.round_number} • Match{" "}
							{currentMatch.match_order_in_round}
						</div>
						<div className="text-lg text-[var(--primary)] orbitron-400">
							Tournament Progress: {statusData.current_round} /{" "}
							{statusData.total_rounds}
						</div>
					</div>

					{/* Enhanced Battle Card */}
					<div className="mb-12 p-12 rounded-3xl border-2 border-[var(--primary)] bg-gradient-to-br from-[var(--surface)]/60 to-[var(--background)]/80 backdrop-blur-sm">
						{/* Main VS Display */}
						<div className="text-7xl font-bold text-[var(--primary)] orbitron-400 mb-8">
							{currentMatch.player1?.name}
							<span
								className="text-[var(--secondary)] mx-8"
								style={{ animation: "vsGlow 2s ease-in-out infinite" }}
							>
								VS
							</span>
							{currentMatch.player2?.name}
						</div>

						{/* Enhanced Player Ready Cards */}
						<div className="flex gap-16 justify-center items-center">
							{[currentMatch.player1, currentMatch.player2].map((player, index) => (
								<div
									key={index}
									className={`
									relative p-8 rounded-2xl border-3 min-w-[280px] h-[200px] 
									transition-all duration-500 transform
									${
										player?.ready
											? "border-[var(--accent)] bg-gradient-to-br from-[var(--accent)]/30 to-[var(--accent)]/10 scale-105 shadow-2xl shadow-[var(--accent)]/40"
											: "border-[var(--primary)]/50 bg-gradient-to-br from-[var(--background)]/70 to-[var(--surface)]/50 hover:scale-102"
									}
									${player?.id === currentUserId?.toString() ? "ring-4 ring-[var(--accent)] ring-opacity-60" : ""}
								`}
								>
									{/* Ready Animation Overlay */}
									{player?.ready && (
										<div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[var(--accent)]/20 via-transparent to-[var(--accent)]/20 animate-pulse"></div>
									)}

									{/* Player Content */}
									<div className="relative z-10 h-full flex flex-col justify-between text-center">
										{/* Player Avatar/Icon */}
										<div className="mb-4">
											<div
												className={`
												w-16 h-16 mx-auto rounded-full flex items-center justify-center text-2xl
												${
													player?.ready
														? "bg-[var(--accent)] text-[var(--background)]"
														: "bg-[var(--primary)]/20 text-[var(--primary)]"
												}
											`}
											>
												{player?.id === currentUserId?.toString()
													? "U"
													: "P"}
											</div>
										</div>

										{/* Player Name */}
										<div className="text-3xl font-bold text-[var(--primary)] orbitron-400 mb-4">
											{player?.name}
										</div>

										{/* Ready Status */}
										<div
											className={`
											text-xl font-bold orbitron-400 flex items-center justify-center gap-3
											${player?.ready ? "text-[var(--accent)]" : "text-[var(--secondary)]"}
										`}
										>
											{player?.ready ? (
												<div
													style={{
														animation:
															"readyPulse 1.5s ease-in-out infinite",
													}}
												>
													<span className="ml-2">READY!</span>
												</div>
											) : (
												<div className="animate-pulse">
													<span className="ml-2">Waiting...</span>
												</div>
											)}
										</div>

										{/* User Indicator */}
										{player?.id === currentUserId?.toString() && (
											<div className="text-[var(--accent)] text-sm font-bold mt-2 animate-pulse bg-[var(--accent)]/20 px-3 py-1 rounded-full">
												YOU
											</div>
										)}
									</div>
								</div>
							))}
						</div>
					</div>

					{/* Enhanced Action Section */}
					<div className="mb-8">
						{isCurrentUserPlaying ? (
							<div className="flex flex-col items-center gap-6">
								{!currentUserReady ? (
									<div className="flex flex-col items-center gap-4">
										<button
											onClick={handleReady}
											disabled={!isConnected}
											className={`
												px-16 py-6 text-3xl font-bold orbitron-400 rounded-2xl
												border-3 border-[var(--accent)] bg-gradient-to-r from-[var(--accent)] to-[var(--accent)]/80
												text-[var(--background)] shadow-2xl shadow-[var(--accent)]/40
												transition-all duration-300 transform
												hover:scale-110 hover:shadow-3xl hover:shadow-[var(--accent)]/60
												disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100
												${pulseAnimation ? "animate-pulse scale-95" : ""}
											`}
										>
											READY FOR BATTLE
										</button>
										<div className="text-lg text-[var(--primary)] orbitron-400 animate-pulse">
											Click when you're prepared to fight!
										</div>
									</div>
								) : (
									<div className="text-center">
										<div
											className="text-4xl text-[var(--accent)] orbitron-400 font-bold mb-4"
											style={{
												animation: "readyPulse 2s ease-in-out infinite",
											}}
										>
											READY! Waiting for opponent...
										</div>
										{!bothPlayersReady && (
											<div className="text-lg text-[var(--secondary)] orbitron-400">
												Get ready for an epic battle!
											</div>
										)}
									</div>
								)}
							</div>
						) : (
							<div className="text-center p-8 rounded-2xl bg-[var(--surface)]/50 border border-[var(--primary)]/30">
								<div className="text-2xl text-[var(--secondary)] orbitron-400 mb-2">
									You are spectating this match
								</div>
								<div className="text-lg text-[var(--primary)] orbitron-400">
									Enjoy the show!
								</div>
							</div>
						)}
					</div>

					{/* Both Players Ready Status */}
					{bothPlayersReady && !countdown && (
						<div className="p-6 rounded-2xl bg-gradient-to-r from-[var(--accent)]/20 to-[var(--accent)]/10 border border-[var(--accent)]">
							<div className="text-2xl text-[var(--accent)] orbitron-400 font-bold animate-pulse">
								Both players ready! Starting battle soon...
							</div>
						</div>
					)}

					{/* Enhanced Connection Status */}
					<div className="mt-8 text-center">
						<div
							className={`
							inline-flex items-center gap-2 px-4 py-2 rounded-full
							${
								isConnected
									? "bg-[var(--accent)]/20 border border-[var(--accent)] text-[var(--accent)]"
									: "bg-red-500/20 border border-red-500 text-red-500"
							}
						`}
						>
							<div
								className={`w-2 h-2 rounded-full ${isConnected ? "bg-[var(--accent)] animate-pulse" : "bg-red-500"}`}
							></div>
							<span className="text-sm font-bold orbitron-400">
								{isConnected ? "CONNECTED" : "DISCONNECTED"}
							</span>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};
