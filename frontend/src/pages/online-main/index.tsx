import { useState, useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../app/index";
import { NicknamePopup } from "../../features/online-menu/ui/NicknamePopup";
import { TournamentJoinPopup } from "../../features/join-tournament-game";
import { Button } from "../../shared/ui/Button";
import { Title } from "../../shared/ui/Title";
import { DuelJoinPopup } from "../../features/join-duel-game";

const OnlineMain = () => {
	const auth = useContext(AuthContext);
	const navigate = useNavigate();

	const [nicknamePopup, setNicknamePopup] = useState(false);
	const [duelPopup, setDuelPopup] = useState(false);
	const [tournamentPopup, setTournamentPopup] = useState(false);

	// 認証されていない場合はホームにリダイレクト
	useEffect(() => {
		if (!auth?.isAuthenticated) {
			navigate("/");
		}
	}, [auth?.isAuthenticated, navigate]);

	// ニックネームが設定されていない場合はポップアップを表示
	useEffect(() => {
		if (auth?.isAuthenticated && (!auth.user || auth.user.nickname === "")) {
			setNicknamePopup(true);
		}
	}, [auth?.isAuthenticated, auth?.user]);

	const handleSaveNickname = (nickname: string) => {
		// TODO: ニックネームをバックエンドに保存する処理
		console.log("Saving nickname:", nickname);
		if (auth?.user) {
			auth.user.nickname = nickname; // 仮でAuthContextのuserオブジェクトを更新
		}
		setNicknamePopup(false);
	};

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

	return (
		<div className="flex flex-col justify-center items-center h-screen">
			<Title text="超越Pong" />
			<div className="flex flex-col space-y-4 mt-8">
				<Button text="1on1" onClick={handleDuelClick} />
				<Button text="トーナメント" onClick={handleTournamentClick} />
			</div>

			{nicknamePopup && (
				<NicknamePopup
					onClose={() => setNicknamePopup(false)}
					onSave={handleSaveNickname}
				/>
			)}

			{duelPopup && <DuelJoinPopup onClose={handleCloseDuelPopup} />}

			{tournamentPopup && <TournamentJoinPopup onClose={handleCloseTournamentPopup} />}
			<button
        		className="px-3 py-2 rounded bg-blue-600 text-white"
        		onClick={() => navigate("/settings/security")}
      		>
        		二要素認証を設定
      		</button>
		</div>
	);
};

export default OnlineMain;
