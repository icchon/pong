import { WebSocket } from "ws";
import { wsService } from "../wsService";
import { Tournament } from "../../../domain/entities/Tournament";
import { User } from "../../../domain/entities/User";
import { Match } from "../../../domain/entities/Match";
import { TournamentProgressService } from "../../services/tournament/TournamentProgressService";
import { ITournamentRepository } from "../../../domain/repositories/ITournamentRepository";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { IRoomRepository } from "../../../domain/repositories/IRoomRepository";
import type { TournamentStatusData, TournamentStartData } from "@pong/shared/types/tournament";

interface MessageHandler {
	handle(
		socket: WebSocket,
		data: any,
		sendMessage: (socket: WebSocket, message: string) => void
	): Promise<void>;
}

export class TournamentHandler implements MessageHandler {
	constructor(
		private readonly tournamentProgressService: TournamentProgressService,
		private readonly tournamentRepository: ITournamentRepository,
		private readonly userRepository: IUserRepository,
		private readonly roomRepository: IRoomRepository
	) {}

	async handle(
		socket: WebSocket,
		data: any,
		sendMessage: (socket: WebSocket, message: string) => void
	): Promise<void> {
		const { type } = data;

		switch (type) {
			case "tournament.start":
				await this.handleTournamentStart(socket, data, sendMessage);
				break;
			default:
				console.warn(`Unknown tournament message type: ${type}`);
				sendMessage(
					socket,
					JSON.stringify({
						type: "error",
						data: {
							code: "UNKNOWN_TOURNAMENT_MESSAGE",
							message: `Unknown tournament message type: ${type}`,
						},
					})
				);
		}
	}

	private async handleTournamentStart(
		socket: WebSocket,
		data: any,
		sendMessage: (socket: WebSocket, message: string) => void
	): Promise<void> {
		try {
			console.log("Handling tournament.start message:", data);

			// data.roomId からルーム情報を取得
			const roomId = data.data?.roomId;
			if (!roomId) {
				sendMessage(
					socket,
					JSON.stringify({
						type: "error",
						data: {
							code: "MISSING_ROOM_ID",
							message: "Room ID is required to start tournament",
						},
					})
				);
				return;
			}

			// トーナメント開始処理
			const result = await this.tournamentProgressService.startTournamentWithBroadcast(parseInt(roomId));
			if (result.isErr()) {
				console.error("Failed to start tournament:", result.error);
				sendMessage(
					socket,
					JSON.stringify({
						type: "error",
						data: {
							code: "TOURNAMENT_START_FAILED",
							message: result.error.message,
						},
					})
				);
				return;
			}
			
			sendMessage(
				socket,
				JSON.stringify({
					type: "tournament.start.success",
					data: { 
						message: "Tournament started successfully",
						tournamentId: result.value.tournament_id
					},
				})
			);
		} catch (error) {
			console.error("Error handling tournament start:", error);
			sendMessage(
				socket,
				JSON.stringify({
					type: "error",
					data: {
						code: "TOURNAMENT_START_ERROR",
						message: "Failed to handle tournament start",
					},
				})
			);
		}
	}

	// tournament.statusを全クライアントにブロードキャストする静的メソッド
	public static async broadcastTournamentStatus(
		tournament: Tournament,
		participants: User[],
		currentDuel?: { player1: User; player2: User },
		tournamentRepository?: ITournamentRepository
	): Promise<void> {
		try {
			// TODO: 実際のトーナメント履歴データの取得ロジックを実装
			// tournamentRepositoryを使用してマッチ履歴を取得
			const tournamentStatusData: TournamentStatusData = {
				players: participants.map((participant, index) => ({
					id: participant.user_id.toString(),
					index: index,
					name: participant.name,
					eliminated: false, // TODO: 実際の除外状態を取得
					history: [], // TODO: 実際の対戦履歴を取得
				})),
				duel_ongoing: currentDuel !== undefined,
				duel: currentDuel
					? [
						{
							id: currentDuel.player1.user_id.toString(),
							name: currentDuel.player1.name,
						},
						{
							id: currentDuel.player2.user_id.toString(),
							name: currentDuel.player2.name,
						},
					  ]
					: [],
			};

			const message = {
				type: "tournament.status",
				data: tournamentStatusData,
			};

			console.log(`Broadcasting tournament.status for tournament ${tournament.tournament_id}:`, tournamentStatusData);
			wsService.broadcast(JSON.stringify(message));
		} catch (error) {
			console.error("Error broadcasting tournament status:", error);
		}
	}

	// tournament.startを全クライアントにブロードキャストする静的メソッド
	public static broadcastTournamentStart(tournament: Tournament, participants: User[]): void {
		try {
			const tournamentStartData: TournamentStartData = {
				tournament_id: tournament.tournament_id,
				room_id: tournament.room_id,
				participants: participants.map((participant) => ({
					id: participant.user_id.toString(),
					name: participant.name,
				})),
			};

			const message = {
				type: "tournament.start",
				data: tournamentStartData,
			};

			console.log(`Broadcasting tournament.start for tournament ${tournament.tournament_id}:`, tournamentStartData);
			wsService.broadcast(JSON.stringify(message));
		} catch (error) {
			console.error("Error broadcasting tournament start:", error);
		}
	}

	// トーナメントの進行状況に応じてstatusをブロードキャストするヘルパーメソッド
	public static async broadcastTournamentProgress(
		tournamentId: number,
		roomId: number,
		tournamentRepository: ITournamentRepository,
		userRepository: IUserRepository,
		currentMatch?: Match
	): Promise<void> {
		try {
			const tournament = await tournamentRepository.findById(roomId, tournamentId);
			if (!tournament) {
				console.error(`Tournament not found: ${tournamentId}`);
				return;
			}

			// 参加者情報を取得
			const participants = await Promise.all(
				tournament.participant_ids.map(async (userId) => {
					const user = await userRepository.findById(userId);
					return user;
				})
			);
			const validParticipants = participants.filter((user): user is User => user !== null);

			// 現在の対戦相手情報
			let currentDuel: { player1: User; player2: User } | undefined;
			if (currentMatch && currentMatch.participant_ids.length === 2) {
				const [player1, player2] = await Promise.all([
					userRepository.findById(currentMatch.participant_ids[0]),
					userRepository.findById(currentMatch.participant_ids[1])
				]);
				
				if (player1 && player2) {
					currentDuel = { player1, player2 };
				}
			}

			await TournamentHandler.broadcastTournamentStatus(
				tournament,
				validParticipants,
				currentDuel,
				tournamentRepository
			);
		} catch (error) {
			console.error("Error broadcasting tournament progress:", error);
		}
	}
}