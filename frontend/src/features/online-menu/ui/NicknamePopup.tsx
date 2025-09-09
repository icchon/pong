import { useState } from "react";
import { Popup } from "../../../shared/ui/Popup";

type NicknamePopupProps = {
	onClose: () => void;
	onSave: (nickname: string) => void;
};

export function NicknamePopup({ onClose, onSave }: NicknamePopupProps) {
	const [nickname, setNickname] = useState("");

	const handleSave = () => {
		if (nickname.trim() !== "") {
			onSave(nickname);
		}
	};

	return (
		<Popup
			title="Set Your Nickname"
			message="Please set your nickname before starting the online match."
			onClose={onClose}
			buttons={[
				{
					label: "Save",
					onClick: handleSave,
				},
			]}
		>
			<input
				type="text"
				value={nickname}
				onChange={(e) => setNickname(e.target.value)}
				placeholder="Enter your nickname"
				className="border p-2 rounded w-full mb-4"
			/>
		</Popup>
	);
}
