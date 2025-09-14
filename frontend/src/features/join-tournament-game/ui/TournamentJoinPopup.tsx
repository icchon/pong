import { CustomMatchPopup } from "../../../shared/ui/CustomMatchPopup";
import { Popup } from "../../../shared/ui/Popup";
import { TournamentSizeSelectionPopup, type TournamentSize } from "./TournamentSizeSelectionPopup";

type TournamentJoinPopupProps = {
	onJoinMatch: (matchId: string) => Promise<void>;
	onCreateMatch: (size?: TournamentSize) => Promise<void>;
	onClose: () => void;
	isLoading: boolean;
	error: string | null;
	resetError: () => void;
	showSizeSelection: boolean;
	onSelectSize: (size: TournamentSize) => void;
	onBackToMain: () => void;
};

export const TournamentJoinPopup = ({
	onJoinMatch,
	onCreateMatch,
	onClose,
	isLoading,
	error,
	resetError,
	showSizeSelection,
	onSelectSize,
	onBackToMain,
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

	// 人数選択画面を表示する場合
	if (showSizeSelection) {
		return (
			<TournamentSizeSelectionPopup
				onSelectSize={onSelectSize}
				onClose={onBackToMain}
			/>
		);
	}

	return (
		<CustomMatchPopup
			onClose={onClose}
			onJoin={onJoinMatch}
			onCreate={() => onCreateMatch()}
			isLoading={isLoading}
		/>
	);
};
