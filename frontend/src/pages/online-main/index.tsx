import { useState, useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../app/index";
import { TournamentJoinPopup } from "../../features/join-tournament-game";
import { DuelJoinPopup } from "../../features/join-duel-game";
import { MenuContainer } from "../../widgets/menu-container";

const OnlineMain = () => {
	const auth = useContext(AuthContext);
	const navigate = useNavigate();

	const [duelPopup, setDuelPopup] = useState(false);
	const [tournamentPopup, setTournamentPopup] = useState(false);

	// 認証されていない場合はホームにリダイレクト
	useEffect(() => {
		if (!auth?.isAuthenticated) {
			navigate("/");
		}
	}, [auth?.isAuthenticated, navigate]);

	// ニックネームが設定されていない場合はポップアップを表示（現在は非表示）
	// useEffect(() => {
	// 	if (auth?.isAuthenticated && (!user || user.name === "")) {
	// 		setNicknamePopup(true);
	// 	}
	// }, [auth?.isAuthenticated, user]);

	// const handleSaveNickname = (nickname: string) => {
	// 	// TODO: ニックネームをバックエンドに保存する処理
	// 	console.log("Saving nickname:", nickname);
	// 	// TODO: UserContextでユーザー名更新処理を実装
	// 	// if (user) {
	// 	//     user.name = nickname; // UserContextで更新する必要がある
	// 	// }
	// 	setNicknamePopup(false);
	// };

	const handleDuelClick = () => {
		setDuelPopup(true);
	};

	const handleCloseDuelPopup = () => {
		setDuelPopup(false);
	};

	const handleTournamentClick = () => {
		setTournamentPopup(true);
	};

	const handleCloseTournamentPopup = () => {
		setTournamentPopup(false);
	};

	const handleLogout = async () => {
		try {
			await auth?.logout();
			navigate("/");
		} catch (error) {
			console.error("Logout error:", error);
			// エラーが発生してもホームにリダイレクト
			navigate("/");
		}
	};

	return (
		<div className="flex flex-col justify-center items-center h-screen">
			<MenuContainer
				title="PONG"
				buttons={[
					{ text: "1on1", onClick: handleDuelClick },
					{ text: "Tournament", onClick: handleTournamentClick },
				]}
			/>

			{/* ニックネームポップアップは現在無効化 */}

			{duelPopup && <DuelJoinPopup onClose={handleCloseDuelPopup} />}

			{tournamentPopup && <TournamentJoinPopup onClose={handleCloseTournamentPopup} />}

			<div className="flex flex-col gap-4 mt-8">
				<button
					className="border-1 hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)] py-2 px-4 rounded-md orbitron-400"
					onClick={() => navigate("/settings/security")}
				>
					Setup 2FA
				</button>

				<button
					className="border-1 hover:text-red-400 hover:bg-red-900/20 py-2 px-4 rounded-md orbitron-400 text-red-300 border-red-400"
					onClick={handleLogout}
				>
					Logout
				</button>
			</div>
		</div>
	);
};

export default OnlineMain;
