import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { Title } from "../../shared/ui/Title";
import { Button } from "../../shared/ui/Button";
import { GoogleLoginPopup } from "../../features/auth-by-google/ui/GoogleLoginPopup";
import { AuthContext } from "../../app/index";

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

	const handleLoginSuccess = () => {
		setIsLoginPopupOpen(false);
		auth?.login();
		navigate("/home");
	};

	return (
		<div className="flex flex-col justify-center items-center h-screen">
			<Title text="超越Pong" variant="primary" />
			<div className="flex flex-col space-y-4 mt-8">
				<Button
					text="ローカル対戦"
					onClick={() => alert("ローカル対戦未対応です")}
				/>
				<Button
					text="オンライン対戦"
					onClick={handleOnlineMatchClick}
				/>
			</div>
			{isLoginPopupOpen && (
				<GoogleLoginPopup
					onClose={() => setIsLoginPopupOpen(false)}
					onLoginSuccess={handleLoginSuccess}
				/>
			)}
		</div>
	);
};

export default Home;
