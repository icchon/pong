import { useNavigate } from "react-router-dom";
import { Popup } from "../../shared/ui/Popup";

export const DuelGameFinishPopup = () => {
	const navigate = useNavigate();

	return (
		<Popup
			title="Game Finish"
			message="The game has ended."
			onClose={() => {}}
			buttons={[
				{
					label: "Back to Home",
					onClick: () => navigate("/home"),
				},
			]}
		/>
	);
};
