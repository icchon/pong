import { CustomMatchPopup } from "../../../shared/ui/CustomMatchPopup";
import { Popup } from "../../../shared/ui/Popup";

type TournamentJoinPopupProps = {
	onJoinMatch: (matchId: string) => Promise<void>;
	onCreateMatch: () => Promise<void>;
	onClose: () => void;
	isLoading: boolean;
	error: string | null;
	resetError: () => void;
};

export const TournamentJoinPopup = ({
	onJoinMatch,
	onCreateMatch,
	onClose,
	isLoading,
	error,
	resetError,
}: TournamentJoinPopupProps) => {
	// エラーがある場合は、エラーポップアップを優先的に表示する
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

	return (
		<CustomMatchPopup
			onClose={onClose}
			onJoin={onJoinMatch}
			onCreate={onCreateMatch}
			isLoading={isLoading}
		/>
	);
};
