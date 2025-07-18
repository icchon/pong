import { useNavigate } from 'react-router-dom';
import { Title } from '../components/Title';
import { MenuButton } from '../components/MenuButton';

const HomePage = () => {
    const navigate = useNavigate();

    return (
        <div className="flex flex-col justify-center items-center h-screen">
            <Title text="超越Pong" />
             <div className="flex flex-col space-y-4 mt-8">
                <MenuButton text="ローカル対戦" onClick={() => alert("ローカル対戦未対応です")} />
                <MenuButton text="オンライン対戦" onClick={() => navigate('/room')} />
            </div>
        </div>
    )
}

export default HomePage;