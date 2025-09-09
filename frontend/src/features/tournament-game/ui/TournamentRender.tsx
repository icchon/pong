import { useNavigate } from "react-router-dom";
import { Button } from "../../../shared/ui/Button";

export const TournamentRender = () => {
	const navigate = useNavigate();

	return (
		<div className="bg-green-200 flex flex-col md:flex-row justify-center items-center h-full p-4">
			<p>TODO: wsの出力から描画する</p>
			<button className="mt-8 px-8 bg-green-600" onClick={() => navigate("/")}>
				戻る
			</button>
			<Button text="ホームに戻る" onClick={() => navigate("/home")} />
		</div>
	);
};
