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

	return (
		<div className="flex flex-col justify-center items-center h-screen">
			<MenuContainer
				title="PONG"
				buttons={[
					{ text: "LOCAL MATCH", onClick: () => alert("ローカル対戦未対応です") },
					{ text: "ONLINE MATCH", onClick: handleOnlineMatchClick },
				]}
			/>
			{isLoginPopupOpen && <AuthByGoogle />}
		</div>
	);
};

export default Home;
