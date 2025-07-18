import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { Title } from '../components/Title';
import { MenuButton } from '../components/MenuButton';
import { GoogleLoginPopup } from '../components/GoogleLoginPopup';
import { AuthContext } from '../context';

const Home = () => {
    const navigate = useNavigate();
    const [isLoginPopupOpen, setIsLoginPopupOpen] = useState(false);
    const auth = useContext(AuthContext);

    const handleOnlineMatchClick = () => {
        if (auth?.isAuthenticated) {
            navigate('/home');
        } else {
            setIsLoginPopupOpen(true);
        }
    };

    const handleLoginSuccess = () => {
        setIsLoginPopupOpen(false);
        auth?.login();
        navigate('/home');
    };

    return (
        <div className="flex flex-col justify-center items-center h-screen">
            <Title text="超越Pong" />
             <div className="flex flex-col space-y-4 mt-8">
                <MenuButton text="ローカル対戦" onClick={() => alert("ローカル対戦未対応です")} />
                <MenuButton text="オンライン対戦" onClick={handleOnlineMatchClick} />
            </div>
            {isLoginPopupOpen && (
                <GoogleLoginPopup
                    onClose={() => setIsLoginPopupOpen(false)}
                    onLoginSuccess={handleLoginSuccess}
                />
            )}
        </div>
    )
}

export default Home;