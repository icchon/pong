import { FastifyInstance } from "fastify";
import { MatchController } from "../controllers/MatchController";
import { TournamentController } from "../controllers/TournamentController";

export function createMatchRoutes(
	fastify: FastifyInstance,
	matchController: MatchController,
	tournamentController: TournamentController
) {
	console.log("Creating match routes...");
	// ランダムデュエルルームに参加するためのルート
	fastify.post(
		"/api/duel/random/join",
		matchController.handleJoinRandomDuelMatch.bind(matchController)
	);
	// カスタムデュエルルームを作成するためのルート
	fastify.post(
		"/api/duel/room/create",
		matchController.handleCreateCustomDuelRoom.bind(matchController)
	);
	// カスタムデュエルルームに参加するためのルート
	fastify.post(
		"/api/duel/room/:matchingId/join",
		matchController.handleJoinCustomDuelRoom.bind(matchController)
	);
	// トーナメントルームを作成するためのルート
	fastify.post(
		"/api/tournament/room/create",
		tournamentController.handleCreateTournamentRoom.bind(tournamentController)
	);
	// トーナメントルームに参加するためのルート
	fastify.post(
		"/api/tournament/room/:matchingId/join",
		tournamentController.handleJoinTournamentRoom.bind(tournamentController)
	);
	// roomからmatchを作成するためのルート
	fastify.post(
		"/api/duel/room/:roomId/match",
		matchController.handleCreateMatchFromRoom.bind(matchController)
	);
}
