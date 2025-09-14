import { useTournamentJoinPopup } from "../model/useTournamentJoinPopup";
import { TournamentJoinPopup } from "./TournamentJoinPopup";

type TournamentJoinPopupFeatureProps = {
	onClose: () => void;
};

export const TournamentJoinPopupFeature = ({ onClose }: TournamentJoinPopupFeatureProps) => {
	const { 
		handleJoinMatch, 
		handleCreateMatch, 
		handleSelectSize,
		handleBackToMain,
		showSizeSelection,
		isLoading, 
		error, 
		resetError 
	} = useTournamentJoinPopup({ onClose });

	return (
		<TournamentJoinPopup
			onJoinMatch={handleJoinMatch}
			onCreateMatch={handleCreateMatch}
			onSelectSize={handleSelectSize}
			onBackToMain={handleBackToMain}
			showSizeSelection={showSizeSelection}
			onClose={onClose}
			isLoading={isLoading}
			error={error}
			resetError={resetError}
		/>
	);
};
