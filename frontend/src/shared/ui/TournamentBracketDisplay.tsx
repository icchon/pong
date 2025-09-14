import React, { useMemo } from "react";
import { Bracket, Model } from 'react-tournament-bracket';
import type { TournamentStatusData, TournamentBracketData } from "@pong/shared/types/tournament";

interface TournamentBracketDisplayProps {
	tournamentStatus: TournamentStatusData;
	tournamentBracket?: TournamentBracketData | null;
	currentUserId?: string;
}

export const TournamentBracketDisplay: React.FC<TournamentBracketDisplayProps> = ({
	tournamentStatus,
	tournamentBracket,
	currentUserId
}) => {
	// react-tournament-bracket用の正しいデータ構造を作成
	const tournamentBracketStructure = useMemo(() => {
		if (!tournamentBracket || !tournamentBracket.rounds || tournamentBracket.rounds.length === 0) {
			console.log("[TournamentBracketDisplay] No bracket data available, showing current match");
			// fallback to current match display
			const currentMatch = tournamentStatus.current_match;
			
			if (!currentMatch) {
				return {
					id: '1',
					name: 'Tournament',
					scheduled: Date.now(),
					sides: {
						[Model.Side.HOME]: { team: { id: '1', name: 'Waiting...' } },
						[Model.Side.VISITOR]: { team: { id: '2', name: 'Waiting...' } }
					}
				};
			}

			return {
				id: currentMatch.match_id,
				name: `Round ${currentMatch.round_number}`,
				scheduled: Date.now(),
				sides: {
					[Model.Side.HOME]: {
						team: {
							id: currentMatch.player1?.id || '1',
							name: `${currentMatch.player1?.name || "TBD"}${currentMatch.player1?.id === currentUserId ? " (YOU)" : ""}`
						},
						...(currentMatch.winner_id === currentMatch.player1?.id && {
							score: { score: 1 }
						})
					},
					[Model.Side.VISITOR]: {
						team: {
							id: currentMatch.player2?.id || '2', 
							name: `${currentMatch.player2?.name || "TBD"}${currentMatch.player2?.id === currentUserId ? " (YOU)" : ""}`
						},
						...(currentMatch.winner_id === currentMatch.player2?.id && {
							score: { score: 1 }
						})
					}
				}
			};
		}

		console.log("[TournamentBracketDisplay] Building tournament tree structure from data:", tournamentBracket);
		
		// react-tournament-bracketライブラリ用のトーナメント構造を構築
		// 最終戦（決勝）から逆算してツリー構造を作成
		const finalRound = tournamentBracket.rounds.find(r => r.round_number === Math.max(...tournamentBracket.rounds.map(r => r.round_number)));
		
		if (!finalRound || finalRound.matches.length === 0) {
			return null;
		}

		// 決勝戦を取得（通常は1つだけ）
		const finalMatch = finalRound.matches[0];
		
		// 決勝戦から再帰的にツリーを構築する関数
		const buildGameTree = (match: any, roundNumber: number): Model.Game => {
			const game: Model.Game = {
				id: match.match_id,
				name: `Round ${roundNumber}`,
				scheduled: Date.now(),
				sides: {
					[Model.Side.HOME]: {
						team: {
							id: match.player1?.id || `${match.match_id}_p1`,
							name: `${match.player1?.name || "TBD"}${match.player1?.id === currentUserId ? " (YOU)" : ""}`
						},
						...(match.winner_id === match.player1?.id && {
							score: { score: 1 }
						})
					},
					[Model.Side.VISITOR]: {
						team: {
							id: match.player2?.id || `${match.match_id}_p2`, 
							name: `${match.player2?.name || "TBD"}${match.player2?.id === currentUserId ? " (YOU)" : ""}`
						},
						...(match.winner_id === match.player2?.id && {
							score: { score: 1 }
						})
					}
				}
			};

			// 前のラウンドがある場合、子ゲームを追加
			if (roundNumber > 1) {
				const prevRound = tournamentBracket.rounds.find(r => r.round_number === roundNumber - 1);
				if (prevRound) {
					// この試合に関連する前のラウンドの試合を見つける
					// 簡単な実装：match_order_in_roundを使用して関連する試合を特定
					const matchOrderInRound = match.match_order_in_round || 0;
					const feedingMatches = prevRound.matches.filter((_, index) => 
						Math.floor(index / 2) === matchOrderInRound
					);
					
					if (feedingMatches.length >= 1) {
						game.sides[Model.Side.HOME].seed = {
							displayName: `Round ${roundNumber - 1}`,
							rank: 1,
							sourceGame: buildGameTree(feedingMatches[0], roundNumber - 1),
							sourcePool: {}
						};
					}
					if (feedingMatches.length >= 2) {
						game.sides[Model.Side.VISITOR].seed = {
							displayName: `Round ${roundNumber - 1}`,
							rank: 2,
							sourceGame: buildGameTree(feedingMatches[1], roundNumber - 1),
							sourcePool: {}
						};
					}
				}
			}

			return game;
		};

		return buildGameTree(finalMatch, finalRound.round_number);
	}, [tournamentStatus, tournamentBracket, currentUserId]);

	return (
		<div className="mb-4 p-4 bg-black/60 border border-[var(--primary)] rounded-lg">
			<h3 className="text-xl font-bold text-[var(--secondary)] mb-4 text-center">
				Tournament Bracket
			</h3>
			<div className="bracket-wrapper overflow-x-auto overflow-y-hidden">
				{tournamentBracketStructure ? (
					<Bracket 
						game={tournamentBracketStructure}
						gameDimensions={{ height: 60, width: 200 }}
						svgPadding={20}
					/>
				) : (
					<div className="text-center text-[var(--secondary)] py-8">
						<p>Tournament bracket data not available</p>
						<p className="text-sm text-gray-400">Current match: {tournamentStatus.current_match?.match_id || 'None'}</p>
					</div>
				)}
			</div>
		</div>
	);
};