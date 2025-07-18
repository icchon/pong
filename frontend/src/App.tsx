import { useState } from "react";
import reactLogo from "./assets/react.svg";
import viteLogo from "/vite.svg";
import "./App.css";
import { Title } from './components/Title'
import { MenuButton } from './components/MenuButton'
import { Popup } from './components/Popup'
import { FriendList } from './components/FriendList'

function App() {
	const [isPopupOpen, setIsPopupOpen] = useState(true)

	return (
		<div className="flex h-screen bg-gray-100">
			{/* 左中央 */}
			<div className="flex flex-col justify-center items-center flex-1 space-y-6 relative">
				<Title text="PONG" />
				<MenuButton text="ローカル対戦" />
				<MenuButton text="オンライン対戦" />

				{isPopupOpen && (
					<Popup
						title="ポップアップ"
						message="カスタム1on1"
						onClose={() => setIsPopupOpen(false)}
						buttons={[
							{ label: 'マッチ参加', onClick: () => console.log('マッチ参加クリック') },
							{ label: 'ルーム作成', onClick: () => console.log('ルーム作成クリック') },
						]}
					/>
				)}
			</div>

			{/* 右側 */}
			<FriendList title="いっちょん" friends={['ゆったさん', 'きたごうです', 'oshuhei', 'にゅ']} />
		</div>
	)
}

export default App

