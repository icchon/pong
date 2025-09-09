import { useState } from "react";
import { Popup } from "./Popup";
import { TextInput } from "./TextInput";

type CustomMatchPopupProps = {
	onClose: () => void;
	onJoin: (matchId: string) => void;
	onCreate: () => void;
	isLoading: boolean;
};

export const CustomMatchPopup = ({
	onClose,
	onJoin,
	onCreate,
	isLoading,
}: CustomMatchPopupProps) => {
	const [popupType, setPopupType] = useState<"initial" | "inputPending">("initial");
	const [matchId, setMatchId] = useState("");

	const handleJoinClick = () => {
		if (matchId.trim() !== "") {
			onJoin(matchId);
		}
	};

	switch (popupType) {
		case "initial":
			return (
				<Popup
					title="Custom Match"
					onClose={onClose}
					buttons={[
						{
							label: "Join Match",
							onClick: () => setPopupType("inputPending"),
							disabled: isLoading,
						},
						{ label: "Create Match", onClick: onCreate, disabled: isLoading }, // Propsで受け取った関数を呼ぶ
					]}
				/>
			);

		case "inputPending":
			return (
				<Popup
					title="Custom Match"
					message="Match ID"
					onClose={() => setPopupType("initial")}
					buttons={[
						{
							label: "Join",
							onClick: handleJoinClick,
							disabled: isLoading || matchId.trim() === "",
						},
					]}
				>
					<TextInput
						value={matchId}
						onChange={(e) => setMatchId(e.target.value)}
						placeholder="Enter Match ID"
						disabled={isLoading}
					/>
				</Popup>
			);

		default:
			return null;
	}
};
