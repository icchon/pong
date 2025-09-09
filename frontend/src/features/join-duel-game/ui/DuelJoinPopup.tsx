import { Popup } from "../../../shared/ui/Popup";
import { CustomMatchPopup } from "../../../shared/ui/CustomMatchPopup";

type DuelJoinPopupProps = {
	type: "initial" | "random" | "custom";
	onSetPopupType: (type: "initial" | "random" | "custom") => void;
	onJoinMatch: (matchId: string) => Promise<void>;
	onCreateMatch: () => Promise<void>;
	onClose: () => void;
	isLoading: boolean;
	error: string | null;
	resetError: () => void;
	// handleErrorDismiss: () => void;
};

export const DuelJoinPopup = ({
	type,
	onSetPopupType,
	onJoinMatch,
	onCreateMatch,
	onClose,
	isLoading,
	error,
	resetError,
	// handleErrorDismiss,
}: DuelJoinPopupProps) => {
	// エラーがある場合は、種別によらずエラーポップアップを優先的に表示する
	if (error) {
		return (
			<Popup
				title="Error"
				message={error}
				onClose={resetError} // エラーをリセットして閉じる
				buttons={[{ label: "Close", onClick: resetError }]}
			/>
		);
	}

	switch (type) {
		case "initial":
			return (
				<Popup
					title="Duel"
					message="Please select either Random Match or Custom Match."
					onClose={onClose}
					buttons={[
						{
							label: "Random Match",
							onClick: () => onSetPopupType("random"),
							disabled: isLoading,
						},
						{
							label: "Custom Match",
							onClick: () => onSetPopupType("custom"),
							disabled: isLoading,
						},
					]}
				/>
			);
		case "random":
			return (
				<Popup
					title="Searching for Random Match..."
					message={
						isLoading ? "Connecting to server..." : "Please wait while we find a match."
					}
					onClose={onClose}
					buttons={[{ label: "Cancel", onClick: onClose, disabled: isLoading }]}
				/>
			);
		case "custom":
			return (
				<CustomMatchPopup
					onClose={onClose}
					onJoin={onJoinMatch}
					onCreate={onCreateMatch}
					isLoading={isLoading}
				/>
			);
		default:
			return null;
	}
};
