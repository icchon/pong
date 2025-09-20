import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthByGoogle } from "../../features/auth-by-google";
import { AuthContext } from "../../app/index";
import { MenuContainer } from "../../widgets/menu-container";

const Home = () => {
	const navigate = useNavigate();
	const [isLoginPopupOpen, setIsLoginPopupOpen] = useState(false);
	const auth = useContext(AuthContext);

	const handleOnlineMatchClick = () => {
		if (auth?.isAuthenticated) {
			navigate("/home");
		} else {
			setIsLoginPopupOpen(true);
		}
	};

	const handleLocalMatchClick = () => {
		navigate("/local");
	};

	const handleLoginPopupClose = () => {
		setIsLoginPopupOpen(false);
	};

	return (
		<div className="flex flex-col justify-center items-center min-h-screen p-4 sm:p-6 md:p-8">
			<MenuContainer
				title="PONG"
				buttons={[
					{ text: "LOCAL MATCH", onClick: handleLocalMatchClick },
					{ text: "ONLINE MATCH", onClick: handleOnlineMatchClick },
				]}
			/>
			{isLoginPopupOpen && <AuthByGoogle onClose={handleLoginPopupClose} />}
		</div>
	);
};

export default Home;
