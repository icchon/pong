import { useState, useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context";
import { NicknamePopup } from "../components/popups/NicknamePopup";
import { TournamentJoinPopup } from "../components/popups/TournamentJoinPopup";
import { MenuButton } from "../components/MenuButton";
import { Title } from "../components/atoms/Title";
import { DuelJoinPopup } from "../components/popups/DuelJoinPopup";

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
		if (
			auth?.isAuthenticated &&
			(!auth.user || auth.user.nickname === "")
		) {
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
				<MenuButton text="1on1" onClick={handleDuelClick} />
				<MenuButton
					text="トーナメント"
					onClick={handleTournamentClick}
				/>
			</div>

			{nicknamePopup && (
				<NicknamePopup
					onClose={() => setNicknamePopup(false)}
					onSave={handleSaveNickname}
				/>
			)}

			{duelPopup && (
                <DuelJoinPopup
					onClose={handleCloseDuelPopup}
				/>
			)}

			{tournamentPopup && (
				<TournamentJoinPopup onClose={handleCloseTournamentPopup} />
			)}
		</div>
	);
};

export default OnlineMain;
